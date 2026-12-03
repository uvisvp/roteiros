'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {unpack}=require('./integrated-html.cjs');
const {html}=unpack(),source=fs.readFileSync('sw.js','utf8');
const version=JSON.parse(fs.readFileSync('versao.json','utf8')).versao;
const origin='https://app.test/roteiros/',tick=()=>new Promise(resolve=>setImmediate(resolve));
const htmlAt=v=>'<html><head></head><script>const APP_VERSAO = \''+v+'\';</script></html>';

function workerHarness(code,{stale=false,missing=false}={}){
  const build=/const VERSAO = '([^']+)'/.exec(code)[1],events={},stores=new Map(),requests=[];
  let skips=0,offline=false;
  const key=r=>new URL(typeof r==='string'?r:r.url,origin).href;
  const fetch=async(r,options={})=>{
    const url=new URL(key(r));requests.push({url:url.href,cache:options.cache});
    if(offline)throw Error('offline');
    if(missing&&url.pathname.endsWith('icon-512.png'))return new Response('',{status:503});
    const fresh=!stale&&url.searchParams.get('__uvis_build')===build&&options.cache==='no-store';
    if(url.pathname.endsWith('/')||url.pathname.endsWith('index.html'))return new Response(htmlAt(fresh?build:'20260910-25'));
    if(url.pathname.endsWith('versao.json'))return new Response(JSON.stringify({versao:build}));
    return new Response('asset');
  };
  const open=async name=>{
    if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);
    return {put:async(r,response)=>store.set(key(r),response.clone()),match:async r=>store.get(key(r))?.clone(),keys:async()=>[...store.keys()].map(url=>({url})),delete:async r=>store.delete(key(r)),addAll:async list=>{for(const r of list)store.set(key(r),(await fetch(r)).clone());}};
  };
  const caches={open,keys:async()=>[...stores.keys()],delete:async k=>stores.delete(k),match:async r=>{for(const store of stores.values())if(store.has(key(r)))return store.get(key(r)).clone();}};
  stores.set('app-20260910-25',new Map([[origin+'index.html',new Response(htmlAt('20260910-25'))]]));
  stores.set('dados-v1',new Map([[origin+'dados/teste.json',new Response('{"preservado":true}')],['https://app.test/manualpraca/dados/outro.json',new Response('{"outro":true}')]]));
  stores.set('app-manualpraca',new Map([['https://app.test/manualpraca/index.html',new Response('praca')]]));
  stores.set('praca-v3',new Map());
  const self={location:{href:origin+'sw.js',origin:new URL(origin).origin},clients:{claim:async()=>{}},skipWaiting:()=>skips++,addEventListener:(name,fn)=>events[name]=fn};
  vm.runInNewContext(code,{self,caches,fetch,URL,Response});
  const posted=[];
  return {build,stores,requests,posted,skips:()=>skips,offline:()=>offline=true,
    install:()=>{let p;events.install({waitUntil:value=>p=value});return p;},
    activate:()=>{let p;events.activate({waitUntil:value=>p=value});return p;},
    message:tipo=>{let p;events.message({data:{tipo},source:{postMessage:m=>posted.push(m)},waitUntil:value=>p=value});return p;},
    read:async(path)=>{let p;events.fetch({request:{url:origin+path,method:'GET',mode:'navigate'},respondWith:value=>p=value});const r=await p;return r.status===200?r.text():'HTTP '+r.status;}};
}

function updaterHarness({open=false}={}){
  class Worker extends EventTarget{constructor(){super();this.state='installing';this.messages=[];}postMessage(message){this.messages.push(message);}}
  const worker=new Worker(),reg={installing:worker,waiting:null,updates:0,update:async()=>{reg.updates++;return reg;}};
  const serviceWorker=new EventTarget();serviceWorker.controller={state:'activated'};
  const registrations=[];serviceWorker.register=async(...args)=>{registrations.push(args);return reg;};
  const nodes=new Map();const element=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',hidden:true,dataset:{},setAttribute(){},classList:{contains:()=>id==='tela-app'&&open}});return nodes.get(id);};
  const reloads=[],notices=[],timers=new Set(),draft={meta:{razao:'Drogaria de teste'},answers:{recebimento:'sim'}};
  const ctx={navigator:{serviceWorker},document:{getElementById:element},location:{protocol:'https:',href:origin+'index.html',replace:url=>reloads.push(url),reload:()=>reloads.push('reload-antigo')},fetch:async()=>new Response(JSON.stringify({versao:version,banco:'11.2'})),URL,Promise,console,mostrarAviso:message=>notices.push(message),setTimeout:fn=>{timers.add(fn);return fn;},clearTimeout:fn=>timers.delete(fn),localStorage:{getItem:()=>JSON.stringify(draft),setItem:()=>{throw Error('O atualizador não pode alterar o rascunho');},removeItem:()=>{throw Error('O atualizador não pode apagar o rascunho');}}};
  const start=html.indexOf('const APP_VERSAO ='),end=html.indexOf('    if (juntar)',start);
  assert.ok(start>0&&end>start);vm.createContext(ctx);vm.runInContext(html.slice(start,end),ctx);
  return {ctx,worker,reg,serviceWorker,reloads,notices,nodes,timers,registrations,draft,installed:()=>{reg.installing=null;reg.waiting=worker;worker.state='installed';worker.dispatchEvent(new Event('statechange'));},activate:()=>{worker.state='activated';serviceWorker.controller=worker;serviceWorker.dispatchEvent(new Event('controllerchange'));}};
}

