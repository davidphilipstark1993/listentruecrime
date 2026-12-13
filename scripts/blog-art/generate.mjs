#!/usr/bin/env node
/**
 * Original illustrated artwork for blog posts (cover + in-article scene),
 * plus shared section art. Everything is drawn from simple SVG shapes in the
 * site palette, so there are no third-party images, posters or likenesses of
 * real people. Rendered to JPEG with the pre-installed Playwright Chromium;
 * next/image serves optimised WebP/AVIF from these at request time.
 *
 *   node scripts/blog-art/generate.mjs            # all artwork
 *   node scripts/blog-art/generate.mjs karen-read # one set (slug prefix match)
 *
 * Output: public/images/blog/<slug>/{cover,scene}.jpg and
 *         public/images/blog/shared/{documentary,podcasts}.jpg
 */
import { createRequire } from 'module'
import fs from 'fs'
import path from 'path'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const OUT = path.resolve('public/images/blog')
const C = {
  ink950: '#050507', ink900: '#0a0a0f', ink800: '#111118', ink700: '#1a1a23', ink600: '#24242f', ink500: '#2e2e3d',
  stone: '#f2f2f5', muted: '#9ca3af', subtle: '#6b7280',
  crimson: '#be123c', crimsonDeep: '#7f0d29', gold: '#d97706', goldLight: '#fbbf24',
}

// ---------- helpers ----------
function rng(seed) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}
const f = n => Math.round(n * 10) / 10

function frame(w, h, inner, { kicker, sky = [C.ink950, C.ink700], glow = { x: 0.7, y: 0.25, r: 0.6, c: C.crimson, o: 0.18 } } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
    <radialGradient id="glow" cx="${glow.x}" cy="${glow.y}" r="${glow.r}"><stop offset="0" stop-color="${glow.c}" stop-opacity="${glow.o}"/><stop offset="1" stop-color="${glow.c}" stop-opacity="0"/></radialGradient>
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.65"/></radialGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 0"/></filter>
    <filter id="blur4"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="blur12"><feGaussianBlur stdDeviation="12"/></filter>
    <filter id="blur30"><feGaussianBlur stdDeviation="30"/></filter>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/>
  <rect width="${w}" height="${h}" fill="url(#glow)"/>
  ${inner}
  <rect width="${w}" height="${h}" fill="url(#vig)"/>
  <rect width="${w}" height="${h}" filter="url(#grain)"/>
  ${kicker ? `<g font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" letter-spacing="6">
    <rect x="64" y="${h - 96}" width="44" height="3" fill="${C.crimson}"/>
    <text x="64" y="${h - 58}" font-size="26" fill="${C.stone}" fill-opacity="0.92">${kicker}</text>
    <text x="${w - 64}" y="${h - 58}" font-size="18" fill="${C.muted}" text-anchor="end" letter-spacing="4">LISTENTRUECRIME</text>
  </g>` : ''}
</svg>`
}

function stars(w, h, n, seed, maxY = 0.55) {
  const r = rng(seed); let s = ''
  for (let i = 0; i < n; i++) s += `<circle cx="${f(r() * w)}" cy="${f(r() * h * maxY)}" r="${f(0.6 + r() * 1.4)}" fill="#fff" opacity="${f(0.15 + r() * 0.55)}"/>`
  return s
}
function moon(x, y, r, c = '#e8e6df') {
  return `<circle cx="${x}" cy="${y}" r="${r * 3}" fill="${c}" opacity="0.06" filter="url(#blur30)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="0.9"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.15}" r="${r * 0.95}" fill="${C.ink900}" opacity="0.18"/>`
}
function snow(w, h, n, seed) {
  const r = rng(seed); let s = ''
  for (let i = 0; i < n; i++) { const big = r() > 0.85; s += `<circle cx="${f(r() * w)}" cy="${f(r() * h)}" r="${f(big ? 2.5 + r() * 2.5 : 0.8 + r() * 1.4)}" fill="#fff" opacity="${f(big ? 0.25 : 0.35 + r() * 0.4)}" ${big ? 'filter="url(#blur4)"' : ''}/>` }
  return s
}
function ridge(w, h, base, amp, seed, fill, opacity = 1, step = 40) {
  const r = rng(seed); let d = `M0 ${h} L0 ${base}`; let y = base
  for (let x = 0; x <= w + step; x += step) { y = Math.max(base - amp, Math.min(base + amp * 0.3, y + (r() - 0.5) * amp * 0.5)); d += ` L${x} ${f(y)}` }
  return `<path d="${d} L${w} ${h} Z" fill="${fill}" opacity="${opacity}"/>`
}
function houses(w, ground, seed, { lit = 0.35, fill = C.ink900, scale = 1 } = {}) {
  const r = rng(seed); let s = ''; let x = -20
  while (x < w) {
    const bw = (110 + r() * 120) * scale, bh = (70 + r() * 60) * scale, roof = (40 + r() * 35) * scale
    s += `<path d="M${f(x)} ${ground} V${f(ground - bh)} L${f(x + bw / 2)} ${f(ground - bh - roof)} L${f(x + bw)} ${f(ground - bh)} V${ground} Z" fill="${fill}"/>`
    const cols = Math.max(1, Math.floor(bw / (45 * scale)))
    for (let c = 0; c < cols; c++) if (r() < lit) {
      const wx = x + 18 * scale + c * (bw - 36 * scale) / Math.max(1, cols - 0.0001) * (cols > 1 ? (1 - 1 / cols) : 0), wy = ground - bh + 22 * scale
      s += `<rect x="${f(wx)}" y="${f(wy)}" width="${f(16 * scale)}" height="${f(22 * scale)}" fill="${C.goldLight}" opacity="0.75"/><rect x="${f(wx - 10)}" y="${f(wy - 10)}" width="${f(36 * scale)}" height="${f(42 * scale)}" fill="${C.gold}" opacity="0.12" filter="url(#blur12)"/>`
    }
    x += bw + (8 + r() * 40) * scale
  }
  return s
}
function towerBlock(x, y, bw, bh, rows, cols, seed, litP = 0.45, warm = true) {
  const r = rng(seed); let s = `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${C.ink800}"/>`
  const gx = bw / cols, gy = bh / rows
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const on = r() < litP; const col = on ? (warm ? '#fde68a' : '#cbd5e1') : C.ink600
    s += `<rect x="${f(x + j * gx + gx * 0.22)}" y="${f(y + i * gy + gy * 0.25)}" width="${f(gx * 0.56)}" height="${f(gy * 0.5)}" fill="${col}" opacity="${on ? 0.7 : 0.6}"/>`
  }
  return s
}
function palm(x, ground, hgt, fill = C.ink950, flip = 1) {
  const top = ground - hgt; const lean = 60 * flip
  let s = `<path d="M${x} ${ground} C ${x + lean * 0.2} ${ground - hgt * 0.4}, ${x + lean * 0.7} ${ground - hgt * 0.8}, ${x + lean} ${top}" stroke="${fill}" stroke-width="14" fill="none" stroke-linecap="round"/>`
  const fronds = [[-1, -0.2], [-0.8, 0.35], [-0.3, 0.7], [0.3, 0.75], [0.8, 0.4], [1, -0.15], [0.05, -0.6]]
  for (const [dx, dy] of fronds) {
    const ex = x + lean + dx * 150, ey = top + dy * 90 + 40
    s += `<path d="M${x + lean} ${top} Q ${x + lean + dx * 90} ${top - 50 + dy * 20}, ${f(ex)} ${f(ey)}" stroke="${fill}" stroke-width="10" fill="none" stroke-linecap="round"/>`
  }
  return s
}
function waves(w, y0, rows, seed, color = '#94a3b8') {
  const r = rng(seed); let s = ''
  for (let i = 0; i < rows; i++) {
    const y = y0 + i * (10 + i * 2.2); let d = `M0 ${f(y)}`
    for (let x = 0; x <= w; x += 60) d += ` Q ${x + 30} ${f(y - 4 - r() * 4)}, ${x + 60} ${f(y)}`
    s += `<path d="${d}" stroke="${color}" stroke-width="${f(1 + i * 0.12)}" fill="none" opacity="${f(0.08 + (i / rows) * 0.18)}"/>`
  }
  return s
}
function moonPath(x, y0, y1, w0, w1, c = '#f8fafc') {
  return `<path d="M${x - w0} ${y0} L${x + w0} ${y0} L${x + w1} ${y1} L${x - w1} ${y1} Z" fill="${c}" opacity="0.08" filter="url(#blur12)"/>`
}
function road(w, h, horizonY, { lines = true, edge = '#64748b' } = {}) {
  const cx = w / 2
  let s = `<path d="M${cx - 30} ${horizonY} L${cx + 30} ${horizonY} L${w * 0.95} ${h} L${w * 0.05} ${h} Z" fill="${C.ink800}"/>`
  s += `<path d="M${cx - 30} ${horizonY} L${w * 0.05} ${h}" stroke="${edge}" stroke-width="3" opacity="0.5"/><path d="M${cx + 30} ${horizonY} L${w * 0.95} ${h}" stroke="${edge}" stroke-width="3" opacity="0.5"/>`
  if (lines) for (let i = 0; i < 7; i++) { const t0 = Math.pow(i / 7, 1.8), t1 = Math.pow((i + 0.45) / 7, 1.8); const y0 = horizonY + (h - horizonY) * t0, y1 = horizonY + (h - horizonY) * t1; s += `<path d="M${cx} ${f(y0)} L${cx} ${f(y1)}" stroke="${C.goldLight}" stroke-width="${f(2 + t1 * 14)}" opacity="0.55"/>` }
  return s
}
function lightTrails(w, h, horizonY, seed, colors) {
  const r = rng(seed); let s = ''
  for (let i = 0; i < 10; i++) {
    const c = colors[i % colors.length]; const off = (r() - 0.5) * 120; const end = (i % 2 ? 1 : -1) * (w * (0.15 + r() * 0.35))
    s += `<path d="M${w / 2 + off * 0.2} ${horizonY + 4} Q ${w / 2 + off} ${horizonY + (h - horizonY) * 0.4}, ${w / 2 + end} ${h + 20}" stroke="${c}" stroke-width="${f(2 + r() * 5)}" fill="none" opacity="${f(0.35 + r() * 0.4)}"/>`
    s += `<path d="M${w / 2 + off * 0.2} ${horizonY + 4} Q ${w / 2 + off} ${horizonY + (h - horizonY) * 0.4}, ${w / 2 + end} ${h + 20}" stroke="${c}" stroke-width="14" fill="none" opacity="0.12" filter="url(#blur12)"/>`
  }
  return s
}
function bokeh(w, h, n, seed, colors, yMin = 0, yMax = 1) {
  const r = rng(seed); let s = ''
  for (let i = 0; i < n; i++) s += `<circle cx="${f(r() * w)}" cy="${f(h * (yMin + r() * (yMax - yMin)))}" r="${f(14 + r() * 46)}" fill="${colors[Math.floor(r() * colors.length)]}" opacity="${f(0.08 + r() * 0.22)}" filter="url(#blur4)"/>`
  return s
}
function rainStreaks(w, h, n, seed) {
  const r = rng(seed); let s = ''
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 50; s += `<path d="M${f(x)} ${f(y)} l${f(-l * 0.12)} ${f(l)}" stroke="#cbd5e1" stroke-width="${f(0.8 + r())}" opacity="${f(0.08 + r() * 0.2)}"/>` }
  return s
}
function streetLamp(x, ground, hgt, c = C.goldLight) {
  return `<path d="M${x} ${ground} V${ground - hgt} q0 -24 26 -24 h30" stroke="${C.ink950}" stroke-width="9" fill="none"/><circle cx="${x + 58}" cy="${ground - hgt - 18}" r="70" fill="${c}" opacity="0.18" filter="url(#blur30)"/><rect x="${x + 44}" y="${ground - hgt - 22}" width="30" height="9" rx="3" fill="${c}" opacity="0.95"/><path d="M${x + 44} ${ground - hgt - 13} L${x - 80} ${ground} L${x + 200} ${ground} L${x + 74} ${ground - hgt - 13} Z" fill="${c}" opacity="0.05"/>`
}

