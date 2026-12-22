/* Service worker — Inspeção Sanitária / UVIS */
'use strict';

const VERSAO = '20261222-7';
/* Prefixo exclusivo dos Roteiros: o domínio uvisvp.github.io hospeda outras
   ferramentas (ex.: Manual da Praça), e o worker não pode apagar caches delas. */
const PREFIXO = 'roteiros-';
const CACHE_APP = PREFIXO + 'app-' + VERSAO;
const CACHE_DADOS = PREFIXO + 'dados-v1';
/* Leitor de documentos: baixado no primeiro uso e guardado à parte, para não ser baixado de novo a cada versão.
   A pasta leva o número do leitor; ao trocar de número, o anterior sai deste cache. */
const CACHE_LEITOR = PREFIXO + 'leitor';
const PASTA_LEITOR = new URL('./leitor/1/', self.location.href).href;
/* Bibliotecas externas com versão fixa no endereço (leitura de PDF, planilhas): guardadas após o primeiro uso. */
const LIB_FIXA = /^https:\/\/(cdn\.jsdelivr\.net\/npm|unpkg\.com)\/[^?]+@\d+\.\d+\.\d+\//;
const ESCOPO = new URL('./', self.location.href).href;
/* Cópias das bibliotecas de PDF, Word, código de barras e QR Code (cerca de 0,7 MB): guardadas na instalação, para
   funcionarem sem internet desde o início. Quem as entrega aos roteiros é leitor/bibliotecas.js. */
const PASTA_LIBS = ESCOPO + 'bibliotecas/';
const LIBS = ['pdf-3.11.174.min.js', 'pdf.worker-3.11.174.min.js', 'jszip-3.10.1.min.js', 'jsqr-1.4.0.js', 'zxing-library-0.21.3.min.js', 'zxing-browser-0.1.5.min.js'];
async function guardaLibs() {
  const cache = await caches.open(CACHE_LEITOR);
  await Promise.all(LIBS.map(async n => {
    try { if (await cache.match(PASTA_LIBS + n)) return; const r = await fetch(PASTA_LIBS + n); if (r.ok && r.status === 200) await cache.put(PASTA_LIBS + n, r); } catch (_) {}
  }));
}
/* Nomes usados pelos Roteiros até 20261125-2: migrados na ativação, sem varrer o domínio. */
const LEGADO_APP = /^app-\d{8}-\d+$/;
const LEGADO_DADOS = 'dados-v1';
const INDEX = new URL('./index.html', self.location.href).href;
const CHAVE_CONSULTAS = 'roteiros.consultas.versao';

const ESSENCIAIS = [
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './central-afe-ae-fix.js',
  './central-nomes-medicamentos.js'
];

/* Baixa o HTML desta versão e o marca com a versão do worker. O cache das
   consultas (resultados de busca nas bases da Anvisa) é invalidado uma única
   vez por versão, e não a cada abertura do app. */
async function baixaIndex() {
  const u = new URL('./index.html', self.location.href);
  u.searchParams.set('__uvis_build', VERSAO);
  const r = await fetch(u.href, { cache: 'no-store' });
  if (!r || !r.ok) return null;
  let texto = await r.text();
  texto = texto.replace(/const APP_VERSAO\s*=\s*['"][^'"]+['"];/,
                        "const APP_VERSAO = '" + VERSAO + "';");
  texto = texto.replace('</head>',
    '<script>try{if(localStorage.getItem("' + CHAVE_CONSULTAS + '")!=="' + VERSAO + '"){'
    + 'localStorage.removeItem("visa.consulta.cache.ttl.v1");indexedDB.deleteDatabase("uvis-consultas");'
    + 'localStorage.setItem("' + CHAVE_CONSULTAS + '","' + VERSAO + '")}}catch(e){}<\/script></head>');
  return new Response(texto, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

async function guardaIndex(cache) {
  try {
    const nova = await baixaIndex();
    if (!nova) return null;
    await cache.put(INDEX, nova.clone());
    return nova;
  } catch (_) { return null; }
}

async function prontoOffline() {
  const cache = await caches.open(CACHE_APP);
  return !!(await cache.match(INDEX));
}

/* Instalação: guarda o shell e o próprio aplicativo. Sem o HTML no cache, a
   primeira abertura sem rede falhava mesmo com o worker instalado. Uma falha
   de download não derruba a instalação: a navegação seguinte tenta de novo. */
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_APP);
    for (const caminho of ESSENCIAIS) {
      try {
        const u = new URL(caminho, self.location.href);
        u.searchParams.set('__uvis_build', VERSAO);
        const r = await fetch(u.href, { cache: 'no-store' });
        if (r.ok) await cache.put(new URL(caminho, self.location.href).href, r.clone());
      } catch (_) {}
    }
    await guardaIndex(cache);
    await guardaLibs();
  })());
});

