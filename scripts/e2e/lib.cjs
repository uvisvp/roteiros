'use strict';
/* Biblioteca dos testes de ponta a ponta (navegador real, Playwright global).
   Uso: const T=require('./lib.cjs'); const {b,p,f}=await T.abre('Medicamentos','drogaria','Drogaria');
   Os testes não publicam nada; abrem o index.html local. */
const path=require('node:path'),{execSync}=require('node:child_process');
const pw=require(execSync('npm root -g').toString().trim()+'/playwright');
const INDEX='file://'+path.join(__dirname,'..','..','index.html');
const espera=ms=>new Promise(r=>setTimeout(r,ms));
async function navegador(){return pw.chromium.launch()}
async function abre(nucleo,app,titulo,qs='',opts={}){
  const b=opts.browser||await navegador();
  const p=await b.newPage({viewport:opts.viewport||{width:1000,height:1400},deviceScaleFactor:opts.dpr||1});
  const erros=[];p.on('pageerror',e=>erros.push(String(e.message).slice(0,200)));p.on('dialog',d=>d.type()==='prompt'?d.accept(opts.prompt||'Teste'):d.accept());
  await p.goto(INDEX);await p.waitForTimeout(900);
  await p.evaluate(([n,a,t,q])=>window.__cascaAbrirRoteiro(n,a,t,q),[nucleo,app,titulo,qs]);await p.waitForTimeout(opts.carga||4500);
  const f=p.frames().find(x=>x!==p.mainFrame());
  return {b,p,f,erros};
}
async function passos(f,p,lista,ms=800){for(const s of lista){await f.evaluate(s);await p.waitForTimeout(ms)}}
/* texto do relatório de cada roteiro */
const TEXTO={
  drogaria:()=>DrogariaAPI.report().blocks.map(b=>(b.x||'')+(b.k||'')+(b.v||'')+(b.rows?JSON.stringify(b.rows):'')).join('\n'),
  'farmacia-manipulacao':()=>{try{renderPreview()}catch(e){}const r=document.querySelector('#reportPreview');return r?r.innerText:''},
  /* motor roteiro-simples (academias e piscinas, vacinação): texto da aba Relatório */
  padrao:()=>{if(!window.ROTEIRO)return JSON.stringify(window.UvsPrevia?UvsPrevia.linhas():[]);const e=UvisPadrao.estado();UvisPadrao.vai({aba:'relatorio'});const r=document.querySelector('.rs-relatorio'),t=r?r.innerText:'';UvisPadrao.vai(e);return t}
};
function texto(f,app){return f.evaluate(TEXTO[app]||TEXTO.padrao)}
/* roteiro corrido (Drogaria e Atacadista): leva à etapa e ao tema pelo título, com a folha toda montada; falha se o tema não existir */
async function tema(f,p,etapa,titulo){await folha(f,p,etapa);
  const r=await f.evaluate(([k,t])=>{const e=__p2.varre().find(e=>e.k===k),x=e&&e.temas.find(x=>new RegExp(t).test(x.t));if(!x)return null;__p2.vai(k,x.id);return x.id},[etapa,titulo]);
  if(!r)throw Error('tema não encontrado na etapa '+etapa+': '+titulo);await p.waitForTimeout(500);return r}
async function folha(f,p,etapa){await f.evaluate(k=>__p2.vai(k),etapa);for(let i=0;i<60;i++){await p.waitForTimeout(150);if(!await f.evaluate(()=>__p2.estado().pendente))return}throw Error('a folha não terminou de montar')}
function falha(msg){console.error('FALHA: '+msg);process.exitCode=1}
module.exports={pw,INDEX,espera,navegador,abre,passos,texto,tema,folha,falha};