// ---------- case scenes ----------
const SETS = {
  'karen-read-case-netflix-documentary-podcasts': {
    kicker: 'THE KAREN READ CASE',
    cover: (w, h) => frame(w, h, `${stars(w, h, 40, 2, 0.4)}
      ${ridge(w, h, h * 0.58, 50, 7, C.ink800, 0.9)}
      ${houses(w, h * 0.74, 11, { lit: 0.45, fill: C.ink900 })}
      <rect y="${h * 0.74}" width="${w}" height="${h * 0.26}" fill="#cbd5e1" opacity="0.09"/>
      <path d="M0 ${h * 0.86} Q ${w * 0.4} ${h * 0.8}, ${w} ${h * 0.88} L${w} ${h} L0 ${h} Z" fill="#e2e8f0" opacity="0.07"/>
      ${streetLamp(w * 0.18, h * 0.82, 260)}
      ${snow(w, h, 420, 5)}`, { kicker: 'THE KAREN READ CASE', sky: ['#05060a', '#1b2030'], glow: { x: 0.2, y: 0.35, r: 0.5, c: C.goldLight, o: 0.1 } }),
    scene: (w, h) => {
      const r = rng(31); let shards = ''
      for (let i = 0; i < 9; i++) { const x = w * (0.38 + r() * 0.28), y = h * (0.58 + r() * 0.25), s = 14 + r() * 34, a = r() * 180; shards += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 0 L${f(s)} ${f(s * 0.3)} L${f(s * 0.6)} ${f(s * 0.9)} Z" fill="${C.crimson}" opacity="0.9"/><path d="M0 0 L${f(s)} ${f(s * 0.3)} L${f(s * 0.6)} ${f(s * 0.9)} Z" fill="#fb7185" opacity="0.25" filter="url(#blur4)"/></g>` }
      return frame(w, h, `<rect y="${h * 0.45}" width="${w}" height="${h * 0.55}" fill="#e2e8f0" opacity="0.1"/>
        <path d="M${w * 0.1} ${h} C ${w * 0.3} ${h * 0.7}, ${w * 0.55} ${h * 0.55}, ${w} ${h * 0.5}" stroke="${C.ink900}" stroke-width="46" fill="none" opacity="0.55"/>
        <path d="M${w * 0.18} ${h} C ${w * 0.38} ${h * 0.72}, ${w * 0.6} ${h * 0.6}, ${w} ${h * 0.57}" stroke="${C.ink900}" stroke-width="46" fill="none" opacity="0.45"/>
        <circle cx="${w * 0.52}" cy="${h * 0.7}" r="180" fill="${C.crimson}" opacity="0.12" filter="url(#blur30)"/>
        ${shards}${snow(w, h, 300, 9)}`, { sky: ['#070810', '#1e2433'], glow: { x: 0.5, y: 0.7, r: 0.45, c: C.crimson, o: 0.2 } })
    },
    alt: 'Illustration of a snowy suburban street at night under a single street lamp',
    sceneAlt: 'Illustration of shards of red taillight plastic scattered on snow',
  },
  'the-investigation-of-lucy-letby-netflix-documentary': {
    cover: (w, h) => frame(w, h, `${stars(w, h, 30, 3, 0.35)}
      ${towerBlock(w * 0.16, h * 0.34, w * 0.42, h * 0.46, 6, 11, 21, 0.4, false)}
      ${towerBlock(w * 0.58, h * 0.44, w * 0.26, h * 0.36, 4, 6, 22, 0.35, false)}
      <rect x="${w * 0.16}" y="${h * 0.8}" width="${w * 0.68}" height="${h * 0.2}" fill="${C.ink900}"/>
      <rect x="0" y="${h * 0.8}" width="${w}" height="${h * 0.2}" fill="${C.ink950}"/>
      ${streetLamp(w * 0.86, h * 0.8, 230, '#e2e8f0')}
      <circle cx="${w * 0.37}" cy="${h * 0.55}" r="260" fill="#93c5fd" opacity="0.05" filter="url(#blur30)"/>`, { kicker: 'THE LUCY LETBY CASE', sky: ['#04050a', '#161b29'], glow: { x: 0.4, y: 0.4, r: 0.6, c: '#60a5fa', o: 0.08 } }),
    scene: (w, h) => {
      let files = ''
      const r = rng(44)
      for (let i = 0; i < 7; i++) { const y = h * 0.78 - i * 26, x = w * 0.3 + (r() - 0.5) * 30, ww = w * 0.36; files += `<rect x="${f(x)}" y="${f(y)}" width="${f(ww)}" height="22" rx="3" fill="${i % 2 ? '#d6c9a8' : '#c4b48f'}" opacity="0.85"/><rect x="${f(x + ww * 0.08)}" y="${f(y - 6)}" width="${f(ww * 0.18)}" height="10" rx="2" fill="${i % 3 ? '#c4b48f' : C.crimson}" opacity="0.8"/>` }
      return frame(w, h, `<rect y="${h * 0.8}" width="${w}" height="${h * 0.2}" fill="${C.ink800}"/>
        <path d="M${w * 0.7} ${h * 0.8} L${w * 0.74} ${h * 0.34} L${w * 0.82} ${h * 0.3}" stroke="${C.ink500}" stroke-width="10" fill="none"/>
        <path d="M${w * 0.78} ${h * 0.27} L${w * 0.9} ${h * 0.33} L${w * 0.84} ${h * 0.41} Z" fill="${C.ink500}"/>
        <path d="M${w * 0.82} ${h * 0.38} L${w * 0.45} ${h * 0.8} L${w * 0.95} ${h * 0.8} Z" fill="${C.goldLight}" opacity="0.07"/>
        <circle cx="${w * 0.84}" cy="${h * 0.4}" r="120" fill="${C.goldLight}" opacity="0.14" filter="url(#blur30)"/>
        ${files}`, { sky: ['#06070b', '#14161f'], glow: { x: 0.75, y: 0.45, r: 0.5, c: C.goldLight, o: 0.1 } })
    },
    alt: 'Illustration of a hospital building at night with some windows lit',
    sceneAlt: 'Illustration of a stack of case files under a desk lamp',
  },
  'natalee-holloway-case-netflix-documentary-podcasts': {
    cover: (w, h) => frame(w, h, `${stars(w, h, 120, 4, 0.5)}${moon(w * 0.72, h * 0.22, 46)}
      <rect y="${h * 0.56}" width="${w}" height="${h * 0.44}" fill="#0c1424"/>
      ${moonPath(w * 0.72, h * 0.56, h * 0.95, 20, 120)}
      ${waves(w, h * 0.58, 16, 8)}
      <path d="M0 ${h * 0.86} Q ${w * 0.5} ${h * 0.78}, ${w} ${h * 0.9} L${w} ${h} L0 ${h} Z" fill="#2a2a33"/>
      ${palm(w * 0.12, h * 0.9, 380, C.ink950, 1)}${palm(w * 0.9, h * 0.92, 300, C.ink950, -1)}`, { kicker: 'THE NATALEE HOLLOWAY CASE', sky: ['#03050b', '#121a2c'], glow: { x: 0.72, y: 0.22, r: 0.4, c: '#e0e7ff', o: 0.08 } }),
    scene: (w, h) => {
      const r = rng(61); let steps = ''
      for (let i = 0; i < 12; i++) { const t = i / 12, x = w * (0.2 + t * 0.6) + (i % 2 ? 18 : -18), y = h * (0.92 - t * 0.32), s = 1 - t * 0.6; steps += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(13 * s)}" ry="${f(6 * s)}" fill="#0b0b10" opacity="${f(0.55 - t * 0.3)}"/>` }
      return frame(w, h, `${stars(w, h, 60, 12, 0.4)}<rect y="${h * 0.35}" width="${w}" height="${h * 0.25}" fill="#0c1424"/>${waves(w, h * 0.37, 10, 13)}
        <path d="M0 ${h * 0.6} Q ${w * 0.3} ${h * 0.55}, ${w * 0.6} ${h * 0.6} T ${w} ${h * 0.58} L${w} ${h} L0 ${h} Z" fill="#3a3530"/>
        <path d="M0 ${h * 0.6} Q ${w * 0.3} ${h * 0.55}, ${w * 0.6} ${h * 0.6} T ${w} ${h * 0.58}" stroke="#e2e8f0" stroke-width="3" fill="none" opacity="0.25"/>
        ${steps}`, { sky: ['#03050b', '#101828'], glow: { x: 0.5, y: 0.1, r: 0.5, c: '#c7d2fe', o: 0.08 } })
    },
    alt: 'Illustration of a moonlit Caribbean shoreline at night framed by palm trees',
    sceneAlt: 'Illustration of footprints leading along a beach at night',
  },
  'pamela-smart-case-netflix-documentary-podcasts': {
    cover: (w, h) => {
      let lines = ''; for (let y = h * 0.2; y < h * 0.72; y += 6) lines += `<rect x="${w * 0.27}" y="${f(y)}" width="${w * 0.46}" height="2" fill="#000" opacity="0.25"/>`
      return frame(w, h, `<rect x="${w * 0.22}" y="${h * 0.14}" width="${w * 0.56}" height="${h * 0.64}" rx="36" fill="#1f1f27"/>
        <rect x="${w * 0.27}" y="${h * 0.2}" width="${w * 0.46}" height="${h * 0.52}" rx="22" fill="#24324a"/>
        <rect x="${w * 0.27}" y="${h * 0.2}" width="${w * 0.46}" height="${h * 0.52}" rx="22" fill="url(#glow)"/>
        <g opacity="0.9"><rect x="${w * 0.33}" y="${h * 0.5}" width="${w * 0.34}" height="${h * 0.08}" fill="#3b2f24"/><rect x="${w * 0.44}" y="${h * 0.36}" width="${w * 0.12}" height="${h * 0.14}" fill="#4a3a2b"/><circle cx="${w * 0.5}" cy="${h * 0.32}" r="${h * 0.04}" fill="#2a2a33"/></g>
        ${lines}
        <circle cx="${w * 0.5}" cy="${h * 0.46}" r="300" fill="#93c5fd" opacity="0.06" filter="url(#blur30)"/>
        <rect x="${w * 0.3}" y="${h * 0.78}" width="${w * 0.4}" height="${h * 0.04}" fill="#15151c"/>
        <circle cx="${w * 0.7}" cy="${h * 0.24}" r="8" fill="${C.crimson}"/>`, { kicker: 'THE PAMELA SMART CASE', sky: ['#060609', '#15151f'], glow: { x: 0.5, y: 0.45, r: 0.45, c: '#60a5fa', o: 0.18 } })
    },
    scene: (w, h) => frame(w, h, `<rect y="${h * 0.7}" width="${w}" height="${h * 0.3}" fill="${C.ink800}"/>
      <g fill="#2b2b35"><rect x="${w * 0.18}" y="${h * 0.42}" width="${w * 0.22}" height="${h * 0.14}" rx="14"/><rect x="${w * 0.36}" y="${h * 0.45}" width="${w * 0.08}" height="${h * 0.08}" rx="6"/><circle cx="${w * 0.47}" cy="${h * 0.49}" r="${h * 0.06}" fill="#1a1a22" stroke="#3a3a46" stroke-width="8"/><rect x="${w * 0.27}" y="${h * 0.56}" width="14" height="${h * 0.14}"/><path d="M${w * 0.28} ${h * 0.7} L${w * 0.2} ${h * 0.9} M${w * 0.28} ${h * 0.7} L${w * 0.36} ${h * 0.9} M${w * 0.28} ${h * 0.7} L${w * 0.28} ${h * 0.92}" stroke="#2b2b35" stroke-width="10"/></g>
      <circle cx="${w * 0.22}" cy="${h * 0.46}" r="7" fill="${C.crimson}"/>
      <path d="M${w * 0.52} ${h * 0.49} L${w} ${h * 0.25} L${w} ${h * 0.75} Z" fill="#93c5fd" opacity="0.06"/>
      ${towerBlock(w * 0.62, h * 0.38, w * 0.3, h * 0.32, 3, 7, 70, 0.1)}`, { sky: ['#06060a', '#14141d'], glow: { x: 0.75, y: 0.5, r: 0.5, c: '#60a5fa', o: 0.1 } }),
    alt: 'Illustration of an old television set showing a courtroom, evoking the first televised murder trials',
    sceneAlt: 'Illustration of a 1990s news camera on a tripod pointed at a courtroom',
  },
  'elizabeth-smart-kidnapped-netflix-documentary-podcasts': {
    cover: (w, h) => frame(w, h, `${stars(w, h, 90, 6, 0.45)}
      ${ridge(w, h, h * 0.5, 160, 3, '#1c2236', 1, 60)}${ridge(w, h, h * 0.62, 110, 9, '#141826', 1, 50)}
      <rect y="${h * 0.78}" width="${w}" height="${h * 0.22}" fill="${C.ink900}"/>
      ${houses(w, h * 0.82, 17, { lit: 0.3, fill: C.ink950, scale: 0.7 })}`, { kicker: 'THE ELIZABETH SMART CASE', sky: ['#04050b', '#1a2033'], glow: { x: 0.5, y: 0.2, r: 0.6, c: '#a5b4fc', o: 0.08 } }),
    scene: (w, h) => frame(w, h, `${ridge(w, h, h * 0.55, 150, 23, '#3a2f3f', 1, 60)}${ridge(w, h, h * 0.68, 90, 24, '#241d2a', 1, 50)}
      <circle cx="${w * 0.62}" cy="${h * 0.56}" r="70" fill="${C.goldLight}" opacity="0.85"/><circle cx="${w * 0.62}" cy="${h * 0.56}" r="260" fill="${C.gold}" opacity="0.18" filter="url(#blur30)"/>
      ${ridge(w, h, h * 0.62, 120, 25, '#2d2433', 1, 60)}<rect y="${h * 0.85}" width="${w}" height="${h * 0.15}" fill="#17131b"/>`, { sky: ['#1b1630', '#7c3a3a'], glow: { x: 0.62, y: 0.6, r: 0.6, c: C.goldLight, o: 0.25 } }),
    alt: 'Illustration of mountains above a quiet neighbourhood at night',
    sceneAlt: 'Illustration of the sun rising over a mountain range',
  },
  'moriah-wilson-case-netflix-documentary-podcasts': {
    cover: (w, h) => {
      const R = h * 0.17, gy = h * 0.8 - R - 6, x1 = w * 0.5, x2 = w * 0.5 + R * 2.5
      const wheel = (cx) => { let sp = ''; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; sp += `<line x1="${cx}" y1="${gy}" x2="${f(cx + Math.cos(a) * R)}" y2="${f(gy + Math.sin(a) * R)}" stroke="#94a3b8" stroke-width="1.5" opacity="0.45"/>` } return `<circle cx="${cx}" cy="${gy}" r="${R}" fill="none" stroke="#0b0b10" stroke-width="16"/><circle cx="${cx}" cy="${gy}" r="${R - 4}" fill="none" stroke="#94a3b8" stroke-width="3" opacity="0.55"/>${sp}<circle cx="${cx}" cy="${gy}" r="9" fill="#94a3b8"/>` }
      const bb = { x: x1 + R * 1.15, y: gy }, seat = { x: x1 + R * 0.75, y: gy - R * 1.25 }, head = { x: x2 - R * 0.3, y: gy - R * 1.2 }
      const frameLines = `<path d="M${x1} ${gy} L${f(bb.x)} ${f(bb.y)} L${f(seat.x)} ${f(seat.y)} Z M${f(seat.x)} ${f(seat.y)} L${f(head.x)} ${f(head.y)} L${f(bb.x)} ${f(bb.y)} M${f(head.x)} ${f(head.y)} L${x2} ${gy}" stroke="#cbd5e1" stroke-width="9" fill="none" stroke-linejoin="round" opacity="0.85"/>`
      const extras = `<path d="M${f(seat.x - 30)} ${f(seat.y - 14)} h60" stroke="#cbd5e1" stroke-width="10" stroke-linecap="round" opacity="0.85"/><path d="M${f(head.x)} ${f(head.y)} l-6 -28 q30 -8 40 14" stroke="#cbd5e1" stroke-width="8" fill="none" stroke-linecap="round" opacity="0.85"/><circle cx="${f(bb.x)}" cy="${f(bb.y)}" r="18" fill="none" stroke="#cbd5e1" stroke-width="6" opacity="0.8"/>`
      return frame(w, h, `${towerBlock(w * 0.05, h * 0.3, w * 0.1, h * 0.5, 8, 3, 80, 0.4)}${towerBlock(w * 0.17, h * 0.42, w * 0.08, h * 0.38, 6, 2, 81, 0.5)}${towerBlock(w * 0.86, h * 0.36, w * 0.1, h * 0.44, 7, 3, 82, 0.4)}
        <rect y="${h * 0.8}" width="${w}" height="${h * 0.2}" fill="${C.ink900}"/>
        <circle cx="${w * 0.62}" cy="${gy}" r="320" fill="${C.gold}" opacity="0.14" filter="url(#blur30)"/>
        ${wheel(x1)}${wheel(x2)}${frameLines}${extras}
        <path d="M0 ${h * 0.88} L${w} ${h * 0.88}" stroke="${C.goldLight}" stroke-width="4" stroke-dasharray="40 30" opacity="0.4"/>`, { kicker: 'THE MORIAH WILSON CASE', sky: ['#120d1c', '#5a2a2e'], glow: { x: 0.2, y: 0.85, r: 0.6, c: C.gold, o: 0.25 } })
    },
    scene: (w, h) => frame(w, h, `${ridge(w, h, h * 0.7, 40, 41, '#1d1622', 1, 40)}
      ${road(w, h, h * 0.62)}
      <circle cx="${w * 0.5}" cy="${h * 0.6}" r="60" fill="${C.goldLight}" opacity="0.9"/><circle cx="${w * 0.5}" cy="${h * 0.6}" r="300" fill="${C.gold}" opacity="0.2" filter="url(#blur30)"/>
      ${ridge(w, h, h * 0.66, 30, 42, '#140f18', 1, 40)}`, { sky: ['#1d1430', '#9a4a2e'], glow: { x: 0.5, y: 0.6, r: 0.6, c: C.goldLight, o: 0.25 } }),
    alt: 'Illustration of a bicycle wheel against a city skyline at dusk',
    sceneAlt: 'Illustration of an open road leading towards a setting sun',
  },
  'taylor-parker-case-maternal-instinct-netflix-documentary-podcasts': {
    cover: (w, h) => frame(w, h, `${stars(w, h, 50, 14, 0.35)}
      ${ridge(w, h, h * 0.66, 20, 51, '#18141c', 1, 40)}
      ${road(w, h, h * 0.64, { lines: true })}
      <g><rect x="${w * 0.78}" y="${h * 0.5}" width="12" height="${h * 0.22}" fill="${C.ink950}"/><rect x="${w * 0.76}" y="${h * 0.46}" width="${w * 0.05}" height="${h * 0.06}" rx="10" fill="${C.ink950}"/></g>
      <g transform="translate(${w * 0.18} ${h * 0.3})"><rect x="40" y="70" width="8" height="${h * 0.34}" fill="${C.ink950}"/><rect x="88" y="70" width="8" height="${h * 0.34}" fill="${C.ink950}"/><ellipse cx="68" cy="50" rx="70" ry="44" fill="${C.ink950}"/></g>`, { kicker: 'THE TAYLOR PARKER CASE', sky: ['#0d0a16', '#4a2638'], glow: { x: 0.5, y: 0.66, r: 0.5, c: '#f59e0b', o: 0.2 } }),
    scene: (w, h) => frame(w, h, `<rect y="${h * 0.7}" width="${w}" height="${h * 0.3}" fill="#1a1416"/>
      ${ridge(w, h, h * 0.7, 18, 52, '#1d171c', 1, 30)}
      ${(() => { let s = ''; for (let i = 0; i < 9; i++) { const x = w * (0.05 + i * 0.11); s += `<rect x="${f(x)}" y="${h * 0.62}" width="6" height="${h * 0.12}" fill="#0b0a0d"/>` } s += `<path d="M0 ${h * 0.65} L${w} ${h * 0.65} M0 ${h * 0.69} L${w} ${h * 0.69}" stroke="#0b0a0d" stroke-width="3"/>`; return s })()}
      ${stars(w, h, 40, 53, 0.4)}`, { sky: ['#0f0b1a', '#7a3b40'], glow: { x: 0.3, y: 0.7, r: 0.6, c: C.gold, o: 0.2 } }),
    alt: 'Illustration of an empty rural Texas road at dusk with a water tower in the distance',
    sceneAlt: 'Illustration of a fenced field under a fading evening sky',
  },
  'the-crash-netflix-mackenzie-shirilla-case-podcasts': {
    cover: (w, h) => frame(w, h, `${towerBlock(w * 0.02, h * 0.38, w * 0.18, h * 0.3, 4, 5, 90, 0.25)}${towerBlock(w * 0.8, h * 0.4, w * 0.18, h * 0.28, 4, 5, 91, 0.3)}
      ${road(w, h, h * 0.62, { lines: false })}${lightTrails(w, h, h * 0.62, 93, [C.crimson, '#f87171', C.goldLight, '#fde68a'])}
      ${streetLamp(w * 0.14, h * 0.68, 220)}${streetLamp(w * 0.86 - 60, h * 0.68, 220)}`, { kicker: 'THE MACKENZIE SHIRILLA CASE', sky: ['#05050a', '#1a1622'], glow: { x: 0.5, y: 0.62, r: 0.5, c: C.crimson, o: 0.18 } }),
    scene: (w, h) => frame(w, h, `${bokeh(w, h, 40, 95, [C.crimson, '#f87171', C.goldLight, '#93c5fd'], 0.2, 0.9)}${rainStreaks(w, h, 260, 96)}
      <rect width="${w}" height="${h}" fill="#0b1020" opacity="0.25"/>`, { sky: ['#06060b', '#141722'], glow: { x: 0.5, y: 0.5, r: 0.7, c: C.crimson, o: 0.12 } }),
    alt: 'Illustration of red and amber light trails on a road at night',
    sceneAlt: 'Illustration of blurred traffic lights seen through rain at night',
  },
  'who-killed-the-bankers-widow-netflix-case-explained': {
    cover: (w, h) => frame(w, h, `${stars(w, h, 40, 15, 0.3)}
      <path d="M0 ${h} V${h * 0.18} H${w * 0.3} V${h} Z" fill="#2a1f1c"/><path d="M${w * 0.7} ${h} V${h * 0.14} H${w} V${h} Z" fill="#241a18"/>
      ${(() => { let s = ''; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const lit = (i + j) % 3 === 0; s += `<rect x="${f(w * (0.06 + j * 0.12))}" y="${f(h * (0.24 + i * 0.15))}" width="${w * 0.06}" height="${h * 0.09}" fill="${lit ? '#fde68a' : '#3b2b26'}" opacity="${lit ? 0.75 : 0.9}"/><rect x="${f(w * (0.055 + j * 0.12))}" y="${f(h * (0.335 + i * 0.15))}" width="${w * 0.07}" height="6" fill="#1a1312"/>`; s += `<rect x="${f(w * (0.76 + j * 0.12))}" y="${f(h * (0.2 + i * 0.15))}" width="${w * 0.06}" height="${h * 0.09}" fill="${(i + j) % 4 === 1 ? '#fde68a' : '#36261f'}" opacity="0.8"/>` } return s })()}
      <rect x="${w * 0.3}" y="${h * 0.86}" width="${w * 0.4}" height="${h * 0.14}" fill="#1b1716"/>
      ${streetLamp(w * 0.44, h * 0.86, 280)}
      ${palm(w * 0.6, h * 0.88, 340, '#0b0a0b', -1)}`, { kicker: 'THE MARÍA DEL CARMEN MARTÍNEZ CASE', sky: ['#07060c', '#1d1a2a'], glow: { x: 0.5, y: 0.5, r: 0.5, c: C.goldLight, o: 0.1 } }),
    scene: (w, h) => {
      const r = rng(101); let lights = '', town = '', masts = ''
      let x = 0; while (x < w) { const bw = 40 + r() * 90, bh = 30 + r() * 80; town += `<rect x="${f(x)}" y="${f(h * 0.5 - bh)}" width="${f(bw)}" height="${f(bh)}" fill="#120e16"/>`; if (r() < 0.7) { const lx = x + bw * (0.2 + r() * 0.6), ly = h * 0.5 - bh * (0.3 + r() * 0.5), c = r() > 0.5 ? C.goldLight : '#fde68a'; lights += `<rect x="${f(lx)}" y="${f(ly)}" width="8" height="10" fill="${c}" opacity="0.85"/><rect x="${f(lx - 1)}" y="${f(h * 0.53)}" width="10" height="${f(40 + r() * 140)}" fill="${c}" opacity="${f(0.1 + r() * 0.18)}" filter="url(#blur4)"/>` } x += bw + 4 }
      for (let i = 0; i < 6; i++) { const mx = w * (0.12 + i * 0.15 + (r() - 0.5) * 0.04), mh = h * (0.18 + r() * 0.12); masts += `<path d="M${f(mx - 60)} ${h * 0.68} q60 22 120 0 Z" fill="#07070b"/><line x1="${f(mx)}" y1="${h * 0.68}" x2="${f(mx)}" y2="${f(h * 0.68 - mh)}" stroke="#07070b" stroke-width="5"/><line x1="${f(mx)}" y1="${f(h * 0.68 - mh)}" x2="${f(mx + 50)}" y2="${h * 0.66}" stroke="#07070b" stroke-width="2"/>` }
      return frame(w, h, `${stars(w, h, 40, 104, 0.35)}${ridge(w, h, h * 0.36, 50, 102, '#1a1422', 1, 50)}${town}<rect y="${h * 0.5}" width="${w}" height="${h * 0.5}" fill="#0a1020"/>${lights}${waves(w, h * 0.54, 14, 103, '#fde68a')}${masts}`, { sky: ['#06060c', '#1f1b33'], glow: { x: 0.5, y: 0.5, r: 0.6, c: C.goldLight, o: 0.12 } })
    },
    alt: 'Illustration of a Mediterranean street at night with a street lamp and palm tree',
    sceneAlt: 'Illustration of harbour lights reflected in the sea at night',
  },
  'what-happened-to-todd-stermer-overkill-hulu': {
    cover: (w, h) => {
      const r = rng(211); let embers = ''
      for (let i = 0; i < 90; i++) embers += `<circle cx="${f(w * (0.48 + (r() - 0.5) * 0.3))}" cy="${f(h * (0.15 + r() * 0.45))}" r="${f(1 + r() * 3)}" fill="${r() > 0.5 ? C.goldLight : '#fb923c'}" opacity="${f(0.3 + r() * 0.6)}"/>`
      return frame(w, h, `${ridge(w, h, h * 0.62, 30, 212, C.ink800, 0.9, 60)}
        <rect y="${h * 0.72}" width="${w}" height="${h * 0.28}" fill="#16120f"/>
        <path d="M${w * 0.5} ${h} L${w * 0.47} ${h * 0.72} L${w * 0.53} ${h * 0.72} L${w * 0.62} ${h} Z" fill="#2a2017" opacity="0.8"/>
        <ellipse cx="${w * 0.5}" cy="${h * 0.45}" rx="${w * 0.2}" ry="${h * 0.3}" fill="#f97316" opacity="0.28" filter="url(#blur30)"/>
        <g fill="${C.ink950}"><rect x="${w * 0.38}" y="${h * 0.48}" width="${w * 0.24}" height="${h * 0.24}"/><path d="M${w * 0.36} ${h * 0.49} L${w * 0.5} ${h * 0.33} L${w * 0.64} ${h * 0.49} Z"/><rect x="${w * 0.56}" y="${h * 0.36}" width="${w * 0.025}" height="${h * 0.1}"/></g>
        <rect x="${w * 0.42}" y="${h * 0.54}" width="${w * 0.04}" height="${h * 0.06}" fill="#fb923c"/><rect x="${w * 0.53}" y="${h * 0.54}" width="${w * 0.04}" height="${h * 0.06}" fill="${C.goldLight}"/>
        <path d="M${w * 0.4} ${h * 0.47} q ${w * 0.03} -${h * 0.12} ${w * 0.06} -${h * 0.04} q ${w * 0.02} -${h * 0.1} ${w * 0.05} 0 q ${w * 0.03} -${h * 0.08} ${w * 0.05} 0" fill="#f97316" opacity="0.75" filter="url(#blur4)"/>
        ${embers}`, { kicker: 'THE TODD STERMER CASE', sky: ['#07060a', '#2a1610'], glow: { x: 0.5, y: 0.45, r: 0.5, c: '#f97316', o: 0.22 } })
    },
    scene: (w, h) => frame(w, h, `<rect y="${h * 0.55}" width="${w}" height="${h * 0.45}" fill="#14110d"/>
      <path d="M${w * 0.18} ${h * 0.62} L${w} ${h * 0.4} L${w} ${h * 0.9} Z" fill="#fef3c7" opacity="0.09" filter="url(#blur12)"/>
      <g fill="${C.ink950}"><rect x="${w * 0.06}" y="${h * 0.48}" width="${w * 0.16}" height="${h * 0.2}" rx="14"/><rect x="${w * 0.08}" y="${h * 0.42}" width="${w * 0.11}" height="${h * 0.09}" rx="8"/><circle cx="${w * 0.09}" cy="${h * 0.69}" r="${h * 0.05}"/><circle cx="${w * 0.19}" cy="${h * 0.69}" r="${h * 0.05}"/></g>
      <circle cx="${w * 0.215}" cy="${h * 0.6}" r="10" fill="#fef3c7"/>
      <ellipse cx="${w * 0.6}" cy="${h * 0.3}" rx="${w * 0.4}" ry="${h * 0.12}" fill="#94a3b8" opacity="0.12" filter="url(#blur30)"/>
      <ellipse cx="${w * 0.75}" cy="${h * 0.2}" rx="${w * 0.25}" ry="${h * 0.08}" fill="#cbd5e1" opacity="0.08" filter="url(#blur30)"/>`, { sky: ['#08070a', '#1c1612'], glow: { x: 0.8, y: 0.3, r: 0.5, c: '#fb923c', o: 0.12 } }),
    alt: 'Illustration of a farmhouse on fire at the end of a muddy driveway at dusk',
    sceneAlt: "Illustration of a van's headlights in a muddy farmyard with smoke drifting across",
  },
  'murder-of-jonbenet-ramsey-netflix-series-true-story': {
    cover: (w, h) => frame(w, h, `${stars(w, h, 50, 221, 0.35)}
      <rect y="${h * 0.74}" width="${w}" height="${h * 0.26}" fill="#cbd5e1" opacity="0.1"/>
      <g fill="${C.ink900}"><rect x="${w * 0.3}" y="${h * 0.4}" width="${w * 0.4}" height="${h * 0.34}"/><path d="M${w * 0.27} ${h * 0.42} L${w * 0.4} ${h * 0.2} L${w * 0.53} ${h * 0.42} Z"/><path d="M${w * 0.47} ${h * 0.42} L${w * 0.6} ${h * 0.24} L${w * 0.73} ${h * 0.42} Z"/><rect x="${w * 0.62}" y="${h * 0.22}" width="${w * 0.03}" height="${h * 0.12}"/></g>
      <g stroke="${C.ink700}" stroke-width="6" opacity="0.8"><line x1="${w * 0.34}" y1="${h * 0.42}" x2="${w * 0.34}" y2="${h * 0.74}"/><line x1="${w * 0.44}" y1="${h * 0.42}" x2="${w * 0.44}" y2="${h * 0.74}"/><line x1="${w * 0.56}" y1="${h * 0.42}" x2="${w * 0.56}" y2="${h * 0.74}"/><line x1="${w * 0.66}" y1="${h * 0.42}" x2="${w * 0.66}" y2="${h * 0.74}"/><line x1="${w * 0.3}" y1="${h * 0.56}" x2="${w * 0.7}" y2="${h * 0.56}"/></g>
      <rect x="${w * 0.47}" y="${h * 0.71}" width="${w * 0.06}" height="${h * 0.035}" fill="${C.goldLight}" opacity="0.9"/>
      <rect x="${w * 0.45}" y="${h * 0.7}" width="${w * 0.1}" height="${h * 0.08}" fill="${C.goldLight}" opacity="0.2" filter="url(#blur12)"/>
      ${snow(w, h, 380, 222)}`, { kicker: 'THE JONBENÉT RAMSEY CASE', sky: ['#05060b', '#1a1f30'], glow: { x: 0.5, y: 0.75, r: 0.35, c: C.goldLight, o: 0.12 } }),
    scene: (w, h) => {
      let steps = ''; for (let i = 0; i < 8; i++) steps += `<rect x="${f(w * 0.1 + i * w * 0.07)}" y="${f(h * 0.85 - i * h * 0.08)}" width="${f(w * 0.07)}" height="${f(h * 0.08 + i * h * 0.08)}" fill="${i % 2 ? '#2a1d14' : '#24190f'}"/>`
      let lines = ''; for (let i = 0; i < 9; i++) lines += `<line x1="${f(w * 0.41)}" y1="${f(h * 0.36 + i * 14)}" x2="${f(w * (0.55 - (i % 3) * 0.02))}" y2="${f(h * 0.36 + i * 14)}" stroke="#334155" stroke-width="3"/>`
      return frame(w, h, `${steps}<g transform="rotate(-6 ${w * 0.48} ${h * 0.45})"><rect x="${w * 0.39}" y="${h * 0.3}" width="${w * 0.18}" height="${h * 0.36}" fill="#e7e5e4" opacity="0.92"/>${lines}</g>
        ${streetLamp(w * 0.82, h * 0.95, 360)}`, { sky: ['#07060a', '#1b1510'], glow: { x: 0.8, y: 0.3, r: 0.5, c: C.goldLight, o: 0.16 } })
    },
    alt: 'Illustration of a large Tudor-style house in snow at night with one basement window lit',
    sceneAlt: 'Illustration of a handwritten note on a wooden staircase lit by a single lamp',
  },
  'who-the-hell-is-hamish-true-story-hamish-mclaren': {
    cover: (w, h) => {
      const r = rng(231); let towers = ''
      let x = w * 0.05; while (x < w * 0.95) { const bw = 50 + r() * 70, bh = h * (0.12 + r() * 0.25); towers += towerBlock(x, h * 0.55 - bh, bw, bh, Math.max(3, Math.round(bh / 26)), 3, Math.round(r() * 1000), 0.4); x += bw + 10 }
      return frame(w, h, `${stars(w, h, 30, 232, 0.3)}${towers}
        <rect y="${h * 0.55}" width="${w}" height="${h * 0.12}" fill="#2b2a24" opacity="0.6"/>
        <rect y="${h * 0.67}" width="${w}" height="${h * 0.33}" fill="#0b1324"/>
        ${waves(w, h * 0.7, 10, 233, '#93c5fd')}
        ${palm(w * 0.1, h * 0.6, 220)}${palm(w * 0.88, h * 0.6, 260, C.ink950, -1)}
        <g fill="${C.ink950}"><circle cx="${w * 0.6}" cy="${h * 0.555}" r="8"/><rect x="${w * 0.594}" y="${h * 0.562}" width="12" height="34" rx="5"/></g>`, { kicker: 'THE HAMISH MCLAREN CASE', sky: ['#0b0a14', '#3b2340'], glow: { x: 0.5, y: 0.55, r: 0.55, c: '#f472b6', o: 0.16 } })
    },
    scene: (w, h) => {
      const r = rng(241); let candles = ''; let y = h * 0.3
      for (let i = 0; i < 22; i++) { const x = w * 0.2 + i * w * 0.028, dy = (r() * 0.6 + 0.2) * 30, up = r() > 0.7; const top = up ? y - dy : y; const bh = dy + 10; candles += `<line x1="${f(x + 7)}" y1="${f(top - 12)}" x2="${f(x + 7)}" y2="${f(top + bh + 12)}" stroke="${up ? '#34d399' : '#f43f5e'}" stroke-width="2"/><rect x="${f(x)}" y="${f(top)}" width="14" height="${f(bh)}" fill="${up ? '#34d399' : '#f43f5e'}" opacity="0.9"/>`; y = up ? top : top + bh }
      return frame(w, h, `<rect x="${w * 0.15}" y="${h * 0.15}" width="${w * 0.7}" height="${h * 0.7}" rx="18" fill="#0d1117" stroke="#1f2937" stroke-width="8"/>${candles}
        <rect x="${w * 0.15}" y="${h * 0.15}" width="${w * 0.7}" height="${h * 0.7}" rx="18" fill="#f43f5e" opacity="0.05"/>`, { sky: ['#05050a', '#111827'], glow: { x: 0.5, y: 0.5, r: 0.5, c: '#f43f5e', o: 0.12 } })
    },
    alt: 'Illustration of a Sydney beachfront at dusk with apartment lights and a lone figure on the sand',
    sceneAlt: 'Illustration of a trading chart on a screen with prices falling',
  },
  'love-scam-aur-dhokha-netflix-sukesh-chandrashekhar': {
    cover: (w, h) => {
      let bricks = ''; for (let y = 0; y < h; y += 44) for (let x = (y / 44) % 2 ? -50 : 0; x < w; x += 100) bricks += `<rect x="${x + 2}" y="${y + 2}" width="96" height="40" fill="#1a1416" stroke="#0c0a0c" stroke-width="3"/>`
      let bars = ''; for (let i = 0; i < 6; i++) bars += `<rect x="${f(w * 0.36 + i * w * 0.056)}" y="${h * 0.22}" width="12" height="${h * 0.42}" fill="#2a2a30"/>`
      return frame(w, h, `${bricks}<rect x="${w * 0.35}" y="${h * 0.22}" width="${w * 0.3}" height="${h * 0.42}" fill="#05060a"/>
        <rect x="${w * 0.47}" y="${h * 0.36}" width="${w * 0.06}" height="${h * 0.2}" rx="10" fill="#1e293b"/><rect x="${w * 0.476}" y="${h * 0.375}" width="${w * 0.048}" height="${h * 0.15}" rx="4" fill="#7dd3fc" opacity="0.9"/>
        <ellipse cx="${w * 0.5}" cy="${h * 0.45}" rx="${w * 0.12}" ry="${h * 0.16}" fill="#38bdf8" opacity="0.25" filter="url(#blur30)"/>${bars}`, { kicker: 'THE SUKESH CHANDRASHEKHAR CASE', sky: ['#07060a', '#141018'], glow: { x: 0.5, y: 0.45, r: 0.4, c: '#38bdf8', o: 0.12 } })
    },
    scene: (w, h) => {
      let cols = ''; for (let i = 0; i < 6; i++) cols += `<rect x="${f(w * 0.3 + i * w * 0.08)}" y="${h * 0.3}" width="${w * 0.03}" height="${h * 0.38}" fill="#3f3a44"/>`
      let files = ''; for (let i = 0; i < 5; i++) for (let j = 0; j < 4 - (i % 2); j++) files += `<rect x="${f(w * 0.12 + i * 46)}" y="${f(h * 0.84 - j * 16)}" width="40" height="14" fill="${j % 2 ? '#d6c7a1' : '#c2b28a'}"/>`
      return frame(w, h, `<path d="M${w * 0.26} ${h * 0.3} L${w * 0.5} ${h * 0.14} L${w * 0.74} ${h * 0.3} Z" fill="#2c2731"/><rect x="${w * 0.26}" y="${h * 0.68}" width="${w * 0.48}" height="${h * 0.06}" fill="#2c2731"/>${cols}
        <rect y="${h * 0.74}" width="${w}" height="${h * 0.26}" fill="#17141a"/>${files}`, { sky: ['#0b0912', '#3a2233'], glow: { x: 0.5, y: 0.2, r: 0.6, c: '#f59e0b', o: 0.14 } })
    },
    alt: 'Illustration of a prison wall at night with a single mobile phone screen glowing behind a barred window',
    sceneAlt: 'Illustration of a courthouse at dusk with stacks of case files on the steps',
  },
  'hannah-kobayashi-vanity-fair-notorious-what-happened': {
    cover: (w, h) => {
      let seats = ''; for (let i = 0; i < 9; i++) seats += `<rect x="${f(w * 0.08 + i * w * 0.1)}" y="${h * 0.74}" width="${w * 0.08}" height="${h * 0.06}" rx="6" fill="#0d1018"/><rect x="${f(w * 0.08 + i * w * 0.1)}" y="${h * 0.68}" width="${w * 0.08}" height="${h * 0.07}" rx="6" fill="#121622"/>`
      let mullions = ''; for (let i = 1; i < 5; i++) mullions += `<rect x="${f(w * i * 0.2 - 4)}" y="${h * 0.12}" width="8" height="${h * 0.5}" fill="#0a0c12"/>`
      return frame(w, h, `<rect x="0" y="${h * 0.12}" width="${w}" height="${h * 0.5}" fill="#1b2a4a"/>${stars(w, h, 30, 251, 0.3)}
        <rect y="${h * 0.48}" width="${w}" height="${h * 0.14}" fill="#0f172a"/>
        <g fill="#cbd5e1" opacity="0.85"><ellipse cx="${w * 0.55}" cy="${h * 0.45}" rx="${w * 0.2}" ry="${h * 0.035}"/><path d="M${w * 0.5} ${h * 0.45} L${w * 0.42} ${h * 0.56} L${w * 0.47} ${h * 0.56} L${w * 0.6} ${h * 0.45} Z"/><path d="M${w * 0.72} ${h * 0.44} L${w * 0.75} ${h * 0.34} L${w * 0.77} ${h * 0.34} L${w * 0.76} ${h * 0.45} Z"/></g>
        <circle cx="${w * 0.36}" cy="${h * 0.45}" r="5" fill="${C.goldLight}"/><circle cx="${w * 0.76}" cy="${h * 0.35}" r="4" fill="#f43f5e"/>
        ${mullions}<rect y="${h * 0.62}" width="${w}" height="${h * 0.38}" fill="#0b0d14"/>${seats}`, { kicker: 'THE HANNAH KOBAYASHI CASE', sky: ['#06070c', '#111827'], glow: { x: 0.5, y: 0.4, r: 0.5, c: '#93c5fd', o: 0.1 } })
    },
    scene: (w, h) => {
      let lights = ''; for (let i = 0; i < 5; i++) { const x = w * (0.15 + i * 0.18); lights += `<line x1="${f(x)}" y1="${h * 0.86}" x2="${f(x)}" y2="${h * 0.2}" stroke="#1f2937" stroke-width="6"/><rect x="${f(x - 18)}" y="${h * 0.18}" width="36" height="12" fill="#fef9c3"/><path d="M${f(x - 18)} ${h * 0.2} L${f(x - 90)} ${h * 0.86} L${f(x + 90)} ${h * 0.86} L${f(x + 18)} ${h * 0.2} Z" fill="#fef9c3" opacity="0.06"/>` }
      let fence = ''; for (let x = 0; x < w; x += 22) fence += `<line x1="${x}" y1="${h * 0.55}" x2="${x}" y2="${h * 0.86}" stroke="#0f172a" stroke-width="5"/>`
      return frame(w, h, `<rect y="${h * 0.86}" width="${w}" height="${h * 0.14}" fill="#1c1917"/>${lights}${fence}
        <g fill="${C.ink950}"><circle cx="${w * 0.62}" cy="${h * 0.74}" r="9"/><rect x="${w * 0.614}" y="${h * 0.755}" width="16" height="44" rx="6"/><rect x="${w * 0.632}" y="${h * 0.8}" width="22" height="26" rx="3"/></g>`, { sky: ['#05060b', '#1e1b2e'], glow: { x: 0.5, y: 0.3, r: 0.6, c: '#fef9c3', o: 0.08 } })
    },
    alt: 'Illustration of an empty airport departure gate at night with a plane lit up beyond the window',
    sceneAlt: 'Illustration of a border crossing at night with a single pedestrian walkway lit by floodlights',
  },
  'mushroom-murders-paramount-true-story-erin-patterson': {
    cover: (w, h) => frame(w, h, `<rect y="${h * 0.62}" width="${w}" height="${h * 0.38}" fill="#1c140d"/>
      <line x1="${w * 0.5}" y1="0" x2="${w * 0.5}" y2="${h * 0.2}" stroke="#111" stroke-width="4"/><path d="M${w * 0.44} ${h * 0.26} L${w * 0.47} ${h * 0.2} L${w * 0.53} ${h * 0.2} L${w * 0.56} ${h * 0.26} Z" fill="#1f1a14"/>
      <path d="M${w * 0.44} ${h * 0.26} L${w * 0.2} ${h * 0.7} L${w * 0.8} ${h * 0.7} L${w * 0.56} ${h * 0.26} Z" fill="${C.goldLight}" opacity="0.08"/>
      <ellipse cx="${w * 0.5}" cy="${h * 0.66}" rx="${w * 0.34}" ry="${h * 0.07}" fill="#3b2a1c"/>
      <ellipse cx="${w * 0.5}" cy="${h * 0.62}" rx="${w * 0.12}" ry="${h * 0.03}" fill="#e7e5e4"/><path d="M${w * 0.4} ${h * 0.62} Q${w * 0.5} ${h * 0.44} ${w * 0.6} ${h * 0.62} Z" fill="#a8a29e"/><circle cx="${w * 0.5}" cy="${h * 0.5}" r="7" fill="#78716c"/>
      ${[0.22, 0.32, 0.68, 0.78].map(x => `<ellipse cx="${w * x}" cy="${h * 0.65}" rx="${w * 0.035}" ry="${h * 0.012}" fill="#d6d3d1" opacity="0.7"/>`).join('')}`, { kicker: 'THE ERIN PATTERSON CASE', sky: ['#07060a', '#1b1410'], glow: { x: 0.5, y: 0.3, r: 0.45, c: C.goldLight, o: 0.2 } }),
    scene: (w, h) => {
      const van = (x, dir) => `<g fill="#e2e8f0" opacity="0.85"><rect x="${x}" y="${h * 0.66}" width="${w * 0.12}" height="${h * 0.12}" rx="8"/><circle cx="${x + w * 0.025}" cy="${h * 0.79}" r="12" fill="#0f172a"/><circle cx="${x + w * 0.095}" cy="${h * 0.79}" r="12" fill="#0f172a"/><line x1="${x + w * 0.06}" y1="${h * 0.66}" x2="${x + w * 0.06 + dir * 30}" y2="${h * 0.52}" stroke="#94a3b8" stroke-width="4"/><circle cx="${x + w * 0.06 + dir * 30}" cy="${h * 0.5}" r="16" fill="#94a3b8"/></g>`
      return frame(w, h, `${ridge(w, h, h * 0.5, 20, 261, '#2a2532', 1, 80)}<rect x="${w * 0.35}" y="${h * 0.32}" width="${w * 0.3}" height="${h * 0.46}" fill="#3a3340"/><rect x="${w * 0.35}" y="${h * 0.28}" width="${w * 0.3}" height="${h * 0.05}" fill="#4a4250"/>
        ${[0, 1, 2, 3].map(i => `<rect x="${w * (0.38 + i * 0.07)}" y="${h * 0.4}" width="${w * 0.03}" height="${h * 0.1}" fill="#fde68a" opacity="0.6"/>`).join('')}
        <rect y="${h * 0.78}" width="${w}" height="${h * 0.22}" fill="#1f1d24"/>${van(w * 0.08, 1)}${van(w * 0.78, -1)}`, { sky: ['#1e1b3a', '#f59e0b'], glow: { x: 0.5, y: 0.6, r: 0.6, c: '#fbbf24', o: 0.18 } })
    },
    alt: 'Illustration of a country kitchen table set for lunch with a covered dish under a single pendant light',
    sceneAlt: 'Illustration of a regional courthouse at dawn with television vans parked outside',
  },
  'trial-of-mavis-eccleston-itv-true-story': {
    cover: (w, h) => frame(w, h, `${stars(w, h, 20, 271, 0.3)}${ridge(w, h, h * 0.6, 20, 272, '#1b1a24', 1, 70)}
      <rect y="${h * 0.72}" width="${w}" height="${h * 0.28}" fill="#141a14"/>
      <g fill="${C.ink900}"><rect x="${w * 0.24}" y="${h * 0.44}" width="${w * 0.52}" height="${h * 0.3}"/><path d="M${w * 0.21} ${h * 0.46} L${w * 0.5} ${h * 0.3} L${w * 0.79} ${h * 0.46} Z"/></g>
      <rect x="${w * 0.36}" y="${h * 0.5}" width="${w * 0.28}" height="${h * 0.16}" fill="#fcd34d" opacity="0.85"/>
      <g fill="#7c2d12" opacity="0.9"><rect x="${w * 0.39}" y="${h * 0.57}" width="${w * 0.07}" height="${h * 0.09}" rx="10"/><rect x="${w * 0.385}" y="${h * 0.54}" width="${w * 0.08}" height="${h * 0.05}" rx="10"/><rect x="${w * 0.54}" y="${h * 0.57}" width="${w * 0.07}" height="${h * 0.09}" rx="10"/><rect x="${w * 0.535}" y="${h * 0.54}" width="${w * 0.08}" height="${h * 0.05}" rx="10"/></g>
      <rect x="${w * 0.4995}" y="${h * 0.5}" width="6" height="${h * 0.16}" fill="${C.ink900}"/><rect x="${w * 0.34}" y="${h * 0.66}" width="${w * 0.32}" height="${h * 0.05}" fill="#fcd34d" opacity="0.15" filter="url(#blur12)"/>`, { kicker: 'THE MAVIS ECCLESTON CASE', sky: ['#0a0a14', '#3b2f4a'], glow: { x: 0.5, y: 0.6, r: 0.4, c: '#fcd34d', o: 0.14 } }),
    scene: (w, h) => {
      let wins = ''; for (let i = 0; i < 4; i++) wins += `<rect x="${f(w * 0.14 + i * w * 0.2)}" y="${h * 0.08}" width="${w * 0.12}" height="${h * 0.4}" rx="${w * 0.06}" fill="#cbd5e1" opacity="0.18"/>`
      let benches = ''; for (let i = 0; i < 3; i++) benches += `<rect x="${w * 0.06}" y="${f(h * 0.62 + i * h * 0.1)}" width="${w * 0.36}" height="${h * 0.05}" fill="#3b2a1c"/>`
      return frame(w, h, `<rect width="${w}" height="${h}" fill="#1c1712"/>${wins}<rect y="${h * 0.55}" width="${w}" height="${h * 0.45}" fill="#140f0b"/>${benches}
        <rect x="${w * 0.55}" y="${h * 0.56}" width="${w * 0.34}" height="${h * 0.3}" fill="#2b1f15" stroke="#4a3727" stroke-width="6"/><rect x="${w * 0.55}" y="${h * 0.48}" width="${w * 0.34}" height="${h * 0.08}" fill="none" stroke="#4a3727" stroke-width="4"/>`, { sky: ['#0e0b08', '#1c1712'], glow: { x: 0.4, y: 0.2, r: 0.6, c: '#e2e8f0', o: 0.1 } })
    },
    alt: 'Illustration of a bungalow at dusk with two armchairs visible through a softly lit window',
    sceneAlt: 'Illustration of an empty Crown Court dock and jury benches under tall windows',
  },
}


