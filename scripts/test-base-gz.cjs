'use strict';
/* base-gz.js + sw.js reais juntos: troca da base de .json para .json.gz sem prender o aparelho no
   dado antigo, e leitura sem internet da cópia comprimida. Uso: node scripts/test-base-gz.cjs */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib');
const site='https://uvisvp.github.io',U=site+'/base-vigilancia/dados/afe_ae/001.json',MAN=site+'/base-vigilancia/dados/manifest.json';
const publicado=new Map();let rede=true;
const publica=(u,v,gz)=>{publicado.clear();for(const x of u)publicado.set(gz?x+'.gz':x,gz?zlib.gzipSync(JSON.stringify(v)):JSON.stringify(v))};
const servidor=async r=>{const u=typeof r==='string'?r:r.url;if(!rede)throw new TypeError('sem rede');return publicado.has(u)?new Response(publicado.get(u)):new Response('nada',{status:404})};
const lojas=new Map(),chave=r=>typeof r==='string'?r:r.url;
const abre=async n=>{if(!lojas.has(n))lojas.set(n,new Map());const s=lojas.get(n);return {match:async r=>s.get(chave(r))?.clone(),put:async(r,x)=>{s.set(chave(r),x.clone())},delete:async r=>s.delete(chave(r)),keys:async()=>[...s.keys()].map(url=>({url}))}};
const caches={open:abre,keys:async()=>[...lojas.keys()],delete:async n=>lojas.delete(n),match:async r=>{for(const s of lojas.values())if(s.has(chave(r)))return s.get(chave(r)).clone()}};
const ev={};vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self:{location:{href:site+'/roteiros/sw.js',origin:site},clients:{claim(){}},skipWaiting(){},addEventListener:(n,f)=>ev[n]=f},caches,fetch:servidor,URL,Response});
const peloWorker=u=>{let p;const request={url:String(u),method:'GET',mode:'cors'};ev.fetch({request,respondWith:v=>p=v,waitUntil(){}});return Promise.resolve(p||servidor(request))};
/* cada abertura do app começa sem memória do formato */
const abreApp=()=>{const w={fetch:peloWorker};vm.runInNewContext(fs.readFileSync('base-gz.js','utf8'),{window:w,Headers,Response,Blob,Uint8Array,DecompressionStream});return async u=>{const r=await w.fetch(u);await new Promise(s=>setTimeout(s,5));return r.ok?(await r.json()).v:r.status}};
(async()=>{
  let le=abreApp();publica([U,MAN],{v:'antigo'},false);
  assert.equal(await le(U),'antigo');rede=false;assert.equal(await le(U),'antigo','sem internet, a cópia .json guardada');rede=true;
  publica([U,MAN],{v:'novo'},true);le=abreApp();
  await le(U);assert.equal(await le(U),'novo','depois da troca de formato, o dado antigo não pode ficar preso no aparelho');
  assert.equal(await le(MAN),'novo');publica([U,MAN],{v:'mais novo'},true);assert.equal(await le(MAN),'mais novo','o manifesto comprimido não pode vir do cache');
  await le(U);assert.equal(await le(U),'mais novo','o comprimido continua se atualizando');
  rede=false;le=abreApp();assert.equal(await le(U),'mais novo','sem internet, a cópia .json.gz guardada');
  assert.equal(await le(U.replace('001','002')),503,'sem internet e sem cópia: indisponível, nunca um dado vazio');
  console.log('PASS: troca para a base comprimida sem dado preso; leitura sem internet; manifesto sempre da rede.');
})().catch(e=>{console.error(e.message);process.exit(1)});
