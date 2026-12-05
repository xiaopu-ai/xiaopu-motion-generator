// =====================================================================
// paper-desk-kit · 程序纹理(布纹 / 静态噪点),照 1.6、第 8 节实测参数
// 确定性(固定种子)、不用任何素材;同参数在一个渲染标签页里只算一次(模块级缓存 → dataURL)
// =====================================================================

export const mulberry32 = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const smooth1D = (rand: () => number, n: number, corr: number) => {
  const k = Math.ceil(n / corr) + 2;
  const pts: number[] = [];
  for (let i = 0; i < k; i++) pts.push(rand() * 2 - 1);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / corr;
    const i0 = Math.floor(t);
    const f = t - i0;
    const s = f * f * (3 - 2 * f);
    out[i] = pts[i0] * (1 - s) + pts[i0 + 1] * s;
  }
  return out;
};

export const blurGray = (src: Float32Array, w: number, h: number, sigma: number) => {
  if (sigma <= 0) return src;
  const r = Math.ceil(sigma * 3);
  const k: number[] = [];
  let s = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp((-i * i) / (2 * sigma * sigma));
    k.push(v);
    s += v;
  }
  for (let i = 0; i < k.length; i++) k[i] /= s;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) a += src[y * w + ((x + i + w) % w)] * k[i + r];
      tmp[y * w + x] = a;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) a += tmp[((y + i + h) % h) * w + x] * k[i + r];
      out[y * w + x] = a;
    }
  return out;
};

export type WeaveParams = {
  pitch: number; seed: number; wander: number; wanderCorr: number; slub: number; over: number;
  holeDepth: number; fiber: number; mottle: number; mottleCorr: number; soften: number; std: number; weave: number;
};

/** 实测调参结果:与原片中心区对数频谱相关 0.98、std 1.30% vs 1.31% */
export const WEAVE: WeaveParams = {
  pitch: 4.65, seed: 7, wander: 2.0, wanderCorr: 40, slub: 0.3, over: 0.35,
  holeDepth: 1.0, fiber: 0.8, mottle: 1.2, mottleCorr: 4, soften: 0.6, std: 0.0145, weave: 1.2,
};

/** 返回均值 0 的相对亮度起伏(std = P.std) */
export const makeWeave = (w: number, h: number, P: WeaveParams) => {
  const R = mulberry32(P.seed);
  const nx = Math.ceil(w / P.pitch) + 4;
  const ny = Math.ceil(h / P.pitch) + 4;
  const slubW = Array.from({ length: nx }, () => 1 + P.slub * (R() * 2 - 1));
  const slubF = Array.from({ length: ny }, () => 1 + P.slub * (R() * 2 - 1));
  const jx = smooth1D(R, h, P.wanderCorr);
  const jy = smooth1D(R, w, P.wanderCorr);
  const v = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ti = (x + P.wander * jx[y]) / P.pitch;
      const tj = (y + P.wander * jy[x]) / P.pitch;
      const i = Math.floor(ti);
      const j = Math.floor(tj);
      const pw = Math.sin(Math.PI * (ti - i)); // 线截面:中间亮两边暗
      const pf = Math.sin(Math.PI * (tj - j));
      const top = ((i + j) & 1) === 0
        ? pw * slubW[((i % nx) + nx) % nx] * (1 - P.over + P.over * pf) // 平纹上下交错
        : pf * slubF[((j % ny) + ny) % ny] * (1 - P.over + P.over * pw);
      const hole = (1 - pw) * (1 - pf);
      v[y * w + x] = top - P.holeDepth * hole * hole; // 经纬交角小孔
    }
  const n = w * h;
  const fib = new Float32Array(n);
  const mot = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    fib[k] = R() * 2 - 1;
    mot[k] = R() * 2 - 1;
  }
  const fibB = blurGray(fib, w, h, 0.7);
  const motB = blurGray(mot, w, h, P.mottleCorr / 2);
  let s1 = 0, s2 = 0, s3 = 0;
  for (let k = 0; k < n; k++) {
    s1 += v[k] * v[k];
    s2 += fibB[k] * fibB[k];
    s3 += motB[k] * motB[k];
  }
  const a = 1 / Math.sqrt(s1 / n), b = 1 / Math.sqrt(s2 / n), c = 1 / Math.sqrt(s3 / n);
  let mean = 0;
  for (let k = 0; k < n; k++) {
    v[k] = P.weave * v[k] * a + P.fiber * fibB[k] * b + P.mottle * motB[k] * c;
    mean += v[k];
  }
  mean /= n;
  for (let k = 0; k < n; k++) v[k] -= mean;
  const soft = blurGray(v, w, h, P.soften);
  let sd = 0;
  for (let k = 0; k < n; k++) sd += soft[k] * soft[k];
  sd = Math.sqrt(sd / n);
  for (let k = 0; k < n; k++) soft[k] *= P.std / sd;
  return soft;
};