// ---------- documentary-guide covers (cover only, built from motifs) ----------
// One reusable scene per setting, varied by seed, so each guide gets an
// original, on-palette cover without a likeness of anyone involved.
function courthouse(w, h, seed) {
  let cols = ''; for (let i = 0; i < 6; i++) cols += `<rect x="${f(w * (0.3 + i * 0.075))}" y="${h * 0.42}" width="${w * 0.03}" height="${h * 0.3}" fill="#2a2a36"/>`
  return `${stars(w, h, 30, seed, 0.3)}
    <path d="M${w * 0.26} ${h * 0.42} L${w * 0.5} ${h * 0.28} L${w * 0.74} ${h * 0.42} Z" fill="#23232e"/>
    <rect x="${w * 0.27}" y="${h * 0.4}" width="${w * 0.46}" height="${h * 0.03}" fill="#2f2f3c"/>${cols}
    <rect x="${w * 0.24}" y="${h * 0.72}" width="${w * 0.52}" height="${h * 0.04}" fill="#2f2f3c"/><rect x="${w * 0.2}" y="${h * 0.76}" width="${w * 0.6}" height="${h * 0.05}" fill="#262631"/>
    <rect y="${h * 0.81}" width="${w}" height="${h * 0.19}" fill="${C.ink950}"/>
    ${streetLamp(w * 0.12, h * 0.81, 240)}${streetLamp(w * 0.88, h * 0.81, 240)}`
}
const MOTIFS = {
  suburb: (w, h, s) => `${stars(w, h, 50, s, 0.4)}${ridge(w, h, h * 0.6, 40, s + 1, C.ink800, 0.9)}${houses(w, h * 0.76, s + 2, { lit: 0.4 })}<rect y="${h * 0.76}" width="${w}" height="${h * 0.24}" fill="${C.ink950}"/>${streetLamp(w * 0.8, h * 0.84, 250)}`,
  palmsuburb: (w, h, s) => `${stars(w, h, 40, s, 0.4)}${houses(w, h * 0.76, s + 2, { lit: 0.45 })}<rect y="${h * 0.76}" width="${w}" height="${h * 0.24}" fill="${C.ink950}"/>${palm(w * 0.1, h * 0.86, 340)}${palm(w * 0.88, h * 0.88, 280, C.ink950, -1)}`,
  snow: (w, h, s) => `${stars(w, h, 40, s, 0.4)}${ridge(w, h, h * 0.58, 50, s + 1, C.ink800, 0.9)}${houses(w, h * 0.74, s + 2, { lit: 0.35 })}<rect y="${h * 0.74}" width="${w}" height="${h * 0.26}" fill="#cbd5e1" opacity="0.09"/>${snow(w, h, 380, s + 3)}`,
  forest: (w, h, s) => `${stars(w, h, 90, s, 0.45)}${moon(w * 0.78, h * 0.2, 36)}${ridge(w, h, h * 0.5, 70, s + 1, '#0d1410', 0.95)}${ridge(w, h, h * 0.64, 55, s + 2, '#0a100c', 1, 24)}${ridge(w, h, h * 0.78, 40, s + 3, C.ink950, 1, 16)}`,
  desert: (w, h, s) => `${stars(w, h, 140, s, 0.55)}${moon(w * 0.2, h * 0.2, 40, '#fde68a')}${ridge(w, h, h * 0.62, 90, s + 1, '#2a1a14', 0.95, 60)}${ridge(w, h, h * 0.76, 40, s + 2, '#1a100c', 1, 30)}`,
  coast: (w, h, s) => `${stars(w, h, 110, s, 0.5)}${moon(w * 0.7, h * 0.22, 42)}<rect y="${h * 0.56}" width="${w}" height="${h * 0.44}" fill="#0c1424"/>${moonPath(w * 0.7, h * 0.56, h * 0.95, 20, 110)}${waves(w, h * 0.58, 14, s + 1)}<path d="M0 ${h * 0.88} Q ${w * 0.5} ${h * 0.8}, ${w} ${h * 0.9} L${w} ${h} L0 ${h} Z" fill="#2a2a33"/>`,
  island: (w, h, s) => `${MOTIFS.coast(w, h, s)}${palm(w * 0.12, h * 0.92, 360)}${palm(w * 0.9, h * 0.93, 300, C.ink950, -1)}`,
  road: (w, h, s) => `${stars(w, h, 80, s, 0.45)}${ridge(w, h, h * 0.5, 60, s + 1, C.ink800, 0.9)}${road(w, h, h * 0.5)}${lightTrails(w, h, h * 0.5, s + 2, [C.crimson, C.goldLight])}`,
  city: (w, h, s) => `${stars(w, h, 20, s, 0.25)}${towerBlock(w * 0.05, h * 0.3, w * 0.24, h * 0.55, 8, 6, s + 1)}${towerBlock(w * 0.34, h * 0.18, w * 0.3, h * 0.67, 10, 8, s + 2, 0.35)}${towerBlock(w * 0.69, h * 0.36, w * 0.26, h * 0.49, 7, 6, s + 3)}<rect y="${h * 0.85}" width="${w}" height="${h * 0.15}" fill="${C.ink950}"/>`,
  rain: (w, h, s) => `${towerBlock(w * 0.1, h * 0.3, w * 0.3, h * 0.55, 8, 7, s + 1, 0.35)}${towerBlock(w * 0.56, h * 0.25, w * 0.32, h * 0.6, 9, 7, s + 2, 0.3)}<rect y="${h * 0.85}" width="${w}" height="${h * 0.15}" fill="${C.ink950}"/>${streetLamp(w * 0.47, h * 0.85, 280)}${rainStreaks(w, h, 260, s + 3)}`,
  court: (w, h, s) => courthouse(w, h, s),
}
const ALT = {
  suburb: 'Illustration of a quiet suburban street at night under a street lamp',
  palmsuburb: 'Illustration of a row of houses at night framed by palm trees',
  snow: 'Illustration of houses on a snowy hillside at night',
  forest: 'Illustration of dark forested hills under a moon',
  desert: 'Illustration of desert ridges at night under a pale moon',
  coast: 'Illustration of a moonlit shoreline at night',
  island: 'Illustration of a moonlit shoreline at night framed by palm trees',
  road: 'Illustration of an empty highway at night with tail-light trails',
  city: 'Illustration of city tower blocks at night with lit windows',
  rain: 'Illustration of a city street in the rain at night under a street lamp',
  court: 'Illustration of a columned courthouse at night',
}
const GLOW = { suburb: C.goldLight, palmsuburb: C.goldLight, snow: '#93c5fd', forest: '#86efac', desert: C.gold, coast: '#e0e7ff', island: '#e0e7ff', road: C.crimson, city: C.goldLight, rain: '#60a5fa', court: C.crimson }
const GUIDE_COVERS = [
  ['a-friend-a-murderer-netflix-philip-westh-denmark', 'A FRIEND, A MURDERER', 'road', 101],
  ['abducted-in-plain-sight-jan-broberg-true-story', 'ABDUCTED IN PLAIN SIGHT', 'forest', 102],
  ['alex-murdaugh-netflix-documentary-murdaugh-murders', 'THE MURDAUGH MURDERS', 'forest', 103],
  ['american-nightmare-netflix-denise-huskins-true-story', 'AMERICAN NIGHTMARE', 'coast', 104],
  ['bad-surgeon-love-under-the-knife-netflix-paolo-macchiarini', 'BAD SURGEON', 'city', 105],
  ['cecil-hotel-elisa-lam-netflix-what-really-happened', 'THE CECIL HOTEL', 'city', 106],
  ['chris-watts-american-murder-family-next-door-netflix', 'THE CHRIS WATTS CASE', 'suburb', 107],
  ['dahmer-netflix-monster-dahmer-tapes-true-story', 'THE DAHMER CASE', 'rain', 108],
  ['dont-f-with-cats-luka-magnotta-true-story', "DON'T F**K WITH CATS", 'rain', 109],
  ['evil-influencer-ruby-franke-jodi-hildebrandt-netflix', 'EVIL INFLUENCER', 'desert', 110],
  ['gabby-petito-american-murder-netflix-documentary', 'THE GABBY PETITO CASE', 'road', 111],
  ['girl-in-the-picture-netflix-sharon-marshall-true-story', 'GIRL IN THE PICTURE', 'road', 112],
  ['gone-girls-long-island-serial-killer-netflix-gilgo-beach', 'THE GILGO BEACH CASE', 'coast', 113],
  ['hatchet-wielding-hitchhiker-caleb-mcgillvary-kai-netflix', 'THE HATCHET HITCHHIKER', 'road', 114],
  ['idaho-murders-netflix-documentary-college-nightmare-kohberger', 'THE IDAHO MURDERS', 'snow', 115],
  ['jeffrey-epstein-filthy-rich-netflix-documentary-guide', 'FILTHY RICH', 'island', 116],
  ['john-wayne-gacy-tapes-netflix-true-story', 'THE GACY TAPES', 'suburb', 117],
  ['making-a-murderer-steven-avery-where-is-he-now', 'MAKING A MURDERER', 'snow', 118],
  ['menendez-brothers-netflix-documentary-monsters-parole', 'THE MENENDEZ BROTHERS', 'court', 119],
  ['michael-jackson-the-verdict-netflix-2005-trial-explained', 'THE 2005 TRIAL', 'court', 120],
  ['natalia-grace-true-story-curious-case-good-american-family', 'THE NATALIA GRACE CASE', 'suburb', 121],
  ['should-i-marry-a-murderer-netflix-true-story-tony-parsons', 'SHOULD I MARRY A MURDERER?', 'rain', 122],
  ['sins-of-our-mother-netflix-lori-vallow-daybell-case', 'SINS OF OUR MOTHER', 'forest', 123],
  ['ted-bundy-tapes-netflix-conversations-with-a-killer', 'THE BUNDY TAPES', 'road', 124],
  ['the-jinx-robert-durst-true-story-part-two', 'THE JINX', 'coast', 125],
  ['the-keepers-sister-cathy-cesnik-case-update', 'THE KEEPERS', 'forest', 126],
  ['the-perfect-neighbor-netflix-ajike-owens-case', 'THE PERFECT NEIGHBOR', 'palmsuburb', 127],
  ['the-pharmacist-netflix-dan-schneider-true-story', 'THE PHARMACIST', 'suburb', 128],
  ['the-predator-of-seville-netflix-manuel-blanco-vela', 'THE PREDATOR OF SEVILLE', 'city', 129],
  ['the-program-cons-cults-kidnapping-netflix-ivy-ridge', 'THE PROGRAM', 'snow', 130],
  ['the-puppet-master-netflix-robert-hendy-freegard-true-story', 'THE PUPPET MASTER', 'rain', 131],
  ['the-staircase-michael-peterson-true-story-owl-theory', 'THE STAIRCASE', 'court', 132],
  ['tinder-swindler-simon-leviev-where-is-he-now', 'THE TINDER SWINDLER', 'city', 133],
  ['trials-of-gabriel-fernandez-netflix-case-update', 'GABRIEL FERNANDEZ', 'desert', 134],
  ['trust-me-the-false-prophet-netflix-samuel-bateman', 'TRUST ME', 'desert', 135],
  ['unknown-number-high-school-catfish-kendra-licari-true-story', 'UNKNOWN NUMBER', 'snow', 136],
  ['worst-ex-ever-netflix-true-stories-where-are-they-now', 'WORST EX EVER', 'suburb', 137],
  ['amanda-knox-netflix-documentary-true-story-where-is-she-now', 'AMANDA KNOX', 'city', 138],
  ['night-stalker-netflix-richard-ramirez-true-story', 'NIGHT STALKER', 'palmsuburb', 139],
  ['american-murder-laci-peterson-netflix-scott-peterson-appeal', 'THE LACI PETERSON CASE', 'coast', 140],
  ['keep-sweet-pray-and-obey-netflix-warren-jeffs-flds', 'KEEP SWEET: PRAY AND OBEY', 'desert', 141],
  ['wild-wild-country-netflix-rajneeshpuram-true-story', 'WILD WILD COUNTRY', 'desert', 142],
  ['murder-among-the-mormons-netflix-mark-hofmann', 'MURDER AMONG THE MORMONS', 'snow', 143],
  ['bad-vegan-netflix-sarma-melngailis-where-is-she-now', 'BAD VEGAN', 'city', 144],
  ['lover-stalker-killer-netflix-cari-farver-liz-golyar', 'LOVER, STALKER, KILLER', 'snow', 145],
  ['who-killed-jill-dando-netflix-unsolved-murder', 'WHO KILLED JILL DANDO?', 'rain', 146],
  ['the-ripper-netflix-yorkshire-ripper-peter-sutcliffe', 'THE RIPPER', 'rain', 147],
  ['our-father-netflix-donald-cline-fertility-fraud', 'OUR FATHER', 'suburb', 148],
  ['i-just-killed-my-dad-netflix-anthony-templet', 'I JUST KILLED MY DAD', 'forest', 149],
  ['tiger-king-netflix-joe-exotic-where-is-he-now', 'TIGER KING', 'road', 150],
  ['monster-ed-gein-story-netflix-true-story', 'MONSTER: THE ED GEIN STORY', 'snow', 151],
  ['amy-bradley-is-missing-netflix-cruise-disappearance', 'AMY BRADLEY IS MISSING', 'coast', 152],
  ['sean-combs-the-reckoning-netflix-diddy-case', 'SEAN COMBS: THE RECKONING', 'court', 153],
  ['gypsy-rose-blanchard-true-story-where-is-she-now', 'GYPSY ROSE BLANCHARD', 'suburb', 154],
  ['lucie-blackman-netflix-joji-obara', 'MISSING: LUCIE BLACKMAN', 'city', 155],
  ['jussie-smollett-netflix-documentary-hoax-case', 'THE TRUTH ABOUT JUSSIE SMOLLETT?', 'rain', 156],
  ['american-manhunt-oj-simpson-netflix-true-story', 'AMERICAN MANHUNT: O.J. SIMPSON', 'palmsuburb', 157],
  ['fyre-netflix-billy-mcfarland-where-is-he-now', 'FYRE', 'island', 158],
  ['escaping-twin-flames-netflix-twin-flames-universe', 'ESCAPING TWIN FLAMES', 'forest', 159],
  ['times-square-killer-netflix-richard-cottingham', 'THE TIMES SQUARE KILLER', 'city', 160],
  ['the-vow-hbo-nxivm-keith-raniere', 'THE VOW', 'suburb', 161],
  ['evil-genius-netflix-brian-wells-pizza-bomber', 'EVIL GENIUS', 'road', 162],
  ['the-confession-killer-netflix-henry-lee-lucas', 'THE CONFESSION KILLER', 'desert', 163],
  ['killer-inside-aaron-hernandez-netflix-true-story', 'KILLER INSIDE', 'court', 164],
  ['this-is-the-zodiac-speaking-netflix-zodiac-killer', 'THE ZODIAC', 'coast', 165],
  ['waco-american-apocalypse-netflix-branch-davidians', 'WACO', 'desert', 166],
  ['who-killed-malcolm-x-netflix-exonerations', 'WHO KILLED MALCOLM X?', 'city', 167],
  ['the-innocent-man-netflix-ada-oklahoma', 'THE INNOCENT MAN', 'road', 168],
  ['when-they-see-us-netflix-exonerated-five-true-story', 'WHEN THEY SEE US', 'city', 169],
  ['madoff-monster-of-wall-street-netflix', 'MADOFF', 'city', 170],
  ['inventing-anna-netflix-anna-sorokin-true-story', 'INVENTING ANNA', 'city', 171],
  ['jimmy-savile-british-horror-story-netflix', 'JIMMY SAVILE', 'rain', 172],
  ['texas-killing-fields-netflix-crime-scene', 'THE TEXAS KILLING FIELDS', 'forest', 173],
  ['what-jennifer-did-netflix-jennifer-pan-true-story', 'WHAT JENNIFER DID', 'suburb', 174],
  ['unbelievable-netflix-marie-adler-true-story', 'UNBELIEVABLE', 'rain', 175],
  ['sons-of-sam-netflix-david-berkowitz-maury-terry', 'THE SONS OF SAM', 'city', 176],
  ['sophie-murder-in-west-cork-netflix-ian-bailey', 'SOPHIE: A MURDER IN WEST CORK', 'coast', 177],
  ['the-serpent-netflix-charles-sobhraj-true-story', 'THE SERPENT', 'island', 178],
  ['nilsen-tapes-netflix-dennis-nilsen-des', 'THE NILSEN TAPES', 'rain', 179],
  ['under-the-banner-of-heaven-true-story-lafferty', 'UNDER THE BANNER OF HEAVEN', 'desert', 180],
  ['black-bird-apple-tv-larry-hall-jimmy-keene-true-story', 'BLACK BIRD', 'court', 181],
  ['the-thing-about-pam-true-story-pam-hupp', 'THE THING ABOUT PAM', 'suburb', 182],
  ['candy-love-and-death-candy-montgomery-true-story', 'CANDY AND LOVE & DEATH', 'palmsuburb', 183],
  ['paradise-lost-west-memphis-three-true-story', 'PARADISE LOST', 'forest', 184],
  ['four-lives-bbc-stephen-port-true-story', 'FOUR LIVES', 'city', 185],
  ['fred-and-rose-west-british-horror-story-netflix', 'FRED & ROSE WEST', 'suburb', 186],
  ['lost-honour-of-christopher-jefferies-itv-joanna-yeates-true-story', 'JOANNA YEATES', 'snow', 187],
  ['white-house-farm-itv-jeremy-bamber-true-story', 'WHITE HOUSE FARM', 'road', 188],
  ['pembrokeshire-murders-itv-john-cooper-true-story', 'PEMBROKESHIRE', 'coast', 189],
  ['manhunt-itv-levi-bellfield-milly-dowler-true-story', 'MANHUNT', 'rain', 190],
  ['dr-death-peacock-christopher-duntsch-true-story', 'DR. DEATH', 'city', 191],
  ['girl-from-plainville-hulu-michelle-carter-true-story', 'PLAINVILLE', 'road', 192],
  ['under-the-bridge-hulu-reena-virk-true-story', 'UNDER THE BRIDGE', 'forest', 193],
  ['the-dropout-hulu-elizabeth-holmes-true-story', 'THE DROPOUT', 'palmsuburb', 194],
  ['dirty-john-true-story-john-meehan', 'DIRTY JOHN', 'coast', 195],
  ['murder-in-boston-hbo-charles-stuart-true-story', 'MURDER IN BOSTON', 'city', 196],
  ['killer-sally-netflix-sally-mcneil-true-story', 'KILLER SALLY', 'palmsuburb', 197],
  ['mr-bates-vs-the-post-office-itv-horizon-scandal-true-story', 'MR BATES', 'court', 198],
  ['maxine-channel-5-soham-murders-true-story', 'MAXINE', 'suburb', 199],
  ['litvinenko-itv-alexander-litvinenko-poisoning-true-story', 'LITVINENKO', 'city', 200],
  ['the-moorside-bbc-shannon-matthews-true-story', 'THE MOORSIDE', 'rain', 201],
  ['stephen-itv-stephen-lawrence-true-story', 'STEPHEN', 'road', 202],
  ['lucan-itv-lord-lucan-sandra-rivett-true-story', 'LUCAN', 'city', 203],
  ['the-investigation-hbo-kim-wall-true-story', 'THE INVESTIGATION', 'coast', 204],
  ['tell-them-you-love-me-netflix-anna-stubblefield-true-story', 'TELL THEM YOU LOVE ME', 'court', 205],
  ['love-has-won-hbo-amy-carlson-true-story', 'LOVE HAS WON', 'desert', 206],
  ['rillington-place-bbc-john-christie-timothy-evans-true-story', 'RILLINGTON PLACE', 'rain', 207],
  ['bitconned-netflix-centra-tech-true-story', 'BITCONNED', 'city', 208],
  ['little-boy-blue-itv-rhys-jones-true-story', 'LITTLE BOY BLUE', 'suburb', 209],
  ['the-long-shadow-itv-yorkshire-ripper-true-story', 'THE LONG SHADOW', 'city', 210],
  ['three-girls-bbc-rochdale-true-story', 'THREE GIRLS', 'rain', 211],
  ['quiz-itv-charles-ingram-millionaire-true-story', 'QUIZ', 'court', 212],
  ['the-salisbury-poisonings-bbc-novichok-true-story', 'SALISBURY', 'suburb', 213],
  ['anne-itv-hillsborough-anne-williams-true-story', 'ANNE', 'city', 214],
  ['the-widower-itv-malcolm-webster-true-story', 'THE WIDOWER', 'road', 215],
  ['the-hunt-for-raoul-moat-itv-true-story', 'RAOUL MOAT', 'forest', 216],
  ['code-of-a-killer-itv-colin-pitchfork-dna-true-story', 'CODE OF A KILLER', 'rain', 217],
  ['dopesick-hulu-purdue-pharma-oxycontin-true-story', 'DOPESICK', 'road', 218],
  ['boston-strangler-hulu-film-true-story', 'BOSTON STRANGLER', 'city', 219],
  ['american-crime-story-versace-andrew-cunanan-true-story', 'VERSACE', 'palmsuburb', 220],
  ['the-thief-his-wife-and-the-canoe-itv-john-darwin-true-story', 'CANOE', 'coast', 221],
  ['killers-of-the-flower-moon-osage-murders-true-story', 'OSAGE', 'desert', 222],
  ['the-good-nurse-netflix-charles-cullen-true-story', 'NURSE', 'city', 223],
  ['a-very-english-scandal-bbc-jeremy-thorpe-true-story', 'THORPE', 'court', 224],
  ['monster-charlize-theron-aileen-wuornos-true-story', 'WUORNOS', 'road', 225],
  ['black-mass-whitey-bulger-true-story', 'BULGER', 'city', 226],
  ['escape-at-dannemora-showtime-true-story', 'DANNEMORA', 'forest', 227],
  ['i-tonya-tonya-harding-nancy-kerrigan-true-story', 'TONYA', 'snow', 228],
  ['heavenly-creatures-parker-hulme-murder-true-story', 'CHRISTCHURCH', 'forest', 229],
  ['capote-in-cold-blood-clutter-family-true-story', 'IN COLD BLOOD', 'desert', 230],
  ['bernie-tiede-marjorie-nugent-true-story', 'BERNIE', 'suburb', 231],
  ['catch-me-if-you-can-frank-abagnale-true-story', 'ABAGNALE', 'city', 232],
  ['goodfellas-henry-hill-lufthansa-heist-true-story', 'LUFTHANSA', 'city', 233],
  ['dog-day-afternoon-john-wojtowicz-true-story', 'DOG DAY', 'city', 234],
  ['legend-kray-twins-true-story', 'THE KRAYS', 'city', 235],
  ['let-him-have-it-derek-bentley-true-story', 'BENTLEY', 'court', 236],
  ['in-the-name-of-the-father-guildford-four-true-story', 'GUILDFORD FOUR', 'court', 237],
  ['see-no-evil-moors-murders-itv-true-story', 'THE MOORS', 'forest', 238],
  ['a-cry-in-the-dark-lindy-chamberlain-true-story', 'ULURU', 'desert', 239],
  ['snowtown-film-bodies-in-barrels-murders-true-story', 'SNOWTOWN', 'suburb', 240],
  ['the-iceman-richard-kuklinski-true-story', 'THE ICEMAN', 'snow', 241],
  ['pain-and-gain-sun-gym-gang-true-story', 'SUN GYM', 'palmsuburb', 242],
  ['a-cruel-love-ruth-ellis-true-story', 'RUTH ELLIS', 'rain', 243],
  ['the-great-train-robbery-bbc-1963-true-story', 'TRAIN ROBBERY', 'road', 244],
  ['bonnie-and-clyde-1967-film-true-story', 'BONNIE & CLYDE', 'road', 245],
  ['public-enemies-john-dillinger-true-story', 'DILLINGER', 'city', 246],
  ['mindhunter-netflix-ed-kemper-true-story', 'MINDHUNTER', 'coast', 247],
  ['badlands-starkweather-fugate-true-story', 'BADLANDS', 'snow', 248],
  ['boys-dont-cry-brandon-teena-true-story', 'BRANDON TEENA', 'suburb', 249],
  ['changeling-wineville-chicken-coop-murders-true-story', 'CHANGELING', 'palmsuburb', 250],
  ['foxcatcher-john-du-pont-dave-schultz-true-story', 'FOXCATCHER', 'forest', 251],
  ['all-the-money-in-the-world-getty-kidnapping-true-story', 'GETTY', 'island', 252],
  ['donnie-brasco-joseph-pistone-true-story', 'DONNIE BRASCO', 'city', 253],
  ['richard-jewell-olympic-park-bombing-true-story', 'RICHARD JEWELL', 'city', 254],
  ['honour-itv-banaz-mahmod-true-story', 'HONOUR', 'rain', 255],
  ['the-bling-ring-hollywood-burglaries-true-story', 'BLING RING', 'palmsuburb', 256],
  ['zodiac-2007-film-zodiac-killer-true-story', 'ZODIAC', 'city', 257],
  ['my-friend-dahmer-film-jeffrey-dahmer-true-story', 'MY FRIEND DAHMER', 'suburb', 258],
  ['the-gold-bbc-brinks-mat-robbery-true-story', 'THE GOLD', 'city', 259],
  ['king-of-thieves-hatton-garden-heist-true-story', 'HATTON GARDEN', 'rain', 260],
  ['harold-shipman-doctor-death-itv-true-story', 'SHIPMAN', 'suburb', 261],
  ['deceit-channel-4-colin-stagg-rachel-nickell-true-story', 'DECEIT', 'forest', 262],
  ['bronson-film-charles-bronson-true-story', 'BRONSON', 'court', 263],
  ['the-stranger-netflix-daniel-morcombe-true-story', 'THE STRANGER', 'road', 264],
  ['appropriate-adult-itv-fred-west-janet-leach-true-story', 'APPROPRIATE ADULT', 'rain', 265],
  ['manhunt-unabomber-netflix-ted-kaczynski-true-story', 'UNABOMBER', 'forest', 266],
  ['escape-from-alcatraz-frank-morris-anglin-brothers-true-story', 'ALCATRAZ', 'coast', 267],
  ['all-the-presidents-men-watergate-true-story', 'WATERGATE', 'city', 268],
  ['griselda-netflix-griselda-blanco-true-story', 'GRISELDA', 'coast', 272],
  ['steeltown-murders-bbc-joseph-kappen-true-story', 'STEELTOWN', 'rain', 273],
  ['in-plain-sight-itv-peter-manuel-true-story', 'IN PLAIN SIGHT', 'rain', 274],
  ['reversal-of-fortune-claus-von-bulow-true-story', 'VON BULOW', 'coast', 275],
  ['once-upon-a-time-in-hollywood-sharon-tate-manson-true-story', 'CIELO DRIVE', 'palmsuburb', 276],
  ['mississippi-burning-chaney-goodman-schwerner-true-story', 'MIBURN', 'road', 277],
  ['the-trial-of-christine-keeler-bbc-profumo-affair-true-story', 'PROFUMO', 'city', 278],
  ['american-animals-transylvania-book-heist-true-story', 'BOOK HEIST', 'suburb', 279],
  ['lizzie-2018-film-lizzie-borden-true-story', 'LIZZIE BORDEN', 'suburb', 280],
  ['the-hillside-strangler-film-bianchi-buono-true-story', 'HILLSIDE', 'road', 281],
  ['the-black-dahlia-film-elizabeth-short-true-story', 'BLACK DAHLIA', 'city', 282],
  ['the-untouchables-al-capone-eliot-ness-true-story', 'UNTOUCHABLES', 'court', 283],
  ['etan-patz-boy-on-the-milk-carton-pedro-hernandez', 'THE ETAN PATZ CASE', 'city', 270],
  ['my-brothers-killer-billy-newton-hbo-max-true-story', "MY BROTHER'S KILLER", 'palmsuburb', 271],
]
for (const [slug, kicker, m, seed] of GUIDE_COVERS) {
  SETS[slug] = {
    cover: (w, h) => frame(w, h, MOTIFS[m](w, h, seed), { kicker: kicker.replace(/&/g, '&amp;'), glow: { x: 0.5 + ((seed % 5) - 2) * 0.1, y: 0.3, r: 0.55, c: GLOW[m], o: 0.12 } }),
    alt: ALT[m],
  }
}

