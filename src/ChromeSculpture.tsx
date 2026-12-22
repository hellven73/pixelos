import { useEffect, useRef } from "react";

// An original twisted, flattened torus knot, shaded against a synthetic
// photographic studio environment. No models, textures, or video downloads.
type V3 = [number, number, number];
const TAU = Math.PI * 2;
const unit = (v: V3): V3 => {
  const l = Math.hypot(...v);
  return v.map((x) => x / (l || 1)) as V3;
};
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const centre = (t: number): V3 => {
  const r = 1.3 + 0.5 * Math.cos(3 * t);
  return [r * Math.cos(2 * t), r * Math.sin(2 * t), 0.58 * Math.sin(3 * t)];
};
function mesh() {
  const rows = 192,
    sides = 24;
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const t = (i / rows) * TAU;
    const c = centre(t),
      prev = centre(t - 0.001),
      next = centre(t + 0.001);
    const tangent = unit(next.map((v, k) => v - prev[k]) as V3);
    const a = unit(cross(tangent, [0, 0, 1]));
    const b = cross(tangent, a);
    const twist = 2 * t + 0.32 * Math.sin(3 * t);
    const u = a.map(
      (v, k) => v * Math.cos(twist) + b[k] * Math.sin(twist),
    ) as V3;
    const v = a.map(
      (n, k) => -n * Math.sin(twist) + b[k] * Math.cos(twist),
    ) as V3;
    const wide = 0.34 + 0.075 * Math.sin(3 * t + 0.5),
      thin = 0.125;
    for (let j = 0; j <= sides; j++) {
      const f = (j / sides) * TAU,
        x = Math.cos(f),
        y = Math.sin(f);
      const normal = unit(
        u.map((n, k) => (n * x) / wide + (v[k] * y) / thin) as V3,
      );
      vertices.push(
        ...c.map((n, k) => n + u[k] * x * wide + v[k] * y * thin),
        ...normal,
      );
      if (i < rows && j < sides) {
        const n = i * (sides + 1) + j;
        indices.push(
          n,
          n + sides + 1,
          n + 1,
          n + 1,
          n + sides + 1,
          n + sides + 2,
        );
      }
    }
  }
  return {
    vertices: new Float32Array(vertices),
    indices: new Uint16Array(indices),
  };
}
const geometry = mesh();
const vertexSource = `
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform float uTime;
uniform float uAspect;
varying vec3 vNormal;
varying vec3 vPosition;
mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rz(float a){float s=sin(a),c=cos(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
void main(){
  mat3 rotation=rz(-.37+uTime*.17)*rx(.55+sin(uTime*.56)*.31)*ry(uTime*.46-.65);
  vPosition=rotation*aPosition;
  vNormal=rotation*aNormal;
  float scale=2.28+0.24*sin(uTime*.72);
  // Preserve the complete sculpture on a portrait display.
  scale*=min(uAspect,1.);
  float w=5.7-vPosition.z;
  gl_Position=vec4(vPosition.x*scale/uAspect,vPosition.y*scale,w*1.01005-.201005,w);
}`;
const fragmentSource = `
precision mediump float;
varying vec3 vNormal;
varying vec3 vPosition;
float stripe(float x,float c,float width){return 1.-smoothstep(width*.55,width,abs(x-c));}
void main(){
  vec3 n=normalize(vNormal), eye=normalize(vec3(0.,0.,5.7)-vPosition);
  vec3 r=reflect(-eye,n);
  // Rectangular light banks reflect across the curved metallic surface.
  float softbox=stripe(r.y,.51,.27)*smoothstep(-.65,-.25,r.x)*(1.-smoothstep(.78,1.,r.x));
  float strip=stripe(r.x,-.60,.16)*smoothstep(-.85,-.28,r.y);
  float fill=stripe(r.y,-.62,.18)*smoothstep(-.8,-.38,r.x);
  float rim=stripe(r.z,-.33,.16)*smoothstep(.02,.42,r.x);
  float edge=pow(1.-max(dot(n,eye),0.),2.1);
  float shadow=.11+.13*max(dot(n,normalize(vec3(.2,.9,.6))),0.);
  float sheen=shadow+softbox*.84+strip*.95+fill*.38+rim*.55+edge*.22;
  // A slight cool/warm split in the reflections, not a coloured glow.
  vec3 colour=vec3(sheen)*vec3(.96,1.,1.035);
  colour+=vec3(.06,.01,-.018)*rim+vec3(-.018,.012,.045)*strip;
  colour=pow(max(colour,vec3(0.)),vec3(.87));
  gl_FragColor=vec4(clamp(colour,0.,1.),1.);
}`;
function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export default function ChromeSculpture({
  still = false,
}: {
  still?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    if (!gl) {
      canvas.dataset.fallback = "true";
      return;
    }
    const vs = compile(gl, gl.VERTEX_SHADER, vertexSource),
      fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      canvas.dataset.fallback = "true";
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      canvas.dataset.fallback = "true";
      return;
    }
    gl.useProgram(prog);
    const vb = gl.createBuffer(),
      ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, geometry.vertices, gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, "aPosition"),
      n = gl.getAttribLocation(prog, "aNormal");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(n);
    gl.vertexAttribPointer(n, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    const time = gl.getUniformLocation(prog, "uTime"),
      aspect = gl.getUniformLocation(prog, "uAspect");
    const start = performance.now();
    let id = 0;
    let last = 0;
    function draw(now: number) {
      if (!canvas || !gl) return;
      // Limit mobile pixel cost without sacrificing the silhouette or mesh detail.
      const rect = { width: canvas.clientWidth, height: canvas.clientHeight };
      const dpr = Math.min(
        devicePixelRatio || 1,
        1.5,
        960 / Math.max(rect.width, rect.height, 1),
      );
      const w = Math.max(1, Math.round(rect.width * dpr)),
        h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(time, still ? 2.4 : Math.min((now - start) / 1000, 12));
      gl.uniform1f(aspect, w / h);
      gl.drawElements(
        gl.TRIANGLES,
        geometry.indices.length,
        gl.UNSIGNED_SHORT,
        0,
      );
    }
    function frame(now: number) {
      if (now - last >= 32) {
        draw(now);
        last = now;
      }
      id = requestAnimationFrame(frame);
    }
    draw(start);
    if (!still) id = requestAnimationFrame(frame);
    const resize = () => draw(performance.now());
    window.addEventListener("resize", resize);
    const lost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(id);
      canvas.dataset.fallback = "true";
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("webglcontextlost", lost);
      gl.deleteBuffer(vb);
      gl.deleteBuffer(ib);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [still]);
  return (
    <div className="px-sculpture" aria-hidden="true">
      <canvas ref={ref} />
      <div className="px-sculpture-fallback">
        <img src="./chrome-sculpture.webp" alt="" />
      </div>
    </div>
  );
}
