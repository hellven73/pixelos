import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mic, MicOff, Sparkles, X, ArrowUp, Volume2, ShieldCheck } from "lucide-react";
import { useOS } from "./store";
import { useExperience } from "./experience";
import { appById } from "./registry";
import { calculate } from "./math";
import { parsePixelCommand, wakeCommand } from "./assistantCommands";
import { useAssistant, openAssistant, micLabel } from "./assistantState";
import "./assistant.css";

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type Recognition = {
  continuous: boolean; interimResults: boolean; lang: string;
  onstart: (() => void) | null; onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: { resultIndex: number; results: ArrayLike<RecognitionResult> }) => void) | null;
  start(): void; abort(): void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
const speechConstructor = () => {
  const w = window as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const suggestions = ["Open notes", "Set a timer for 5 minutes", "What time is it?", "Turn on dark mode", "Calculate 12 * 8"];
const greeting = "Ask me to open an app, set a timer, calculate or change your workspace.";
const timeoutMs = 10 * 60 * 1000;

export function AssistantTrigger({ control = false, onOpen }: { control?: boolean; onOpen?: () => void }) {
  const mic = useAssistant(s => s.mic);
  return <button type="button" className={control ? "pixel-assistant-control" : "pixel-assistant-trigger"}
    aria-label={control ? "PixelAI voice and privacy" : "Open PixelAI assistant"}
    title={micLabel(mic)} onClick={() => { onOpen?.(); openAssistant(); }}>
    {mic === "wake" || mic === "command" ? <Mic size={17} /> : <Sparkles size={17} />}
    {control && <span><strong>PixelAI</strong><small>{micLabel(mic)}</small></span>}
    {mic !== "off" && <i className="pixel-mic-dot" aria-hidden="true" />}
  </button>;
}

export function PixelAssistant({ blocked }: { blocked: boolean }) {
  const { open, mic, enabled } = useAssistant();
  const motion = useOS(s => s.settings.motion);
  const [input, setInput] = useState("");
  const [reply, setReply] = useState(greeting);
  const [spoken, setSpoken] = useState(true);
  const [error, setError] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const mode = useRef<"off" | "wake" | "manual">("off");
  const waiting = useRef(false);
  const deadline = useRef(0);
  const restart = useRef<number | undefined>(undefined);
  const expiry = useRef<number | undefined>(undefined);
  const phraseTimeout = useRef<number | undefined>(undefined);
  const speakingTimeout = useRef<number | undefined>(undefined);
  const lastFocus = useRef<HTMLElement | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;
  const spokenRef = useRef(spoken);
  spokenRef.current = spoken;
  const supported = !!speechConstructor() && window.isSecureContext && !window.pixelGXDesktop;
  const canListen = () => !blockedRef.current && document.visibilityState === "visible" && document.hasFocus();
  const setMic = (value: typeof mic) => useAssistant.setState({ mic: value });
  function detach() {
    const r = recognition.current;
    recognition.current = null;
    if (r) {
      r.onstart = r.onend = null; r.onerror = r.onresult = null;
      try { r.abort(); } catch { /* Already ended. */ }
    }
  }
  function stop(message = "") {
    mode.current = "off"; waiting.current = false;
    clearTimeout(restart.current); clearTimeout(expiry.current); clearTimeout(phraseTimeout.current); clearTimeout(speakingTimeout.current);
    detach(); useAssistant.setState({ mic: "off", enabled: false });
    window.speechSynthesis?.cancel();
    if (message) setError(message);
  }
  function close() {
    stop(); setInput(""); setReply(greeting); setError("");
    useAssistant.setState({ open: false });
  }
  function execute(value: string): string {
    const s = useOS.getState();
    const cmd = parsePixelCommand(value);
    switch (cmd.kind) {
      case "open":
        if (!s.installed.includes(cmd.app)) return "That app is not installed. You can find it in PixelStore.";
        s.open(cmd.app);
        return "Opening " + (appById(cmd.app)?.name ?? cmd.app) + ".";
      case "timer": {
        const x = useExperience.getState();
        if (x.timer.active) return "A timer is already running. Pause or finish it in PixelClock first.";
        x.patch({ timer: { label: "PixelAI timer", remaining: cmd.seconds, end: Date.now() + cmd.seconds * 1000, active: true } });
        return "Timer started for " + (cmd.seconds % 60 === 0 ? cmd.seconds / 60 + " minutes." : cmd.seconds + " seconds.");
      }
      case "theme": s.pref({ theme: cmd.theme }); return "Switched to " + cmd.theme + " mode.";
      case "focus": s.pref({ dnd: cmd.enabled }); return "PixelOS Focus is " + (cmd.enabled ? "on." : "off.");
      case "time": return "It's " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + ".";
      case "date": return "Today is " + new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }) + ".";
      case "search": close(); dispatchEvent(new Event("pixelos-search")); return "Opening universal search.";
      case "math":
        try { const n = calculate(cmd.expression); return Number.isFinite(n) ? "The answer is " + n + "." : "That calculation is not defined."; }
        catch { return "I couldn't calculate that expression."; }
      case "help": return greeting;
      default: return "I can help with PixelOS commands, but not general questions yet. Open PixelAI chat for general AI.";
    }
  }
  function respond(value: string, voice: boolean) {
    if (!value.trim() || blockedRef.current) return;
    detach(); clearTimeout(restart.current); clearTimeout(phraseTimeout.current);
    waiting.current = false;
    if (mode.current === "manual") { mode.current = "off"; clearTimeout(expiry.current); }
    setMic("off"); setInput(value.slice(0, 250)); setError("");
    const result = execute(value.slice(0, 250));
    setReply(result);
    if (!useAssistant.getState().open) return;
    const resume = () => {
      clearTimeout(speakingTimeout.current);
      if (mode.current === "wake" && canListen() && Date.now() < deadline.current) {
        setMic("starting"); restart.current = window.setTimeout(startRecognition, 450);
      } else stop();
    };
    if (voice && spokenRef.current && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined") {
      setMic("speaking");
      const utterance = new SpeechSynthesisUtterance(result);
      utterance.lang = navigator.language || "en-AU";
      const voices = speechSynthesis.getVoices();
      const local = voices.find(v => v.localService && v.lang === utterance.lang) ?? voices.find(v => v.localService && v.lang.startsWith("en"));
      if (local) utterance.voice = local;
      utterance.onend = utterance.onerror = () => { if (useAssistant.getState().mic === "speaking") resume(); };
      speakingTimeout.current = window.setTimeout(() => { speechSynthesis.cancel(); stop("Spoken response timed out."); }, 20000);
      try { speechSynthesis.speak(utterance); } catch { resume(); }
    } else resume();
  }
  function startRecognition() {
    const Ctor = speechConstructor();
    if (!Ctor || !canListen() || mode.current === "off" || Date.now() >= deadline.current) { stop(); return; }
    detach();
    let r: Recognition;
    try { r = new Ctor(); } catch { stop("Speech recognition could not be initialised."); return; }
    recognition.current = r;
    r.continuous = mode.current === "wake"; r.interimResults = false; r.lang = navigator.language || "en-AU";
    setMic("starting");
    r.onstart = () => { if (recognition.current === r) setMic(mode.current === "wake" && !waiting.current ? "wake" : "command"); };
    r.onerror = e => {
      if (recognition.current !== r) return;
      if (e.error === "no-speech" && mode.current === "wake") return;
      stop(e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "Microphone or speech service denied. Check browser permissions, or type instead."
        : "Speech recognition unavailable (" + e.error + "). Type instead or try again.");
    };
    r.onend = () => {
      if (recognition.current !== r) return;
      recognition.current = null;
      if (mode.current === "wake" && canListen() && Date.now() < deadline.current) {
        setMic("starting"); restart.current = window.setTimeout(startRecognition, 700);
      } else stop();
    };
    r.onresult = e => {
      if (recognition.current !== r || !canListen()) { stop(); return; }
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (!e.results[i].isFinal) continue;
        const transcript = e.results[i][0].transcript.trim();
        if (!transcript) continue;
        if (mode.current === "manual" || waiting.current) { openAssistant(); respond(transcript, true); return; }
        const command = wakeCommand(transcript);
        if (command === null) continue;
        openAssistant();
        if (command) { respond(command, true); return; }
        waiting.current = true; setMic("command"); setReply("Listening. What would you like to do?");
        clearTimeout(phraseTimeout.current);
        phraseTimeout.current = window.setTimeout(() => {
          waiting.current = false; if (mode.current === "wake") setMic("wake");
        }, 8000);
      }
    };
    try { r.start(); } catch { stop("Could not start speech recognition. You can still type."); }
  }
  function begin(next: "wake" | "manual") {
    stop(); setError("");
    if (!supported || !canListen()) { setError("Voice input is not available here. Type a command instead."); return; }
    mode.current = next; deadline.current = Date.now() + (next === "wake" ? timeoutMs : 30000);
    useAssistant.setState({ enabled: next === "wake" });
    expiry.current = window.setTimeout(() => stop("Listening session ended. Start it again whenever you need."), deadline.current - Date.now());
    startRecognition();
  }
  useEffect(() => {
    const privacyStop = () => { if (mode.current !== "off" || useAssistant.getState().mic !== "off") stop("Listening paused. Start it again when you are ready."); };
    const visibility = () => { if (document.visibilityState !== "visible") privacyStop(); };
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "p" && !blockedRef.current) {
        e.preventDefault(); openAssistant();
      }
      if (e.key === "Escape" && useAssistant.getState().open) close();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", privacyStop);
    window.addEventListener("pagehide", privacyStop);
    window.addEventListener("pixelos-lock", close);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", privacyStop);
      window.removeEventListener("pagehide", privacyStop);
      window.removeEventListener("pixelos-lock", close);
      window.removeEventListener("keydown", key); stop();
    };
  }, []);
  useEffect(() => { if (blocked) close(); }, [blocked]);
  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement;
    field.current?.focus();
    return () => lastFocus.current?.focus();
  }, [open]);
  const submit = (e: FormEvent) => { e.preventDefault(); stop(); respond(input, false); };
  if (blocked) return null;
  return <>
    {!open && enabled && <button className="pixel-mic-live" onClick={openAssistant}><Mic size={14} /> {micLabel(mic)} <span>Manage</span></button>}
    {open && <div className="pixel-assistant-backdrop" onPointerDown={e => { if (e.target === e.currentTarget) close(); }}>
      <section className="pixel-assistant" data-reduce-motion={!motion} role="dialog" aria-modal="true" aria-label="PixelAI assistant" onKeyDown={e => {
          if (e.key !== "Tab") return;
          const controls = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled)"));
          const first = controls[0], last = controls[controls.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
        }}>
        <header><span><Sparkles size={16} /> PixelAI <small>System assistant</small></span>
          <button aria-label="Close PixelAI assistant" onClick={close}><X size={20} /></button></header>
        <div className={"pixel-orb " + ((mic === "wake" || mic === "command" || mic === "speaking") ? "active" : "")} aria-hidden="true"><i /><i /><i /></div>
        <div className="pixel-assistant-mic-state" role="status"><span className={mic === "wake" || mic === "command" ? "pixel-mic-dot" : ""} />{micLabel(mic)}</div>
        <p className="pixel-assistant-answer" aria-live="polite">{reply}</p>
        <form onSubmit={submit}>
          <input ref={field} aria-label="Ask PixelAI" placeholder="Ask PixelAI…" maxLength={250} value={input} onChange={e => setInput(e.target.value)} />
          <button type="submit" aria-label="Send command" disabled={!input.trim()}><ArrowUp size={19}/></button>
        </form>
        <div className="pixel-suggestions">{suggestions.map(s => <button key={s} onClick={() => { stop(); respond(s, false); }}>{s}</button>)}</div>
        <div className="pixel-assistant-privacy">
          <strong><ShieldCheck size={15}/> Voice & privacy</strong>
          <p>Voice is optional. Your browser may send audio to its speech service, including speech before “Hey Pixel”. PixelOS does not save or sync recordings or transcripts. Listening stops on lock, tab switch, window blur or after 10 minutes.</p>
          {supported ? <div className="pixel-voice-actions">
            <button onClick={() => mic === "off" ? begin("manual") : stop()}>{mic === "off" ? <Mic size={16}/> : <MicOff size={16}/>} {mic === "off" ? "Listen once" : "Stop listening"}</button>
            <button aria-pressed={enabled} onClick={() => { if (enabled) stop(); else begin("wake"); }}>{enabled ? "Disable Hey Pixel" : "Enable Hey Pixel"}</button>
          </div> : <p className="pixel-voice-unavailable">Voice input is not supported by this browser or desktop wrapper. Typed commands remain available.</p>}
          <label><input type="checkbox" checked={spoken} onChange={e => {setSpoken(e.target.checked); if (!e.target.checked && mic === "speaking") stop();}}/><Volume2 size={15}/> Speak voice-command replies (device speech service)</label>
          {enabled && <button className="pixel-assistant-minimize" onClick={() => useAssistant.setState({ open: false })}>Keep listening and minimise</button>}
          {error && <p role="alert">{error}</p>}
        </div>
        <footer><span>Ctrl / ⌘ + Shift + P</span><button onClick={() => { if (!useOS.getState().installed.includes("ai")) { setReply("Install PixelAI from PixelStore first."); return; } close(); useOS.getState().open("ai"); }}>Open PixelAI chat</button></footer>
      </section>
    </div>}
  </>;
}