// ---------- shared section art ----------
const SHARED = {
  documentary: (w, h) => {
    let holes = ''; for (let x = 20; x < w; x += 70) holes += `<rect x="${x}" y="${h * 0.08}" width="36" height="24" rx="5" fill="${C.ink950}"/><rect x="${x}" y="${h * 0.86}" width="36" height="24" rx="5" fill="${C.ink950}"/>`
    return frame(w, h, `<rect x="0" y="${h * 0.04}" width="${w}" height="${h * 0.16}" fill="#15151d"/><rect x="0" y="${h * 0.8}" width="${w}" height="${h * 0.16}" fill="#15151d"/>${holes}
      ${[0.08, 0.38, 0.68].map((x, i) => `<rect x="${w * x}" y="${h * 0.25}" width="${w * 0.26}" height="${h * 0.5}" rx="10" fill="${i === 1 ? '#1f2433' : '#191b24'}"/>`).join('')}
      <circle cx="${w * 0.51}" cy="${h * 0.5}" r="${h * 0.15}" fill="#0d0d12" stroke="#3a3a48" stroke-width="10"/><circle cx="${w * 0.51}" cy="${h * 0.5}" r="${h * 0.1}" fill="#141824" stroke="${C.crimson}" stroke-width="6"/><circle cx="${w * 0.51}" cy="${h * 0.5}" r="${h * 0.045}" fill="${C.crimson}" opacity="0.85"/><circle cx="${w * 0.495}" cy="${h * 0.465}" r="${h * 0.018}" fill="#fff" opacity="0.55"/>
      <circle cx="${w * 0.51}" cy="${h * 0.5}" r="${h * 0.3}" fill="${C.crimson}" opacity="0.15" filter="url(#blur30)"/>`, { sky: ['#07070b', '#13131b'], glow: { x: 0.5, y: 0.5, r: 0.5, c: C.crimson, o: 0.12 } })
  },
  podcasts: (w, h) => {
    const r = rng(7); let bars = ''
    for (let i = 0; i < 64; i++) { const x = w * 0.08 + i * (w * 0.84 / 64), v = Math.abs(Math.sin(i * 0.35)) * 0.6 + r() * 0.4, bh = h * 0.06 + v * h * 0.34; if (x > w * 0.42 && x < w * 0.58) continue; bars += `<rect x="${f(x)}" y="${f(h * 0.5 - bh / 2)}" width="${f(w * 0.84 / 64 * 0.55)}" height="${f(bh)}" rx="4" fill="${i % 5 === 0 ? C.crimson : '#3f3f4f'}" opacity="0.85"/>` }
    return frame(w, h, `${bars}
      <rect x="${w * 0.465}" y="${h * 0.2}" width="${w * 0.07}" height="${h * 0.38}" rx="${w * 0.035}" fill="#2a2a35" stroke="#4b4b5c" stroke-width="4"/>
      ${[0, 1, 2, 3, 4].map(i => `<line x1="${w * 0.47}" y1="${h * (0.27 + i * 0.05)}" x2="${w * 0.53}" y2="${h * (0.27 + i * 0.05)}" stroke="#4b4b5c" stroke-width="3"/>`).join('')}
      <path d="M${w * 0.44} ${h * 0.45} q0 ${h * 0.2} ${w * 0.06} ${h * 0.2} q${w * 0.06} 0 ${w * 0.06} -${h * 0.2}" stroke="#6b6b7d" stroke-width="6" fill="none"/>
      <rect x="${w * 0.497}" y="${h * 0.65}" width="8" height="${h * 0.12}" fill="#6b6b7d"/><rect x="${w * 0.46}" y="${h * 0.77}" width="${w * 0.08}" height="8" rx="4" fill="#6b6b7d"/>
      <circle cx="${w * 0.5}" cy="${h * 0.4}" r="${h * 0.35}" fill="${C.crimson}" opacity="0.1" filter="url(#blur30)"/>`, { sky: ['#07070b', '#13131b'], glow: { x: 0.5, y: 0.45, r: 0.5, c: C.crimson, o: 0.12 } })
  },
}

