import { useEffect, useRef, useState } from "react";
import { Camera, Copy, Languages, ScanLine, Sparkles, Upload, X } from "lucide-react";
import { useOS } from "../core/store";
import "./pixelLens.css";

type Detection = { rawValue?: string; format?: string };
type Detector = { detect(source: CanvasImageSource): Promise<Detection[]> };
type DetectorWindow = Window & {
  TextDetector?: new () => Detector;
  BarcodeDetector?: new (options?: { formats?: string[] }) => Detector;
};

export default function PixelLens() {
  const [image, setImage] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [status, setStatus] = useState("Drop an image here or choose one to scan.");
  const [target, setTarget] = useState("en");
  const [translating, setTranslating] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const s = useOS();

  useEffect(() => () => stream.current?.getTracks().forEach((track) => track.stop()), []);

  async function scan(source: CanvasImageSource) {
    const w = window as DetectorWindow;
    setStatus("Scanning image…");
    const found: string[] = [];
    if (w.TextDetector) {
      try {
        const boxes = await new w.TextDetector().detect(source);
        found.push(...boxes.map((box) => box.rawValue).filter(Boolean) as string[]);
      } catch {}
    }
    if (w.BarcodeDetector) {
      try {
        const codes = await new w.BarcodeDetector().detect(source);
        found.push(...codes.map((box) => box.rawValue).filter(Boolean) as string[]);
      } catch {}
    }
    if (found.length) {
      const unique = [...new Set(found)];
      setText(unique.join("\n"));
      setResult(unique.some((v) => /^https?:\/\//i.test(v)) ? "Link detected" : "Text detected");
      setStatus("Scan complete.");
    } else {
      setStatus(w.TextDetector ? "No readable text or code found." : "Your browser does not expose local OCR yet. Try a clearer image or use PixelAI to analyse it.");
    }
  }

  function loadFile(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    setImage((old) => { if (old) URL.revokeObjectURL(old); return url; });
    const img = new Image();
    img.onload = () => void scan(img);
    img.src = url;
  }

  async function openCamera() {
    try {
      stream.current?.getTracks().forEach((track) => track.stop());
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (video.current) {
        video.current.srcObject = stream.current;
        await video.current.play();
        setStatus("Camera ready. Press Scan camera.");
      }
    } catch {
      setStatus("Camera permission was unavailable.");
    }
  }

  async function scanCamera() {
    const node = video.current;
    if (!node || !node.videoWidth) return setStatus("Start the camera first.");
    await scan(node);
  }

  async function translate() {
    if (!text.trim()) return;
    setTranslating(true);
    try {
      const params = new URLSearchParams({ client: "gtx", sl: "auto", tl: target, dt: "t", q: text.slice(0, 4000) });
      const response = await fetch("https://translate.googleapis.com/translate_a/single?" + params);
      const data = await response.json() as unknown[];
      const translated = Array.isArray(data[0]) ? (data[0] as unknown[]).map((part) => Array.isArray(part) ? String(part[0] || "") : "").join("") : "";
      setResult(translated || "Translation unavailable.");
    } catch {
      setResult("Translation unavailable right now.");
    } finally { setTranslating(false); }
  }

  function copy() {
    void navigator.clipboard?.writeText(result || text);
    s.notify("Copied from Pixel Lens", "The detected text is on your clipboard.", undefined, "Pixel Lens");
  }

  return <div className="lens-app">
    <header className="lens-header"><div><span className="eyebrow">PIXELOS CAMERA INTELLIGENCE</span><h1>Pixel Lens</h1><p>Scan text, codes and images in one focused workspace.</p></div><ScanLine size={42}/></header>
    <div className="lens-actions">
      <button onClick={() => input.current?.click()}><Upload size={17}/> Choose image</button>
      <button onClick={() => void openCamera()}><Camera size={17}/> Camera</button>
      <button onClick={() => void scanCamera()}><ScanLine size={17}/> Scan camera</button>
      <input ref={input} hidden type="file" accept="image/*" onChange={(e) => loadFile(e.target.files?.[0])}/>
    </div>
    <main className="lens-grid">
      <section className="lens-preview">
        {image ? <img src={image} alt="Selected image"/> : <div className="lens-empty"><ScanLine size={38}/><strong>Drop an image to scan</strong><span>Text extraction and QR/barcode detection run locally when supported.</span></div>}
        <video ref={video} className={stream.current ? "lens-camera active" : "lens-camera"} muted playsInline aria-label="Pixel Lens camera"/>
      </section>
      <section className="lens-results">
        <div className="lens-status">{status}</div>
        <label>Extracted text<textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Detected text appears here…"/></label>
        <div className="lens-result-actions"><button onClick={copy}><Copy size={16}/> Copy</button><button onClick={() => s.open("ai")}><Sparkles size={16}/> Analyse with PixelAI</button></div>
        <div className="lens-translate"><Languages size={18}/><select aria-label="Translation language" value={target} onChange={(e) => setTarget(e.target.value)}><option value="en">English</option><option value="zh-CN">中文</option><option value="ja">日本語</option><option value="ko">한국어</option><option value="fr">Français</option><option value="es">Español</option></select><button onClick={() => void translate()} disabled={translating}>{translating ? "Translating…" : "Translate"}</button></div>
        {result && <article className="lens-result"><button aria-label="Clear result" onClick={() => setResult("")}><X size={14}/></button><strong>Lens result</strong><p>{result}</p></article>}
      </section>
    </main>
  </div>;
}
