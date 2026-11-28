// @ts-nocheck
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, {
  forwardRef,
  useRef,
  useState,
  useEffect,
  useMemo,
  useImperativeHandle,
  useSyncExternalStore,
} from "react";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as THREE from "three";
import { cn } from "@/lib/utils";

// Mapping minified names to THREE primitives
const s = {
  nWS: THREE.WebGLRenderTarget,
  ix0: THREE.HalfFloatType,
  GWd: THREE.RGBAFormat,
  k6q: THREE.LinearFilter,
  I9Y: THREE.Vector2,
  Q1f: THREE.Color,
  BKk: THREE.ShaderMaterial,
  Z58: THREE.Scene,
  qUd: THREE.OrthographicCamera,
  bdM: THREE.PlaneGeometry,
  LoY: THREE.BufferGeometry,
  IUQ: THREE.Vector4,
  eaF: THREE.Mesh,
  ONl: THREE.Points,
  qtW: THREE.Float32BufferAttribute,
  THS: THREE.BufferAttribute,
  GOR: THREE.CanvasTexture,
  hxR: THREE.NearestFilter,
  $_I: THREE.LinearMipmapLinearFilter,
  jf0: (THREE as any).SRGBColorSpace ?? "srgb",
};
const u = {
  WebGLRenderer: THREE.WebGLRenderer,
};
const d = { cn };
const n = {
  forwardRef,
  useRef,
  useState,
  useEffect,
  useMemo,
  useImperativeHandle,
  useSyncExternalStore,
};
const r = {
  jsx: _jsx,
  jsxs: _jsxs,
};

let p = ["Imagine", "Create", "Inspire"], c = ["left", "right", "center", "top", "scatter"], f = (e, t, a) => Math.min(a, Math.max(t, e)), m = e => { let t = window.matchMedia("(prefers-reduced-motion: reduce)"); return t.addEventListener("change", e), () => t.removeEventListener("change", e) }, v = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, h = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0, 0, 0, 0)", whiteSpace: "nowrap", border: 0 }, g = { display: "grid" }, x = `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`, w = `
precision highp float;

uniform sampler2D uPrevious;
uniform vec2 uResolution;
uniform vec2 uCanvas;
uniform float uFollow;
uniform float uDrain;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform float uRadius;
uniform float uAmount;
uniform vec2 uWind;

float segmentDistance(vec2 p, vec2 a, vec2 b) {
  vec2 e = b - a;
  float t = clamp(dot(p - a, e) / max(dot(e, e), 1e-4), 0.0, 1.0);
  return length(p - a - e * t);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 p = (uv - 0.5) * uCanvas;
  vec4 previous = texture2D(uPrevious, uv);
  float d = segmentDistance(p, uFrom, uTo) / uRadius;
  float paint = exp(-d * d * 2.0) * uAmount;
  float target = max(previous.a - uDrain, paint);
  float strength = previous.r + (target - previous.r) * uFollow;
  vec2 wind = mix(previous.gb, uWind, clamp(paint * 3.0, 0.0, 1.0));
  gl_FragColor = vec4(max(strength, 0.0), wind, max(target, 0.0));
}
`, b = `
uniform vec2 uCanvas;
uniform vec4 uBounds;
uniform vec2 uOrigin;
uniform float uSweep;
uniform float uStagger;
uniform float uPhase;
uniform float uMode;
uniform float uGrain;
uniform float uDpr;
uniform float uEm;
uniform float uBreath;
uniform sampler2D uField;

const float TRAVEL = 0.75;

float hash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float orderAt(vec2 p) {
  vec2 size = max(uBounds.zw - uBounds.xy, vec2(1.0));
  vec2 q = clamp((p - uBounds.xy) / size, 0.0, 1.0);
  float o;
  if (uSweep < 0.5) {
    o = q.x;
  } else if (uSweep < 1.5) {
    o = 1.0 - q.x;
  } else if (uSweep < 2.5) {
    o = abs(q.x - 0.5) * 2.0;
  } else if (uSweep < 3.5) {
    o = 1.0 - q.y;
  } else if (uSweep < 4.5) {
    o = noise(p / (uEm * 0.5) + 3.7);
  } else {
    o = clamp(length(p - uOrigin) / max(length(size), 1.0) * 1.5, 0.0, 1.0);
  }
  return clamp(mix(o, noise(p / (uEm * 0.35) + 11.0), 0.2), 0.0, 1.0);
}