// ---------- render ----------
async function render(page, svg, w, h, file) {
  await page.setViewportSize({ width: w, height: h })
  await page.setContent(`<!doctype html><html><body style="margin:0;background:#000">${svg}</body></html>`)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  await page.screenshot({ path: file, type: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: w, height: h } })
  console.log('wrote', path.relative(process.cwd(), file), Math.round(fs.statSync(file).size / 1024) + 'KB')
}

const only = process.argv[2]
const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })
for (const [slug, set] of Object.entries(SETS)) {
  if (only && !slug.startsWith(only) && only !== 'shared') continue
  if (only === 'shared') break
  await render(page, set.cover(1600, 900), 1600, 900, path.join(OUT, slug, 'cover.jpg'))
  if (set.scene) await render(page, set.scene(1600, 640), 1600, 640, path.join(OUT, slug, 'scene.jpg'))
}
if (!only || only === 'shared') {
  await render(page, SHARED.documentary(1600, 520), 1600, 520, path.join(OUT, 'shared', 'documentary.jpg'))
  await render(page, SHARED.podcasts(1600, 520), 1600, 520, path.join(OUT, 'shared', 'podcasts.jpg'))
}
fs.writeFileSync(path.join(OUT, 'alt-text.json'), JSON.stringify(Object.fromEntries(Object.entries(SETS).map(([k, v]) => [k, { cover: v.alt, scene: v.sceneAlt }])), null, 2) + '\n')
await browser.close()