async function migraDadosLegados() {
  const nomes = await caches.keys();
  if (!nomes.includes(LEGADO_DADOS)) return;
  const antigo = await caches.open(LEGADO_DADOS), novo = await caches.open(CACHE_DADOS);
  const pedidos = await antigo.keys();
  for (const req of pedidos) {
    const url = typeof req === 'string' ? req : req.url;
    if (!url.startsWith(ESCOPO)) continue;
    const r = await antigo.match(req);
    if (r && !(await novo.match(req))) await novo.put(req, r);
    await antigo.delete(req);
  }
  if (!(await antigo.keys()).length) await caches.delete(LEGADO_DADOS);
}

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes.map(n =>
      ((n.startsWith(PREFIXO + 'app-') && n !== CACHE_APP) || LEGADO_APP.test(n)) ? caches.delete(n) : null));
    try { await migraDadosLegados(); } catch (_) {}
    try { const l = await caches.open(CACHE_LEITOR); for (const q of await l.keys()) if (LIB_FIXA.test(q.url) || q.url.startsWith(PASTA_LIBS) && !LIBS.includes(q.url.slice(PASTA_LIBS.length)) || q.url.startsWith(ESCOPO + 'leitor/') && !q.url.startsWith(PASTA_LEITOR)) await l.delete(q); } catch (_) {}
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  const dado = event.data || {};
  const responde = msg => { try { event.source && event.source.postMessage(msg); } catch (_) {} };
  if (dado.tipo === 'ATUALIZAR_AGORA') self.skipWaiting();
  if (dado.tipo === 'VERSAO_SW') responde({ tipo: 'VERSAO_SW', versao: VERSAO });
  if (dado.tipo === 'LIMPAR_DADOS') event.waitUntil(caches.delete(CACHE_DADOS));
  if (dado.tipo === 'STATUS_OFFLINE' || dado.tipo === 'PREPARAR_OFFLINE') {
    event.waitUntil((async () => {
      let pronto = await prontoOffline();
      if (!pronto && dado.tipo === 'PREPARAR_OFFLINE') {
        await guardaIndex(await caches.open(CACHE_APP));
        pronto = await prontoOffline();
      }
      responde({ tipo: 'STATUS_OFFLINE', pronto, versao: VERSAO });
    })());
  }
});

function semCache(path) {
  return /\/versao\.json$/.test(path) || /\/dados\/manifest\.json(\.gz)?$/.test(path);
}
function ehHTMLPrincipal(url, req) {
  return req.mode === 'navigate' || /\/index\.html$/.test(url.pathname) || /\/roteiros\/$/.test(url.pathname);
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.href.startsWith(ESCOPO + 'leitor/') || url.href.startsWith(PASTA_LIBS) || LIB_FIXA.test(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_LEITOR), guardado = await cache.match(url.href);
      if (guardado) return guardado;
      /* com CORS para saber se veio certo: uma página de erro não pode ficar guardada como se fosse a biblioteca */
      const r = url.origin === self.location.origin ? await fetch(req) : await fetch(url.href, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(req));
      if (r && r.ok && r.status === 200) event.waitUntil(cache.put(url.href, r.clone()).catch(() => {}));
      return r;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (semCache(url.pathname)) {
    event.respondWith(fetch(req, { cache: 'no-store' }).catch(() => caches.match(req)));
    return;
  }

  if (url.pathname.includes('/dados/')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_DADOS);
      const guardado = await cache.match(req);
      const rede = fetch(req).then(r => {
        if (r && r.ok) cache.put(req, r.clone());
        /* saiu do ar (ex.: a base passou a publicar só .json.gz): a cópia antiga não pode valer para sempre */
        else if (r && r.status === 404) return cache.delete(req).then(() => r);
        return r;
      }).catch(() => null);
      return guardado || await rede || new Response('{}', {status:503,headers:{'Content-Type':'application/json'}});
    })());
    return;
  }

  /* HTML principal: o cache é da versão do worker (CACHE_APP), então a cópia
     guardada já é a versão corrente. Só vai à rede se ela ainda não estiver
     guardada; a troca de versão chega por um worker novo (sw.js com outra
     VERSAO), que guarda o HTML novo na instalação. */
  if (ehHTMLPrincipal(url, req)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_APP);
      const guardado = await cache.match(INDEX);
      if (guardado) return guardado;
      const nova = await guardaIndex(cache);
      if (nova) return nova;
      return (await caches.match(INDEX)) ||
             new Response('Aplicativo indisponível sem internet: abra-o uma vez com conexão para guardá-lo neste aparelho.',
                          {status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}});
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_APP);
    const guardado = await cache.match(req);
    if (guardado) return guardado;
    const r = await fetch(req);
    if (r && r.ok && r.type === 'basic') cache.put(req, r.clone());
    return r;
  })());
});