float frontAt(vec2 p) {
  if (abs(uMode - 1.0) < 0.5) return 0.0;
  float t = clamp(uPhase * (1.0 + uStagger) - orderAt(p) * uStagger, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  return uMode < 0.5 ? 1.0 - t : t;
}

float releaseAt(vec2 p) {
  float g = noise(p / uGrain) * 0.6 + hash12(floor(p * uDpr) + 0.5) * 0.4;
  return 0.02 + 0.98 * clamp((g - 0.5) * 1.4 + 0.5, 0.0, 1.0);
}

vec4 fieldAt(vec2 p) {
  return texture2D(uField, p / uCanvas + 0.5);
}

float blowAt(float strength) {
  return clamp(strength * uBreath - 0.03, 0.0, 0.6);
}

vec3 toSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
`, y = `
varying vec2 vUv;
varying vec2 vWorld;

void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xy;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`, S = `
precision highp float;
${b}
uniform sampler2D uText;
uniform vec3 uColor;
varying vec2 vUv;
varying vec2 vWorld;

void main() {
  float ink = texture2D(uText, vUv).a;
  if (ink < 0.004) discard;
  float lift = max(frontAt(vWorld), blowAt(fieldAt(vWorld).r));
  if (lift >= releaseAt(vWorld) * (1.0 - TRAVEL)) discard;
  gl_FragColor = vec4(toSrgb(uColor), ink);
}
`, C = `
${b}
attribute vec4 aSeed;
uniform float uTime;
uniform float uSpread;
uniform float uRise;
uniform float uTurbulence;
uniform float uDiffusion;
uniform float uSize;
varying float vAlpha;
varying float vTint;

vec2 flow(vec2 p, float t) {
  p += 0.45 * sin(p.yx * vec2(1.3, 1.7) + vec2(t * 0.21, -t * 0.17));
  vec2 v = vec2(0.0);
  vec2 k = normalize(vec2(1.0, 0.6));
  v += vec2(k.y, -k.x) * cos(dot(k, p) * 1.1 + t * 0.55 + 1.3);
  k = normalize(vec2(-0.7, 1.1));
  v += vec2(k.y, -k.x) * cos(dot(k, p) * 1.9 - t * 0.47 + 4.1) * 0.55;
  k = normalize(vec2(1.3, -0.4));
  v += vec2(k.y, -k.x) * cos(dot(k, p) * 3.3 + t * 0.71 + 2.2) * 0.3;
  return v;
}

void main() {
  vec2 home = position.xy;
  vec4 field = fieldAt(home);
  float front = frontAt(home);
  float blow = blowAt(field.r);
  float s = clamp((max(front, blow) - releaseAt(home) * (1.0 - TRAVEL)) / TRAVEL, 0.0, 1.0);
  if (s <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    vTint = 0.0;
    return;
  }
  float blown = smoothstep(-0.04, 0.04, blow - front);
  float eased = uMode < 0.5 ? s * s : 1.0 - (1.0 - s) * (1.0 - s);
  eased = mix(eased, s, blown);
  float angle = aSeed.x * 6.2831853;
  vec2 jitter = vec2(cos(angle), sin(angle) * 0.7);
  vec2 drift = mix(vec2(0.0, uRise), field.gb * 2.2 + vec2(0.0, uRise * 0.3), blown);
  float reach = uSpread * eased * (0.3 + 0.7 * sqrt(aSeed.y));
  float stride = reach / 6.0;
  vec2 p = home;
  for (int i = 0; i < 6; i++) {
    vec2 f = flow(p / uEm * 0.9 + aSeed.z * 0.06, uTime);
    vec2 direction = drift + f * uTurbulence + jitter * uDiffusion * (0.2 + s);
    p += direction / max(length(direction), 0.35) * stride;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  gl_PointSize = max(uSize * uDpr * mix(1.0, 1.25, s), 1.0);
  vAlpha = (1.0 - smoothstep(mix(0.45, 0.7, blown), 1.0, s)) * (0.5 + 0.5 * aSeed.w);
  vTint = smoothstep(0.0, 0.5, s);
}
`, M = `
precision highp float;
uniform vec3 uColor;
uniform vec3 uVaporColor;
varying float vAlpha;
varying float vTint;

vec3 toSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = 1.0 - smoothstep(0.3, 0.5, d);
  vec3 color = mix(uColor, uVaporColor, vTint);
  gl_FragColor = vec4(toSrgb(color), vAlpha * soft);
}
`, k = (e, t) => "uppercase" === t ? e.toUpperCase() : "lowercase" === t ? e.toLowerCase() : "capitalize" === t ? e.replace(/(^|\s)(\S)/gu, (e, t, a) => `${t}${a.toUpperCase()}`) : e, F = (e, t) => new s.nWS(e, t, { type: s.ix0, format: s.GWd, minFilter: s.k6q, magFilter: s.k6q, depthBuffer: !1, stencilBuffer: !1, generateMipmaps: !1 }), j = (e: any) => { e.texture.dispose(), e.geometry.dispose() };

export interface VaporTypeProps {
  words?: string[];
  as?: "span" | "div" | "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  align?: "start" | "center" | "end";
  color?: string;
  vaporColor?: string;
  density?: number;
  particleSize?: number;
  spread?: number;
  rise?: number;
  turbulence?: number;
  diffusion?: number;
  grain?: number;
  sweep?: "left" | "right" | "center" | "top" | "scatter";
  stagger?: number;
  condense?: number;
  hold?: number;
  dissolve?: number;
  overlap?: number;
  loop?: boolean;
  startOnView?: boolean;
  interactive?: boolean;
  breath?: number;
  breathRadius?: number;
  recovery?: number;
  clickAdvance?: boolean;
  pauseOnHover?: boolean;
  area?: "parent" | "target";
  paused?: boolean;
  dpr?: number;
  onWordChange?: (index: number) => void;
  className?: string;
  style?: React.CSSProperties;
}

export interface VaporTypeHandle {
  next: () => void;
  sync: () => void;
}

export const VaporType: React.ForwardRefExoticComponent<VaporTypeProps & React.RefAttributes<VaporTypeHandle>> = (0, n.forwardRef)(function ({ words: e = p, as: t = "span", align: a = "center", color: o = "currentColor", vaporColor: i = "#B19EEF", density: l = 1, particleSize: b = 1.2, spread: A = 1.2, rise: T = 1, turbulence: E = .8, diffusion: R = .35, grain: z = 1, sweep: B = "left", stagger: D = .8, condense: P = 1.8, hold: W = 2.4, dissolve: I = 2, overlap: q = .6, loop: L = !0, startOnView: O = !0, interactive: H = !0, breath: U = 1, breathRadius: V = .8, recovery: Y = 1.2, clickAdvance: $ = !0, pauseOnHover: _ = !0, area: N = "parent", paused: X = !1, dpr: G = 2, onWordChange: K, className: Q, style: Z }, J) { let ee = (0, n.useRef)(null), et = (0, n.useRef)(null), ea = (0, n.useRef)(null), er = (0, n.useSyncExternalStore)(m, v, () => !1), [en, eo] = (0, n.useState)(!1), ei = er || en, el = (0, n.useMemo)(() => { let t = e.map(e => e.trim()).filter(Boolean); return t.length ? t : p }, [e]), es = { words: el, align: a, color: o, vaporColor: i, density: l, particleSize: b, spread: A, rise: T, turbulence: E, diffusion: R, grain: z, sweep: B, stagger: D, condense: P, hold: W, dissolve: I, overlap: q, loop: L, startOnView: O, interactive: H, breath: U, breathRadius: V, recovery: Y, clickAdvance: $, pauseOnHover: _, area: N, paused: X, dpr: G, onWordChange: K }, eu = (0, n.useRef)(es); (0, n.useEffect)(() => { eu.current = es, ea.current?.sync() }), (0, n.useEffect)(() => { if (ei) return; let e = ee.current, t = et.current; if (!e || !t) return; let a = ((e, t, a) => { let r, n = e.ownerDocument, o = n.createElement("canvas"); o.style.cssText = "position:absolute;left:0;top:0;display:block;pointer-events:none"; try { r = new u.WebGLRenderer({ canvas: o, alpha: !0, antialias: !1, premultipliedAlpha: !0, powerPreference: "high-performance" }) } catch { return null } t.appendChild(o), r.setPixelRatio(1), r.setClearColor(0, 0); let i = { uCanvas: { value: new s.I9Y(1, 1) }, uStagger: { value: 1 }, uGrain: { value: 2 }, uDpr: { value: 1 }, uEm: { value: 16 }, uBreath: { value: 1 }, uField: { value: null }, uColor: { value: new s.Q1f(1, 1, 1) } }, l = { uTime: { value: 0 }, uSpread: { value: 40 }, uRise: { value: 1 }, uTurbulence: { value: 1 }, uDiffusion: { value: .35 }, uSize: { value: 1.2 }, uVaporColor: { value: new s.Q1f(1, 1, 1) } }, d = { uPrevious: { value: null }, uResolution: { value: new s.I9Y(1, 1) }, uCanvas: i.uCanvas, uFollow: { value: 1 }, uDrain: { value: 0 }, uFrom: { value: new s.I9Y }, uTo: { value: new s.I9Y }, uRadius: { value: 40 }, uAmount: { value: 0 }, uWind: { value: new s.I9Y } }, p = new s.BKk({ uniforms: d, vertexShader: x, fragmentShader: w, depthTest: !1, depthWrite: !1 }), m = new s.Z58, v = new s.qUd(-1, 1, 1, -1, -10, 10), h = new s.bdM(1, 1), g = new s.LoY, b = () => { let e = { uBounds: { value: new s.IUQ(0, 0, 1, 1) }, uOrigin: { value: new s.I9Y }, uSweep: { value: 0 }, uPhase: { value: 0 }, uMode: { value: 1 }, uText: { value: null } }, t = new s.BKk({ uniforms: { ...i, ...e }, vertexShader: y, fragmentShader: S, transparent: !0, depthTest: !1, depthWrite: !1 }), a = new s.BKk({ uniforms: { ...i, ...l, ...e }, vertexShader: C, fragmentShader: M, transparent: !0, depthTest: !1, depthWrite: !1 }), r = new s.eaF(h, t); r.frustumCulled = !1, r.visible = !1; let n = new s.ONl(g, a); return n.frustumCulled = !1, n.renderOrder = 1, n.visible = !1, m.add(r, n), { own: e, text: r, points: n, textMaterial: t, particleMaterial: a, word: -1, mode: 1, elapsed: 0, radial: !1 } }, A = [b(), b()], T = new s.Z58, E = new s.eaF(new s.bdM(2, 2), p); E.frustumCulled = !1, T.add(E); let R = n.createElement("canvas"); R.width = 1, R.height = 1; let z = R.getContext("2d", { willReadFrequently: !0 }), B = "undefined" != typeof Intl && "Segmenter" in Intl ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : null, D = [], P = 0, W = [], I = "", q = "", L = 0, O = 0, H = 1, U = 16, V = 0, Y = !1, $ = 0, _ = !1, N = !1, X = !1, G = !1, K = 0, Q = 0, Z = 0, J = 0, ee = -1 / 0, et = !1, ea = -1, er = null, en = { x: 0, y: 0, fromX: 0, fromY: 0, vx: 0, vy: 0, at: 0, fresh: !0, moved: !1, over: !1 }, eo = (e, t, a) => { if (!z) return; z.clearRect(0, 0, 1, 1), z.fillStyle = t, z.fillStyle = e, z.fillRect(0, 0, 1, 1); let [r, n, o] = z.getImageData(0, 0, 1, 1).data; a.setRGB(r / 255, n / 255, o / 255, s.er$) }, ei = () => { let t = a.current, r = "currentColor" === t.color ? getComputedStyle(e).color : t.color, n = "currentColor" === t.vaporColor ? r : t.vaporColor, o = `${r}|${n}`; return o !== q && (q = o, eo(r, "#ffffff", i.uColor.value), eo(n, r, l.uVaporColor.value), !0) }, el = (e, t) => { let a = W[t]; if (e.word = t, !a) { e.text.visible = !1, e.points.visible = !1; return } e.own.uText.value = a.texture, e.own.uBounds.value.set(...a.bounds), e.text.position.set(a.center[0], a.center[1], 0), e.text.scale.set(a.size[0], a.size[1], 1), e.text.visible = !0, e.points.geometry = a.geometry, e.points.visible = !0 }, es = e => { e.word = -1, e.text.visible = !1, e.points.visible = !1, e.points.geometry = g, e.own.uText.value = null }, eu = () => { if (X) return !1; let l = a.current, u = t.getBoundingClientRect(); if (u.width < 1 || u.height < 1) return !1; let p = getComputedStyle(e), c = Math.min(window.devicePixelRatio || 1, Math.max(l.dpr, .5)), m = Array.from(e.querySelectorAll("[data-vapor-word]")), h = [Math.round(4 * u.width), Math.round(4 * u.height), c, V, p.fontStyle, p.fontVariantCaps, p.fontWeight, p.fontSize, p.fontFamily, p.letterSpacing, p.textTransform, p.direction, l.density, l.align, m.map(e => e.textContent ?? "").join("\0")].join("|"); if (h === I) return !1; I = h, H = c, U = Number.parseFloat(p.fontSize) || 16; let g = Math.max(2, 2 * Math.ceil(u.width * H / 2)), x = Math.max(2, 2 * Math.ceil(u.height * H / 2)); L = g / H, O = x / H, r.setSize(g, x, !1), o.style.width = `${L}px`, o.style.height = `${O}px`, v.left = -L / 2, v.right = L / 2, v.top = O / 2, v.bottom = -O / 2, v.updateProjectionMatrix(), i.uCanvas.value.set(L, O), i.uDpr.value = H, i.uEm.value = U; let w = Math.max(8, Math.ceil(L / 6)), b = Math.max(8, Math.ceil(O / 6)); for (let e of (D.forEach(e => e.dispose()), D = [F(w, b), F(w, b)], d.uResolution.value.set(w, b), D)) r.setRenderTarget(e), r.clear(); r.setRenderTarget(null), P = 0, i.uField.value = D[0].texture; let y = [p.fontStyle, "small-caps" === p.fontVariantCaps ? "small-caps" : "", p.fontWeight, `${U}px`, p.fontFamily].filter(Boolean).join(" "), S = Number.parseFloat(p.letterSpacing) || 0, C = "rtl" === p.direction ? "rtl" : "ltr", M = n.createRange(); return W.forEach(j), W = [], m.forEach((e, t) => { let r = ((e, t, r, o, i, l, u, d) => { let p, c = e.firstChild; if (!c || c.nodeType !== Node.TEXT_NODE) return null; let m = c.data, v = B ? Array.from(B.segment(m), e => e.segment) : Array.from(m), h = [], g = 0; for (let e of v) { d.setStart(c, g), d.setEnd(c, g + e.length), g += e.length; let t = d.getBoundingClientRect(); if (t.width <= 0 || t.height <= 0) continue; let a = h[h.length - 1]; a && t.top < a.bottom - .5 * t.height ? (a.text += e, a.left = Math.min(a.left, t.left), a.right = Math.max(a.right, t.right), a.top = Math.min(a.top, t.top), a.bottom = Math.max(a.bottom, t.bottom)) : h.push({ top: t.top, bottom: t.bottom, left: t.left, right: t.right, text: e }) } if (!h.length) return null; let x = .3 * U, w = Math.min(...h.map(e => e.left)) - r.left - x, b = Math.min(...h.map(e => e.top)) - r.top - x, y = Math.max(...h.map(e => e.right)) - r.left + x, S = Math.max(...h.map(e => e.bottom)) - r.top + x, C = Math.floor(w * H) / H, M = Math.floor(b * H) / H, F = Math.max(1, Math.ceil((y - C) * H)), j = Math.max(1, Math.ceil((S - M) * H)), A = n.createElement("canvas"); A.width = F, A.height = j; let T = A.getContext("2d", { willReadFrequently: !0 }); if (!T) return null; for (let e of (T.setTransform(H, 0, 0, H, -C * H, -M * H), T.font = o, T.fillStyle = "#ffffff", T.textAlign = "left", T.textBaseline = "alphabetic", T.direction = u, T.letterSpacing = `${i}px`, h)) { let t = k(e.text.replace(/\s+$/u, ""), l); if (!t) continue; let a = T.measureText(t), n = a.fontBoundingBoxAscent || .8 * U, o = a.fontBoundingBoxDescent || .2 * U, i = e.top + (e.bottom - e.top) * n / (n + o); T.fillText(t, e.left - r.left, i - r.top) } let E = T.getImageData(0, 0, F, j).data, R = 1 / Math.sqrt(f(a.current.density, .1, 4)), z = (p = Math.imul(t + 1, 0x9e3779b1) >>> 0 || 1, () => (p ^= p << 13, p ^= p >>> 17, p ^= p << 5, (p >>>= 0) / 0x100000000)), D = [], P = F / H, W = j / H, I = 1 / 0, q = 1 / 0, V = -1 / 0, Y = -1 / 0; for (let e = R / 2; e < W; e += R)for (let t = R / 2; t < P; t += R) { let a = t + (z() - .5) * R, r = e + (z() - .5) * R, n = Math.min(F - 1, Math.max(0, Math.floor(a * H))); if (E[(Math.min(j - 1, Math.max(0, Math.floor(r * H))) * F + n) * 4 + 3] < 96) continue; let o = C + a - L / 2, i = O / 2 - (M + r); D.push(o, i, 0), I = Math.min(I, o), V = Math.max(V, o), q = Math.min(q, i), Y = Math.max(Y, i) } let $ = D.length / 3, _ = new Float32Array(4 * $); for (let e = 0; e < _.length; e++)_[e] = z(); let N = new s.LoY; N.setAttribute("position", new s.qtW(D, 3)), N.setAttribute("aSeed", new s.THS(_, 4)); let X = new s.GOR(A); return X.minFilter = s.k6q, X.magFilter = s.k6q, X.generateMipmaps = !1, X.colorSpace = s.jf0, { texture: X, geometry: N, center: [C + P / 2 - L / 2, O / 2 - (M + W / 2)], size: [P, W], bounds: $ ? [I, q, V, Y] : [0, 0, 1, 1] } })(e, t, u, y, S, p.textTransform, C, M); r && W.push(r) }), A.forEach((e, t) => { e.word < 0 || (e.word < W.length ? el(e, e.word) : t === $ ? el(e, 0) : es(e)) }), !0 }, ed = () => { G || X || !N || !_ || K || (Q && (window.clearTimeout(Q), Q = 0), K = requestAnimationFrame(ec)) }, ep = () => { if (_ || !Y || !N && a.current.startOnView) return; _ = !0, $ = 0, es(A[1]); let e = A[0]; el(e, 0), e.mode = +!!a.current.paused, e.elapsed = 0, e.radial = !1, a.current.onWordChange?.(0) }; function ec(e) { if (K = 0, G || X || !W.length) return; let t = a.current, n = Z ? Math.max(0, (e - Z) / 1e3) : 0; Z = e; let o = Math.min(n, .1), s = W.length, u = !t.paused, p = [Math.max(t.condense, .05), Math.max(t.hold, 0), Math.max(t.dissolve, .05)], h = p[2] * (1 - f(t.overlap, 0, 1)), g = A[$], x = t.pauseOnHover && t.interactive && en.over, w = !t.loop && g.word >= s - 1 && !et && ea < 0; if (u) { J += o; let e = A[1 - $]; if (e.word >= 0 && (e.elapsed += o, e.elapsed >= p[2] && es(e)), 1 === g.mode) { x || (g.elapsed += n); let e = null !== er && t.clickAdvance && t.interactive; (e || et || ea >= 0 || !w && g.elapsed >= p[1]) && (g.mode = 2, g.elapsed = 0, g.radial = e, er && e && g.own.uOrigin.value.set(er.x, er.y)), et = !1 } else 0 === g.mode ? (g.elapsed += o, g.elapsed >= p[0] && (g.mode = 1, g.elapsed = 0, g.radial = !1)) : g.elapsed += o; if (2 === g.mode && g.elapsed >= h) { let e = ea >= 0 ? ea % s : (g.word + 1) % s; ea = -1; let a = A[1 - $]; el(a, e), a.mode = 0, a.elapsed = 0, a.radial = !1, $ = 1 - $, g = a, t.onWordChange?.(e) } } er = null; let b = Math.max(t.recovery, .05), y = en.moved && u && t.interactive && t.breath > 0 && (() => { let e = W[A[$].word]; if (!e) return !1; let t = Math.max(a.current.breathRadius, .05) * U * 1.5, [r, n, o, i] = e.bounds; for (let e = 0; e <= 6; e++) { let a = e / 6, l = en.fromX + (en.x - en.fromX) * a, s = en.fromY + (en.y - en.fromY) * a; if (Math.max(r - l, 0, l - o) + Math.max(n - s, 0, s - i) < t) return !0 } return !1 })(), S = e - ee < (b + 1) * 1e3; if ((y || S) && 2 === D.length) { let a = Math.hypot(en.vx, en.vy), n = y ? f(a / 1600, 0, 1) : 0, l = a > 1 ? Math.min(a / 1200, 1) / a : 0; d.uPrevious.value = D[P].texture, d.uFollow.value = 1 - Math.exp(-o / .14), d.uDrain.value = o / b, d.uFrom.value.set(en.fromX, en.fromY), d.uTo.value.set(en.x, en.y), d.uRadius.value = Math.max(t.breathRadius, .05) * U, d.uAmount.value = n, d.uWind.value.set(en.vx * l, en.vy * l), r.setRenderTarget(D[1 - P]), r.render(T, v), r.setRenderTarget(null), P = 1 - P, i.uField.value = D[P].texture, y && n > .02 && (ee = e) } en.fromX = en.x, en.fromY = en.y, en.moved = !1; let C = Math.max(0, c.indexOf(t.sweep)); for (let e of A) e.own.uMode.value = e.mode, e.own.uPhase.value = 1 === e.mode ? 0 : Math.min(e.elapsed / p[e.mode], 1), e.own.uSweep.value = e.radial ? 5 : C; if (i.uStagger.value = f(t.stagger, 0, 4), i.uGrain.value = Math.max(t.grain, .05) * U * .035, i.uBreath.value = t.interactive ? f(t.breath, 0, 3) : 0, l.uTime.value = J, l.uSpread.value = Math.max(t.spread, 0) * U, l.uRise.value = f(t.rise, -3, 3), l.uTurbulence.value = f(t.turbulence, 0, 4), l.uDiffusion.value = f(t.diffusion, 0, 4), l.uSize.value = f(t.particleSize, .25, 8), r.render(m, v), u && (1 !== g.mode || A[1 - $].word >= 0 || e - ee < (b + 1) * 1e3 || et || ea >= 0)) ed(); else if (u && 1 === g.mode && !w && !x && N) { let e = Math.max(p[1] - g.elapsed, 0); Q = window.setTimeout(() => { Q = 0, ed() }, 1e3 * e + 16) } } let ef = e => { let t = o.getBoundingClientRect(); return { x: e.clientX - t.left - L / 2, y: t.top + O / 2 - e.clientY } }, em = t => { let a = e.getBoundingClientRect(); return t.clientX >= a.left && t.clientX <= a.right && t.clientY >= a.top && t.clientY <= a.bottom }, ev = e => { if ("touch" === e.pointerType) return; let t = em(e); en.over && !t && (Z = 0), en.over = t; let a = ef(e), r = e.timeStamp; if (en.fresh) { en.fresh = !1, en.x = a.x, en.y = a.y, en.fromX = a.x, en.fromY = a.y, en.vx = 0, en.vy = 0, en.at = r; return } let n = Math.max((r - en.at) / 1e3, .002), o = Math.min(1, n / .03); en.vx += ((a.x - en.x) / n - en.vx) * o, en.vy += ((a.y - en.y) / n - en.vy) * o, en.x = a.x, en.y = a.y, en.at = r, en.moved = !0, ed() }, eh = () => { en.over && (Z = 0), en.fresh = !0, en.over = !1, en.vx = 0, en.vy = 0, ed() }, eg = e => { let t = a.current; !t.clickAdvance || !t.interactive || e.button > 0 || em(e) && (er = ef(e), ed()) }, ex = [], ew = null, eb = () => { for (let [e, t, a] of ex) e.removeEventListener(t, a); ex = [] }, ey = () => { let t = a.current.area; if (t === ew) return; eb(), ew = t; let r = "window" === t ? n : "self" === t ? e : e.parentElement ?? e, o = "window" === t ? n.documentElement : r; for (let [e, t, a] of ex = [[r, "pointermove", ev], [r, "pointerdown", eg], [o, "pointerleave", eh], [r, "pointercancel", eh]]) e.addEventListener(t, a, { passive: !0 }) }, eS = () => { Y = !0, V += 1, eu(), ep(), ed() }, eC = new ResizeObserver(() => { eu() && ed() }); eC.observe(e); let eM = new MutationObserver(() => { ei() && ed() }); eM.observe(n.documentElement, { attributes: !0, attributeFilter: ["class", "style", "data-theme"] }); let ek = "undefined" == typeof IntersectionObserver ? null : new IntersectionObserver(([e]) => { (N = e.isIntersecting) ? (ep(), Z = 0, ed()) : K && (cancelAnimationFrame(K), K = 0) }, { rootMargin: "60px" }), eF = e => { e.preventDefault(), X = !0, K && cancelAnimationFrame(K), K = 0 }, ej = () => { X = !1, I = "", q = "", ei(), eu(), ed() }; o.addEventListener("webglcontextlost", eF), o.addEventListener("webglcontextrestored", ej), ei(), ey(), eu(); let eA = n.fonts; return eA ? (eA.addEventListener("loadingdone", eS), eA.ready.then(() => { G || eS() })) : Y = !0, ek ? ek.observe(e) : (N = !0, ep()), { sync: () => { ey(), ei(), eu(), ep(), ed() }, next: () => { et = !0, ed() }, replay: () => { ea = 0, ed() }, destroy: () => { for (let e of (G = !0, K && cancelAnimationFrame(K), Q && window.clearTimeout(Q), ek?.disconnect(), eC.disconnect(), eM.disconnect(), eb(), eA?.removeEventListener("loadingdone", eS), o.removeEventListener("webglcontextlost", eF), o.removeEventListener("webglcontextrestored", ej), W.forEach(j), W = [], D.forEach(e => e.dispose()), h.dispose(), g.dispose(), E.geometry.dispose(), A)) e.textMaterial.dispose(), e.particleMaterial.dispose(); p.dispose(), r.dispose(), r.getContext().isContextLost() || r.forceContextLoss(), o.remove() } } })(e, t, eu); if (!a) { let e = requestAnimationFrame(() => eo(!0)); return () => cancelAnimationFrame(e) } return ea.current = a, () => { a.destroy(), ea.current = null } }, [ei]), (0, n.useImperativeHandle)(J, () => ({ next: () => ea.current?.next(), replay: () => ea.current?.replay() }), []); let ed = Math.max(A, 0) + .35; return (0, r.jsxs)(t, { ref: ee, className: (0, d.cn)("relative inline-block", Q), style: Z, children: [(0, r.jsx)("span", { style: h, children: el.join(", ") }), (0, r.jsx)("span", { "aria-hidden": "true", style: g, children: el.map((e, t) => (0, r.jsx)("span", { "data-vapor-word": "", style: { gridArea: "1 / 1", justifySelf: a, alignSelf: "center", textAlign: a, color: ei && 0 === t ? void 0 : "transparent", visibility: ei && t > 0 ? "hidden" : void 0 }, children: e }, `${t}:${e}`)) }), ei ? null : (0, r.jsx)("span", { ref: et, "aria-hidden": "true", style: { position: "absolute", inset: `${-ed}em`, display: "block", pointerEvents: "none" } })] }) });
VaporType.displayName = "VaporType";
export default VaporType;