(async()=>{
  // Worker atual: a instalação guarda o shell e o próprio HTML (primeira abertura sem rede funciona).
  const current=workerHarness(source);await current.install();
  const cache=current.stores.get('roteiros-app-'+version);
  assert.ok(cache&&cache.has(origin+'manifest.webmanifest'),'O shell essencial deve estar no cache da versão');
  assert.ok(cache.has(origin+'index.html'),'A instalação já guarda o HTML: a primeira abertura offline não pode depender de nova navegação');
  assert.ok([...cache.keys()].every(k=>!k.includes('?')),'O aplicativo instalado usa endereços canônicos');
  assert.equal(current.skips(),0,'Baixar não deve ativar sem decisão do usuário');
  assert.ok(current.stores.has('app-20260910-25')&&current.stores.has('dados-v1'),'Instalar não apaga caches anteriores nem os dados');
  const antes=current.requests.length;
  assert.match(await current.read('index.html'),new RegExp("APP_VERSAO = '"+version+"'"),'A navegação entrega o HTML com a versão do worker');
  assert.equal(current.requests.length,antes,'Com o HTML da versão guardado, abrir o app não baixa os ~10 MB de novo');
  const guardado=await current.read('index.html');
  assert.ok(guardado.includes('roteiros.consultas.versao')&&guardado.includes('!=="'+version+'"'),'O cache das consultas só é invalidado uma vez por versão');
  current.offline();assert.match(await current.read('index.html'),new RegExp(version),'A leitura offline deve usar o cache da versão ativa');
  assert.match(await current.read('pagina-indisponivel'),new RegExp(version),'Fallback offline também deve usar a versão ativa');
  // Primeira abertura offline logo após instalar (sem nova navegação com rede).
  const primeira=workerHarness(source);await primeira.install();primeira.offline();
  assert.match(await primeira.read('index.html'),new RegExp(version),'Primeira abertura sem rede após a instalação deve responder 200');
  // Ativação: apaga só caches antigos dos Roteiros; preserva os de outras ferramentas do domínio e migra os dados.
  await current.activate();
  assert.ok(!current.stores.has('app-20260910-25'),'Cache antigo dos Roteiros (app-AAAAMMDD-N) é removido na ativação');
  assert.ok(current.stores.has('app-manualpraca')&&current.stores.has('praca-v3'),'Caches de outras ferramentas do domínio não são apagados');
  assert.ok(current.stores.get('roteiros-dados-v1')?.has(origin+'dados/teste.json'),'Dados dos Roteiros migram para o cache com prefixo próprio');
  assert.ok(current.stores.get('dados-v1')?.has('https://app.test/manualpraca/dados/outro.json')&&!current.stores.get('dados-v1').has(origin+'dados/teste.json'),'Do cache legado de dados só saem as entradas dos Roteiros');
  // Sem HTML guardado (instalação sem rede), o pedido da casca prepara o uso offline.
  const semHtml=workerHarness(source);await semHtml.message('PREPARAR_OFFLINE');
  assert.ok(semHtml.stores.get('roteiros-app-'+version)?.has(origin+'index.html'),'PREPARAR_OFFLINE guarda o HTML');
  assert.equal(JSON.stringify(semHtml.posted.at(-1)),JSON.stringify({tipo:'STATUS_OFFLINE',pronto:true,versao:version}));
  const status=workerHarness(source);await status.message('STATUS_OFFLINE');assert.equal(status.posted.at(-1).pronto,false,'STATUS_OFFLINE só informa, sem baixar');
  const incompleta=workerHarness(source,{missing:true});await incompleta.install();
  assert.ok(incompleta.stores.has('dados-v1'),'Falha de um arquivo do shell não derruba a instalação nem os dados');
  const ui=updaterHarness();const applying=ui.ctx.aplicaAtualizacao();await tick();
  assert.equal(ui.reg.updates,1);assert.equal(ui.reloads.length,0,'Não recarregar enquanto o worker instala');
  ui.installed();await tick();assert.equal(ui.worker.messages.length,1);assert.equal(ui.reloads.length,0,'Não recarregar antes de assumir o controle');
  ui.activate();await applying;
  assert.deepEqual(ui.reloads,[origin+'index.html?v='+version]);assert.equal(ui.registrations[0][1].updateViaCache,'none');
  assert.equal(ui.draft.meta.razao,'Drogaria de teste');assert.equal(ui.draft.answers.recebimento,'sim');

  const rejected=updaterHarness();const attempt=rejected.ctx.aplicaAtualizacao();await tick();rejected.worker.state='redundant';rejected.worker.dispatchEvent(new Event('statechange'));await attempt;
  assert.equal(rejected.reloads.length,0);assert.match(rejected.nodes.get('faixa-versao').innerHTML,/não foi concluída/);
  const pending=updaterHarness();await pending.ctx.checaVersao(true);
  assert.match(pending.nodes.get('faixa-versao').innerHTML,/Atualizar agora/,'A cópia HTML nova ainda pode precisar ativar a atualização do PWA');
  const busy=updaterHarness({open:true});await busy.ctx.aplicaAtualizacao();assert.equal(busy.reloads.length,0);assert.equal(busy.reg.updates,0);assert.equal(busy.notices.length,1);
  assert.ok(html.includes("v.textContent = 'Versão ' + APP_VERSAO"),'A tela deve mostrar a versão carregada, sem data fixa');
  console.log('PASS: shell e HTML guardados na instalação, primeira abertura offline, sem novo download do HTML, consultas invalidadas uma vez por versão, caches de outras ferramentas preservados, dados migrados, preparo offline sob pedido, instalação tolerante, espera da instalação/ativação, falha sem reload, ativação pendente, rascunho preservado e versão visível.');
})().catch(e=>{console.error(e);process.exitCode=1;});
