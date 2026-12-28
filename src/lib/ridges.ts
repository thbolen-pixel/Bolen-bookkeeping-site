// Draws the site's landscape at build time. Every ridge is flatter than the one
// behind it, so the last few are straight ruled lines: peaks settling into a ledger.

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise(seed: number) {
  const r = random(seed);
  const v = Array.from({ length: 256 }, r);
  return (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return v[i & 255] * (1 - u) + v[(i + 1) & 255] * u;
  };
}

/** Sharp-crested noise, 0 to 1. */
function crest(seed: number) {
  const [a, b, c] = [noise(seed), noise(seed + 91), noise(seed + 417)];
  const sharp = (n: number) => 1 - Math.abs(2 * n - 1);
  return (x: number) => sharp(a(x)) * 0.62 + sharp(b(x * 2.3)) * 0.26 + c(x * 6.1) * 0.12;
}

const n1 = (v: number) => +v.toFixed(1);
type Pt = [number, number];
const line = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('');
const close = (pts: Pt[], w: number, h: number) => `${line(pts)}L${w} ${h}L0 ${h}Z`;

function mix(stops: string[], t: number) {
  const p = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1);
  const i = Math.floor(p);
  const ch = (hex: string, k: number) => parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16);
  return '#' + [0, 1, 2].map((k) => Math.round(ch(stops[i], k) + (ch(stops[i + 1], k) - ch(stops[i], k)) * (p - i)).toString(16).padStart(2, '0')).join('');
}

export interface Ridge { fill: string; body: string; edge: string; trees: string }

export interface RidgeOptions {
  seed: number; width: number; height: number; count: number;
  top: number; bottom: number; amplitude: number; colors: string[];
  treesOn?: number[];
  /** Share of full height the ridges keep at the left edge, so text has clear sky. */
  calmLeft?: number;
  /** Where, as a share of the width, the ridges reach full height. */
  calmUntil?: number;
}

export function ridges(o: RidgeOptions): Ridge[] {
  return Array.from({ length: o.count }, (_, i) => {
    const t = o.count === 1 ? 1 : i / (o.count - 1);
    const base = o.top + (o.bottom - o.top) * t;
    const amp = o.amplitude * Math.pow(1 - t, 1.55);
    const f = crest(o.seed + i * 53);
    const step = amp < 1 ? o.width : amp < 14 ? 40 : 14;
    const calm = o.calmLeft ?? 1;
    const ease = (x: number) => { const p = Math.min(1, x / (o.width * (o.calmUntil ?? 0.6))); return calm + (1 - calm) * p * p; };
    const y = (x: number) => base - amp * ease(x) * f(x / 210 + i * 3.7);
    const pts: Pt[] = [];
    for (let x = 0; x <= o.width + step - 1; x += step) pts.push([Math.min(x, o.width), y(x)]);
    let trees = '';
    if (o.treesOn?.includes(i)) {
      const r = random(o.seed + i);
      const stand = noise(o.seed + i + 7);
      for (let x = 4; x < o.width; x += 5 + r() * 9) {
        if (stand(x / 90) < 0.47) continue;
        const h = 11 + r() * 17 * (0.6 + i * 0.12);
        const w = h * 0.3;
        const b = y(x) + 3;
        trees += `M${n1(x - w)} ${n1(b)}L${n1(x - w * 0.45)} ${n1(b - h * 0.45)}H${n1(x - w * 0.7)}L${n1(x)} ${n1(b - h)}L${n1(x + w * 0.7)} ${n1(b - h * 0.45)}H${n1(x + w * 0.45)}L${n1(x + w)} ${n1(b)}Z`;
      }
    }
    return { fill: mix(o.colors, t), body: close(pts, o.width, o.height), edge: line(pts), trees };
  });
}

/** Mt. Shasta seen from the south, with Shastina on its left shoulder. */
export function shasta(cx: number, base: number, height: number) {
  const rough = noise(12);
  const fine = noise(44);
  const gully = noise(77);
  const s = height / 300;
  const cone = (d: number, h: number, w: number) => h * Math.exp(-Math.pow(Math.abs(d) / w, 1.18));
  const h = (x: number) => {
    const d = (x - cx) / s;
    const main = Math.min(cone(d, 322, 212), 300 - Math.abs(d) * 0.42);
    const shastina = Math.min(cone(d + 138, 246, 150), 232 - Math.abs(d + 138) * 0.5);
    return (Math.max(main, shastina) + (rough(x / 17) - 0.5) * 9 + (fine(x / 7) - 0.5) * 4) * s;
  };
  const pts: Pt[] = [];
  const [from, to] = [cx - 640 * s, cx + 640 * s];
  for (let x = from; x <= to; x += 7) pts.push([x, base - h(x)]);
  const body = `${line(pts)}L${n1(to)} ${base + 80}L${n1(from)} ${base + 80}Z`;

  // Snow follows the skyline and thins out into gullies below. Where the skyline
  // drops under the snow line the two edges meet, so the shape closes by itself.
  const snowLine = (x: number) => base - (122 + (gully(x / 15) - 0.5) * 66 + (gully(x / 47 + 40) - 0.5) * 30) * s;
  const zone = pts.filter(([x]) => Math.abs(x - cx + 50 * s) < 330 * s);
  const snow = `${line(zone)}${[...zone].reverse().map(([x, y]) => `L${n1(x)} ${n1(Math.max(y, snowLine(x)))}`).join('')}Z`;

  // The sun is low on the left, so the ground right of each summit is in shade.
  const shade = (peak: number, until: number, lean: number) => {
    const right = pts.filter(([x]) => x >= peak && x <= until);
    const y0 = right[0][1];
    const back: Pt[] = Array.from({ length: 11 }, (_, k) => {
      const t = (k + 1) / 11;
      return [right[0][0] + (lean * t + (gully(k * 1.7 + peak) - 0.5) * 34 * Math.min(1, t * 2)) * s, y0 + (base + 40 - y0) * t];
    });
    const last = right[right.length - 1];
    const floor = until > cx + 300 * s ? `L${n1(last[0])} ${base + 40}` : '';
    return `${line(right)}${floor}${back.reverse().map(([x, y]) => `L${n1(x)} ${n1(y)}`).join('')}Z`;
  };
  const saddle = pts.filter(([x]) => x > cx - 138 * s && x < cx - 20 * s).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  return { body, snow, shade: shade(cx, to, 46) + shade(cx - 138 * s, saddle, 26) };
}
