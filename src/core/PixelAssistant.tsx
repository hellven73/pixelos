import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mic, MicOff, Sparkles, X, ArrowUp, Volume2, ShieldCheck } from "lucide-react";
import { useOS } from "./store";
import { useExperience } from "./experience";
import { appById } from "./registry";
import { calculate } from "./math";
import { parsePixelCommand, wakeCommand } from "./assistantCommands";
import { useAssistant, openAssistant, micLabel } from "./assistantState";
import { findGuides, guideSteps, selectedGuideSteps, restrictedGuide, guideRefusal, type Guide } from "./assistantKnowledge";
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
const suggestions = ["How do I import a calendar?", "How do I back up PixelOS?", "What can Pixel GX do?", "Open notes", "Set a timer for five minutes"];
const greeting = "Ask how to use PixelOS, or ask me to open an app, set a timer or change your workspace.";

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
  const [question, setQuestion] = useState("");
  const [sources, setSources] = useState<Guide[]>([]);
  const [modelStatus, setModelStatus] = useState<"off"|"loading"|"ready"|"error">("off");
  const [modelProgress, setModelProgress] = useState(0);
  const [modelAnswer, setModelAnswer] = useState("");
  const [modelThinking, setModelThinking] = useState(false);
  const model = useRef<Worker|null>(null);
  const modelReady = useRef(false);
  const modelRequest = useRef(0);
  const modelTimeout = useRef<number|undefined>(undefined);
  const lastGuide = useRef<string|undefined>(undefined);
  const modelBusy = useRef(false);
  const modelSteps = useRef<string[]>([]);
  function stopModel() {
    modelRequest.current++; clearTimeout(modelTimeout.current);
    model.current?.terminate(); model.current=null; modelReady.current=false; modelBusy.current=false;
    setModelStatus("off"); setModelThinking(false); setModelAnswer("");
  }
  function loadModel() {
    stopModel(); setModelStatus("loading"); setModelProgress(0);
    try {
      const worker = new Worker(new URL("./assistantModel.worker.ts", import.meta.url), {type:"module"});
      model.current=worker;
      const fail = () => { if (model.current!==worker) return; stopModel(); setModelStatus("error"); };
      modelTimeout.current=window.setTimeout(fail, 300000);
      worker.onerror=fail;
      worker.onmessage=e=>{
        if(model.current!==worker) return;
        const m=e.data;
        if(m.type==="progress" && typeof m.progress==="number") setModelProgress(Math.max(0,Math.min(100,m.progress)));
        if(m.type==="ready") {clearTimeout(modelTimeout.current); modelReady.current=true; setModelStatus("ready");}
        if(m.type==="error") fail();
        if(m.type==="answer") {
          modelBusy.current=false; clearTimeout(modelTimeout.current);
          if(m.id!==modelRequest.current) return;
          setModelThinking(false);
          setModelAnswer(selectedGuideSteps(modelSteps.current,m.indices));
        }
      };
      worker.postMessage({type:"load"});
    } catch {setModelStatus("error");}
  }
  function requestModel(value:string, matches:Guide[]) {
    if(!modelReady.current || !model.current || modelBusy.current || !matches.length || matches[0].exact) return;
    const id=++modelRequest.current;
    setModelThinking(true); modelBusy.current=true;
    modelTimeout.current=window.setTimeout(()=>{stopModel();setModelStatus("error");},60000);
    modelSteps.current=guideSteps(matches);
    model.current.postMessage({type:"ask",id,question:value,steps:modelSteps.current});
  }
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
    stop(); stopModel(); setInput(""); setReply(greeting); setError(""); setQuestion(""); setSources([]); lastGuide.current=undefined;
    useAssistant.setState({ open: false });
  }
  function dismiss() {
    if (mode.current === "wake") useAssistant.setState({open:false});
    else { stop(); useAssistant.setState({open:false}); }
  }
  function pauseWake() {
    if (mode.current !== "wake") { stop(); return; }
    waiting.current=false;
    clearTimeout(restart.current); clearTimeout(phraseTimeout.current); clearTimeout(speakingTimeout.current);
    detach(); setMic("off"); window.speechSynthesis?.cancel();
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
      case "search": dismiss(); dispatchEvent(new Event("pixelos-search")); return "Opening universal search.";
      case "math":
        try { const n = calculate(cmd.expression); return Number.isFinite(n) ? "The answer is " + n + "." : "That calculation is not defined."; }
        catch { return "I couldn't calculate that expression."; }
      case "help": return greeting;
      default: {
        if (restrictedGuide(value)) return guideRefusal;
        const matches=findGuides(value,lastGuide.current);
        if(!matches.length) return "I don't have verified information for that question. Ask about a PixelOS app, setting or feature, or open PixelAI chat for general questions.";
        setSources(matches); lastGuide.current=matches[0].id;
        requestModel(value,matches);
        return matches[0].text;
      }
    }
  }
  function respond(value: string, voice: boolean) {
    if (!value.trim() || blockedRef.current) return;
    detach(); clearTimeout(restart.current); clearTimeout(phraseTimeout.current); clearTimeout(speakingTimeout.current);
    setMic("off"); window.speechSynthesis?.cancel();
    waiting.current = false;
    if (mode.current === "manual") { mode.current = "off"; clearTimeout(expiry.current); }
    setMic("off"); setInput(""); setQuestion(value.slice(0,350)); setError(""); setSources([]);
    modelRequest.current++; setModelAnswer(""); setModelThinking(false);
    const result = execute(value.slice(0,350));
    setReply(result);
    const resume = () => {
      clearTimeout(speakingTimeout.current);
      if (mode.current === "wake" && canListen()) {
        setMic("starting"); restart.current = window.setTimeout(startRecognition, 450);
      } else if (mode.current === "wake") pauseWake(); else stop();
    };
    if (voice && canListen() && spokenRef.current && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined") {
      setMic("speaking");
      const utterance = new SpeechSynthesisUtterance(result);
      utterance.lang = navigator.language || "en-AU";
      const voices = speechSynthesis.getVoices();
      const local = voices.find(v => v.localService && v.lang === utterance.lang) ?? voices.find(v => v.localService && v.lang.startsWith("en"));
      if (local) utterance.voice = local;
      utterance.onend = utterance.onerror = () => { if (useAssistant.getState().mic === "speaking") resume(); };
      speakingTimeout.current = window.setTimeout(() => { setMic("off"); speechSynthesis.cancel(); resume(); }, 45000);
      try { speechSynthesis.speak(utterance); } catch { resume(); }
    } else resume();
  }
  function startRecognition() {
    const Ctor = speechConstructor();
    if (!Ctor || mode.current === "off" || (mode.current === "manual" && Date.now() >= deadline.current)) { stop(); return; }
    if (!canListen()) { pauseWake(); return; }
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
      if (mode.current === "wake" && canListen()) {
        setMic("starting"); restart.current = window.setTimeout(startRecognition, 700);
      } else if(mode.current === "wake") pauseWake(); else stop();
    };
    r.onresult = e => {
      if (recognition.current !== r) return;
      if (!canListen()) { pauseWake(); return; }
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
    mode.current = next; deadline.current = Date.now() + 30000;
    useAssistant.setState({ enabled: next === "wake" });
    if(next === "manual") expiry.current = window.setTimeout(() => stop("Listening session ended. Start it again whenever you need."), 30000);
    startRecognition();
  }
  useEffect(() => {
    const privacyStop = () => { if (mode.current !== "off" || useAssistant.getState().mic !== "off") pauseWake(); };
    const foreground = () => {
      if(mode.current==="wake" && canListen() && !recognition.current && useAssistant.getState().mic==="off") {
        clearTimeout(restart.current); setMic("starting"); restart.current=window.setTimeout(startRecognition,350);
      }
    };
    const visibility = () => { if (document.visibilityState !== "visible") privacyStop(); else foreground(); };
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "p" && !blockedRef.current) {
        e.preventDefault(); openAssistant();
      }
      if (e.key === "Escape" && useAssistant.getState().open) dismiss();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", privacyStop);
    window.addEventListener("focus", foreground);
    window.addEventListener("pagehide", privacyStop);
    window.addEventListener("pixelos-lock", close);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", privacyStop);
      window.removeEventListener("focus", foreground);
      window.removeEventListener("pagehide", privacyStop);
      window.removeEventListener("pixelos-lock", close);
      window.removeEventListener("keydown", key); stop(); stopModel();
    };
  }, []);
  useEffect(() => { if (blocked) close(); }, [blocked]);
  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement;
    field.current?.focus();
    return () => lastFocus.current?.focus();
  }, [open]);
  const submit = (e: FormEvent) => { e.preventDefault(); respond(input, false); };
  if (blocked) return null;
  return <>
    {!open && enabled && <button className="pixel-mic-live" onClick={openAssistant}><Mic size={14} /> {enabled && mic==="off" ? "Hey Pixel paused" : micLabel(mic)} <span>Manage</span></button>}
    {open && <div className="pixel-assistant-backdrop" onPointerDown={e => { if (e.target === e.currentTarget) dismiss(); }}>
      <section className="pixel-assistant" data-reduce-motion={!motion} role="dialog" aria-modal="true" aria-label="PixelAI assistant" onKeyDown={e => {
          if (e.key !== "Tab") return;
          const controls = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled)"));
          const first = controls[0], last = controls[controls.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
        }}>
        <header><span><Sparkles size={16} /> PixelAI <small>System assistant</small></span>
          <button aria-label="Close PixelAI assistant" onClick={dismiss}><X size={20} /></button></header>
        <div className={"pixel-orb " + ((mic === "wake" || mic === "command" || mic === "speaking") ? "active" : "")} aria-hidden="true"><i /><i /><i /></div>
        <div className="pixel-assistant-mic-state" role="status"><span className={mic === "wake" || mic === "command" ? "pixel-mic-dot" : ""} />{enabled && mic==="off" ? "Hey Pixel paused" : micLabel(mic)}</div>
        {question && <p className="pixel-assistant-question">{question}</p>}
        <p className="pixel-assistant-answer" aria-live="polite">{reply}</p>
        {sources.length>0 && <div className="pixel-guide-sources"><small>PixelOS guide · {sources[0].title}</small>{sources[0].app && <button onClick={()=>{const app=sources[0].app!; if(useOS.getState().installed.includes(app)){useOS.getState().open(app);dismiss();}else setReply("Install this app from PixelStore first.");}}>Open {appById(sources[0].app)?.name}</button>}</div>}
        {modelThinking && <p className="pixel-model-note" role="status">Local AI is preparing an explanation…</p>}
        {modelAnswer && <div className="pixel-model-explanation"><strong>Local AI · selected verified guide steps</strong><p>{modelAnswer}</p></div>}
        <form onSubmit={submit}>
          <input ref={field} aria-label="Ask PixelAI" placeholder="Ask PixelAI…" maxLength={350} value={input} onChange={e => setInput(e.target.value)} />
          <button type="submit" aria-label="Send command" disabled={!input.trim()}><ArrowUp size={19}/></button>
        </form>
        <div className="pixel-suggestions">{suggestions.map(s => <button key={s} onClick={() => respond(s, false)}>{s}</button>)}</div>
        <div className="pixel-assistant-privacy">
          <strong><ShieldCheck size={15}/> Voice & privacy</strong>
          <p>Voice is optional. Your browser may send audio to its speech service, including speech before “Hey Pixel”. PixelOS does not save or sync recordings or transcripts. Hey Pixel continues until disabled, paused while the tab is hidden or the window loses focus, and stops on lock or permission failure. Voice results submit automatically; no send button is needed.</p>
          {supported ? <div className="pixel-voice-actions">
            <button onClick={() => mic === "off" && !enabled ? begin("manual") : stop()}>{mic === "off" ? <Mic size={16}/> : <MicOff size={16}/>} {mic === "off" && !enabled ? "Listen once" : "Stop listening"}</button>
            <button aria-pressed={enabled} onClick={() => { if (enabled) stop(); else begin("wake"); }}>{enabled ? "Disable Hey Pixel" : "Enable Hey Pixel"}</button>
          </div> : <p className="pixel-voice-unavailable">Voice input is not supported by this browser or desktop wrapper. Typed commands remain available.</p>}
          <label><input type="checkbox" checked={spoken} onChange={e => {setSpoken(e.target.checked); if (!e.target.checked && mic === "speaking") { pauseWake(); if(mode.current==="wake" && canListen()) startRecognition(); }}}/><Volume2 size={15}/> Speak voice-command replies (device speech service)</label>
          {enabled && <button className="pixel-assistant-minimize" onClick={() => useAssistant.setState({ open: false })}>Keep listening and minimise</button>}
          {error && <p role="alert">{error}</p>}
        </div>
        <div className="pixel-assistant-privacy pixel-model-panel"><strong><Sparkles size={15}/> Local AI model</strong><p>Optional on-device AI selects relevant verified guide steps; the model cannot invent new instructions. First download about 420 MB plus runtime; can be slow on some devices. No API key or account. Questions stay in the device; only model files are downloaded.</p>
          {modelStatus==="loading" ? <><p role="status">Downloading model files… {Math.round(modelProgress)}%</p><button onClick={stopModel}>Cancel download</button></> : modelStatus==="ready" ? <><p>Local AI ready. Ask a PixelOS question.</p><button onClick={stopModel}>Unload local AI</button></> : <><button onClick={loadModel}>Enable local AI</button>{modelStatus==="error" && <p role="alert">Local model unavailable on this device. The verified PixelOS guide still works.</p>}</>}
        </div>
        <footer><span>Ctrl / ⌘ + Shift + P</span><button onClick={() => { if (!useOS.getState().installed.includes("ai")) { setReply("Install PixelAI from PixelStore first."); return; } close(); useOS.getState().open("ai"); }}>Open PixelAI chat</button></footer>
      </section>
    </div>}
  </>;
}

