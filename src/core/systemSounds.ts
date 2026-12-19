import { useOS } from "./store";

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };
let context: AudioContext | undefined;
let ambience: { level: GainNode; voices: OscillatorNode[] } | undefined;
let keysBus: GainNode | undefined;
let clickNoise: AudioBuffer | undefined;
let lastKey = -1;
let installed = false;

function openAudio() {
  if (context?.state === "closed") {
    context = undefined;
    ambience = undefined;
    keysBus = undefined;
    clickNoise = undefined;
  }
  if (!context) {
    const Audio = window.AudioContext || (window as AudioWindow).webkitAudioContext;
    if (!Audio) return;
    try {
      context = new Audio();
      keysBus = context.createGain();
      keysBus.gain.value = 0;
      keysBus.connect(context.destination);
      const size = Math.ceil(context.sampleRate * 0.055);
      clickNoise = context.createBuffer(1, size, context.sampleRate);
      const samples = clickNoise.getChannelData(0);
      for (let i = 0; i < size; i++) {
        samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.21));
      }
    } catch {
      return;
    }
  }
  const audio = context;
  if (audio.state !== "running") void audio.resume().then(syncSounds).catch(() => {});
  return audio;
}

function startAmbience(audio: AudioContext) {
  const level = audio.createGain();
  level.gain.value = 0;
  level.connect(audio.destination);

  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 530;
  filter.Q.value = 0.15;
  filter.connect(level);

  const voices: OscillatorNode[] = [];
  // A slowly breathing, original consonant pad; no audio downloads or loop seams.
  [110, 164.81, 220, 329.63].forEach((frequency, i) => {
    const voice = audio.createOscillator();
    voice.type = i === 0 ? "sine" : "triangle";
    voice.frequency.value = frequency;
    voice.detune.value = i % 2 ? 2.8 : -2.8;
    const volume = audio.createGain();
    volume.gain.value = [0.34, 0.20, 0.15, 0.075][i];
    voice.connect(volume);
    volume.connect(filter);
    const drift = audio.createOscillator();
    drift.frequency.value = 0.06 + i * 0.019;
    const depth = audio.createGain();
    depth.gain.value = volume.gain.value * 0.35;
    drift.connect(depth);
    depth.connect(volume.gain);
    voice.start();
    drift.start();
    voices.push(voice, drift);
  });
  ambience = { level, voices };
}

function stopAmbience(audio: AudioContext) {
  if (!ambience) return;
  const { level, voices } = ambience;
  ambience = undefined;
  const t = audio.currentTime;
  level.gain.cancelScheduledValues(t);
  level.gain.setTargetAtTime(0, t, 0.09);
  for (const voice of voices) voice.stop(t + 0.45);
  voices[0].onended = () => level.disconnect();
}

function syncSounds() {
  const audio = context;
  if (!audio || audio.state === "closed") return;
  const s = useOS.getState().settings;
  const visible = !document.hidden;
  const t = audio.currentTime;
  if (keysBus) {
    keysBus.gain.cancelScheduledValues(t);
    keysBus.gain.setTargetAtTime(visible && s.keyboardSounds ? s.keyboardVolume / 100 : 0, t, 0.015);
  }
  if (visible && s.ambientSounds && s.ambientVolume > 0 && audio.state === "running") {
    if (!ambience) startAmbience(audio);
    const gain = ambience!.level.gain;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(s.ambientVolume / 100 * 0.09, t, 0.25);
  } else {
    stopAmbience(audio);
  }
}

function playKey(kind: "normal" | "delete" | "enter", preview = false) {
  const audio = context;
  const s = useOS.getState().settings;
  if (!audio || audio.state !== "running" || document.hidden || !clickNoise || !keysBus) return;
  if (!preview && (!s.keyboardSounds || !s.keyboardVolume)) return;
  const t = audio.currentTime;
  if (t - lastKey < 0.025) return;
  lastKey = t;
  const destination = preview ? audio.destination : keysBus;
  const strength = preview ? s.keyboardVolume / 100 : 1;
  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(0.0001, t);
  envelope.gain.exponentialRampToValueAtTime(Math.max(0.0001, strength * 0.14), t + 0.002);
  envelope.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
  envelope.connect(destination);

  const noise = audio.createBufferSource();
  noise.buffer = clickNoise;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = (kind === "delete" ? 1250 : kind === "enter" ? 850 : 1850) + Math.random() * 250;
  filter.Q.value = 0.75;
  noise.connect(filter);
  filter.connect(envelope);
  const thock = audio.createOscillator();
  thock.type = "sine";
  thock.frequency.setValueAtTime(kind === "enter" ? 180 : 235 + Math.random() * 65, t);
  thock.frequency.exponentialRampToValueAtTime(90, t + 0.045);
  const body = audio.createGain();
  body.gain.value = 0.25;
  thock.connect(body);
  body.connect(envelope);
  noise.start(t);
  thock.start(t);
  thock.stop(t + 0.08);
  thock.onended = () => envelope.disconnect();
}

function editable(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) {
    return !target.disabled && !target.readOnly &&
      ["text", "search", "url", "tel", "email", "number"].includes(target.type);
  }
  if (target instanceof HTMLTextAreaElement) return !target.disabled && !target.readOnly;
  return target.isContentEditable;
}

export function initSystemSounds() {
  if (installed) return;
  installed = true;
  const unlock = (event: Event) => {
    if (!event.isTrusted || document.hidden) return;
    const s = useOS.getState().settings;
    if (s.ambientSounds || s.keyboardSounds) {
      openAudio();
      syncSounds();
    }
  };
  // Capture input changes, including on-screen keyboards; never read text or passwords.
  document.addEventListener("input", (event) => {
    if (!event.isTrusted || !editable(event.target) || !(event instanceof InputEvent)) return;
    if (!/^(insert|delete)/.test(event.inputType) || /Paste|Drop|Replacement/.test(event.inputType)) return;
    playKey(event.inputType.startsWith("delete") ? "delete" :
      /LineBreak|Paragraph/.test(event.inputType) ? "enter" : "normal");
  }, true);
  // Use trusted gestures to satisfy browser audio-autoplay restrictions.
  window.addEventListener("click", unlock);
  window.addEventListener("keydown", unlock);
  window.addEventListener("pointerup", unlock);
  document.addEventListener("visibilitychange", syncSounds);
  useOS.subscribe((next, prev) => {
    const a = next.settings, b = prev.settings;
    if (a.ambientSounds !== b.ambientSounds || a.ambientVolume !== b.ambientVolume ||
        a.keyboardSounds !== b.keyboardSounds || a.keyboardVolume !== b.keyboardVolume) syncSounds();
  });
}

export async function previewKeyboard() {
  const audio = openAudio();
  if (!audio) return;
  try {
    if (audio.state !== "running") await audio.resume();
    playKey("normal", true);
  } catch { /* Browser denied audio access. */ }
}
