/* Worker do leitor: abre os modelos e calcula. Não acessa a rede além dos arquivos desta pasta. */
import * as ort from './ort.js';
const A = [['ort.wasm.gz', 1], ['det.onnx.gz', 1], ['rec.onnx.gz', 1], ['dic.txt', 0]];
let det, rec;
async function baixa(nome, gz, soma) { const r = await fetch(new URL(nome, import.meta.url)); if (!r.ok) throw Error('não foi possível baixar o leitor (' + nome + ' ' + r.status + ')');
  const conta = new TransformStream({ transform(p, c) { soma(p.byteLength); c.enqueue(p); } });
  /* alguns servidores já entregam o .gz descompactado: confere pelos dois primeiros bytes */
  const b = new Uint8Array(await new Response(r.body.pipeThrough(conta)).arrayBuffer());
  return gz && b[0] === 31 && b[1] === 139 ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : b; }
async function roda(s, m) { const r = (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', m.d, [1, 3, m.h, m.w]) }))[s.outputNames[0]]; return { d: r.data, dims: r.dims }; }
self.onmessage = async e => { const m = e.data; try {
    if (m.t === 'inicia') { let n = 0; const soma = b => { n += b; self.postMessage({ id: m.id, prog: { fase: 'baixando', bytes: n } }); };
      const [w, d, r, t] = await Promise.all(A.map(([x, z]) => baixa(x, z, soma))); self.postMessage({ id: m.id, prog: { fase: 'preparando', p: 0 } });
      ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = w.buffer; const o = { executionProviders: ['wasm'] };
      det = await ort.InferenceSession.create(d, o); rec = await ort.InferenceSession.create(r, o);
      const l = new TextDecoder().decode(t).replace(/\r/g, '').split('\n'); if (l[l.length - 1] === '') l.pop(); return self.postMessage({ id: m.id, dic: l }); }
    const r = await roda(m.t === 'det' ? det : rec, m), d = new Float32Array(r.d); self.postMessage({ id: m.id, d, dims: r.dims }, [d.buffer]);
  } catch (x) { self.postMessage({ id: m.id, erro: String(x && x.message || x) }); } };
