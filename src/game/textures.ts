import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const el = document.createElement("canvas");
  el.width = size;
  el.height = size;
  const ctx = el.getContext("2d")!;
  return [el, ctx];
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function makeStoneTexture(): THREE.CanvasTexture {
  const existing = cache.get("stone");
  if (existing) return existing as THREE.CanvasTexture;

  const [el, ctx] = canvas(1024);
  const rand = rng(19);

  ctx.fillStyle = "#6f614d";
  ctx.fillRect(0, 0, 1024, 1024);

  const palette = ["#a6906c", "#967f60", "#ad9877", "#8a765c", "#a08b6b", "#95805f", "#b5a07d"];

  const rowH = 88;
  for (let row = -1; row < 13; row++) {
    const y = row * rowH + (row % 2) * 6;
    let x = row % 2 === 0 ? -60 : -20;
    while (x < 1040) {
      const w = 95 + rand() * 120;
      const inset = 4;
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(x + inset, y + inset, w - inset * 2, rowH - inset * 2);

      // Beveled highlight & shade
      ctx.strokeStyle = "rgba(255,244,215,0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + inset, y + rowH - inset);
      ctx.lineTo(x + inset, y + inset);
      ctx.lineTo(x + w - inset, y + inset);
      ctx.stroke();
      ctx.strokeStyle = "rgba(38,30,20,0.35)";
      ctx.beginPath();
      ctx.moveTo(x + w - inset, y + inset);
      ctx.lineTo(x + w - inset, y + rowH - inset);
      ctx.lineTo(x + inset, y + rowH - inset);
      ctx.stroke();

      // Mottling on each tile
      for (let i = 0; i < 42; i++) {
        const mx = x + 12 + rand() * (w - 24);
        const my = y + 12 + rand() * (rowH - 24);
        const r = 1 + rand() * 8;
        ctx.fillStyle = rand() > 0.5 ? "rgba(55,44,32,0.10)" : "rgba(255,245,220,0.09)";
        ctx.beginPath();
        ctx.ellipse(mx, my, r, r * 0.7, rand() * 3.14, 0, 6.3);
        ctx.fill();
      }

      // Occasional moss
      if (rand() > 0.72) {
        ctx.fillStyle = "rgba(83,102,56,0.22)";
        for (let i = 0; i < 12; i++) {
          ctx.beginPath();
          ctx.ellipse(x + 16 + rand() * (w - 32), y + rowH - 16 - rand() * 20, 4 + rand() * 16, 2 + rand() * 8, 0, 0, 6.3);
          ctx.fill();
        }
      }

      // Cracks
      if (rand() > 0.78) {
        ctx.strokeStyle = "rgba(40,33,24,0.45)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        let cx = x + w * 0.4;
        let cy = y + rowH * 0.3;
        ctx.moveTo(cx, cy);
        for (let seg = 0; seg < 6; seg++) {
          cx += (rand() - 0.5) * 36;
          cy += 8 + rand() * 12;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
      x += w;
    }
  }

  // Vignette / dirt
  const grad = ctx.createRadialGradient(512, 512, 220, 512, 512, 760);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(28,22,14,0.34)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  const tex = new THREE.CanvasTexture(el);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6.4, 5.1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.set("stone", tex);
  return tex;
}

export function makeRadialTexture(inner = "#ffffff", outer = "rgba(255,255,255,0)"): THREE.CanvasTexture {
  const key = `radial-${inner}-${outer}`;
  const existing = cache.get(key);
  if (existing) return existing as THREE.CanvasTexture;
  const [el, ctx] = canvas(128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(el);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function makeSparkTexture(color = "#9ff8ff"): THREE.CanvasTexture {
  const key = `spark-${color}`;
  const existing = cache.get(key);
  if (existing) return existing as THREE.CanvasTexture;
  const [el, ctx] = canvas(128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.18, "#ffffff");
  g.addColorStop(0.38, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate((i * Math.PI) / 4);
    ctx.beginPath();
    ctx.moveTo(-56, 0);
    ctx.lineTo(56, 0);
    ctx.stroke();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(el);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function makeCloudTexture(): THREE.CanvasTexture {
  const existing = cache.get("cloud");
  if (existing) return existing as THREE.CanvasTexture;
  const [el, ctx] = canvas(256);
  const rand = rng(7);
  for (let i = 0; i < 22; i++) {
    const x = 40 + rand() * 176;
    const y = 90 + rand() * 80;
    const r = 22 + rand() * 48;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,252,245,0.42)");
    g.addColorStop(0.6, "rgba(255,248,236,0.2)");
    g.addColorStop(1, "rgba(255,248,236,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.3);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(el);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set("cloud", tex);
  return tex;
}

export function makeSoftShadowTexture(): THREE.CanvasTexture {
  const existing = cache.get("softshadow");
  if (existing) return existing as THREE.CanvasTexture;
  const [el, ctx] = canvas(128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 62);
  g.addColorStop(0, "rgba(0,0,0,0.62)");
  g.addColorStop(0.55, "rgba(0,0,0,0.28)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(el);
  cache.set("softshadow", tex);
  return tex;
}

export function makeKanjiTexture(char: string, color = "#182c58", ring = "#f3efe4"): THREE.CanvasTexture {
  const key = `emblem-${char}-${color}`;
  const existing = cache.get(key);
  if (existing) return existing as THREE.CanvasTexture;
  const [el, ctx] = canvas(256);
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, 6.3);
  ctx.fillStyle = ring;
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = color;
  ctx.stroke();

  // Vector clan marks — no dependency on a Japanese system font.
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (char === "悟") {
    ctx.beginPath();
    ctx.moveTo(74, 168);
    ctx.lineTo(74, 120);
    ctx.lineTo(128, 84);
    ctx.lineTo(182, 120);
    ctx.lineTo(182, 168);
    ctx.moveTo(98, 168);
    ctx.lineTo(98, 128);
    ctx.moveTo(158, 168);
    ctx.lineTo(158, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 140, 13, 0, 6.3);
    ctx.fill();
  } else if (char === "麦") {
    ctx.beginPath();
    ctx.arc(128, 128, 44, 0, 6.3);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(128, 128, 14, 0, 6.3);
    ctx.fill();
  } else if (char === "忍") {
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.16) {
      const r = 8 + a * 6;
      const x = 128 + Math.cos(a) * r;
      const y = 128 + Math.sin(a) * r;
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else {
    // crescent / blade mark
    ctx.beginPath();
    ctx.arc(128, 128, 62, -0.5, Math.PI + 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(96, 84);
    ctx.lineTo(168, 182);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 128, 11, 0, 6.3);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(el);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function makeNumberTexture(text: string, color = "#ffffff", stroke = "#071016"): THREE.CanvasTexture {
  const [el, ctx] = canvas(256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.font = "italic 900 128px 'Barlow Condensed', Impact, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 18;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, 128, 138);
  const g = ctx.createLinearGradient(0, 60, 0, 200);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.fillText(text, 128, 138);
  const tex = new THREE.CanvasTexture(el);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeSky(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(320, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color("#3a7cb5") },
      midColor: { value: new THREE.Color("#b4d2dc") },
      horizonColor: { value: new THREE.Color("#f3d9ac") },
      sunColor: { value: new THREE.Color("#ffe2ad") },
      sunDir: { value: new THREE.Vector3(-0.55, 0.24, -0.8).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      void main() {
        float h = clamp(vDir.y * 1.2, -0.2, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.25, 0.85, h));
        float sun = pow(max(dot(normalize(vDir), sunDir), 0.0), 24.0);
        float halo = pow(max(dot(normalize(vDir), sunDir), 0.0), 4.0);
        col += sunColor * (sun * 0.9 + halo * 0.18);
        float banding = smoothstep(-0.02, 0.06, h);
        col = mix(horizonColor * 1.04, col, banding);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "sky";
  return mesh;
}
