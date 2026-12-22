/* Leitor de documentos no aparelho (sem enviar a imagem a lugar nenhum).
   Localiza o texto (PP-OCR, detecção) e lê cada linha (PP-OCR, alfabeto latino), em WebAssembly, num worker.
   Os arquivos desta pasta são baixados uma vez, no primeiro uso, e ficam guardados pelo service worker.
   Só reconhece caracteres: não interpreta, não completa e não corrige o que leu. */
const BASE = new URL('./', import.meta.url).href;
let pronto = null, trab = null, seq = 0; const espera = new Map(), dic = [];
function pede(m, transf) { return new Promise((ok, ko) => { const id = ++seq; espera.set(id, { ok, ko, prog: m.prog }); delete m.prog; m.id = id; trab.postMessage(m, transf || []); }); }
export function carrega(prog) {
  return pronto = pronto || (async () => {
    if (typeof DecompressionStream === 'undefined' || typeof Worker === 'undefined') throw Error('navegador sem suporte');
    trab = new Worker(BASE + 'trabalho.js', { type: 'module' });
    trab.onerror = e => { const x = Error('leitor: ' + (e.message || 'falha ao iniciar')); espera.forEach(p => p.ko(x)); espera.clear(); pronto = null; };
    trab.onmessage = e => { const p = espera.get(e.data.id); if (!p) return; if (e.data.prog) return p.prog && p.prog(e.data.prog); espera.delete(e.data.id); e.data.erro ? p.ko(Error(e.data.erro)) : p.ok(e.data); };
    const r = await pede({ t: 'inicia', prog });
    dic.length = 0; dic.push('', ...r.dic, ' ');
  })().catch(e => { pronto = null; if (trab) { trab.terminate(); trab = null; } throw e; });
}
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function tensor(c, med, dp) { const { width: w, height: h } = c, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, n = w * h, f = new Float32Array(3 * n);
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) f[k * n + i] = (d[i * 4 + 2 - k] / 255 - med[k]) / dp[k]; return f; }
/* inclinação do conjunto das linhas: a caixa reta de uma linha torta pega a linha vizinha */
function caixas(p, w, h, src) { const v = new Uint8Array(w * h), o = [];
  for (let i = 0; i < w * h; i++) { if (v[i] || p[i] < .3) continue; const q = [i]; v[i] = 1; let x0 = w, x1 = 0, y0 = h, y1 = 0, s = 0, n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    while (q.length) { const j = q.pop(), x = j % w, y = (j - x) / w; n++; s += p[j]; sx += x; sy += y; sxx += x * x; sxy += x * y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let k = 0; k < 4; k++) { const X = x + (k === 0) - (k === 1), Y = y + (k === 2) - (k === 3), z = Y * w + X; if (X >= 0 && X < w && Y >= 0 && Y < h && !v[z] && p[z] >= .3) { v[z] = 1; q.push(z); } } }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (n < 20 || bh < 4 || s / n < .55) continue;
    const va = sxx - sx * sx / n, inc = va > 0 ? (sxy - sx * sy / n) / va : 0, g = bw * bh * 1.6 / (2 * (bw + bh)), X0 = Math.max(0, x0 - g), Y0 = Math.max(0, y0 - g), X1 = Math.min(w, x1 + g), Y1 = Math.min(h, y1 + g), kx = src.width / w, ky = src.height / h;
    o.push({ x: X0 * kx, y: Y0 * ky, w: (X1 - X0) * kx, h: (Y1 - Y0) * ky, inc: Math.atan(inc * ky / kx), razao: bw / bh }); }
  return o; }
function linhas(o) { o.sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2); const L = [];
  for (const b of o) { const l = L[L.length - 1]; if (l && Math.abs(l.c - (b.y + b.h / 2)) < Math.min(b.h, l.h) * .5) l.b.push(b); else L.push({ c: b.y + b.h / 2, h: b.h, b: [b] }); }
  return L.map(l => l.b.sort((a, b) => a.x - b.x)); }
async function localiza(src) { const e = Math.min(1, 1280 / Math.max(src.width, src.height)), w = Math.max(32, Math.round(src.width * e / 32) * 32), h = Math.max(32, Math.round(src.height * e / 32) * 32), c = tela(w, h);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); const f = tensor(c, [.485, .456, .406], [.229, .224, .225]);
  const r = await pede({ t: 'det', d: f, w, h }, [f.buffer]); return caixas(r.d, w, h, src); }
function gira(src, a) { const s = Math.abs(Math.sin(a)), k = Math.cos(a), c = tela(Math.round(src.width * k + src.height * s), Math.round(src.height * k + src.width * s)), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); x.rotate(-a); x.drawImage(src, -src.width / 2, -src.height / 2); return c; }
function decodifica(r) { const [, T, C] = r.dims; let t = '', a = 0, s = 0, n = 0; for (let i = 0; i < T; i++) { let k = 0, v = -1; for (let j = 0; j < C; j++) { const z = r.d[i * C + j]; if (z > v) { v = z; k = j; } } if (k && k !== a) { t += dic[k] || ''; s += v; n++; } a = k; } return { t: t.trim(), c: n ? s / n : 0 }; }
let fila = Promise.resolve();
/* le(canvas) → {text, confidence (0–100), words:[{text, confidence, bbox}], lines, ms} */
export function le(img, prog) { const r = fila.then(() => le1(img, prog || (() => {}))); fila = r.catch(() => {}); return r; }
async function le1(img, prog) {
  const t0 = performance.now(); await carrega(prog); prog({ fase: 'localizando', p: 0 });
  let src = img, o = await localiza(src);
  const inc = o.filter(b => b.razao > 4).map(b => b.inc).sort((a, b) => a - b), m = inc.length ? inc[inc.length >> 1] : 0;
  if (Math.abs(m) > .012 && Math.abs(m) < .35) { src = gira(src, m); o = await localiza(src); }
  const L = linhas(o), saida = [], palavras = [], total = o.length; let feitas = 0;
  for (const l of L) { const p = []; for (const b of l) {
      const w = Math.max(16, Math.min(2400, Math.round(48 * b.w / b.h))), c = tela(w, 48), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, b.x, b.y, b.w, b.h, 0, 0, w, 48);
      const f = tensor(c, [.5, .5, .5], [.5, .5, .5]), r = decodifica(await pede({ t: 'rec', d: f, w, h: 48 }, [f.buffer])); prog({ fase: 'lendo', p: ++feitas / total });
      if (!r.t || r.c < .5) continue; p.push(r);
      let at = 0; for (const z of r.t.split(/(\s+)/)) { if (z.trim()) palavras.push({ text: z, confidence: r.c * 100, bbox: { x0: b.x + b.w * at / r.t.length, x1: b.x + b.w * (at + z.length) / r.t.length, y0: b.y, y1: b.y + b.h } }); at += z.length; } }
    if (p.length) saida.push({ text: p.map(x => x.t).join('  '), confidence: Math.min(...p.map(x => x.c)) * 100 }); }
  const conf = palavras.length ? palavras.reduce((s, x) => s + x.confidence * x.text.length, 0) / palavras.reduce((s, x) => s + x.text.length, 0) : 0;
  return { text: saida.map(x => x.text).join('\n'), confidence: conf, words: palavras, lines: saida, ms: Math.round(performance.now() - t0) };
}
