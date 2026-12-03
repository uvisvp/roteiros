'use strict';
/* Uso sem internet (auditoria de 03/12/2026, P1): o worker passa a guardar o
   aplicativo na instalação (sw.js). A casca pergunta ao worker se esta cópia
   já abre sem rede e, com conexão, pede que ele a prepare; o rodapé mostra o
   estado ("Pronto para uso sem internet"). Idempotente.
   Uso: node scripts/repack-offline.cjs */
const fs = require('node:fs'), path = require('node:path');
const file = path.join(__dirname, '..', 'index.html');
let html = fs.readFileSync(file, 'utf8');
const troca = (de, para, rot) => { if (html.includes(para)) return; const n = html.split(de).length - 1; if (n !== 1) throw Error('Trecho ' + rot + ' encontrado ' + n + ' vezes'); html = html.replace(de, () => para); };

troca('id="versao-estado" type="button">Verificar atualização</button></span>',
  'id="versao-estado" type="button">Verificar atualização</button><span id="offline-estado" role="status" style="font-size:12px;color:#5b6b78"></span></span>',
  'rodapé offline');

const REG = "registroSW = navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => null);\n    }";
troca(REG, REG + `

    /* Uso sem internet: o worker guarda o app na instalação. Com conexão, a casca
       pede que ele confira (e, se faltar, baixe) a cópia local; sem conexão, só pergunta. */
    function marcaOffline(estado) {
      const el = document.getElementById('offline-estado');
      if (!el) return;
      el.dataset.estado = estado;
      el.textContent = estado === 'pronto' ? '· Pronto para uso sem internet'
        : estado === 'preparando' ? '· Preparando uso sem internet…'
        : '· Abra uma vez com internet para usar sem conexão';
    }
    if (registroSW && navigator.serviceWorker && navigator.serviceWorker.ready && navigator.serviceWorker.ready.then) {
      navigator.serviceWorker.addEventListener('message', e => {
        const d = e.data || {};
        if (d.tipo === 'STATUS_OFFLINE') marcaOffline(d.pronto ? 'pronto' : (navigator.onLine === false ? 'pendente' : 'preparando'));
      });
      navigator.serviceWorker.ready.then(reg => {
        const w = navigator.serviceWorker.controller || (reg && reg.active);
        if (!w) return;
        const online = navigator.onLine !== false;
        if (online) marcaOffline('preparando');
        w.postMessage({ tipo: online ? 'PREPARAR_OFFLINE' : 'STATUS_OFFLINE' });
      }).catch(() => {});
    }`, 'estado offline');

fs.writeFileSync(file, html);
console.log('repack-offline: rodapé e pedido ao worker para preparar o uso sem internet.');