/** 静态噪点(第 8 节):灰阶、σ 模糊后归一到 std;不逐帧跳动 */
export const makeNoise = (w: number, h: number, seed: number, std: number, sigma = 0.9) => {
  const R = mulberry32(seed);
  const v = new Float32Array(w * h);
  for (let k = 0; k < w * h; k++) v[k] = R() * 2 - 1;
  const b = blurGray(v, w, h, sigma);
  let sd = 0;
  for (let k = 0; k < w * h; k++) sd += b[k] * b[k];
  sd = Math.sqrt(sd / (w * h));
  for (let k = 0; k < w * h; k++) b[k] *= std / sd;
  return b;
};

/** 相对起伏 → 灰度图(配 mix-blend-mode:multiply):灰度 = 255·(1+hp)/(1+peak) */
const toDataUrl = (hp: Float32Array, w: number, h: number, peak: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  for (let k = 0; k < w * h; k++) {
    const g = Math.max(0, Math.min(255, (255 * (1 + hp[k])) / (1 + peak)));
    img.data[4 * k] = img.data[4 * k + 1] = img.data[4 * k + 2] = g;
    img.data[4 * k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
};

const cache = new Map<string, string>();

export const weaveUrl = (w: number, h: number, P: WeaveParams = WEAVE, peak = 0.045) => {
  const key = `weave:${w}x${h}:${JSON.stringify(P)}:${peak}`;
  if (!cache.has(key)) cache.set(key, toDataUrl(makeWeave(w, h, P), w, h, peak));
  return cache.get(key)!;
};

export const noiseUrl = (w: number, h: number, seed: number, std: number, sigma = 0.9, peak = 0.13) => {
  const key = `noise:${w}x${h}:${seed}:${std}:${sigma}:${peak}`;
  if (!cache.has(key)) cache.set(key, toDataUrl(makeNoise(w, h, seed, std, sigma), w, h, peak));
  return cache.get(key)!;
};

/** 屏幕壁纸的横向细纹(灰阶、横向 AR(1) ρ=0.6、纵向独立、相对 std 0.76%、静态)。配 multiply */
export const hNoiseUrl = (w: number, h: number, std = 0.0076, rho = 0.6, seed = 5) => {
  const key = `hnoise:${w}x${h}:${std}:${rho}:${seed}`;
  if (!cache.has(key)) {
    const R = mulberry32(seed);
    const g = () => Math.sqrt(-2 * Math.log(R() + 1e-12)) * Math.cos(2 * Math.PI * R());
    const v = new Float32Array(w * h);
    const s = Math.sqrt(1 - rho * rho);
    for (let y = 0; y < h; y++) {
      let x0 = g();
      for (let x = 0; x < w; x++) {
        x0 = rho * x0 + s * g();
        v[y * w + x] = x0 * std;
      }
    }
    cache.set(key, toDataUrl(v, w, h, 3 * std));
  }
  return cache.get(key)!;
};
