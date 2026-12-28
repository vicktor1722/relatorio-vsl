/* ============================================================
   app.js — Relatório de Campo · VSL
   UI estilo WhatsApp: captura de foto/vídeo com GPS e talhão (KML),
   armazenamento offline e sincronização com o servidor da VSL.
   ============================================================ */
(function (global) {
  'use strict';

  const $ = function (s) { return document.querySelector(s); };
  const $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  const st = {
    rel: null,            // visita aberta (a que recebe os registros de agora)
    visitas: [],          // todas as visitas da conversa (mesma fazenda)
    itens: [],            // registros de todas as visitas, em ordem
    pos: null,            // última posição GPS
    cfg: { qualidade: 0.82, video: 720 },
    stream: null,
    facing: 'environment',
    recorder: null,
    chunks: [],
    gravando: false,
    tRec: null,
    urls: []              // object URLs a revogar
  };

  /* ---------------- utilidades ---------------- */
  function hora(iso) {
    const d = new Date(iso);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function dataExt(iso) {
    const d = new Date(iso);
    const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    const hoje = new Date();
    const mesmo = function (a, b) { return a.toDateString() === b.toDateString(); };
    if (mesmo(d, hoje)) return 'Hoje';
    const ontem = new Date(hoje.getTime() - 86400000);
    if (mesmo(d, ontem)) return 'Ontem';
    return String(d.getDate()).padStart(2, '0') + ' ' + meses[d.getMonth()] + ' ' + d.getFullYear();
  }
  function mmss(s) {
    s = Math.round(s || 0);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function bytesFmt(b) {
    if (!b) return '0 B';
    const u = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(u.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
    return (b / Math.pow(1024, i)).toFixed(i ? 1 : 0) + ' ' + u[i];
  }
  function toast(msg, ms, aoTocar) {
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    if (aoTocar) {
      el.classList.add('clicavel');
      el.onclick = function () { el.remove(); aoTocar(); };
    }
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, ms || 2600);
    return el;
  }
  function objURL(blob) { const u = URL.createObjectURL(blob); st.urls.push(u); return u; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function abrir(id) { $('#' + id).classList.remove('oculto'); }
  function fechar(id) { $('#' + id).classList.add('oculto'); }

  /* ---------------- GPS ---------------- */
  /* Altura real da janela. No navegador de dentro do WhatsApp/Instagram a barra
     de baixo cobre parte da tela e o botão da câmera ficava cortado. */
  function medirAltura() {
    const vv = window.visualViewport;
    const h = ((vv && vv.height) || window.innerHeight) / (window.ZOOM_CEL || 1);   // "Site para computador": a página está aumentada
    const raiz = document.documentElement;
    if (h) raiz.style.setProperty('--altura', Math.round(h) + 'px');
    // iPhone: com o teclado aberto a janela visível desliza; folhas e telas
    // precisam acompanhar o topo dela, senão o texto fica longe do teclado.
    raiz.style.setProperty('--topo', Math.round((vv && vv.offsetTop) || 0) + 'px');
    st.altMax = Math.max(st.altMax || 0, h || 0);
    raiz.classList.toggle('teclado', !!h && h < st.altMax - 150);
  }
  function ligarMedidaDeAltura() {
    medirAltura();
    window.addEventListener('resize', medirAltura);
    window.addEventListener('orientationchange', function () { setTimeout(medirAltura, 250); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', medirAltura);
    if (window.visualViewport) window.visualViewport.addEventListener('scroll', medirAltura);
    // o Safari muda a altura logo depois de abrir
    setTimeout(medirAltura, 300);
    setTimeout(medirAltura, 1200);
  }

  function iniciarGPS() {
    if (!navigator.geolocation) { $('#txtGps').textContent = 'GPS indisponível'; return; }
    if (st.vigiaGps != null) { try { navigator.geolocation.clearWatch(st.vigiaGps); } catch (e) {} }
    st.vigiaGps = navigator.geolocation.watchPosition(function (p) {
      st.pos = {
        lat: p.coords.latitude, lon: p.coords.longitude,
        acc: p.coords.accuracy, alt: p.coords.altitude, t: p.timestamp
      };
      atualizarGPS(); esconderAvisoGps();
      if (!st.climaPeloGps) { st.climaPeloGps = true; climaApp(); }
      // último lugar conhecido: a previsão do tempo abre na hora, mesmo antes do GPS responder
      try { localStorage.setItem('vsl-ult-pos', JSON.stringify({ lat: st.pos.lat, lon: st.pos.lon, t: Date.now() })); } catch (e) {}
    }, function (err) {
      $('#dotGps').className = 'dot ruim';
      st.gpsNegado = err.code === 1;
      $('#txtGps').textContent = 'GPS: ' + (st.gpsNegado ? 'permissão negada · toque' : 'sem sinal · toque');
      if (!st.pos) mostrarAvisoGps();
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  }

  // aviso pequeno quando não há localização: "Ativar" pede a localização no toque — no Android, com o GPS
  // do celular desligado, o próprio sistema abre a janela para ligar; com a permissão bloqueada, explica onde liberar
  function esconderAvisoGps() { const a = document.getElementById('avisoGps'); if (a) a.remove(); }
  function mostrarAvisoGps() {
    if (st.avisoGpsFechado || st.pos || document.getElementById('avisoGps')) return;
    const a = document.createElement('div'); a.id = 'avisoGps'; a.className = 'aviso-gps';
    a.innerHTML = '<span class="ag-txt">📍 Localização desligada</span><button type="button" class="ag-on">Ativar</button><button type="button" class="ag-x" aria-label="Fechar">✕</button>';
    a.querySelector('.ag-x').onclick = function () { st.avisoGpsFechado = true; a.remove(); };
    a.querySelector('.ag-on').onclick = function () {
      const txt = a.querySelector('.ag-txt');
      txt.textContent = '📍 Ligando a localização…';
      navigator.geolocation.getCurrentPosition(function (p) {
        st.pos = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude, t: p.timestamp || Date.now() };
        st.gpsNegado = false; atualizarGPS(); esconderAvisoGps(); iniciarGPS();
        toast('Localização ativada ✓');
      }, function (err) {
        if (err && err.code === 1) {
          st.gpsNegado = true;
          const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
          a.classList.add('aberto'); a.querySelector('.ag-on').textContent = 'De novo';
          if (ios) { txt.textContent = '📍 Libere em Ajustes › Privacidade › Localização › Safari › Ao usar'; return; }
          // Android: se o site não está bloqueado e mesmo assim negou na hora, quem não tem a permissão é o
          // próprio Chrome (permissão do Android) — o app instalado usa a localização do Chrome
          const porChrome = '📍 Libere para o Chrome: Configurações do celular › Apps › Chrome › Permissões › Localização › Permitir (e ligue a Localização do celular)';
          const peloSite = '📍 No Chrome: ⋮ › Configurações › Configurações de sites › Localização › amvs.ia.br › Permitir';
          txt.textContent = porChrome;
          if (navigator.permissions && navigator.permissions.query) {
            navigator.permissions.query({ name: 'geolocation' }).then(function (q) { txt.textContent = q.state === 'denied' ? peloSite : porChrome; }).catch(function () {});
          }
        } else {
          txt.textContent = '📍 Sem sinal ainda · vá para um lugar aberto';
          a.querySelector('.ag-on').textContent = 'De novo';
        }
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    };
    document.body.appendChild(a);
  }

  // iPhone: a localização de site fica em "Perguntar" até a pessoa mudar nos Ajustes (nenhum site consegue
  // gravar "sempre permitir"). Enquanto estiver perguntando, mostra como deixar liberado — até 3 vezes.
  async function dicaLocalizacaoIphone() {
    try {
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (!ios || !navigator.permissions || !navigator.permissions.query) return;
      const vezes = Number(localStorage.getItem('vsl-dica-gps') || 0);
      if (vezes >= 3) return;
      const p = await navigator.permissions.query({ name: 'geolocation' });
      if (p.state !== 'prompt') return;          // já liberado (ou negado de vez): não incomoda
      localStorage.setItem('vsl-dica-gps', String(vezes + 1));
      setTimeout(function () {
        if (document.getElementById('dicaGps')) return;
        const d = document.createElement('div'); d.id = 'dicaGps';
        d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(86px + env(safe-area-inset-bottom,0px));z-index:9997;background:#14532D;color:#fff;border-radius:12px;padding:12px 14px;font-size:14px;line-height:1.35;box-shadow:0 4px 16px rgba(0,0,0,.3)';
        d.innerHTML = '<b>📍 Para o iPhone parar de perguntar a localização</b><br>' +
          'Ajustes → Apps → Safari → <b>Localização</b> → <b>Permitir</b>.<br>' +
          '<span style="opacity:.85;font-size:12.5px">Ou no Safari: toque em <b>aA</b> ao lado do endereço → Ajustes do Site → Localização → Permitir.</span>' +
          '<div style="text-align:right;margin-top:8px"><button style="background:#fff;color:#14532D;border:0;border-radius:8px;padding:7px 14px;font-weight:700">Entendi</button></div>';
        d.querySelector('button').onclick = function () { try { localStorage.setItem('vsl-dica-gps', '3'); } catch (e) {} d.remove(); };
        document.body.appendChild(d);
      }, 2500);
    } catch (e) { /* sem a API de permissões: segue normal */ }
  }

  // toque na faixa do GPS: tenta de novo e explica como liberar
  function ligarToqueGps() {
    const alvo = $('#txtGps').closest('.pill') || $('#txtGps');
    alvo.style.cursor = 'pointer';
    alvo.addEventListener('click', function () {
      if (st.pos) { toast('GPS ativo: ±' + Math.round(st.pos.acc || 0) + ' m'); return; }
      iniciarGPS();
      if (st.gpsNegado) {
        toast('Libere a localização: Ajustes do celular → Safari/Chrome → Localização → Permitir. Depois recarregue.', 6000);
      } else {
        toast('Procurando satélites… fique a céu aberto por alguns segundos.', 4000);
      }
    });
  }

  function atualizarGPS() {
    if (!st.pos) return;
    const acc = st.pos.acc || 99;
    const dot = $('#dotGps');
    dot.className = 'dot ' + (acc <= 10 ? 'ok' : acc <= 30 ? 'medio' : 'ruim');
    const t = talhaoAtual();
    $('#txtGps').textContent = '±' + Math.round(acc) + ' m' + (t ? ' · ' + t.nome : '');
    const cg = $('#camGeo');
    if (cg) cg.textContent = '📍 ±' + Math.round(acc) + ' m' + (t ? ' · ' + t.nome : ' · fora dos talhões');
    if (st.rel) $('#subtituloRel').textContent = subtitulo();
  }

  function talhaoAtual() {
    if (!st.pos || !st.rel || !st.rel.talhoes) return null;
    return Geo.talhaoDoPonto(st.pos.lon, st.pos.lat, st.rel.talhoes);
  }

  function subtitulo() {
    if (!st.rel) return 'Toque em ☰ para criar';
    const t = talhaoAtual();
    const n = (st.rel.talhoes && st.rel.talhoes.features || []).length;
    const v = (st.visitas || []).length;
    return [st.rel.safra ? 'Safra ' + st.rel.safra : null,
            v > 1 ? v + ' visitas' : null,
            n ? n + ' talhões' : 'sem KML',
            t ? '📍 ' + t.nome : null].filter(Boolean).join(' · ');
  }

  /* ---------------- sync status ---------------- */
  function atualizarSync() {
    Promise.all([DB.pendentes(), DB.all('relatorios')]).then(function (r) {
      const p = r[0];
      const fila = r[1].filter(function (x) { return x.na_fila && x.status !== 'publicado'; }).length;
      const dot = $('#dotSync'), txt = $('#txtSync');
      const sufixo = fila ? ' · ' + fila + ' relat.' : '';
      if (!navigator.onLine) {
        dot.className = 'dot medio';
        txt.textContent = 'offline · ' + p.length + ' na fila' + sufixo;
        return;
      }
      if (p.length === 0 && !fila) { dot.className = 'dot ok'; txt.textContent = 'sincronizado'; return; }
      dot.className = 'dot medio';
      txt.textContent = (p.length ? p.length + ' para enviar' : 'enviando') + sufixo;
    });
  }

  /* ---------------- conversa (uma por fazenda) ----------------
     Cada fazenda tem uma conversa só. Dentro dela ficam as visitas, uma embaixo
     da outra. Visita finalizada fica trancada; a próxima continua na mesma tela. */

  function chaveConversa(r) {
    return r.fazenda_id || ('nome:' + String(r.fazenda || '').trim().toLowerCase());
  }

  function visitaFechada(r) {
    return !!(r && (r.status === 'publicado' || r.na_fila));
  }

  async function visitasDa(rel) {
    if (!rel) return [];
    const k = chaveConversa(rel);
    const visitas = (await DB.all('relatorios')).filter(function (r) { return chaveConversa(r) === k; });
    // visita em aberto leva a data do primeiro registro (uma visita criada e deixada vazia não fica com a data antiga)
    let mudou = false;
    for (const v of visitas) {
      if (visitaFechada(v)) continue;
      const itens = await DB.itensDoRelatorio(v.id);
      if (!itens.length) continue;
      const dia = diaISO(itens[0].capturado_em);
      if (dia && v.data_inicio !== dia) { v.data_inicio = dia; await DB.put('relatorios', v); mudou = true; }
    }
    if (mudou && navigator.onLine) Sync.sincronizar();
    // ordem: data da visita e, no mesmo dia, a criação
    // (a nuvem grava "2026-10-21 15:00:00" e o aparelho "2026-10-21T15:00:00Z": iguala antes de comparar)
    const chave = function (r) {
      const criado = String(r.criado_em || '').replace(' ', 'T');
      return (r.data_inicio || criado.slice(0, 10)) + '|' + criado;
    };
    return visitas.sort(function (a, b) { return chave(a).localeCompare(chave(b)); });
  }

  // data no fuso do aparelho (toISOString viraria o dia depois das 20h em Mato Grosso)
  function diaISO(quando) {
    const d = quando ? new Date(quando) : new Date();
    if (isNaN(d)) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function hojeISO() { return diaISO(); }

  /* Visita nova na mesma conversa: antes do 1º registro pergunta a safra (primeiro) e o motivo da visita.
     Texto pode cancelar (a mensagem continua no campo); foto/vídeo/áudio não têm "cancelar" para o
     arquivo não se perder. Várias fotos de uma vez esperam a mesma resposta. */
  // visitas programadas por colegas da equipe para a fazenda (hoje ou atrasadas): quem começa a visita escolhe se é uma delas
  function progEquipe(fid) { try { return (fid && window.Agro && Agro.programadasEquipe) ? Agro.programadasEquipe(fid) : []; } catch (e) { return []; } }
  function opcoesProgEq(l) {
    return '<option value="">Não, é outra visita</option>' + l.map(function (x) { return '<option value="' + esc(x.v) + '">' + esc(x.txt) + '</option>'; }).join('');
  }
  function preencherProgEq(rel) {
    const cx = $('#fProgEq'), sel = $('#fProgEqSel');
    if (!cx || !sel) return;
    const l = (rel && rel.id) ? [] : progEquipe($('#fFazendaSel').value);
    cx.classList.toggle('oculto', !l.length);
    sel.innerHTML = l.length ? opcoesProgEq(l) : '';
  }

  let perguntaVisita = null;
  function perguntarNovaVisita(base, podeCancelar) {
    if (perguntaVisita) return perguntaVisita;
    perguntaVisita = new Promise(function (ok) {
      const dados = (window.Conta && Conta.dados && Conta.dados()) || {};
      const sp = function (x) { return window.Conta && Conta.safraPadrao ? Conta.safraPadrao(x) : String(x || ''); };
      const atual = sp(base.safra || dados.safra_atual || '');
      const nomes = (dados.safras || []).map(function (x) { return sp(x.nome); }).filter(Boolean);
      if (atual && nomes.indexOf(atual) < 0) nomes.unshift(atual);
      const motivos = {}, pe = progEquipe(base.fazenda_id);
      (st.visitas || []).forEach(function (v) { if (v.servico) motivos[v.servico] = 1; });
      const veu = document.createElement('div'); veu.className = 'veu';
      const folha = document.createElement('div'); folha.className = 'folha';
      folha.innerHTML = '<div class="alca"></div>' +
        '<h2 style="margin-top:0">Nova visita · ' + esc(dataCurta(hojeISO())) + '</h2>' +
        '<div style="font-size:13px;color:#667781;margin:-4px 0 10px">' + esc(base.fazenda || '') + '</div>' +
        '<div class="campo"><label>Safra</label><select id="nvSafra">' + (nomes.length ? nomes.map(function (n) {
          return '<option' + (n === atual ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') : '<option value="">—</option>') + '</select></div>' +
        '<div class="campo"><label>Motivo da visita</label><input id="nvMotivo" list="nvMotivos" autocomplete="off" placeholder="' +
          esc(base.servico ? 'Ex.: ' + base.servico : 'Ex.: Avaliação de emergência, aplicação, monitoramento') + '">' +
          '<datalist id="nvMotivos">' + Object.keys(motivos).map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist></div>' +
        (pe.length ? '<div class="campo"><label>Visita programada de um colega</label><select id="nvProgEq">' + opcoesProgEq(pe) + '</select>' +
          '<div style="font-size:12.5px;color:#667781;margin-top:5px">Escolha só se esta visita é a que o colega programou.</div></div>' : '') +
        '<button class="btn" id="nvOk">Começar a visita</button>' +
        (podeCancelar ? '<button class="btn secundario" id="nvNao">Cancelar</button>' : '');
      veu.appendChild(folha); document.body.appendChild(veu); medirAltura();
      const fim = function (r) { veu.remove(); folha.remove(); perguntaVisita = null; ok(r); };
      folha.querySelector('#nvOk').onclick = function () {
        const pq = folha.querySelector('#nvProgEq');
        fim({ safra: folha.querySelector('#nvSafra').value || base.safra || '', servico: folha.querySelector('#nvMotivo').value.trim() || base.servico || '', lemb_equipe: pq ? pq.value : '' });
      };
      const nao = folha.querySelector('#nvNao'); if (nao) nao.onclick = function () { fim(null); };
      setTimeout(function () { const m = folha.querySelector('#nvMotivo'); if (m) m.focus(); }, 200);
    });
    return perguntaVisita;
  }

  // a visita que recebe os registros de agora; cria uma nova se a última foi fechada
  async function visitaAberta(tipo) {
    if (st.rel && !visitaFechada(st.rel)) return st.rel;
    const base = st.rel || (st.visitas && st.visitas[st.visitas.length - 1]);
    if (!base) { toast('Abra ou crie um relatório primeiro'); return null; }
    const resp = await perguntarNovaVisita(base, tipo === 'texto');
    if (!resp) return null;
    if (st.rel && !visitaFechada(st.rel)) return st.rel;   // outra foto do mesmo lote já abriu a visita
    const novo = {
      id: novoId(),
      produtor_id: base.produtor_id || null, fazenda_id: base.fazenda_id || null,
      produtor: base.produtor || '', fazenda: base.fazenda || '',
      safra: resp.safra, servico: resp.servico,
      responsavel: base.responsavel || '', talhoes: base.talhoes || null,
      data_inicio: hojeISO(), data_fim: hojeISO(), observacoes: '',
      status: 'rascunho', criado_em: new Date().toISOString()
    };
    if (resp.lemb_equipe) novo.lemb_equipe = resp.lemb_equipe;
    await DB.put('relatorios', novo);
    await DB.cfg('ultimo', novo.id);
    st.rel = novo;
    toast('Nova visita de ' + dataCurta(hojeISO()) + ' nesta conversa', 3500);
    if (navigator.onLine) Sync.sincronizar(novo.id);
    return novo;
  }

  function dataCurta(iso) {
    const p = String(iso || '').slice(0, 10).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] : (iso || '');
  }

  function divisorVisita(v, n) {
    const fechada = visitaFechada(v);
    const estado = v.status === 'publicado' ? 'enviada' : v.na_fila ? 'na fila' : 'em aberto';
    return '<div class="visita' + (fechada ? ' fechada' : '') + '" data-visita="' + v.id + '">' +
      '<b>' + (fechada ? '🔒 ' : '✏️ ') + 'Visita ' + n + ' · ' + esc(dataCurta(v.data_inicio || v.criado_em)) + '</b>' +
      '<span>' + estado + '</span>' +
      '<button class="visita-env" data-env="' + v.id + '" title="' +
        (v.status === 'publicado' ? 'Link do cliente' : 'Finalizar e enviar esta visita') + '">' +
        (v.status === 'publicado' ? '🔗' : v.na_fila ? '⏳' : '🔄') + '</button>' +
      '</div>';
  }

  /* Fotos já enviadas que ficaram sem miniatura neste aparelho (app reinstalado ou restaurado da nuvem):
     com internet, baixa cada foto uma vez e guarda uma miniatura para ela aparecer também offline. */
  let recMinis = false;
  async function recuperarMinis() {
    if (recMinis || !navigator.onLine) return;
    recMinis = true;
    let feitos = 0;
    try {
      for (const it of (st.itens || []).slice()) {
        if (!navigator.onLine) break;
        if (it.tipo !== 'foto' || !it.midia || it.sync_state !== 'ok') continue;
        if ((await DB.temOriginal(it.id)) || (await DB.lerMini(it.id))) continue;
        try {
          const r = await fetch(await Sync.urlMidia(it));
          if (!r.ok) continue;
          const bmp = await createImageBitmap(await r.blob());
          const e = Math.min(1, 720 / (Math.max(bmp.width, bmp.height) || 1));
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(bmp.width * e)); cv.height = Math.max(1, Math.round(bmp.height * e));
          cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
          if (bmp.close) bmp.close();
          const mb = await new Promise(function (res) { cv.toBlob(res, 'image/jpeg', 0.8); });
          if (!mb) continue;
          await DB.liberarMidia(it.id, { bytes: await mb.arrayBuffer(), tipo: 'image/jpeg' });
          feitos++;
        } catch (err) { /* tenta de novo na próxima vez */ }
      }
    } finally { recMinis = false; }
    if (feitos) await renderChat();
  }

  /* ---------------- chat ---------------- */
  // posição da rolagem: o redesenho que vem sozinho (sincronização, miniatura que chegou, vídeo reduzido)
  // não pode levar ao final quem está lá em cima procurando uma foto. Vai para o final só se já estava
  // perto do fim, se abriu outra conversa ou se acabou de registrar algo (st.rolarFim).
  function ancoraChat(chat) {
    const perto = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 80;
    const topo = chat.getBoundingClientRect().top;
    const el = Array.prototype.find.call(chat.querySelectorAll('[data-id]'), function (x) { return x.getBoundingClientRect().bottom > topo; });
    return { perto: perto, id: el ? el.dataset.id : null, dy: el ? el.getBoundingClientRect().top - topo : 0 };
  }
  function voltarAncora(chat, a) {
    const el = a.id ? chat.querySelector('[data-id="' + a.id + '"]') : null;
    if (!el) return false;
    chat.scrollTop += (el.getBoundingClientRect().top - chat.getBoundingClientRect().top) - a.dy;
    return true;
  }
  let chatDe = null;   // conversa que está desenhada agora

  // formato (largura/altura) de cada foto/vídeo, guardado no aparelho: o balão já nasce do tamanho certo
  // e a conversa não "mexe" quando as fotos terminam de carregar
  const PROP = (function () { try { return JSON.parse(localStorage.getItem('vsl-prop') || '{}') || {}; } catch (e) { return {}; } })();
  let propTimer = null;
  function guardarProp(id, w, h) {
    if (!id || !w || !h) return null;
    const r = Math.round(w / h * 100) / 100;
    if (PROP[id] !== r) {
      PROP[id] = r;
      clearTimeout(propTimer);
      propTimer = setTimeout(function () {
        try {
          const k = Object.keys(PROP);
          if (k.length > 4000) k.slice(0, k.length - 4000).forEach(function (x) { delete PROP[x]; });
          localStorage.setItem('vsl-prop', JSON.stringify(PROP));
        } catch (e) { /* sem espaço: só não lembra */ }
      }, 600);
    }
    return r;
  }
  // enquanto as fotos carregam, a conversa fica presa no fim (ou na mensagem que a pessoa olhava);
  // tocar ou rolar solta na hora
  let fixo = null;
  function aplicarFixo() {
    const chat = $('#chat');
    if (!fixo || Date.now() > fixo.ate) { fixo = null; return; }
    if (fixo.fim) chat.scrollTop = chat.scrollHeight;
    else voltarAncora(chat, fixo.anc);
  }
  function ligarFixo() {
    const chat = $('#chat');
    if (chat.dataset.fixo) return;
    chat.dataset.fixo = '1';
    const soltar = function () { fixo = null; };
    ['touchstart', 'wheel', 'mousedown', 'keydown'].forEach(function (ev) { chat.addEventListener(ev, soltar, { passive: true }); });
    const medida = function (e) {
      const m = e.target, box = m && m.closest && m.closest('.midia');
      if (!box) return;
      const r = m.tagName === 'IMG' ? guardarProp(box.dataset.midia, m.naturalWidth, m.naturalHeight)
        : m.tagName === 'VIDEO' ? guardarProp(box.dataset.midia, m.videoWidth, m.videoHeight) : null;
      if (r && !box.dataset.semProp) box.style.aspectRatio = String(r);
      aplicarFixo();
    };
    chat.addEventListener('load', medida, true);             // load/loadedmetadata não sobem: pega na descida
    chat.addEventListener('loadedmetadata', medida, true);
  }

  async function renderChat() {
    const chat = $('#chat');
    const anc = ancoraChat(chat);
    st.urls.forEach(URL.revokeObjectURL); st.urls = [];
    if (!st.rel) {
      chat.innerHTML = '<div class="aviso">Nenhuma conversa aberta. Toque em <b>☰</b> e crie um relatório.</div>';
      return;
    }

    st.visitas = await visitasDa(st.rel);
    // a visita corrente é sempre a última da conversa. Se ela já foi enviada, o próximo registro abre uma nova
    // (uma visita mais antiga que ficou em aberto não recebe os registros de hoje: eles sumiriam no meio da conversa)
    const ultima = st.visitas[st.visitas.length - 1];
    if (ultima && st.rel.id !== ultima.id) { st.rel = ultima; await DB.cfg('ultimo', ultima.id); }

    $('#dicaCamera').textContent = visitaFechada(st.rel)
      ? 'Visita fechada — o próximo registro abre uma visita nova'
      : '📷 foto (segure = vídeo) · 🎤 áudio · ✎ edita a legenda';

    st.itens = [];
    let html = '';
    let numVisita = 0;
    for (let vi = 0; vi < st.visitas.length; vi++) {
      const v = st.visitas[vi];
      const itens = ordenarConversa(await DB.itensDoRelatorio(v.id));
      // visita antiga, vazia e nunca enviada: não aparece
      if (!itens.length && v.status !== 'publicado' && !v.na_fila && v.id !== st.rel.id && vi !== st.visitas.length - 1) continue;
      html += divisorVisita(v, ++numVisita);
      if (!itens.length) {
        html += '<div class="aviso">Visita sem registros ainda. Toque na câmera.</div>';
        continue;
      }
      let diaAtual = '';
      for (let k = 0; k < itens.length; k++) {
        const it = itens[k];
        const dia = dataExt(it.capturado_em);
        if (dia !== diaAtual) { diaAtual = dia; html += '<div class="divisor"><span>' + esc(dia) + '</span></div>'; }
        // fotos e vídeos seguidos com a mesma legenda: um balão só, como no WhatsApp (cada um continua sendo um registro;
        // no modo de ordem ficam separados para poder mover um por um)
        const gr = [it];
        while (!st.ordem && agrupavel(it) && k + gr.length < itens.length) {
          const nx = itens[k + gr.length];
          if (!agrupavel(nx) || chaveLegenda(nx) !== chaveLegenda(it) || dataExt(nx.capturado_em) !== dia) break;
          gr.push(nx);
        }
        html += gr.length > 1 ? grupoHTML(gr, !visitaFechada(v)) : bolhaHTML(it, !visitaFechada(v));
        gr.forEach(function (x) { st.itens.push(x); });
        k += gr.length - 1;
      }
    }

    if (!st.itens.length && st.visitas.length <= 1) {
      html += '<div class="aviso">Toque na <b>câmera</b> para o primeiro registro — a localização e o talhão entram automaticamente.</div>' +
        '<div class="aviso">Para usar como aplicativo: no navegador do celular, <b>Adicionar à tela inicial</b>.</div>';
    }
    const lote = await lerLote();
    if (loteDaqui(lote)) {
      html += '<button type="button" class="lote-pend" data-lote>📷 ' + lote.fotos.length +
        (lote.fotos.length > 1 ? ' fotos esperando' : ' foto esperando') + ' a legenda — toque para concluir</button>';
    }
    const chave = (st.visitas[0] && st.visitas[0].id) || st.rel.id, outra = chatDe !== chave;
    chatDe = chave;
    const fim = outra || anc.perto || st.rolarFim;
    st.rolarFim = false;
    chat.innerHTML = html;
    ligarFixo();
    fixo = { fim: fim || !anc.id, anc: anc, ate: Date.now() + 5000 };
    aplicarFixo();

    const bl = chat.querySelector('[data-lote]');
    if (bl) bl.onclick = function (ev) { ev.stopPropagation(); concluirLote(); };
    atualizarSetas();

    $$('#chat [data-env]').forEach(function (b) {
      b.onclick = function (ev) { ev.stopPropagation(); enviarDaLista(b); };
    });

    // carrega mídias do IndexedDB
    for (const it of st.itens) {
      if (it.tipo === 'texto') continue;
      const el = chat.querySelector('[data-midia="' + it.id + '"]');
      if (!el) continue;
      const blob = await DB.lerMidia(it.id);
      if (it.tipo === 'audio') {
        // já subiu e saiu do aparelho: toca direto da nuvem (precisa de internet)
        const u = blob ? objURL(blob) : (it.midia && navigator.onLine ? await Sync.urlMidia(it) : '');
        el.innerHTML = '<span>🎤</span>' + (u ? '<audio controls preload="metadata" src="' + u + '"></audio>'
          : '<span class="aud-nuvem">' + (it.midia ? 'áudio na nuvem — conecte para ouvir' : '⚠️ áudio não ficou guardado neste aparelho') + '</span>');
        continue;
      }
      if (blob) {
        const u = objURL(blob);
        if (it.tipo === 'foto') el.innerHTML = '<img src="' + u + '" alt="">';
        else el.innerHTML = '<video src="' + u + '" preload="metadata" playsinline></video><div class="play">▶</div>' +
          (it.duracao_s ? '<div class="dur">' + mmss(it.duracao_s) + '</div>' : '');
      } else if (it.midia || it.drive_id) {
        const mini = await DB.lerMini(it.id);
        if (mini) {
          el.innerHTML = '<img src="' + objURL(mini) + '" alt="">' +
            (it.tipo === 'video' ? '<div class="play">▶</div>' : '') +
            '<div class="dur" style="right:auto;left:6px">☁️ na nuvem</div>';
        } else {
          el.style.aspectRatio = ''; el.dataset.semProp = '1';
          el.innerHTML = '<div style="padding:26px;color:#fff;font-size:12px;text-align:center">' +
            (it.tipo === 'video' ? '▶ vídeo ' : '') + 'enviado · mídia na nuvem</div>';
        }
      } else {
        el.style.aspectRatio = ''; el.dataset.semProp = '1';
        el.innerHTML = '<div style="padding:26px;color:#fff;font-size:12px;text-align:center">⚠️ arquivo não ficou guardado neste aparelho</div>';
      }
    }
    aplicarFixo();   // (se a pessoa não tocou na tela nesse meio tempo)
    recuperarMinis();
  }

  // ordem da conversa e do relatório: pos (ms) quando o consultor trocou de lugar; senão a hora do registro
  function chaveOrdem(i) { const p = Number(i.pos); return p > 1e11 ? p : (Date.parse(i.capturado_em) || 0); }
  function ordenarConversa(l) { return l.slice().sort(function (a, b) { return chaveOrdem(a) - chaveOrdem(b) || String(a.capturado_em).localeCompare(String(b.capturado_em)); }); }

  function agrupavel(i) { return (i.tipo === 'foto' || i.tipo === 'video') && !!String(i.legenda || '').trim(); }
  function chaveLegenda(i) { return String(i.legenda || '').trim(); }

  function grupoHTML(gr, editavel) {
    const ids = gr.map(function (i) { return i.id; }), n = gr.length, ult = gr[n - 1];
    const lapis = editavel ? '<button type="button" class="lapis" data-editar="' + ids[0] + '" title="Editar legenda" aria-label="Editar legenda">' +
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>' : '';
    const erro = gr.find(function (i) { return i.sync_state === 'erro'; });
    const ticks = gr.every(function (i) { return i.sync_state === 'ok'; })
      ? '<span class="ticks ok">✓✓</span>'
      : erro ? '<span class="ticks erro" title="' + esc(erro.erro || '') + '">!</span>' : '<span class="ticks">✓</span>';
    const tals = [];
    gr.forEach(function (i) { const t = i.talhao || ''; if (tals.indexOf(t) < 0) tals.push(t); });
    const chips = tals.map(function (t) {
      if (!t) return '<div class="chip-talhao fora">📍 fora dos talhões</div>';
      const pr = tals.length === 1 && gr[0].precisao_m ? ' · ±' + Math.round(gr[0].precisao_m) + 'm' : '';
      return '<div class="chip-talhao">📍 ' + esc(t) + pr + '</div>';
    }).join('');
    const cel = gr.slice(0, 4).map(function (it, j) {
      return '<div class="g-cel"><div class="midia" data-midia="' + it.id + '" data-abrir="' + it.id + '" data-sem-prop="1"></div>' +
        (j === 3 && n > 4 ? '<div class="g-mais" data-abrir="' + it.id + '">+' + (n - 4) + '</div>' : '') + '</div>';
    }).join('');
    const fotos = gr.every(function (i) { return i.tipo === 'foto'; }), videos = gr.every(function (i) { return i.tipo === 'video'; });
    const qt = n + (fotos ? ' fotos' : videos ? ' vídeos' : ' arquivos');
    const bytes = gr.reduce(function (s, i) { return s + (Number(i.bytes) || 0); }, 0);
    return '<div class="msg eu" data-id="' + ids[0] + '" data-grupo="' + ids.join(',') + '"><div class="bolha com-midia grupo">' +
      '<div class="galeria g' + Math.min(n, 4) + '">' + cel + '</div>' + chips +
      '<div class="legenda">' + ZAP.html(esc(gr[0].legenda)) + '</div>' +
      '<div class="rodape">' + lapis + '<span class="g-qt">' + qt + '</span>' + (bytes ? '<span>' + bytesFmt(bytes) + '</span>' : '') +
      '<span>' + hora(ult.capturado_em) + '</span>' + ticks + '</div></div></div>';
  }

  function bolhaHTML(it, editavel) {
    // lápis para editar a legenda (só nas visitas ainda em aberto)
    const lapis = editavel ? '<button type="button" class="lapis" data-editar="' + it.id + '" title="Editar legenda" aria-label="Editar legenda">' +
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>' : '';
    const ticks = it.sync_state === 'ok'
      ? '<span class="ticks ok">✓✓</span>'
      : it.sync_state === 'erro'
        ? '<span class="ticks erro" title="' + esc(it.erro || '') + '">!</span>'
        : '<span class="ticks">✓</span>';

    const chip = it.tipo === 'texto' ? '' : (it.talhao
      ? '<div class="chip-talhao">📍 ' + esc(it.talhao) + (it.precisao_m ? ' · ±' + Math.round(it.precisao_m) + 'm' : '') + '</div>'
      : '<div class="chip-talhao fora">📍 fora dos talhões' + (it.lat ? '' : ' · sem GPS') + '</div>');

    if (it.tipo === 'texto') {
      return '<div class="msg eu" data-id="' + it.id + '"><div class="bolha so-texto">' +
        '<div class="legenda">' + ZAP.html(esc(it.legenda)) + '</div>' +
        '<div class="rodape">' + lapis + '<span>' + hora(it.capturado_em) + '</span>' + ticks + '</div></div></div>';
    }

    if (it.tipo === 'audio') {
      return '<div class="msg eu" data-id="' + it.id + '"><div class="bolha">' +
        '<div class="audio" data-midia="' + it.id + '"><span>🎤</span></div>' +
        chip +
        (it.legenda ? '<div class="legenda">' + ZAP.html(esc(it.legenda)) + '</div>' : '') +
        '<div class="rodape">' + lapis + (it.duracao_s ? '<span>' + mmss(it.duracao_s) + '</span>' : '') +
        '<span>' + hora(it.capturado_em) + '</span>' + ticks + '</div></div></div>';
    }

    const setas = st.ordem && podeMover(it) ? '<div class="ord-setas"><button type="button" data-ord="sobe" data-id="' + it.id + '" aria-label="Subir">▲</button>' +
      '<button type="button" data-ord="desce" data-id="' + it.id + '" aria-label="Descer">▼</button></div>' : '';
    return '<div class="msg eu' + (setas ? ' ord' : '') + '" data-id="' + it.id + '"><div class="bolha com-midia">' +
      '<div class="midia" data-midia="' + it.id + '" data-abrir="' + it.id + '" style="aspect-ratio:' + (PROP[it.id] || 0.75) + '"></div>' +
      chip +
      (it.legenda ? '<div class="legenda">' + ZAP.html(esc(it.legenda)) + '</div>' : '') +
      '<div class="rodape">' + lapis + (it.bytes ? '<span>' + bytesFmt(it.bytes) + '</span>' : '') +
      '<span>' + hora(it.capturado_em) + '</span>' + ticks + '</div></div>' + setas + '</div>';
  }

  /* ---------------- captura ---------------- */

  /* Traz o arquivo para a memória na hora. No iPhone o File da galeria deixa de
     poder ser lido pouco depois (principalmente HEIC), e a foto sumia. */
  async function materializar(file) {
    const buf = await file.arrayBuffer();
    return new Blob([buf], { type: file.type || 'application/octet-stream' });
  }

  // fotos com até 1600 px no lado maior (28/12/2026: antes 2048; na tela e no PDF fica igual e ocupa ~35% menos)
  const FOTO_MAX = 1600;
  function desenhar(fonte, lado, alt, qualidade) {
    const escala = Math.min(1, FOTO_MAX / Math.max(lado, alt));
    const w = Math.max(1, Math.round(lado * escala)), h = Math.max(1, Math.round(alt * escala));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(fonte, 0, 0, w, h);
    return new Promise(function (res) { cv.toBlob(res, 'image/jpeg', qualidade); });
  }

  async function comprimirImagem(blob, maxLado, qualidade) {
    // caminho normal
    try {
      const bmp = await createImageBitmap(blob);
      const r = await desenhar(bmp, bmp.width, bmp.height, qualidade);
      bmp.close && bmp.close();
      if (r && r.size) return r;
    } catch (e) { /* cai no plano B */ }

    // plano B: <img> — o Safari decodifica HEIC aqui e devolve JPEG
    return await new Promise(function (res) {
      const u = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = async function () {
        try {
          const r = await desenhar(im, im.naturalWidth, im.naturalHeight, qualidade);
          URL.revokeObjectURL(u);
          res(r && r.size ? r : blob);
        } catch (e) { URL.revokeObjectURL(u); res(blob); }
      };
      im.onerror = function () { URL.revokeObjectURL(u); res(blob); };
      im.src = u;
    });
  }

  async function novoItem(tipo, blob, extras) {
    if (!st.rel) { toast('Crie ou abra um relatório primeiro'); return null; }
    st.rolarFim = true;   // registro novo: a conversa desce até ele
    // visita fechada? abre uma nova na mesma conversa, com a data de hoje
    const alvo = await visitaAberta(tipo);
    if (!alvo) return null;
    const t = talhaoAtual();
    const item = Object.assign({
      id: novoId(),
      relatorio_id: alvo.id,
      tipo: tipo,
      legenda: '',
      mime: blob ? blob.type : null,
      bytes: blob ? blob.size : null,
      lat: st.pos ? st.pos.lat : null,
      lon: st.pos ? st.pos.lon : null,
      precisao_m: st.pos ? st.pos.acc : null,
      altitude_m: st.pos ? st.pos.alt : null,
      talhao: t ? t.nome : null,
      talhao_id: t ? t.id : null,
      capturado_em: new Date().toISOString(),
      ordem: Date.now(),
      sync_state: 'pendente'
    }, extras || {});
    if (blob) await DB.salvarMidia(item.id, blob);
    await DB.put('itens', item);
    // 1º registro na fazenda hoje: dá baixa na visita programada (calendário)
    try { if (window.Agro && Agro.baixaVisita) Agro.baixaVisita(alvo); } catch (e) { /* o registro já foi salvo */ }
    return item;
  }

  // Folha de legenda após a captura. Devolve uma promessa:
  //   { legenda, talhao, talhao_id, repetir, mais }  ou  null se foi descartada.
  // O botão 📷＋ guarda esta foto num lote e já abre a câmera para outra. As fotos do lote esperam
  // na folha e só entram na conversa todas juntas, com a mesma legenda, no "Adicionar ao relatório".
  // O lote fica guardado no aparelho (fotos em 'midias', dados em config 'lote'): se o iPhone fechar
  // o app com a câmera aberta, nada se perde e o lote volta na próxima abertura.
  async function lerLote() {
    if (st.lote === undefined) st.lote = (await DB.cfg('lote')) || null;
    return st.lote;
  }
  async function gravarLote(l) {
    st.lote = l && l.fotos.length ? l : null;
    await DB.cfg('lote', st.lote);
  }
  // o lote é desta conversa? (só aparece e só entra na conversa em que as fotos foram tiradas)
  function loteDaqui(l) {
    return !!(l && st.rel && l.conversa === chaveConversa(st.rel));
  }

  // Uma folha por vez — a próxima só abre depois que esta fecha.
  // blob null = só o lote que estava esperando (câmera cancelada, app reaberto).
  function pedirLegenda(blob, tipo, posicao, lote) {
    // garante que não fica nenhuma folha antiga aberta por baixo
    Array.prototype.slice.call(document.querySelectorAll('.folha, .veu')).forEach(function (e) { e.remove(); });

    return new Promise(async function (resolve) {
      const veu = document.createElement('div'); veu.className = 'veu';
      const folha = document.createElement('div'); folha.className = 'folha';
      const urls = [];
      const url = function (b) { const x = URL.createObjectURL(b); urls.push(x); return x; };
      const u = blob ? url(blob) : '';
      const t = talhaoAtual();
      const pre = lote && lote.fotos.length ? lote : null;   // fotos do 📷＋ esperando com esta legenda
      const feats = (st.rel && st.rel.talhoes && st.rel.talhoes.features) || [];
      const talSel = pre ? (pre.talhao || '') : (t ? t.nome : '');
      const opcoes = ['<option value="">Fora dos talhões</option>'].concat(feats.map(function (f) {
        const n = f.properties.nome;
        return '<option value="' + esc(n) + '"' + (talSel === n ? ' selected' : '') + '>' + esc(n) + '</option>';
      })).join('');
      const varios = posicao && posicao.total > 1;
      const total = (pre ? pre.fotos.length : 0) + (blob ? 1 : 0);

      // miniaturas das fotos que já estão esperando no lote
      let tiras = '';
      if (pre) {
        for (const f of pre.fotos) {
          const b = await DB.lerMidia(f.id);
          if (b) tiras += '<img src="' + url(b) + '" style="flex:none;width:' + (blob ? 64 : 96) + 'px;height:' + (blob ? 64 : 96) +
            'px;object-fit:cover;border-radius:8px;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.25)">';
        }
        tiras = '<div style="display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px">' + tiras + '</div>';
      }

      folha.innerHTML =
        '<div class="alca"></div>' +
        (varios ? '<div style="font-size:13px;font-weight:600;margin-bottom:6px">Arquivo ' + posicao.n + ' de ' + posicao.total + '</div>' : '') +
        (pre ? '<div style="font-size:13px;font-weight:600;color:#1B7A43;margin-bottom:4px">📷 ' +
          (total > 1 ? total + ' fotos com esta legenda — entram juntas na conversa' : '1 foto esperando a legenda') + '</div>' + tiras : '') +
        (!blob ? '' : tipo === 'foto'
          ? '<img src="' + u + '" style="width:100%;border-radius:10px;max-height:' + (pre ? 28 : 34) + 'dvh;object-fit:cover">'
          : tipo === 'audio'
          ? '<div style="font-size:13px;font-weight:600;margin-bottom:6px">🎤 Áudio gravado</div><audio src="' + u + '" controls style="width:100%"></audio>'
          : '<video src="' + u + '" controls playsinline style="width:100%;border-radius:10px;max-height:34dvh"></video>') +
        '<div style="display:flex;align-items:center;gap:10px;margin:8px 0 2px">' +
          '<div id="legGps" style="flex:1;font-size:12.5px;color:#667781"></div>' +
          (tipo === 'foto' && !varios ? '<button type="button" id="legMais" title="Tirar mais uma foto com a mesma legenda" ' +
            'style="flex:none;border:1.5px solid #1B7A43;background:#E8F4EC;color:#1B7A43;border-radius:12px;padding:8px 12px;font-size:18px;font-weight:700;line-height:1">📷＋</button>' : '') +
        '</div>' +
        (feats.length ? '<div class="campo"><label>Talhão</label><select id="legTalhao">' + opcoes + '</select></div>' : '') +
        '<div class="campo"><textarea id="legTxt" rows="2" placeholder="Legenda (opcional)">' + esc(pre ? pre.legenda : '') + '</textarea></div>' +
        (varios ? '<label class="marcar"><input type="checkbox" id="legRepetir" checked> Usar este talhão e legenda nos ' +
                  (posicao.total - posicao.n) + ' arquivo(s) seguintes</label>' : '') +
        '<button class="btn" id="legOk">' + (total > 1 ? 'Adicionar as ' + total + ' fotos ao relatório' : 'Adicionar ao relatório') + '</button>' +
        '<button class="btn secundario" id="legCancel">' + (total > 1 ? 'Descartar as ' + total + ' fotos' : 'Descartar') + '</button>';
      veu.appendChild(folha); document.body.appendChild(veu); medirAltura();

      // foto e vídeo só entram com a localização do aparelho (dentro ou fora dos talhões): sem ela o
      // registro ficava sem talhão. Enquanto o GPS não responde, os botões de adicionar ficam travados.
      const precisaGps = tipo !== 'audio';
      const gpsOk = function () { return !!(st.pos && Date.now() - (st.pos.t || 0) < 120000); };
      let mexeuTalhao = false, tGps = null;
      const selTal = folha.querySelector('#legTalhao');
      if (selTal) selTal.addEventListener('change', function () { mexeuTalhao = true; });
      const pintarGps = function () {
        const el = folha.querySelector('#legGps'); if (!el) return;
        const ok = !precisaGps || gpsOk();
        ['#legOk', '#legMais'].forEach(function (q) { const b = folha.querySelector(q); if (b) { b.disabled = !ok; b.style.opacity = ok ? '' : '.45'; } });
        if (st.pos && gpsOk()) {
          const tt = talhaoAtual();
          el.style.color = '#667781';
          el.innerHTML = '📍 GPS ±' + Math.round(st.pos.acc) + ' m' + (tt ? ' · detectou ' + esc(tt.nome) : ' · fora dos talhões');
          if (selTal && !mexeuTalhao && !pre) selTal.value = tt ? tt.nome : '';
        } else if (!precisaGps) {
          el.textContent = '📍 sem GPS neste aparelho — escolha o talhão abaixo';
        } else if (st.gpsNegado) {
          el.style.color = '#B3261E';
          el.innerHTML = '📍 <b>Localização bloqueada.</b> ' + (/Android/i.test(navigator.userAgent)
              ? 'Ligue a <b>Localização</b> do celular e libere para o Chrome: <b>Configurações › Apps › Chrome › Permissões › Localização › Permitir</b>. Depois toque em '
              : 'Libere em <b>Ajustes › Privacidade › Serviços de Localização › Safari › Ao usar</b> e toque em ') +
            '<button type="button" id="legGpsTenta" style="border:1.5px solid #1B7A43;background:#fff;color:#1B7A43;border-radius:8px;padding:2px 8px;font-weight:700">Tentar de novo</button>';
          const bt = el.querySelector('#legGpsTenta');
          if (bt) bt.onclick = function () { st.gpsNegado = false; buscarGps(); pintarGps(); };
        } else {
          el.style.color = '#8A5A00';
          el.innerHTML = '📍 <b>Buscando a sua localização…</b> a foto entra assim que o GPS responder (dentro ou fora do talhão).';
        }
      };
      const buscarGps = function () {
        if (!navigator.geolocation) return;
        if (st.vigiaGps == null) iniciarGPS();
        navigator.geolocation.getCurrentPosition(function (p) {
          st.pos = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude, t: p.timestamp || Date.now() };
          st.gpsNegado = false; atualizarGPS(); pintarGps();
        }, function (err) { if (err && err.code === 1) st.gpsNegado = true; pintarGps(); }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
      };
      pintarGps();
      if (precisaGps && !gpsOk()) buscarGps();
      tGps = setInterval(pintarGps, 1000);

      let respondeu = false;
      const fechar2 = function (valor) {
        if (respondeu) return;
        respondeu = true;
        clearInterval(tGps);
        veu.remove(); folha.remove();
        setTimeout(function () { urls.forEach(URL.revokeObjectURL); }, 1000);
        resolve(valor);
      };
      // o véu NÃO descarta a mídia: só os botões decidem (evita perder a foto num toque errado)
      veu.onclick = function (e) { if (e.target === veu) e.stopPropagation(); };
      folha.querySelector('#legCancel').onclick = function () {
        if (total > 1 && !confirm('Descartar as ' + total + ' fotos?')) return;
        fechar2(null);
      };
      const resposta = function () {
        const leg = folha.querySelector('#legTxt').value.trim();
        const sel = folha.querySelector('#legTalhao');
        const nome = sel ? sel.value : (pre ? pre.talhao || '' : (t ? t.nome : ''));
        const f = feats.find(function (x) { return x.properties.nome === nome; });
        const rep = folha.querySelector('#legRepetir');
        return {
          legenda: leg,
          talhao: nome || null,
          talhao_id: nome && f ? f.properties.id : null,
          repetir: !!(rep && rep.checked),
          manual: !!(mexeuTalhao || (pre && pre.manual))   // escolhido na mão: vale o escolhido; senão, o do GPS de cada registro
        };
      };
      folha.querySelector('#legOk').onclick = function () {
        if (precisaGps && !gpsOk()) { toast('Aguarde a localização do GPS para adicionar'); return; }
        if (tipo === 'video' && blob && blob.size > VIDEO_MIN_MB * 1048576 && !st.ctxVideo) st.ctxVideo = ctxDoToque();
        fechar2(resposta());
      };
      const mais = folha.querySelector('#legMais');
      if (mais) mais.onclick = function () {
        if (precisaGps && !gpsOk()) { toast('Aguarde a localização do GPS para adicionar'); return; }
        const r = resposta(); r.mais = true;
        st.esperaCamera = Date.now();
        $('#inpFoto').click();   // tem que ser aqui, no próprio toque (o iPhone só abre a câmera assim)
        fechar2(r);
      };
      setTimeout(function () { const a = folha.querySelector('#legTxt'); if (a) a.focus(); }, 150);
    });
  }

  // Adiciona uma mídia já com a folha de legenda. `fixo` repete talhão/legenda sem perguntar.
  async function adicionarMidia(blob, tipo, extras, posicao, fixo) {
    if (tipo === 'foto') {
      try { blob = await comprimirImagem(blob, FOTO_MAX, st.cfg.qualidade); } catch (e) { /* mantém original */ }
    }
    // vídeo da câmera do celular ou da galeria: lê a duração e, se for pesado, reduz para 720p depois da legenda
    if (tipo === 'video' && !(extras && extras.duracao_s)) {
      const d = await duracaoVideo(blob);
      if (d) extras = Object.assign({}, extras, { duracao_s: +d.toFixed(1) });
    }
    const grande = tipo === 'video' && videoPesado(blob, extras && extras.duracao_s) && podeReduzirVideo();
    // lote do 📷＋ esperando: a foto nova entra nele; vídeo ou vários da galeria esperam o lote fechar antes
    let lote = fixo ? null : await lerLote();
    if (lote && !loteDaqui(lote)) lote = null;
    if (lote && (tipo !== 'foto' || (posicao && posicao.total > 1))) { await concluirLote(); lote = null; }
    const r = fixo || await pedirLegenda(blob, tipo, posicao, lote);
    const pos = st.pos;
    if (!r) {
      if (lote) await descartarLote(lote);
      return null;
    }
    try {
      if (r.mais) {
        // 📷＋: a foto fica esperando no lote; a câmera já abriu para a próxima
        const id = novoId();
        await DB.salvarMidia(id, blob);
        const l = lote || { conversa: chaveConversa(st.rel), fotos: [] };
        l.legenda = r.legenda; l.talhao = r.talhao; l.talhao_id = r.talhao_id; l.manual = !!r.manual;
        l.fotos.push({ id: id, mime: blob.type, bytes: blob.size, capturado_em: new Date().toISOString(),
          lat: pos ? pos.lat : null, lon: pos ? pos.lon : null, precisao_m: pos ? pos.acc : null, altitude_m: pos ? pos.alt : null });
        await gravarLote(l);
        await renderChat();
        return r;
      }
      if (lote) await gravarFotosDoLote(lote, r);
      let talR = r.talhao || null, tidR = r.talhao_id || null;
      if (!r.manual && st.pos && tipo !== 'audio' && st.rel && st.rel.talhoes) {
        const tg = talhaoAtual(); talR = tg ? tg.nome : null; tidR = tg ? tg.id : null;
      }
      const item = await novoItem(tipo, blob, Object.assign(
        { legenda: r.legenda || '' }, extras || {},
        { talhao: talR, talhao_id: tidR },
        grande ? { sync_state: 'preparando' } : {}   // não sobe enquanto está sendo reduzido
      ));
      if (!item) return null;
      await renderChat(); atualizarSync();
      if (grande) { st.videoEsperando = true; processarFilaVideo(); }
      if (navigator.onLine) Sync.sincronizar(st.rel.id);
      return r;
    } catch (e) {
      // nunca falhar calado: antes a foto simplesmente sumia
      toast('Não deu para guardar este arquivo: ' + (e.message || e), 5000);
      return r;
    }
  }

  /* ---------------- vídeo grande: reduz para 720p antes de enviar ----------------
     O vídeo da câmera do celular sai em 1080p/4K (60–170 MB por minuto). Acima de 25 MB ele é
     regravado em 720p (~18 MB por minuto): o vídeo toca num <video> mudo, cada quadro é desenhado
     num canvas menor e o som, tirado do próprio arquivo, toca junto só para a gravação.
     Roda sozinho em segundo plano e leva o tempo do vídeo. Se algo não der certo (aparelho sem
     suporte, app minimizado 3 vezes), o original é enviado como antes — o registro nunca se perde:
     ele já está guardado e só fica esperando (sync_state 'preparando'). */
  const VIDEO_REDUZIR_MB = 25;
  // 28/12/2026: todo vídeo vai em 720p. Reduz também os menores que 25 MB quando a taxa passa de 2,5 Mbps
  // (vídeo em 1080p/4K da câmera do celular); os que já vêm leves (até ~3 MB) sobem como estão.
  const VIDEO_MIN_MB = 3, VIDEO_TAXA = 2500000;
  function videoPesado(blob, dur) {
    if (!blob) return false;
    if (blob.size > VIDEO_REDUZIR_MB * 1048576) return true;
    return blob.size > VIDEO_MIN_MB * 1048576 && dur > 0 && blob.size * 8 / dur > VIDEO_TAXA;
  }
  function podeReduzirVideo() {
    return !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && (window.AudioContext || window.webkitAudioContext));
  }
  function tipoVideoSaida() {
    return ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      .find(function (m) { return MediaRecorder.isTypeSupported(m); }) || '';
  }
  // o iPhone só liga o áudio dentro de um toque: o contexto é criado no "Adicionar ao relatório"
  function ctxDoToque() {
    try { const C = window.AudioContext || window.webkitAudioContext; const c = new C(); c.resume(); return c; }
    catch (e) { return null; }
  }

  function duracaoVideo(blob) {
    return new Promise(function (res) {
      const u = URL.createObjectURL(blob);
      const v = document.createElement('video');
      const fim = function (d) { URL.revokeObjectURL(u); v.removeAttribute('src'); res(isFinite(d) && d > 0 ? d : 0); };
      v.preload = 'metadata'; v.muted = true;
      v.onloadedmetadata = function () { fim(v.duration); };
      v.onerror = function () { fim(0); };
      setTimeout(function () { fim(0); }, 8000);
      v.src = u;
    });
  }

  async function reduzirVideo(blob, ctx, aoProgresso, controle) {
    if (!ctx) throw new Error('sem áudio');
    if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
    if (ctx.state !== 'running') throw new Error('áudio bloqueado');
    const url = URL.createObjectURL(blob);
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
    v.style.cssText = 'position:fixed;left:-20px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
    document.body.appendChild(v);
    let rec = null, fonte = null, faixas = [];
    try {
      await new Promise(function (ok, no) {
        v.onloadeddata = ok; v.onerror = function () { no(new Error('não abriu o vídeo')); };
        setTimeout(function () { no(new Error('demorou para abrir')); }, 20000);
        v.src = url;
      });
      const dur = v.duration;
      if (!isFinite(dur) || dur <= 0 || !v.videoWidth) throw new Error('vídeo sem duração');
      // som do próprio arquivo (sem ele não reduz: vídeo de campo sem a fala não serve)
      const som = await new Promise(function (ok, no) {
        blob.arrayBuffer().then(function (b) { ctx.decodeAudioData(b, ok, no); }, no);
      });

      const esc = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.round(v.videoWidth * esc / 2) * 2; cv.height = Math.round(v.videoHeight * esc / 2) * 2;
      const g = cv.getContext('2d');
      g.drawImage(v, 0, 0, cv.width, cv.height);
      const dest = ctx.createMediaStreamDestination();
      fonte = ctx.createBufferSource(); fonte.buffer = som; fonte.connect(dest);
      const imagem = cv.captureStream(30).getVideoTracks()[0];
      faixas = [imagem].concat(dest.stream.getAudioTracks());
      const mime = tipoVideoSaida();
      const op = { videoBitsPerSecond: 1500000, audioBitsPerSecond: 96000 };   // 720p ~11 MB por minuto
      if (mime) op.mimeType = mime;
      rec = new MediaRecorder(new MediaStream(faixas), op);
      const partes = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
      const gravado = new Promise(function (ok) { rec.onstop = ok; });

      let vivo = true;
      const desenha = function () {
        if (!vivo) return;
        g.drawImage(v, 0, 0, cv.width, cv.height);
        aoProgresso(Math.min(1, v.currentTime / dur));
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(desenha); else requestAnimationFrame(desenha);
      };
      rec.start(1000);
      await v.play();
      fonte.start(0, v.currentTime);
      desenha();
      try {
        await new Promise(function (ok, no) {
          v.onended = ok;
          v.onerror = function () { no(new Error('falhou no meio')); };
          controle.parar = function () { no(new Error('cancelado')); };
          // minimizou: o iPhone pausa o vídeo e o som sai do compasso — melhor mandar o original
          controle.oculto = function () { if (document.hidden) no(new Error('app minimizado')); };
          document.addEventListener('visibilitychange', controle.oculto);
          setTimeout(function () { no(new Error('demorou demais')); }, (dur * 1.6 + 30) * 1000);
        });
      } finally {
        vivo = false;
        document.removeEventListener('visibilitychange', controle.oculto);
      }
      rec.stop();
      await gravado;
      const tipo = (rec.mimeType || mime || 'video/webm').split(';')[0];
      const novo = new Blob(partes, { type: tipo });
      // só vale a pena se ficou bem menor
      if (novo.size < 50000 || novo.size > blob.size * 0.8) return null;
      return novo;
    } finally {
      try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) {}
      try { if (fonte) fonte.stop(); } catch (e) {}
      faixas.forEach(function (t) { t.stop(); });
      v.pause(); v.removeAttribute('src'); v.load(); v.remove();
      URL.revokeObjectURL(url);
    }
  }

  // Fila em segundo plano (como o WhatsApp): sem tela de espera, a pessoa segue usando o app.
  // App minimizado no meio: o vídeo continua esperando e a redução recomeça quando voltar
  // (até 3 tentativas; depois vai o original). Na publicação, o que ainda estiver esperando sobe original.
  let filaVideo = false;
  async function processarFilaVideo() {
    if (filaVideo || document.hidden) return;
    filaVideo = true;
    try {
      for (;;) {
        const pend = (await DB.all('itens')).filter(function (i) { return i.sync_state === 'preparando'; });
        st.videoEsperando = pend.length > 0;
        if (!pend.length) break;
        const ctx = st.ctxVideo;
        if (ctx && ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
        if (!ctx || ctx.state !== 'running') break;   // o som só liga num toque: espera o próximo toque no app
        const it = pend[0];
        const blob = await DB.lerMidia(it.id);
        let novo = null, erro = '';
        if (blob) {
          try { novo = await reduzirVideo(blob, ctx, function () {}, {}); }
          catch (e) { erro = e.message || 'falhou'; }
        }
        const atual = await DB.get('itens', it.id);
        if (!atual || atual.sync_state !== 'preparando') continue;   // apagado ou já foi para o envio
        if (erro === 'app minimizado' && (atual.tentativas || 0) < 2) {
          atual.tentativas = (atual.tentativas || 0) + 1;
          await DB.put('itens', atual);
          break;                                   // volta quando o app estiver na tela de novo
        }
        if (novo) {
          await DB.salvarMidia(atual.id, novo);
          atual.bytes = novo.size; atual.mime = novo.type;
        }
        atual.sync_state = 'pendente'; delete atual.tentativas;
        await DB.put('itens', atual);
        if (!document.querySelector('.folha')) await renderChat();
        atualizarSync();
        if (navigator.onLine) Sync.sincronizar(atual.relatorio_id);
      }
    } finally { filaVideo = false; }
  }

  // as fotos do lote viram registros da conversa, todas com a legenda e o talhão escolhidos
  // talhão do ponto (lon/lat) no mapa da conversa aberta; null = fora dos talhões
  function talhaoDoPontoRel(lat, lon) {
    if (lat == null || lon == null || !st.rel || !st.rel.talhoes) return null;
    try { return Geo.talhaoDoPonto(lon, lat, st.rel.talhoes); } catch (e) { return null; }
  }
  async function gravarFotosDoLote(lote, r) {
    const base = Date.now() - lote.fotos.length - 1;
    for (let i = 0; i < lote.fotos.length; i++) {
      const f = lote.fotos[i];
      // cada foto do lote foi tirada num lugar: sem escolha na mão, o talhão é o das coordenadas dela
      const tp = !r.manual && f.lat != null ? talhaoDoPontoRel(f.lat, f.lon) : null;
      const tal = !r.manual && f.lat != null ? (tp ? tp.nome : null) : (r.talhao || null);
      const tid = !r.manual && f.lat != null ? (tp ? tp.id : null) : (r.talhao_id || null);
      const item = await novoItem('foto', null, Object.assign({}, f, {
        legenda: r.legenda || '', talhao: tal, talhao_id: tid, ordem: base + i
      }));
      if (!item) throw new Error('não foi possível abrir a visita');
    }
    await gravarLote(null);
  }

  async function descartarLote(lote) {
    for (const f of lote.fotos) await DB.del('midias', f.id);
    await gravarLote(null);
    await renderChat();
  }

  // abre a folha só com o lote que ficou esperando (câmera cancelada ou app reaberto)
  async function concluirLote() {
    const lote = await lerLote();
    if (!loteDaqui(lote) || document.querySelector('.folha')) return;
    const r = await pedirLegenda(null, 'foto', null, lote);
    if (!r) { await descartarLote(lote); return; }
    if (r.mais) {   // abriu a câmera de novo: o lote continua esperando a próxima foto
      lote.legenda = r.legenda; lote.talhao = r.talhao; lote.talhao_id = r.talhao_id;
      await gravarLote(lote);
      return;
    }
    try {
      await gravarFotosDoLote(lote, r);
      await renderChat(); atualizarSync();
      if (navigator.onLine) Sync.sincronizar(st.rel.id);
    } catch (e) {
      toast('Não deu para guardar as fotos: ' + (e.message || e), 5000);
    }
  }

  // Vários arquivos da galeria: um de cada vez, na ordem.
  async function adicionarVarios(arquivos) {
    let fixo = null, ok = 0;
    for (let i = 0; i < arquivos.length; i++) {
      let b;
      try {
        b = await materializar(arquivos[i]);          // lê o arquivo agora, enquanto dá
      } catch (e) {
        toast('Não consegui ler ' + (arquivos[i].name || 'o arquivo') + '. Tente pela câmera do app.', 5000);
        continue;
      }
      const tipo = (b.type || '').indexOf('video') === 0 ? 'video' : (b.type || '').indexOf('audio') === 0 ? 'audio' : 'foto';
      const r = await adicionarMidia(b, tipo, null, { n: i + 1, total: arquivos.length }, fixo);
      if (r) ok++;
      // "usar este talhão nos seguintes": o talhão escolhido vale para todos (sem trocar pelo GPS)
      if (!fixo && r && r.repetir) fixo = { legenda: r.legenda, talhao: r.talhao, talhao_id: r.talhao_id, manual: true };
    }
    if (arquivos.length > 1) toast(ok + ' de ' + arquivos.length + ' adicionado(s)');
  }

  /* ---------------- câmera in-app ---------------- */
  async function abrirCamera() {
    if (!st.rel) { toast('Crie ou abra um relatório primeiro'); return; }
    try {
      // o iPhone pergunta a permissão a cada getUserMedia: reaproveita a câmera já aberta
      // (ela fica ligada por alguns minutos entre uma foto e outra) e só pergunta quando precisa
      st.stream = streamViva();
      if (!st.stream) {
        const alt = 720;   // 28/12/2026: vídeo sempre em 720p (antes o vídeo segurando o botão saía em 1080p)
        st.stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: st.facing, width: { ideal: alt === 1080 ? 1920 : 1280 }, height: { ideal: alt } },
          audio: true
        });
      }
      clearTimeout(st.tCam);
    } catch (e) {
      // sem acesso direto à câmera (iframe, permissão negada): usa a câmera do sistema
      st.semCameraInterna = true;
      const vid = st.modoVideo; st.modoVideo = false;
      $(vid ? '#inpVideo' : '#inpFoto').click();
      return;
    }
    $('#camVideo').srcObject = st.stream;
    const tc = $('#telaCamera');
    tc.classList.toggle('modo-video', !!st.modoVideo); tc.classList.remove('gravando');
    if (st.modoVideo) { $('#camTempo').textContent = '00:00'; montarZoom(); montarFlash(); } else { $('#camZoom').classList.add('oculto'); $('#camFlash').classList.add('oculto'); }
    abrir('telaCamera');
    medirAltura();
    setTimeout(medirAltura, 400);
    atualizarGPS();
  }

  // flash: só aparece quando a câmera do aparelho deixa o app ligar a luz (torch); liga e desliga com um toque
  function montarFlash() {
    const bt = $('#camFlash'); bt.classList.add('oculto'); bt.classList.remove('on'); bt.setAttribute('aria-pressed', 'false');
    const tr = st.stream && st.stream.getVideoTracks()[0];
    const cap = tr && tr.getCapabilities ? tr.getCapabilities() : {};
    if (!cap || !cap.torch) return;
    bt.classList.remove('oculto');
    bt.onclick = function () {
      const liga = !bt.classList.contains('on');
      tr.applyConstraints({ advanced: [{ torch: liga }] }).then(function () {
        bt.classList.toggle('on', liga); bt.setAttribute('aria-pressed', liga ? 'true' : 'false');
      }).catch(function () { toast('Este celular não deixa o app ligar o flash'); });
    };
  }
  function montarZoom() {
    const box = $('#camZoom'); box.classList.add('oculto'); box.innerHTML = '';
    const tr = st.stream && st.stream.getVideoTracks()[0];
    const cap = tr && tr.getCapabilities ? tr.getCapabilities() : {};
    const z = cap && cap.zoom;
    if (!z || !(z.max > z.min)) return;
    const atual = (tr.getSettings && tr.getSettings().zoom) || 1;
    const opc = [0.5, 1, 2, 5].filter(function (v) { return v >= z.min - 0.01 && v <= z.max + 0.01; });
    if (opc.length < 2) return;
    const rot = function (v) { return v === 1 ? '1×' : String(v).replace('.', ','); };
    box.innerHTML = opc.map(function (v) { return '<button type="button" data-z="' + v + '" class="' + (Math.abs(v - atual) < 0.05 ? 'on' : '') + '">' + rot(v) + '</button>'; }).join('');
    box.classList.remove('oculto');
    box.querySelectorAll('[data-z]').forEach(function (b) {
      b.onclick = function () {
        tr.applyConstraints({ advanced: [{ zoom: Number(b.dataset.z) }] }).then(function () {
          box.querySelectorAll('[data-z]').forEach(function (x) { x.classList.toggle('on', x === b); });
        }).catch(function () {});
      };
    });
  }

  // a câmera já aberta só serve se as trilhas ainda estão vivas e é a mesma frente/trás
  function streamViva() {
    const s = st.stream;
    if (!s) return null;
    const trilhas = s.getTracks();
    const vivas = trilhas.length > 0 && trilhas.every(function (t) { return t.readyState === 'live'; });
    const v = s.getVideoTracks()[0];
    const f = v && v.getSettings ? v.getSettings().facingMode : null;
    if (vivas && (!f || f === st.facing)) return s;
    pararStream();
    return null;
  }

  function pararStream() {
    clearTimeout(st.tCam);
    if (st.stream) { st.stream.getTracks().forEach(function (t) { t.stop(); }); st.stream = null; }
  }

  // parar = true desliga a câmera de vez; senão ela fica pronta por 3 minutos para a próxima foto
  function fecharCamera(parar) {
    if (st.gravando) pararVideo();
    fechar('telaCamera');
    st.modoVideo = false; $('#telaCamera').classList.remove('modo-video', 'gravando');
    const vid = $('#camVideo'); if (vid) vid.srcObject = null;
    clearTimeout(st.tCam);
    if (parar === true) pararStream();
    else if (st.stream) st.tCam = setTimeout(pararStream, 180000);
  }

  async function tirarFoto() {
    const v = $('#camVideo');
    const cv = document.createElement('canvas');
    cv.width = v.videoWidth; cv.height = v.videoHeight;
    cv.getContext('2d').drawImage(v, 0, 0);
    const blob = await new Promise(function (r) { cv.toBlob(r, 'image/jpeg', st.cfg.qualidade); });
    fecharCamera();
    adicionarMidia(blob, 'foto');
  }

  function iniciarVideo() {
    if (!st.stream || st.gravando) return;
    const tipos = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm'];
    const mime = tipos.find(function (t) { return MediaRecorder.isTypeSupported(t); }) || '';
    st.chunks = [];
    const taxa = st.modoVideo ? 1500000 : 1200000;   // 720p (antes 6 Mbps em 1080p no vídeo segurando o botão)
    st.recorder = new MediaRecorder(st.stream, mime ? { mimeType: mime, videoBitsPerSecond: taxa } : undefined);
    st.recorder.ondataavailable = function (e) { if (e.data.size) st.chunks.push(e.data); };
    st.recorder.onstop = function () {
      const blob = new Blob(st.chunks, { type: st.recorder.mimeType || 'video/webm' });
      const dur = (Date.now() - st.tInicio) / 1000;
      fecharCamera();
      adicionarMidia(blob, 'video', { duracao_s: +dur.toFixed(1) });
    };
    st.recorder.start(1000);
    st.gravando = true; st.tInicio = Date.now();
    $('#camObturador').classList.add('gravando'); $('#telaCamera').classList.add('gravando');
    $('#camRec').classList.remove('oculto');
    $('#btnCamera').classList.add('gravando');
    st.tRec = setInterval(function () {
      const sg = (Date.now() - st.tInicio) / 1000;
      $('#camTempo').textContent = st.modoVideo ? ('0' + Math.floor(sg / 60)).slice(-2) + ':' + ('0' + Math.floor(sg % 60)).slice(-2) : mmss(sg);
    }, 500);
    if (navigator.vibrate) navigator.vibrate(30);
  }

  function pararVideo() {
    if (!st.gravando) return;
    st.gravando = false;
    clearInterval(st.tRec);
    $('#camObturador').classList.remove('gravando'); $('#telaCamera').classList.remove('gravando');
    $('#camRec').classList.add('oculto');
    $('#btnCamera').classList.remove('gravando');
    try { st.recorder.stop(); } catch (e) {}
  }

  /* ---------------- enviar observação escrita ---------------- */

  function atualizarBotaoEnvio() {
    const temTexto = $('#txtMsg').value.trim().length > 0;
    st.modoEnvio = temTexto;
    // como no WhatsApp: com texto o botão verde vira enviar e a câmera sai; sem texto ele grava áudio
    const b = $('#btnAudio');
    if (!st.micHTML) st.micHTML = b.innerHTML;
    b.classList.toggle('enviar', temTexto);
    if (temTexto) b.textContent = '➤'; else b.innerHTML = st.micHTML;
    b.title = temTexto ? 'Enviar' : 'Gravar áudio';
    $('.composer').classList.toggle('com-texto', temTexto);
    $('#dicaCamera').style.visibility = temTexto ? 'hidden' : 'visible';
  }

  /* ---------------- áudio ---------------- */
  // 🎤 toca para começar; o botão verde (✓) para e abre a folha de legenda; 🗑 descarta.
  // Até 10 minutos por áudio. Se o app sair da tela, o que foi gravado até ali é aproveitado.
  const MAX_AUDIO_S = 600;
  function tipoAudio() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    return ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus']
      .find(function (m) { return MediaRecorder.isTypeSupported(m); }) || '';
  }

  async function iniciarAudio() {
    if (st.audio) return;
    if (!st.rel) { toast('Crie ou abra um relatório primeiro'); return; }
    if (!window.MediaRecorder || !navigator.mediaDevices) { toast('Este aparelho não permite gravar áudio pelo app', 4000); return; }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      toast('Sem acesso ao microfone. Libere o microfone para o app nos ajustes do celular.', 5000);
      return;
    }
    const mime = tipoAudio();
    let rec;
    try { rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); }
    catch (e) { stream.getTracks().forEach(function (t) { t.stop(); }); toast('Não deu para gravar: ' + (e.message || e), 4000); return; }
    const a = st.audio = { rec: rec, stream: stream, partes: [], inicio: Date.now(), descartar: false };
    rec.ondataavailable = function (e) { if (e.data && e.data.size) a.partes.push(e.data); };
    rec.onstop = function () { terminarAudio(a); };
    rec.start(1000);
    if (navigator.vibrate) navigator.vibrate(20);
    $('.composer').classList.add('gravando-audio');
    $('#barraAudio').classList.remove('oculto');
    $('#dicaCamera').style.visibility = 'hidden';
    const b = $('#btnAudio'); if (!st.micHTML) st.micHTML = b.innerHTML;
    b.classList.add('enviar'); b.textContent = '✓'; b.title = 'Parar e adicionar';
    const tempo = function () {
      const s = (Date.now() - a.inicio) / 1000;
      $('#audTempo').textContent = mmss(s);
      if (s >= MAX_AUDIO_S) pararAudio(false);
    };
    tempo(); a.relogio = setInterval(tempo, 250);
  }

  function pararAudio(descartar) {
    const a = st.audio;
    if (!a) return;
    a.descartar = !!descartar;
    a.dur = (Date.now() - a.inicio) / 1000;
    clearInterval(a.relogio);
    try { if (a.rec.state !== 'inactive') a.rec.stop(); else terminarAudio(a); } catch (e) { terminarAudio(a); }
  }

  async function terminarAudio(a) {
    if (a.fim) return;
    a.fim = true;
    a.stream.getTracks().forEach(function (t) { t.stop(); });
    st.audio = null;
    $('.composer').classList.remove('gravando-audio');
    $('#barraAudio').classList.add('oculto');
    atualizarBotaoEnvio();
    if (a.descartar) { toast('Áudio descartado'); return; }
    const tipo = ((a.partes[0] && a.partes[0].type) || a.rec.mimeType || 'audio/mp4').split(';')[0];
    const blob = new Blob(a.partes, { type: tipo });
    if (!blob.size || a.dur < 1) { toast('Áudio muito curto'); return; }
    await adicionarMidia(blob, 'audio', { duracao_s: +a.dur.toFixed(1) });
  }

  async function enviarTexto() {
    const txt = $('#txtMsg');
    const v = txt.value.trim();
    if (!v) return;
    const item = await novoItem('texto', null, { legenda: v });
    if (!item) return;
    txt.value = ''; txt.style.height = 'auto';
    atualizarBotaoEnvio();
    await renderChat(); atualizarSync();
    if (navigator.onLine) Sync.sincronizar(st.rel.id);
  }

  /* ícone da câmera no composer: toque = foto, segurar = vídeo */
  function ehIphoneApp() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function ligarBotaoCamera() {
    const btn = $('#btnCamera');
    // Android: com foto e vídeo juntos no "accept", o Chrome mostra a lista (arquivos, câmera, vídeo) em vez de abrir a câmera.
    // Só foto aqui: o toque abre direto a câmera; o vídeo continua no "segurar" (campo próprio de vídeo).
    if (/Android/i.test(navigator.userAgent)) $('#inpFoto').setAttribute('accept', 'image/*');
    let timer = null, segurou = false;

    const inicio = function (e) {
      if (st.audio) return;
      segurou = false;
      timer = setTimeout(async function () {
        segurou = true;
        // iPhone: a câmera do sistema aberta pelo navegador grava vídeo em baixa resolução; o vídeo usa a câmera
        // do app (1080p, mesmo arranjo da câmera do telefone) e é compactado só no envio. Foto e Android: câmera do telefone.
        if (ehIphoneApp() && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder) {
          st.modoVideo = true; abrirCamera(); return;
        }
        $('#inpVideo').click();  // segurar = câmera nativa do telefone (vídeo)
      }, 450);
    };
    const fim = function (e) {
      if (st.audio) return;
      clearTimeout(timer);
      if (e && e.type === 'touchend' && e.cancelable) e.preventDefault();  // evita o clique "fantasma" do iPhone
      if (segurou) return;
      $('#inpFoto').click();  // toque = câmera nativa do telefone (foto)
    };
    btn.addEventListener('touchstart', inicio, { passive: true });
    btn.addEventListener('touchend', fim);
    btn.addEventListener('mousedown', inicio);
    btn.addEventListener('mouseup', fim);
  }

  function ligarObturador() {
    const ob = $('#camObturador');
    let timer = null, segurou = false;
    const inicio = function () {
      segurou = false;
      if (st.modoVideo) return;
      timer = setTimeout(function () { segurou = true; iniciarVideo(); }, 350);
    };
    const fim = function (e) {
      clearTimeout(timer);
      if (e && e.type === 'touchend' && e.cancelable) e.preventDefault();
      if (st.gravando) { pararVideo(); return; }
      if (st.modoVideo) { if (!segurou) iniciarVideo(); return; }
      if (!segurou) tirarFoto();
    };
    ob.addEventListener('touchstart', inicio, { passive: true });
    ob.addEventListener('touchend', fim);
    ob.addEventListener('mousedown', inicio);
    ob.addEventListener('mouseup', fim);
  }

  /* ---------------- conversas (uma linha por fazenda) ---------------- */
  /* ---------- previsão do tempo no topo da lista (onde o consultor está) ---------- */
  const DIAS_CL = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function climaHtml(c, ondeTxt) {
    const a = c.agora, j = c.janela;
    return '<div class="cl-card"><div class="cl-top"><div class="cl-ic">' + a.ic + '</div><div class="cl-t">' + a.temp + '°</div>' +
      '<div class="cl-d"><b>' + esc(a.txt) + '</b>💧 ' + a.umid + '% · 🌬️ ' + a.vento + ' km/h' + (a.prob != null ? ' · ☔ ' + a.prob + '%' : '') + '<small>' + esc(ondeTxt) + '</small></div></div>' +
      '<div class="cl-dias">' + c.dias.map(function (d, i) {
        return '<div><span>' + (i === 0 ? 'hoje' : DIAS_CL[new Date(d.d + 'T12:00:00Z').getUTCDay()]) + '</span><i>' + d.ic + '</i><b>' + d.max + '°</b><small>' + d.min + '°</small><u>' +
          (d.mm >= 1 ? Math.round(d.mm) + ' mm' : d.prob >= 40 ? d.prob + '%' : '0') + '</u></div>'; }).join('') + '</div>' +
      (j && j.horas.length ? '<div class="cl-jan">🚜 <b>Pulverização ' + (j.hoje ? 'hoje' : 'amanhã') + ':</b> ' +
        (j.melhor ? 'boa das ' + ('0' + j.melhor.de).slice(-2) + 'h às ' + ('0' + j.melhor.ate).slice(-2) + 'h' : 'sem horário bom') +
        '<div class="cl-hrs">' + j.horas.map(function (x) { return '<u class="' + x.st + '"></u>'; }).join('') + '</div>' +
        '<div class="cl-hx"><span>' + j.horas[0].h + 'h</span><span>' + j.horas[j.horas.length - 1].h + 'h</span></div></div>' : '') + '</div>';
  }
  // ícone do tempo no topo da tela inicial (igual ao 📅): mostra o tempo de agora e abre a previsão ao tocar
  let climaAtual = null;
  function botaoClima() {
    const acoes = document.querySelector('#telaLista .acoes'); if (!acoes) return null;
    let b = document.getElementById('btnClima');
    if (!b) {
      b = document.createElement('button'); b.id = 'btnClima'; b.className = 'cl-btn'; b.title = 'Previsão do tempo';
      b.onclick = abrirClima;
      acoes.insertBefore(b, acoes.firstChild);
    }
    return b;
  }
  function mostrarClima(c, quando) {
    climaAtual = { c: c, quando: quando };
    const b = botaoClima(); if (!b) return;
    b.innerHTML = '<span class="ic">' + c.agora.ic + '</span><span>' + c.agora.temp + '°</span>';
    b.title = c.agora.txt + ' · ' + c.agora.temp + '° · toque para ver a previsão';
  }
  function abrirClima() {
    if (!climaAtual) return;
    try { localStorage.setItem(LS_NOVO_CLIMA, '9'); } catch (e) {}   // já conhece a novidade
    const nv = document.getElementById('clNovo'); if (nv) nv.remove();
    const v = document.createElement('div'); v.className = 'cl-veu';
    v.innerHTML = '<div class="cl-folha"><div class="cl-cab"><b>Previsão do tempo</b><button aria-label="Fechar">✕</button></div>' + climaHtml(climaAtual.c, climaAtual.quando) +
      '<div class="cl-chuva" id="clChuva"><div class="cl-chuva-cab">🌧️ <b>Mapa da chuva</b><span>próximos 15 dias</span></div>' +
      '<div class="cl-chuva-vz">Carregando o mapa…</div></div></div>';
    let mc = null;
    const fechar = function () { if (mc) { try { mc.destruir(); } catch (e) {} mc = null; } v.remove(); };
    v.onclick = function (e) { if (e.target === v || e.target.closest('.cl-cab button')) fechar(); };
    document.body.appendChild(v);
    mapaChuvaNoClima(v.querySelector('#clChuva')).then(function (m) { mc = m; if (!document.body.contains(v) && m) m.destruir(); });
  }

  /* ---------- novidade: mapa da chuva na previsão (cartão na lista, no máximo 3 vezes) ---------- */
  const LS_NOVO_CLIMA = 'vsl-novo-clima';
  function novidadeClima() {
    let n = 9; try { n = Number(localStorage.getItem(LS_NOVO_CLIMA)) || 0; } catch (e) { return; }
    if (n >= 3) return;
    const t = setInterval(function () {
      const telas = document.querySelectorAll('.tela:not(.oculto)');
      if (!window.__appPronto || !climaAtual || telas.length !== 1 || telas[0].id !== 'telaLista' || document.querySelector('.cl-veu, .veu, .ag-novo, #telaLogin:not(.oculto)')) return;
      clearInterval(t);
      try { localStorage.setItem(LS_NOVO_CLIMA, String(n + 1)); } catch (e) {}
      const d = document.createElement('div'); d.id = 'clNovo'; d.className = 'ag-novo';
      d.innerHTML = '<div class="ag-novo-card"><div class="ag-novo-ic">🌧️</div><h3>Novidade: mapa da chuva!</h3>' +
        '<p>Toque no <b>ícone da temperatura</b>, no topo desta tela, e veja a chuva prevista para os próximos 15 dias: dia a dia, 7 e 15 dias.</p>' +
        '<p class="ag-novo-como">Dá para abrir em <b>tela cheia</b> no botão ⛶ do mapa.</p>' +
        '<button class="btn" id="clNovoVer">Ver o mapa da chuva</button><button class="btn secundario" id="clNovoOk">Entendi</button></div>';
      document.body.appendChild(d);
      document.getElementById('clNovoOk').onclick = function () { d.remove(); };
      document.getElementById('clNovoVer').onclick = function () { d.remove(); abrirClima(); };
    }, 1500);
    setTimeout(function () { clearInterval(t); }, 90000);
  }
  // tocou na notificação da novidade: abre a previsão assim que ela estiver pronta
  function abrirClimaQuandoPronto() {
    let tentativas = 0;
    const t = setInterval(function () {
      if (++tentativas > 40) { clearInterval(t); return; }
      if (!window.__appPronto || !climaAtual || document.querySelector('.cl-veu')) return;
      clearInterval(t);
      const nv = document.getElementById('clNovo'); if (nv) nv.remove();
      abrirClima();
    }, 500);
  }

  /* ---------- mapa da chuva dentro da previsão do tempo (modelo europeu, próximos 15 dias) ---------- */
  // Leaflet e o módulo do mapa (o mesmo do portal) só carregam quando a previsão é aberta; precisa de internet
  let promMapa = null;
  function carregarScript(src) {
    return new Promise(function (ok, erro) { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { erro(new Error('não carregou')); }; document.head.appendChild(s); });
  }
  function prepararMapa() {
    if (window.MapaChuva && window.L) return Promise.resolve();
    if (promMapa) return promMapa;
    promMapa = (async function () {
      if (!window.L) {
        const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(css);
        await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js');
      }
      await carregarScript((await Sync.baseApi()) + '/api/mapachuva.js?v=87');   // ?v: pega a versão nova sem esperar o cache
    })().catch(function (e) { promMapa = null; throw e; });
    return promMapa;
  }
  async function dadosMapaChuva() {
    let g = null;
    try { g = JSON.parse(localStorage.getItem('vsl-chuva-mapa') || 'null'); } catch (e) { g = null; }
    // o mapa é atualizado todo dia de madrugada: o guardado vale até 6 h
    if (g && g.mapa && Date.now() - g.t < 6 * 3600e3) return g.mapa;
    let erro = '';
    try {
      const r = await Sync.chuvaMapa();
      if (r && r.mapa && r.mapa.v) { try { localStorage.setItem('vsl-chuva-mapa', JSON.stringify({ mapa: r.mapa, t: Date.now() })); } catch (e) {} return r.mapa; }
      erro = 'o servidor ainda não tem a previsão';
    } catch (e) { erro = e.message || 'falhou'; }   // sem internet: usa o guardado
    if (g && g.mapa) return g.mapa;
    throw new Error(erro);
  }
  async function mapaChuvaNoClima(box) {
    const vazio = function (t) { box.querySelector('.cl-chuva-vz') ? box.querySelector('.cl-chuva-vz').textContent = t : null; return null; };
    let M;
    try { [M] = await Promise.all([dadosMapaChuva(), prepararMapa()]); }
    catch (e) { return vazio(navigator.onLine ? 'Não foi possível carregar o mapa agora (' + (e.message || 'erro') + '). Toque no ícone do tempo de novo daqui a pouco.' : 'O mapa da chuva precisa de internet.'); }
    if (!M || !M.v) return vazio('Mapa da chuva indisponível agora (sem dados da previsão).');
    if (!window.MapaChuva || !window.L) return vazio('Mapa da chuva indisponível agora (o mapa não carregou).');
    if (!document.body.contains(box)) return null;
    const br = function (d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) : ''; };
    const em = M.gerado_em ? new Date(M.gerado_em).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }) : '';
    box.innerHTML = '<div class="cl-chuva-cab">🌧️ <b>Mapa da chuva</b><span>próximos 15 dias</span>' +
      '<button class="cl-exp" aria-label="Exportar vídeo ou GIF" title="Exportar vídeo ou GIF">' + (window.ExportaChuva ? ExportaChuva.icone : '⤓') + '</button><button class="cl-sai" aria-label="Sair da tela cheia">✕</button></div>' +
      '<div class="cl-seg">' + [['dia', 'Dia a dia'], ['a7', '7 dias'], ['a15', '15 dias']].map(function (x) { return '<button data-clm="' + x[0] + '" class="' + (x[0] === 'a7' ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="cl-mapa"><div class="cl-mapa-in"></div><span class="t"></span><span class="d"></span>' +
        '<button class="cl-fs" aria-label="Tela cheia" title="Tela cheia">⛶</button>' +
        '<span class="cl-marca"><img src="/icon-192.png" alt="" width="32" height="32"><b>AMVS</b></span></div>' +
      '<div class="cl-ctrl oculto"><button class="cl-play" aria-label="Animar">▶</button><input type="range" min="0" max="' + (M.v.length - 1) + '" value="0"></div>' +
      '<div class="mc-esc"></div><div class="mc-escx"></div>' +
      '<div class="cl-chuva-pe">🌍 Modelo europeu (ECMWF) · atualizado ' + esc(em) + ' · atualiza todo dia de manhã cedo</div>';
    const pos = st.pos || (function () { try { return JSON.parse(localStorage.getItem('vsl-ult-pos') || 'null'); } catch (e) { return null; } })();
    const sl = box.querySelector('input[type=range]'), pl = box.querySelector('.cl-play');
    let mc = null;   // o mapa já chama o info() enquanto é criado
    mc = MapaChuva.criar(box.querySelector('.cl-mapa-in'), M, pos ? { lat: pos.lat, lon: pos.lon, nome: 'Você' } : null,
      { modo: 'a7', zoom: false, nivel: pos ? 5 : 4, escala: box.querySelector('.mc-escx'), info: function (t, d, dia) {   // aproxima com dois dedos
        box.querySelector('.cl-mapa .t').textContent = t; box.querySelector('.cl-mapa .d').textContent = d;
        if (mc && mc.tocando()) sl.value = String(dia);
      } });
    if (!mc) return vazio('Mapa da chuva indisponível agora (o mapa não abriu neste aparelho).');
    box.querySelectorAll('[data-clm]').forEach(function (b) {
      b.onclick = function () {
        box.querySelectorAll('[data-clm]').forEach(function (x) { x.classList.toggle('on', x === b); });
        box.querySelector('.cl-ctrl').classList.toggle('oculto', b.dataset.clm !== 'dia'); pl.textContent = '▶';
        mc.modo(b.dataset.clm);
        if (b.dataset.clm === 'dia') mc.dia(Number(sl.value));
      };
    });
    sl.oninput = function () { pl.textContent = '▶'; mc.dia(Number(sl.value)); };
    // tela cheia: o quadro do mapa ocupa a tela toda; ✕ volta
    const cheia = function (on) { box.classList.toggle('cheia', on); setTimeout(function () { try { mc.mapa.invalidateSize(); } catch (e) {} }, 60); };
    box.querySelector('.cl-fs').onclick = function () { cheia(true); };
    box.querySelector('.cl-sai').onclick = function (e) { e.stopPropagation(); cheia(false); };
    // exportar a animação (vídeo ou GIF): ícone pequeno só na tela cheia
    box.querySelector('.cl-exp').onclick = function (e) { e.stopPropagation(); pl.textContent = '▶'; if (mc.exportar) mc.exportar('', em); };
    pl.onclick = function () { pl.textContent = mc.play() ? '⏸' : '▶'; };
    setTimeout(function () { try { mc.mapa.invalidateSize(); } catch (e) {} }, 150);
    return mc;
  }
  async function posDaFazenda() {
    try {
      let gj = st.rel && st.rel.talhoes, nome = st.rel ? st.rel.fazenda : '';
      if (!(gj && gj.features && gj.features.length)) {
        const cad = (await DB.cfg('cadastro')) || {};
        const f = (cad.fazendas || []).filter(function (x) { return x.talhoes && x.talhoes.features && x.talhoes.features.length; })[0];
        if (!f) return null;
        gj = f.talhoes; nome = f.nome;
      }
      const b = Geo.bounds(gj);
      if (!(b.maxX > b.minX || b.maxY > b.minY)) return null;
      return { lat: (b.minY + b.maxY) / 2, lon: (b.minX + b.maxX) / 2, faz: nome || 'fazenda' };
    } catch (e) { return null; }
  }
  async function climaApp() {
    let pos = st.pos, guard = null;
    if (!pos) { try { pos = JSON.parse(localStorage.getItem('vsl-ult-pos') || 'null'); } catch (e) { pos = null; } }
    if (!pos) pos = await posDaFazenda();   // GPS ainda sem resposta ou bloqueado: a previsão da fazenda
    try { guard = JSON.parse(localStorage.getItem('vsl-clima') || 'null'); } catch (e) { guard = null; }
    if (guard && guard.c) mostrarClima(guard.c, 'onde você está · ' + new Date(guard.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    if (!pos) return;
    // a mesma previsão por 20 min, se o consultor não andou mais de ~5 km
    if (guard && Date.now() - guard.t < 20 * 60 * 1000 && Math.abs(guard.lat - pos.lat) < 0.05 && Math.abs(guard.lon - pos.lon) < 0.05) return;
    try {
      const r = await Sync.clima(pos.lat, pos.lon);
      if (!r || !r.clima) return;
      try { localStorage.setItem('vsl-clima', JSON.stringify({ c: r.clima, t: Date.now(), lat: pos.lat, lon: pos.lon })); } catch (e) {}
      mostrarClima(r.clima, (pos.faz ? 'na ' + pos.faz : 'onde você está') + ' · agora');
    } catch (e) { /* sem internet: fica a última previsão guardada */ }
  }

  // busca na lista de relatórios: pelo nome da fazenda ou do produtor (sem acento, sem maiúscula)
  function semAcento(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function filtrarLista() {
    const inp = $('#buscaRel'), q = semAcento(inp ? inp.value : '').trim();
    let vis = 0;
    $$('#listaRelatorios .lista-item').forEach(function (el) {
      const tx = el.querySelector('.txt');
      const ok = !q || semAcento(tx ? tx.textContent : '').indexOf(q) >= 0;
      el.style.display = ok ? '' : 'none'; if (ok) vis++;
    });
    let vz = document.getElementById('buscaVazia');
    if (q && !vis) {
      if (!vz) { vz = document.createElement('div'); vz.id = 'buscaVazia'; vz.className = 'aviso'; $('#listaRelatorios').appendChild(vz); }
      vz.textContent = 'Nenhuma fazenda ou produtor com "' + inp.value.trim() + '".';
      vz.style.display = '';
    } else if (vz) vz.style.display = 'none';
  }
  function ligarBuscaLista() {
    const inp = $('#buscaRel'), bt = $('#btnMaisLista'), menu = $('#menuMaisLista');
    if (!inp || !bt || !menu) return;
    inp.addEventListener('input', filtrarLista);
    const fecharMenu = function () { menu.classList.add('oculto'); bt.setAttribute('aria-expanded', 'false'); bt.classList.remove('on'); bt.textContent = '＋'; };
    bt.onclick = function (e) {
      e.stopPropagation();
      const abre = menu.classList.contains('oculto');
      menu.classList.toggle('oculto', !abre); bt.setAttribute('aria-expanded', abre ? 'true' : 'false'); bt.classList.toggle('on', abre); bt.textContent = abre ? '✕' : '＋';
    };
    menu.addEventListener('click', function () { setTimeout(fecharMenu, 0); });
    document.addEventListener('click', function (e) { if (!menu.classList.contains('oculto') && !e.target.closest('.lista-busca')) fecharMenu(); });
  }

  async function listarRelatorios() {
    climaApp();
    const rels = await DB.all('relatorios');
    const wrap = $('#listaRelatorios');
    if (!rels.length) {
      wrap.innerHTML = '<div class="aviso">Nenhum relatório ainda.</div>';
      $('#subLista').textContent = '0 conversas';
      return;
    }

    // agrupa por fazenda
    const grupos = {};
    rels.forEach(function (r) {
      const k = chaveConversa(r);
      (grupos[k] = grupos[k] || []).push(r);
    });
    const chaves = Object.keys(grupos);
    const cont = {};   // registros de cada visita
    // última atividade da conversa (como no WhatsApp): visita criada, registro novo, envio
    const ativ = {}, quando = function (x) { return String(x || '').replace(' ', 'T'); };
    for (const r of rels) {
      const it = await DB.itensDoRelatorio(r.id), k = chaveConversa(r);
      cont[r.id] = it.length;
      const t = [r.criado_em, r.publicado_em, r.fila_desde, it.length ? it[it.length - 1].capturado_em : ''].map(quando).sort().pop();
      if (!ativ[k] || t > ativ[k]) ativ[k] = t;
    }
    chaves.forEach(function (k) {
      grupos[k].sort(function (a, b) { return String(a.criado_em || '').localeCompare(String(b.criado_em || '')); });
      // visita sem nenhum registro e que não foi enviada some da tela (não há o que sincronizar);
      // se a conversa só tem visitas assim, fica a última, para dar para começar a registrar
      const uteis = grupos[k].filter(function (v) { return cont[v.id] > 0 || v.status === 'publicado' || v.na_fila; });
      grupos[k] = uteis.length ? uteis : [grupos[k][grupos[k].length - 1]];
    });
    chaves.sort(function (a, b) { return (ativ[b] || '').localeCompare(ativ[a] || ''); });
    const totalVisitas = chaves.reduce(function (s, k) { return s + grupos[k].length; }, 0);
    $('#subLista').textContent = chaves.length + ' conversa(s) · ' + totalVisitas + ' visita(s)';

    const partes = [];
    for (const k of chaves) {
      const visitas = grupos[k];
      const ultima = visitas[visitas.length - 1];
      let registros = 0, pend = 0;
      for (const v of visitas) {
        const itens = await DB.itensDoRelatorio(v.id);
        registros += itens.length;
        pend += itens.filter(function (i) { return i.sync_state !== 'ok'; }).length;
      }
      const porEnviar = visitas.filter(function (v) { return v.status !== 'publicado'; });
      const naFila = visitas.some(function (v) { return v.na_fila; });
      const icone = naFila ? '📤' : porEnviar.length ? '🌱' : '✅';
      const selo = naFila ? 'na fila' : porEnviar.length ? porEnviar.length + ' em aberto' : 'tudo enviado';
      const classeSelo = naFila ? 'fila' : porEnviar.length ? '' : 'pub';
      const classeBotao = naFila ? ' esperando' : porEnviar.length ? '' : ' pronto';
      const icoBotao = naFila ? '⏳' : porEnviar.length ? '🔄' : '🔗';

      partes.push(
        '<div class="lista-item" data-rel="' + ultima.id + '">' +
        '<div class="ic">' + icone + '</div>' +
        '<div class="txt"><b>' + esc(ultima.fazenda || 'Sem fazenda') + '</b>' +
        '<span>' + esc(ultima.produtor || '—') + ' · ' + visitas.length + ' visita(s) · ' + registros + ' registros' +
          (pend ? ' · ' + pend + ' a enviar' : '') + '</span></div>' +
        '<span class="badge ' + classeSelo + '">' + selo + '</span>' +
        '<button class="acao-env' + classeBotao + '" data-conversa="' + esc(k) + '" title="Enviar uma visita">' +
          icoBotao + '</button>' +
        '</div>');
    }
    wrap.innerHTML = partes.join('');
    filtrarLista();
    $$('#listaRelatorios [data-rel]').forEach(function (el) {
      el.onclick = function () { abrirRelatorio(el.dataset.rel); fechar('telaLista'); };
    });
    $$('#listaRelatorios [data-conversa]').forEach(function (b) {
      b.onclick = function (ev) { ev.stopPropagation(); escolherVisita(grupos[b.dataset.conversa] || []); };
    });
  }

  /* ---------- várias visitas em um único link ----------
     Segurar o dedo numa visita liga a seleção. Só entram visitas já enviadas. */
  function aoSegurar(el, fn) {
    let t = null;
    const ini = function () { clearTimeout(t); t = setTimeout(function () {
      el.__segurou = true;
      if (navigator.vibrate) navigator.vibrate(20);
      fn();
    }, 550); };
    const fim = function () { clearTimeout(t); };
    el.addEventListener('touchstart', ini, { passive: true });
    el.addEventListener('touchend', fim);
    el.addEventListener('touchmove', fim, { passive: true });
    el.addEventListener('touchcancel', fim);
    el.addEventListener('mousedown', ini);
    el.addEventListener('mouseup', fim);
    el.addEventListener('mouseleave', fim);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  async function linkUnico(visitas) {
    return (await Sync.baseLink()) + '/r/' + visitas.map(function (v) { return v.id; }).join('+');
  }

  async function selecionarVisitas(visitas, idInicial) {
    const ord = visitas.slice().sort(function (a, b) {
      return String(a.data_inicio || a.criado_em).localeCompare(String(b.data_inicio || b.criado_em));
    });
    if (!ord.some(function (v) { return v.status === 'publicado'; })) {
      toast('Envie uma visita primeiro: só visitas já enviadas entram no link único.', 5000);
      return;
    }
    const sel = new Set();
    const ini = ord.find(function (v) { return v.id === idInicial; });
    if (ini && ini.status === 'publicado') sel.add(ini.id);
    else if (ini) toast('Essa visita ainda não foi enviada. Marque as que já foram.', 4000);

    const veu = document.createElement('div'); veu.className = 'veu';
    const folha = document.createElement('div'); folha.className = 'folha';
    const linhas = [];
    for (let i = ord.length - 1; i >= 0; i--) {   // mais recente em cima
      const v = ord[i];
      const itens = await DB.itensDoRelatorio(v.id);
      const ok = v.status === 'publicado';
      linhas.push(
        '<label class="opcao sel' + (ok ? '' : ' desab') + '">' +
        '<input type="checkbox" data-v="' + v.id + '"' + (ok ? '' : ' disabled') + (sel.has(v.id) ? ' checked' : '') + '>' +
        '<span><b>Visita ' + (i + 1) + ' · ' + esc(dataCurta(v.data_inicio || v.criado_em)) + '</b>' +
        '<small style="display:block;color:var(--texto-fraco);font-size:12px">' +
          itens.length + ' registro(s) · ' + (ok ? 'enviada' : 'ainda não enviada') + '</small></span></label>');
    }
    folha.innerHTML = '<div class="alca"></div>' +
      '<h2 style="margin-top:0">Juntar visitas em um link</h2>' +
      '<p style="margin:0 0 8px;font-size:13px;color:var(--texto-fraco)">' + esc(ord[0].fazenda || '') +
      ' · marque as datas que o cliente vai receber no mesmo relatório</p>' + linhas.join('') +
      '<button class="btn" id="btnJuntar" style="margin-top:12px"></button>' +
      '<button class="btn secundario" id="btnJuntarFechar">Cancelar</button>';
    veu.appendChild(folha); document.body.appendChild(veu); medirAltura();
    const sair = function () { veu.remove(); };
    veu.onclick = function (e) { if (e.target === veu) sair(); };
    folha.querySelector('#btnJuntarFechar').onclick = sair;
    const btn = folha.querySelector('#btnJuntar');
    const atualizar = function () {
      sel.clear();
      folha.querySelectorAll('input[data-v]:checked').forEach(function (x) { sel.add(x.dataset.v); });
      btn.disabled = sel.size < 1;
      btn.textContent = sel.size < 2 ? 'Marque 2 ou mais visitas' : 'Gerar link único (' + sel.size + ' visitas)';
      btn.disabled = sel.size < 2;
    };
    folha.querySelectorAll('input[data-v]').forEach(function (x) { x.onchange = atualizar; });
    atualizar();
    btn.onclick = async function () {
      const esc2 = ord.filter(function (v) { return sel.has(v.id); });
      if (esc2.length < 2) return;
      sair();
      mostrarLink(await linkUnico(esc2), {
        fazenda: esc2[0].fazenda, produtor: esc2[0].produtor, multi: true, n: esc2.length
      });
    };
  }

  /* Qual visita enviar: com uma só vai direto; com várias, pergunta. */
  async function escolherVisita(visitas) {
    if (!visitas.length) return;
    if (visitas.length === 1) {
      return enviarDaLista({ dataset: { env: visitas[0].id }, textContent: '🔄', disabled: false });
    }
    const veu = document.createElement('div'); veu.className = 'veu';
    const folha = document.createElement('div'); folha.className = 'folha';
    const linhas = [];
    for (let i = visitas.length - 1; i >= 0; i--) {   // mais recente em cima
      const v = visitas[i];
      const itens = await DB.itensDoRelatorio(v.id);
      const estado = v.status === 'publicado' ? 'já enviada · ver link'
        : v.na_fila ? 'na fila, esperando internet'
          : itens.length + ' registro(s) · pronta para enviar';
      linhas.push(
        '<div class="opcao" data-v="' + v.id + '">' +
        '<span>' + (v.status === 'publicado' ? '🔗' : v.na_fila ? '⏳' : '🔄') + '</span>' +
        '<span><b>Visita ' + (i + 1) + ' · ' + esc(dataCurta(v.data_inicio || v.criado_em)) + '</b>' +
        '<small style="display:block;color:var(--texto-fraco);font-size:12px">' + esc(estado) + '</small></span>' +
        '</div>');
    }
    folha.innerHTML = '<div class="alca"></div>' +
      '<h2 style="margin-top:0">Qual visita enviar?</h2>' +
      '<p style="margin:0 0 4px;font-size:12px;color:var(--texto-fraco)">Segure o dedo numa visita para juntar várias em um só link.</p>' +
      '<p style="margin:0 0 8px;font-size:13px;color:var(--texto-fraco)">' +
        esc(visitas[0].fazenda || '') + '</p>' + linhas.join('');
    veu.appendChild(folha); document.body.appendChild(veu); medirAltura();
    const sair = function () { veu.remove(); };
    veu.onclick = function (e) { if (e.target === veu) sair(); };
    folha.querySelectorAll('.opcao').forEach(function (o) {
      aoSegurar(o, function () { const id = o.dataset.v; sair(); selecionarVisitas(visitas, id); });
      o.onclick = function () {
        if (o.__segurou) { o.__segurou = false; return; }
        const id = o.dataset.v; sair();
        enviarDaLista({ dataset: { env: id }, textContent: '🔄', disabled: false });
      };
    });
  }

  // Abre o WhatsApp direto com o texto pronto. No iPhone, a folha de compartilhar do sistema às vezes
  // trava ao escolher o WhatsApp dentro do app instalado; o endereço whatsapp:// não passa por ela.
  function abrirWhatsApp(texto) {
    const t = encodeURIComponent(texto);
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) location.href = 'whatsapp://send?text=' + t;
    else window.open('https://wa.me/?text=' + t, '_blank');   // computador: WhatsApp Web
  }

  // Botão da lista: finaliza o relatório, sobe tudo e devolve o link do cliente.
  // Sem internet ele entra na fila e sobe sozinho quando a conexão voltar.
  async function enviarDaLista(botao) {
    const rel = await DB.get('relatorios', botao.dataset.env);
    if (!rel) return;

    if (rel.status === 'publicado') { mostrarLink(await linkDe(rel), rel); return; }

    const itens = await DB.itensDoRelatorio(rel.id);

    // já estava na fila: tenta agora, ou deixa voltar a rascunho
    if (rel.na_fila) {
      if (!navigator.onLine) {
        if (confirm('Ainda sem internet. Ele sobe sozinho assim que conectar.\n\nQuer tirar da fila e voltar a editar?')) {
          await Sync.cancelarEnvio(rel);
          if (st.rel && st.rel.id === rel.id) { st.rel = await DB.get('relatorios', rel.id); await renderChat(); }
          await listarRelatorios();
        }
        return;
      }
      return tentarPublicar(rel, botao, itens);
    }

    if (!itens.length) { toast('Este relatório ainda não tem nenhum registro.', 3500); return; }

    if (!navigator.onLine) {
      if (!confirm('Finalizar "' + (rel.fazenda || 'relatório') + '" com ' + itens.length + ' registro(s)?\n\n' +
                   'Você está sem internet: ele fica guardado no aparelho e sobe sozinho quando a conexão voltar. ' +
                   'A partir de agora ele não pode mais ser editado.')) return;
      await Sync.marcarParaEnvio(rel);
      if (st.rel && st.rel.id === rel.id) { st.rel = await DB.get('relatorios', rel.id); await renderChat(); }
      await listarRelatorios(); atualizarSync();
      toast('Guardado. Sobe sozinho quando a internet voltar.', 5000);
      return;
    }

    if (!confirm('Finalizar "' + (rel.fazenda || 'relatório') + '" e enviar para a nuvem?\n\n' +
                 itens.length + ' registro(s). Depois de finalizado ele não pode mais ser editado.')) return;
    return tentarPublicar(rel, botao, itens);
  }

  async function tentarPublicar(rel, botao, itens, jaPerguntou) {
    const antes = botao.textContent;
    botao.textContent = '⏳'; botao.disabled = true;
    const pend = itens.filter(function (i) { return i.sync_state !== 'ok'; }).length;
    toast(pend ? 'Enviando ' + pend + ' arquivo(s)…' : 'Publicando…', 8000);
    try {
      const link = await Sync.publicar(rel);
      if (st.rel && st.rel.id === rel.id) {
        st.rel = await DB.get('relatorios', rel.id);
        await renderChat();
      }
      await listarRelatorios();
      atualizarSync();
      mostrarLink(link, rel);
    } catch (e) {
      // não deu agora: fica na fila, nada se perde
      await Sync.marcarParaEnvio(rel);
      await listarRelatorios(); atualizarSync();
      toast('Não consegui enviar agora (' + e.message + '). Ficou na fila e sobe sozinho.', 6000);
      // algum arquivo não sobe: mostra qual é e deixa excluir só ele para publicar o resto
      try {
        if (jaPerguntou || !navigator.onLine) return;
        // só oferece excluir ARQUIVO (foto, vídeo, áudio) que tentou subir e deu erro. Observação escrita nunca
        // entra: ela sempre sobe quando o sinal volta, e excluir apagava o texto do aparelho. O que só está
        // esperando a vez (sem erro) também fica de fora.
        const presos = (await DB.itensDoRelatorio(rel.id)).filter(function (i) { return i.sync_state === 'erro' && i.tipo !== 'texto'; });
        if (!presos.length) return;
        const nomeTipo = { foto: 'Foto', video: 'Vídeo', audio: 'Áudio' };
        const lista = presos.slice(0, 6).map(function (i) {
          const hora = i.capturado_em ? new Date(i.capturado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
          return '• ' + (nomeTipo[i.tipo] || i.tipo || 'Item') + (i.talhao ? ' · ' + i.talhao : '') + (hora ? ' · ' + hora : '') +
                 (i.legenda ? ' · "' + String(i.legenda).slice(0, 30) + '"' : '') + (i.erro ? '\n   (' + String(i.erro).slice(0, 60) + ')' : '');
        }).join('\n');
        if (!confirm(presos.length + ' item(ns) não sobem:\n\n' + lista + (presos.length > 6 ? '\n…' : '') +
                     '\n\nExcluir ' + (presos.length > 1 ? 'esses itens' : 'esse item') + ' do aparelho e publicar o relatório sem ' + (presos.length > 1 ? 'eles' : 'ele') + '?')) return;
        for (const it of presos) { await DB.del('midias', it.id); await DB.del('itens', it.id); }
        const rel2 = await DB.get('relatorios', rel.id);
        const itens2 = await DB.itensDoRelatorio(rel.id);
        if (st.rel && st.rel.id === rel.id) { st.rel = rel2; await renderChat(); }
        return tentarPublicar(rel2, botao, itens2, true);
      } catch (e2) { toast('Não consegui excluir: ' + e2.message, 5000); }
    }
  }

  async function linkDe(rel) {
    return (await Sync.baseLink()) + '/r/' + rel.id;
  }

  // o mapa do relatório é uma cópia da fazenda de quando ele foi criado: se o KML da fazenda mudou, atualiza os rascunhos.
  // Se um talhão foi dividido ou renomeado, os registros que apontavam para o nome antigo são refeitos pelo GPS
  // (inclusive em visitas já fechadas) e sobem de novo para a nuvem. Devolve true se mudou alguma coisa.
  async function atualizarTalhoes(rel) {
    let mudou = false;
    try {
      if (!rel || !rel.fazenda_id) return false;
      const f = Conta.fazendaPorId(rel.fazenda_id);
      const novo = f && f.talhoes;
      if (!novo || !novo.features || !novo.features.length) return false;
      const nomes = {};
      novo.features.forEach(function (x) { if (x.properties && x.properties.nome) nomes[x.properties.nome] = 1; });
      const visitas = (st.visitas && st.visitas.length ? st.visitas : [rel])
        .filter(function (v) { return v && v.fazenda_id === rel.fazenda_id; });
      if (visitas.indexOf(rel) < 0 && !visitas.some(function (v) { return v.id === rel.id; })) visitas.push(rel);
      for (const v of visitas) {
        let refeitos = 0;
        const itens = await DB.itensDoRelatorio(v.id);
        for (const it of itens) {
          if (it.tipo === 'texto' || !it.talhao || nomes[it.talhao] || it.lat == null || it.lon == null) continue;
          const t = Geo.talhaoDoPonto(it.lon, it.lat, novo);
          it.talhao = t ? t.nome : null;
          it.talhao_id = t ? t.id : null;
          if (it.sync_state === 'ok') it.sync_state = 'pendente';
          await DB.put('itens', it);
          refeitos++;
        }
        const mapaNovo = JSON.stringify(novo) !== JSON.stringify(v.talhoes);
        if (mapaNovo && (!visitaFechada(v) || refeitos)) {
          v.talhoes = novo;
          await DB.put('relatorios', v);
          if (st.rel && st.rel.id === v.id) st.rel.talhoes = novo;
          mudou = true;
        }
        if (refeitos) mudou = true;
      }
      if (mudou && navigator.onLine) Sync.sincronizar();
    } catch (e) { /* mantém o mapa que já está */ }
    return mudou;
  }

  async function abrirRelatorio(id, porBaixo) {
    if (st.ordem) { st.ordem = false; Sync.pausar(false); const ob = document.getElementById('ordBarra'); if (ob) ob.remove(); }   // trocou de conversa: sai do modo de ordem
    st.rel = await DB.get('relatorios', id);
    if (!st.rel) return;
    await DB.cfg('ultimo', id);
    if (!porBaixo) fechar('telaLista');
    st.rolarFim = true;                       // abriu a conversa: começa no fim, como no WhatsApp
    await renderChat();                       // ajusta st.rel para a visita aberta
    if (await atualizarTalhoes(st.rel)) await renderChat();
    $('#tituloRel').textContent = st.rel.fazenda || 'Relatório';
    $('#subtituloRel').textContent = subtitulo();
    $('#avatarRel').textContent = visitaFechada(st.rel) ? (st.rel.na_fila ? '📤' : '✅') : '🌱';
    atualizarSync(); atualizarGPS();
  }

  function preencherFormulario(rel) {
    Conta.preencherSelecoes();
    $('#fProdutorSel').value = rel.produtor_id || '';
    Conta.preencherSelecoes();
    $('#fFazendaSel').value = rel.fazenda_id || '';
    $('#fSafraSel').dataset.pendente = Conta.safraPadrao(rel.safra);
    // novo relatório: se a conta tem um único responsável, já vem escolhido
    const unico = ((Conta.dados() || {}).responsaveis || []);
    $('#fResponsavel').dataset.pendente = rel.responsavel || (!rel.id && unico.length === 1 ? unico[0].nome : '');
    $('#fResponsavel').innerHTML = '';
    Conta.preencherSelecoes();
    $('#fServico').value = rel.servico || '';
    Conta.preencherSelecoes();
    $('#tituloTelaRel').textContent = rel.id ? 'Editar relatório' : 'Novo relatório';
    preencherProgEq(rel);
    $('#btnApagarRel').classList.toggle('oculto', !rel.id);
  }

  let relEdicao = null;

  async function salvarRelatorio() {
    const base = relEdicao || {};
    const prod = Conta.produtorPorId($('#fProdutorSel').value);
    const faz = Conta.fazendaPorId($('#fFazendaSel').value);
    if (!faz) { toast('Escolha a fazenda — ou cadastre uma primeiro'); return; }
    // o relatório sempre sai com o responsável pela visita
    const selResp = $('#fResponsavel'), resp = (selResp.value || '').trim();
    if (!resp || resp === '__novo__') {
      toast('Escolha o responsável pela visita — ou cadastre um em Cadastro', 4000);
      selResp.style.borderColor = '#D93025'; selResp.focus();
      selResp.addEventListener('change', function () { selResp.style.borderColor = ''; }, { once: true });
      return;
    }
    const rel = Object.assign({}, base, {
      id: base.id || novoId('r'),
      produtor_id: prod ? prod.id : null,
      fazenda_id: faz.id,
      produtor: prod ? prod.nome : '',
      fazenda: faz.nome,
      safra: $('#fSafraSel').value.trim(),
      responsavel: resp,
      servico: $('#fServico').value.trim(),
      // início = dia em que o relatório foi aberto; término = dia em que foi finalizado (preenchido ao finalizar)
      data_inicio: base.data_inicio || hojeISO(),
      data_fim: base.data_fim || hojeISO(),
      observacoes: base.observacoes || '',
      talhoes: faz.talhoes || { type: 'FeatureCollection', features: [] },
      status: base.status || 'rascunho',
      criado_em: base.criado_em || new Date().toISOString()
    });
    const pqs = $('#fProgEqSel');
    if (!base.id && pqs && !$('#fProgEq').classList.contains('oculto') && pqs.value) rel.lemb_equipe = pqs.value;
    await DB.put('relatorios', rel);
    relEdicao = null;
    fechar('telaRel');
    await abrirRelatorio(rel.id);
    await listarRelatorios();
    if (navigator.onLine) Sync.sincronizar(rel.id);
  }

  /* ---------------- mapa SVG ---------------- */
  function desenharMapa() {
    const wrap = $('#mapaWrap');
    if (!st.rel || !st.rel.talhoes || !st.rel.talhoes.features.length) {
      wrap.innerHTML = '<div class="aviso">Importe um KML para ver o mapa.</div>';
      $('#legendaTalhoes').innerHTML = ''; $('#resumoTalhoes').innerHTML = ''; return;
    }
    // mesmo desenho do relatório: nome de cada talhão; bloco dividido em faixas mostra o número da faixa e o nome do bloco uma vez
    const pontos = st.itens.filter(function (it) { return it.lat; }).map(function (it) { return { lat: it.lat, lon: it.lon, cor: it.tipo === 'video' ? '#D93025' : '#1B7A43', r: 7 }; });
    if (st.pos) pontos.push({ lat: st.pos.lat, lon: st.pos.lon, cor: '#2196F3', r: 10 });
    const svg = Geo.svgTalhoes(st.rel.talhoes, { pontos: pontos });
    wrap.innerHTML = svg;

    $('#legendaTalhoes').innerHTML = '<span>🟢 foto</span><span>🔴 vídeo</span><span>🔵 você</span>';
    const porTalhao = {};
    st.itens.forEach(function (it) {
      const k = it.talhao || 'Fora dos talhões';
      porTalhao[k] = (porTalhao[k] || 0) + 1;
    });
    $('#resumoTalhoes').innerHTML = Object.keys(porTalhao).map(function (k) {
      return '<div class="lista-item"><div class="ic">📍</div><div class="txt"><b>' + esc(k) +
        '</b><span>' + porTalhao[k] + ' registro(s)</span></div></div>';
    }).join('') || '<div class="aviso">Nenhum registro ainda.</div>';
    $('#subMapa').textContent = st.rel.fazenda || '';
  }

  function centroide(g) {
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    let sx = 0, sy = 0, n = 0;
    polys.forEach(function (rings) {
      rings[0].forEach(function (p) { sx += p[0]; sy += p[1]; n++; });
    });
    return [sx / n, sy / n];
  }

  /* ---------------- menu ⋮ ---------------- */
  function menuMais() {
    if (!st.rel) { toast('Abra um relatório'); return; }
    const veu = document.createElement('div'); veu.className = 'veu';
    const folha = document.createElement('div'); folha.className = 'folha';
    folha.innerHTML = '<div class="alca"></div>' +
      '<div class="opcao" data-a="editar"><span>✏️</span><span>Editar dados da visita</span></div>' +
      '<div class="opcao" data-a="sync"><span>🔄</span><span>Sincronizar agora</span></div>' +
      '<div class="opcao" data-a="previa"><span>👁️</span><span>Ver como o cliente vê</span></div>' +
      '<div class="opcao" data-a="organizar"><span>↕️</span><span>' + (st.ordem ? 'Concluir a ordem das fotos' : 'Mudar ordem das fotos') + '</span></div>' +
      '<div class="opcao" data-a="publicar"><span>🔗</span><span><b>Finalizar e gerar link</b></span></div>' +
      '<div class="opcao" data-a="lista"><span>📁</span><span>Todos os relatórios</span></div>';
    veu.appendChild(folha); document.body.appendChild(veu); medirAltura();
    const sair = function () { veu.remove(); folha.remove(); };
    veu.onclick = function (e) { if (e.target === veu) sair(); };
    folha.querySelectorAll('.opcao').forEach(function (o) {
      o.onclick = async function () {
        const a = o.dataset.a; sair();
        if (a === 'editar') {
          if (relFinalizado()) { toast('Esta visita já foi finalizada — crie um registro novo para abrir outra', 4000); return; }
          relEdicao = st.rel; preencherFormulario(st.rel); abrir('telaRel');
        }
        if (a === 'sync') { toast('Sincronizando…'); const r = await Sync.sincronizar(); if (!r.erro) toast(r.enviados + ' enviados, ' + r.falhas + ' falhas'); await renderChat(); atualizarSync(); }
        if (a === 'previa') abrirRelatorioPronto(st.rel.id, true);
        if (a === 'organizar') modoOrdem(!st.ordem);
        if (a === 'publicar') publicarRelatorio();
        if (a === 'lista') { await listarRelatorios(); abrir('telaLista'); }
      };
    });
  }

  /* ---------------- mudar a ordem das fotos na conversa ----------------
     As fotos mudam de lugar enquanto a visita não foi finalizada (link gerado); depois disso a ordem fica.
     Setinhas discretas ao lado da bolha. A ordem da conversa é a do relatório: cada registro tem uma chave
     de ordem (pos, em ms); sem pos, vale a hora. Foto já na nuvem que mudou de lugar sobe de novo só a posição.
     Enquanto organiza, a sincronização fica pausada para nada subir no meio da troca. */
  function visitaFinalizada(relId) { const v = (st.visitas || []).filter(function (x) { return x.id === relId; })[0]; return !!(v && (v.status === 'publicado' || v.na_fila)); }
  function podeMover(it) { return !!it && (it.tipo === 'foto' || it.tipo === 'video') && !visitaFinalizada(it.relatorio_id); }
  async function modoOrdem(ligar) {
    if (ligar) {
      const n = st.itens.filter(podeMover).length;
      if (!n) { toast('As visitas desta conversa já foram finalizadas (link gerado) — a ordem das fotos não muda mais', 5000); return; }
      st.ordem = true; Sync.pausar(true);
      clearTimeout(st.ordemTimer); st.ordemTimer = setTimeout(function () { if (st.ordem) modoOrdem(false); }, 15 * 60 * 1000);   // não deixa a sincronização parada por esquecimento
    } else {
      st.ordem = false; Sync.pausar(false); clearTimeout(st.ordemTimer);
    }
    await renderChat();
    let barra = document.getElementById('ordBarra');
    if (st.ordem && !barra) {
      barra = document.createElement('div'); barra.id = 'ordBarra'; barra.className = 'ord-barra';
      barra.innerHTML = '<span>↕️ Mudando a ordem das fotos</span><button type="button" id="ordOk">Concluir</button>';
      document.body.appendChild(barra);
      barra.querySelector('#ordOk').onclick = function () { modoOrdem(false); };
    }
    if (!st.ordem && barra) barra.remove();
    if (!st.ordem && navigator.onLine && st.rel) Sync.sincronizar(st.rel.id);
  }
  // troca o registro com o vizinho (só entre registros que ainda não subiram)
  async function moverItem(id, dir) {
    const l = st.itens, k = l.findIndex(function (x) { return x.id === id; }), m = k + (dir === 'sobe' ? -1 : 1);
    if (k < 0 || m < 0 || m >= l.length) return;
    const a = l[k], b = l[m];
    if (a.relatorio_id !== b.relatorio_id || !podeMover(a)) { toast('A foto só troca de lugar dentro da mesma visita, antes de finalizar'); return; }
    const ka = chaveOrdem(a), kb = chaveOrdem(b);
    a.pos = kb === ka ? kb + (dir === 'sobe' ? -1 : 1) : kb; b.pos = ka;
    // já na nuvem: volta para a fila só para subir a posição nova (a foto não é enviada de novo)
    for (const x of [a, b]) { const it = await DB.get('itens', x.id); if (it) { it.pos = x.pos; if (it.sync_state === 'ok') it.sync_state = 'pendente'; x.sync_state = it.sync_state; await DB.put('itens', it); } }
    l[k] = b; l[m] = a;
    // troca as duas bolhas na tela sem redesenhar a conversa (não pisca); com divisor de dia no meio, redesenha
    const chat = $('#chat'), ea = chat.querySelector('.msg[data-id="' + a.id + '"]'), eb = chat.querySelector('.msg[data-id="' + b.id + '"]');
    if (ea && eb && dir === 'desce' && ea.nextElementSibling === eb) ea.parentNode.insertBefore(eb, ea);
    else if (ea && eb && dir === 'sobe' && eb.nextElementSibling === ea) eb.parentNode.insertBefore(ea, eb);
    else {
      const y0 = ea ? ea.getBoundingClientRect().top : 0;
      await renderChat();
      const e2 = chat.querySelector('.msg[data-id="' + a.id + '"]');
      if (e2 && ea) chat.scrollTop += e2.getBoundingClientRect().top - y0;
    }
    atualizarSetas();
  }
  // apaga a setinha que não pode ser usada (vizinho já sincronizado ou de outra visita)
  function atualizarSetas() {
    if (!st.ordem) return;
    const l = st.itens, chat = document.getElementById('chat');
    l.forEach(function (it, k) {
      if (!podeMover(it)) return;
      const ok = function (j) { const v = l[j]; return !!(v && v.relatorio_id === it.relatorio_id); };
      const s = chat.querySelector('[data-ord="sobe"][data-id="' + it.id + '"]'), d = chat.querySelector('[data-ord="desce"][data-id="' + it.id + '"]');
      if (s) s.disabled = !ok(k - 1);
      if (d) d.disabled = !ok(k + 1);
    });
  }

  // o item "Finalizar e gerar link" do menu ⋮ usa o mesmo caminho do botão da lista,
  // incluindo a fila quando está sem internet
  async function publicarRelatorio() {
    if (!st.rel) return;
    const falso = { dataset: { env: st.rel.id }, textContent: '🔄', disabled: false };
    return enviarDaLista(falso);
  }

  async function publicarRelatorioAntigo() {
    if (!st.rel) return;
    const pend = st.itens.filter(function (i) { return i.sync_state !== 'ok'; }).length;
    toast(pend ? 'Sincronizando ' + pend + ' item(ns)…' : 'Publicando…', 4000);
    try {
      const link = await Sync.publicar(st.rel);
      st.rel = await DB.get('relatorios', st.rel.id);
      await renderChat(); atualizarSync();
      await listarRelatorios();
      mostrarLink(link, st.rel);
    } catch (e) {
      toast('Não publicou: ' + e.message, 5000);
    }
  }

  function mostrarLink(link, relOpcional) {
    const rel = relOpcional || st.rel || {};
    const veu = document.createElement('div'); veu.className = 'veu';
    const folha = document.createElement('div'); folha.className = 'folha';
    folha.innerHTML = '<div class="alca"></div>' +
      '<h2 style="margin-top:0">' + (rel.multi ? 'Relatório único · ' + rel.n + ' visitas' : 'Relatório publicado') + '</h2>' +
      '<p style="margin:0 0 10px;font-size:13.5px;color:var(--texto-fraco)">' +
        esc(rel.fazenda || '') + (rel.produtor ? ' · ' + esc(rel.produtor) : '') + '</p>' +
      '<div class="campo"><input id="linkOut" readonly value="' + esc(link) + '"></div>' +
      '<button class="btn" id="btnZap">Enviar pelo WhatsApp</button>' +
      '<button class="btn secundario" id="btnCompart">Enviar por outro app</button>' +
      '<button class="btn secundario" id="btnCopiar">Copiar link</button>' +
      '<button class="btn secundario" id="btnAbrir">Abrir relatório</button>';
    veu.appendChild(folha); document.body.appendChild(veu); medirAltura();
    const sair = function () { veu.remove(); };
    veu.onclick = function (e) { if (e.target === veu) sair(); };
    const texto = (rel.multi ? 'Relatório de visitas — ' : 'Relatório de visita — ') + (rel.fazenda || '') + '\n' + link;
    folha.querySelector('#btnZap').onclick = function () { abrirWhatsApp(texto); };
    folha.querySelector('#btnCompart').onclick = function () {
      if (navigator.share) navigator.share({ text: texto }).catch(function () {});
      else abrirWhatsApp(texto);
    };
    folha.querySelector('#btnCopiar').onclick = function () {
      navigator.clipboard.writeText(link); toast('Link copiado');
    };
    folha.querySelector('#btnAbrir').onclick = function () {
      sair();
      // abre a página pública do cliente (a mesma que vai no WhatsApp)
      window.open(link, '_blank');
    };
  }

  /* ---------------- ajustes ---------------- */
  async function carregarCfg() {
    const c = await DB.cfg('servidor');
    if (c) st.cfg = Object.assign(st.cfg, c);
    $('#cfgEmpresa').value = st.cfg.empresa || '';
    $('#cfgCidade').value = st.cfg.cidade || '';
    $('#cfgTelefone').value = st.cfg.telefone || '';
    $('#cfgEmail').value = st.cfg.email || '';
    mostrarLogo();
    $('#cfgQualidade').value = String(st.cfg.qualidade || 0.82);
    $('#cfgVideo').value = '720';   // só 720p (a opção 1080p saiu em 28/12/2026)
    const u = await DB.uso();
    $('#usoDisco').textContent = bytesFmt(u.usado) + (u.cota ? ' de ' + bytesFmt(u.cota) : '');
    const q = await Sync.quemSou();
    $('#infoConta').innerHTML = '<div class="lista-item"><div class="ic">👤</div><div class="txt"><b>' +
      esc(q.nome || q.email || 'sem conta') + '</b><span>' + esc(q.email || '') + '</span></div></div>';
  }

  async function salvarCfg() {
    const atual = (await DB.cfg('servidor')) || {};
    st.cfg = Object.assign({}, atual, {
      empresa: $('#cfgEmpresa').value.trim(),
      cidade: $('#cfgCidade').value.trim(),
      telefone: $('#cfgTelefone').value.trim(),
      email: $('#cfgEmail').value.trim(),
      qualidade: parseFloat($('#cfgQualidade').value),
      video: parseInt($('#cfgVideo').value, 10)
    });
    await DB.cfg('servidor', st.cfg);
    toast('Ajustes salvos');
    Sync.salvarPerfil({ empresa: st.cfg.empresa, cidade: st.cfg.cidade, telefone: st.cfg.telefone || '', email: st.cfg.email || '', logo: st.cfg.logo || '' })
      .catch(function (e) { toast('Salvo no aparelho; servidor: ' + e.message, 4000); });
  }

  /* ---------------- logo da empresa ---------------- */

  function mostrarLogo() {
    const previa = $('#logoPrevia');
    if (st.cfg.logo) {
      previa.innerHTML = '<div class="ic" style="background:#fff;padding:3px"><img src="' + st.cfg.logo +
        '" style="max-width:100%;max-height:100%;object-fit:contain"></div>' +
        '<div class="txt"><b>Logo definido</b><span>aparece no cabeçalho do relatório</span></div>';
      $('#btnRemoverLogo').classList.remove('oculto');
    } else {
      previa.innerHTML = '<div class="ic">🏷️</div><div class="txt"><b>Nenhum logo</b>' +
        '<span>JPG ou PNG, aparece no cabeçalho do relatório</span></div>';
      $('#btnRemoverLogo').classList.add('oculto');
    }
  }

  async function prepararLogo(file) {
    const bmp = await createImageBitmap(file);
    const escala = Math.min(1, 300 / bmp.width, 120 / bmp.height);
    const w = Math.max(1, Math.round(bmp.width * escala));
    const h = Math.max(1, Math.round(bmp.height * escala));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close && bmp.close();
    let url = cv.toDataURL('image/png');
    if (url.length > 200000) {
      const cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = h;
      const c2 = cv2.getContext('2d');
      c2.fillStyle = '#fff'; c2.fillRect(0, 0, w, h);
      c2.drawImage(cv, 0, 0);
      url = cv2.toDataURL('image/jpeg', 0.85);
    }
    return url;
  }

  async function testarConexao() {
    const info = $('#infoServidor');
    info.innerHTML = '<div class="aviso">Verificando…</div>';
    try {
      const s = await Sync.status();
      const linhas = [];
      linhas.push(s.armazenamento ? '✅ Armazenamento do app conectado' : '❌ Sem armazenamento — rodando só neste aparelho');
      linhas.push(s.midia ? '✅ Envio de fotos e vídeos liberado' : '⚠️ Esta sessão não pode enviar mídia (visualização apenas)');
      linhas.push(navigator.geolocation ? '✅ GPS disponível no navegador' : '❌ GPS indisponível');
      info.innerHTML = '<div class="aviso" style="text-align:left">' + linhas.join('<br>') + '</div>';
    } catch (e) {
      info.innerHTML = '<div class="aviso">Falha ao verificar: ' + esc(e.message) + '</div>';
    }
  }

  /* ---------------- negrito / itálico / riscado (igual ao WhatsApp) ---------------- */
  // Campo que já mostra a formatação (sem os símbolos). Por dentro a observação continua salva com
  // *negrito*, _itálico_ e ~riscado~, igual ao WhatsApp: é isso que vai para o relatório.
  const MARCA = { B: '*', STRONG: '*', I: '_', EM: '_', S: '~', STRIKE: '~', DEL: '~' };
  const CMD = { '*': 'bold', '_': 'italic', '~': 'strikeThrough' };
  function marcaDoEstilo(n) {
    const st = n.style || {};
    if (/bold|[6-9]00/.test(st.fontWeight || '')) return '*';
    if (st.fontStyle === 'italic') return '_';
    if (/line-through/.test((st.textDecoration || '') + ' ' + (st.textDecorationLine || ''))) return '~';
    return '';
  }
  // conteúdo do campo → texto com marcadores
  function textoComMarcas(no) {
    let out = '';
    no.childNodes.forEach(function (n) {
      if (n.nodeType === 3) { out += n.nodeValue; return; }
      if (n.nodeType !== 1) return;
      if (n.tagName === 'BR') { out += '\n'; return; }
      const bloco = n.tagName === 'DIV' || n.tagName === 'P';   // Enter cria uma linha nova em <div>
      if (bloco && out && out.slice(-1) !== '\n') out += '\n';
      let dentro = textoComMarcas(n);
      const m = MARCA[n.tagName] || marcaDoEstilo(n);
      if (m) {
        // o marcador encosta no texto (espaços ficam de fora) e vale linha por linha
        dentro = dentro.split('\n').map(function (l) {
          const meio = l.trim();
          return meio ? l.match(/^\s*/)[0] + m + meio + m + l.match(/\s*$/)[0] : l;
        }).join('\n');
      }
      out += dentro;
    });
    return out;
  }
  function campoRico(el, barra) {
    const pegar = function () {
      return textoComMarcas(el).replace(/\u200b/g, '').replace(/\u00a0/g, ' ').replace(/(\*\*|__|~~)/g, '').replace(/\n+$/, '');
    };
    const por = function (t) { el.innerHTML = ZAP.html(esc(t || '')); };
    const fimDoCampo = function () {
      const r = document.createRange(); r.selectNodeContents(el); r.collapse(false);
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    };
    barra.querySelectorAll('[data-fmt]').forEach(function (b) {
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // não tira o foco nem a seleção
      b.addEventListener('touchstart', function (e) { e.preventDefault(); b.click(); }, { passive: false });
      b.addEventListener('click', function () {
        if (document.activeElement !== el) { el.focus(); fimDoCampo(); }
        document.execCommand('styleWithCSS', false, false);
        document.execCommand(CMD[b.dataset.fmt], false, null);   // marca/desmarca a seleção (sem seleção: o que for digitado)
      });
    });
    // colar: só o texto (sem cores e fontes de outro app)
    el.addEventListener('paste', function (e) {
      const t = (e.clipboardData || window.clipboardData).getData('text/plain');
      e.preventDefault();
      document.execCommand('insertText', false, t);
    });
    // quem digita *texto* (jeito do WhatsApp) vê virar negrito na hora
    el.addEventListener('input', function (e) {
      if (!e.data || '*_~'.indexOf(e.data) < 0) return;
      const sel = window.getSelection();
      if (!sel.rangeCount || !sel.isCollapsed) return;
      const r = document.createRange(); r.selectNodeContents(el); r.setStart(sel.getRangeAt(0).endContainer, sel.getRangeAt(0).endOffset);
      if (r.toString().length) return;                         // só quando está digitando no fim
      const t = pegar();
      if (ZAP.html(esc(el.textContent)) === esc(el.textContent)) return;   // ainda não fechou o par
      por(t);
      // o cursor fica depois da formatação: o que vier a seguir sai normal
      const z = document.createTextNode('​'); el.appendChild(z);
      const rr = document.createRange(); rr.setStart(z, 1); rr.collapse(true);
      sel.removeAllRanges(); sel.addRange(rr);
    });
    return { get value() { return pegar(); }, set value(t) { por(t); }, focus: function () { el.focus(); fimDoCampo(); } };
  }

  /* ---------------- editar registro ---------------- */

  function relFinalizado() {
    return !!(st.rel && (st.rel.status === 'publicado' || st.rel.na_fila));
  }

  async function abrirEdicao(item, grp) {
    const ids = grp && grp.ids.length > 1 ? grp.ids : null;   // balão agrupado: a legenda é de todas as fotos dele
    const dono = st.visitas.find(function (v) { return v.id === item.relatorio_id; });
    if (visitaFechada(dono)) {
      toast('Esta visita já foi finalizada — os registros dela não mudam mais', 3800);
      return;
    }
    const veu = document.createElement('div'); veu.className = 'veu';
    const folha = document.createElement('div'); folha.className = 'folha';
    const titulo = item.tipo === 'texto' ? 'Editar observação' : ids ? 'Editar legenda das ' + ids.length + ' fotos' : 'Editar legenda';
    const umaFoto = item.tipo === 'foto' ? 'esta foto' : 'este vídeo';
    folha.innerHTML =
      '<div class="alca"></div>' +
      '<h2 style="margin-top:0">' + titulo + '</h2>' +
      (item.talhao ? '<div style="font-size:12.5px;color:#667781;margin-bottom:6px">📍 ' + esc(item.talhao) + '</div>' : '') +
      '<div class="fmt-barra"><button type="button" data-fmt="*" aria-label="Negrito"><b>B</b></button>' +
      '<button type="button" data-fmt="_" aria-label="Itálico"><i>I</i></button>' +
      '<button type="button" data-fmt="~" aria-label="Riscado"><s>S</s></button>' +
      '<span>selecione o texto e toque</span></div>' +
      '<div class="campo"><div id="edTxt" class="rico" contenteditable="true" role="textbox" aria-multiline="true"></div></div>' +
      '<button class="btn" id="edOk">Salvar</button>' +
      (ids && !grp.foto ? '<div style="font-size:12.5px;color:#667781;margin:2px 0 8px">Para apagar uma foto do grupo, segure em cima dela.</div>'
        : '<button class="btn perigo" id="edApagar">' + (ids ? 'Apagar ' + umaFoto : 'Apagar registro') + '</button>') +
      '<button class="btn secundario" id="edCancel">Cancelar</button>';
    veu.appendChild(folha); document.body.appendChild(veu); medirAltura();
    const campo = campoRico(folha.querySelector('#edTxt'), folha.querySelector('.fmt-barra'));
    campo.value = item.legenda || '';
    const sair = function () { veu.remove(); folha.remove(); };
    veu.onclick = function (e) { if (e.target === veu) sair(); };
    folha.querySelector('#edCancel').onclick = sair;

    folha.querySelector('#edOk').onclick = async function () {
      const novo = campo.value.trim();
      if (item.tipo === 'texto' && !novo) { toast('A observação não pode ficar vazia'); return; }
      // grava em cima do registro como está AGORA no aparelho (o envio pode ter mexido nele enquanto a folha
      // estava aberta) e sempre volta para a fila, mesmo se estiver subindo neste instante
      for (const id of (ids || [item.id])) {
        const mem = st.itens.find(function (i) { return i.id === id; }) || (id === item.id ? item : null);
        const atual = (await DB.get('itens', id)) || mem;
        if (!atual) continue;
        atual.legenda = novo; atual.erro = null;
        if (atual.sync_state !== 'preparando') atual.sync_state = 'pendente';   // vídeo ainda sendo reduzido: sobe quando terminar
        if (mem) { mem.legenda = novo; mem.sync_state = 'pendente'; }
        await DB.put('itens', atual);
      }
      sair();
      await renderChat(); atualizarSync();
      if (navigator.onLine) Sync.sincronizar(st.rel.id);
    };

    const btApagar = folha.querySelector('#edApagar');
    if (btApagar) btApagar.onclick = async function () {
      if (!confirm(ids ? 'Apagar ' + umaFoto + ' do relatório?' : 'Apagar este registro do relatório?')) return;
      await DB.del('midias', item.id);
      await DB.del('itens', item.id);
      sair();
      await renderChat(); atualizarSync();
      toast('Registro apagado');
    };

    setTimeout(function () { campo.focus(); }, 150);
  }

  function ligarEdicaoNoChat() {
    const chat = $('#chat');
    let timer = null, segurou = false, segurouVisita = false;

    const achaItem = function (alvo) {
      const el = alvo.closest('[data-id]');
      if (!el) return null;
      const m = el.dataset.grupo ? alvo.closest('[data-midia]') : null;   // foto tocada dentro de um balão agrupado
      const id = m ? m.dataset.midia : el.dataset.id;
      return st.itens.find(function (i) { return i.id === id; }) || null;
    };
    const grupoDe = function (alvo) {
      const g = alvo.closest('[data-grupo]');
      return g ? { ids: g.dataset.grupo.split(','), foto: !!alvo.closest('[data-midia]') } : null;
    };

    const inicio = function (e) {
      const item = achaItem(e.target);
      if (!item) return;
      const grp = grupoDe(e.target);
      segurou = false;
      timer = setTimeout(function () {
        segurou = true;
        if (navigator.vibrate) navigator.vibrate(20);
        abrirEdicao(item, grp);
      }, 500);
    };
    const fim = function () { clearTimeout(timer); };

    chat.addEventListener('touchstart', inicio, { passive: true });
    chat.addEventListener('touchend', fim);
    chat.addEventListener('touchmove', fim, { passive: true });
    chat.addEventListener('mousedown', inicio);
    chat.addEventListener('mouseup', fim);
    chat.addEventListener('mouseleave', fim);

    // segurar o cabeçalho de uma visita: juntar visitas já enviadas em um link só
    let tv = null;
    const iniV = function (e) {
      const d = e.target.closest && e.target.closest('.visita');
      if (!d || e.target.closest('.visita-env')) return;
      clearTimeout(tv);
      tv = setTimeout(function () {
        segurouVisita = true;
        if (navigator.vibrate) navigator.vibrate(20);
        selecionarVisitas(st.visitas || [], d.dataset.visita);
      }, 550);
    };
    const fimV = function () { clearTimeout(tv); };
    chat.addEventListener('touchstart', iniV, { passive: true });
    chat.addEventListener('touchend', fimV);
    chat.addEventListener('touchmove', fimV, { passive: true });
    chat.addEventListener('mousedown', iniV);
    chat.addEventListener('mouseup', fimV);
    chat.addEventListener('mouseleave', fimV);
    chat.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.visita')) e.preventDefault(); });
    chat.addEventListener('click', function (e) {
      if (segurouVisita) { segurouVisita = false; e.stopPropagation(); e.preventDefault(); }
      const ord = e.target.closest && e.target.closest('[data-ord]');
      if (ord) { e.stopPropagation(); e.preventDefault(); moverItem(ord.dataset.id, ord.dataset.ord); }
    }, true);

    // toque simples numa observação de texto (ou no lápis) abre a edição direto
    chat.addEventListener('click', function (e) {
      if (segurou) { segurou = false; e.stopPropagation(); return; }
      const item = achaItem(e.target);
      if (item && e.target.closest('[data-editar]')) { abrirEdicao(item, grupoDe(e.target)); return; }
      if (item && item.tipo === 'texto') abrirEdicao(item);
    });
  }

  /* ---------------- tela do relatório pronto ---------------- */
  async function abrirRelatorioPronto(id, local) {
    // link antigo #/r/<id> (de quem recebeu): se o relatório não é deste aparelho, vai para a página pública do cliente
    if (!local && !(await DB.get('relatorios', id))) {
      location.replace('/r/' + encodeURIComponent(id));
      return;
    }
    if (!local) local = true;
    const tela = $('#telaRelPronto');
    tela.classList.remove('oculto');
    tela.innerHTML = '<div class="carregando" style="padding:60px 20px;text-align:center;color:#667781">Carregando relatório…</div>';

    let rel, itens;
    try {
      if (local) {
        rel = await DB.get('relatorios', id);
        itens = await DB.itensDoRelatorio(id);
        for (const it of itens) {
          if (it.tipo === 'texto') continue;
          const blob = await DB.lerMidia(it.id);
          if (blob) it.src = objURL(blob);
          else if (it.midia) {
            // original já está na nuvem: usa a nuvem quando há internet, senão a miniatura
            const mini = await DB.lerMini(it.id);
            it.src = navigator.onLine ? await Sync.urlMidia(it) : (mini ? objURL(mini) : '');
          }
        }
      } else {
        const r = await Sync.lerRelatorio(id);
        rel = r.rel; itens = r.itens;
      }
    } catch (e) {
      tela.innerHTML = '<button class="rp-voltar" id="rpVoltar">✕</button>' +
        '<div class="aviso" style="margin:80px 20px">Não foi possível abrir este relatório.<br><small>' + esc(e.message) + '</small></div>';
      $('#rpVoltar').onclick = fecharRelatorioPronto;
      return;
    }

    tela.innerHTML = '<button class="rp-voltar" id="rpVoltar">✕</button>' +
      Relatorio.montar(rel, itens, { empresa: st.cfg.empresa, cidade: st.cfg.cidade, telefone: st.cfg.telefone, email: st.cfg.email, logo: st.cfg.logo }) +
      '<div class="rp-barra">' +
      '<button class="sec" id="rpPdf">Baixar PDF</button>' +
      '<button id="rpCompartilhar">Compartilhar</button></div>';

    $('#rpVoltar').onclick = fecharRelatorioPronto;
    $('#rpPdf').onclick = () => window.print();
    $('#rpCompartilhar').onclick = async () => {
      if (rel.status !== 'publicado') { toast('Finalize o relatório para gerar o link de envio', 4000); return; }
      const link = (await Sync.baseLink()) + '/r/' + id;
      const texto = 'Relatório de visita — ' + (rel.fazenda || '') + '\n' + link;
      if (navigator.share) navigator.share({ text: texto }).catch(function () {});
      else { navigator.clipboard.writeText(link); toast('Link copiado'); }
    };
  }

  function fecharRelatorioPronto() {
    $('#telaRelPronto').classList.add('oculto');
    $('#telaRelPronto').innerHTML = '';
    if (location.hash.startsWith('#/r/')) history.replaceState(null, '', location.pathname);
  }

  /* ---------------- eventos ---------------- */
  function ligarEventos() {
    $$('[data-fechar]').forEach(function (b) { b.onclick = function () { fechar(b.dataset.fechar); }; });

    $('#btnMenuLista').onclick = async function () { await listarRelatorios(); abrir('telaLista'); };
    $('#btnMais').onclick = menuMais;
    $('#btnMapa').onclick = async function () {
      try { await Conta.atualizarSePrecisar(); } catch (e) {}
      if (await atualizarTalhoes(st.rel)) await renderChat();
      window.relAtualMapa = st.rel; desenharMapa(); abrir('telaMapa');
    };
    $('#btnAjustes').onclick = async function () { await carregarCfg(); abrir('telaAjustes'); };
    $('#btnNovoRel').onclick = function () { relEdicao = {}; preencherFormulario({}); abrir('telaRel'); };
    $('#fFazendaSel').addEventListener('change', function () { preencherProgEq(relEdicao); });   // visitas programadas dos colegas para a fazenda escolhida
    ligarBuscaLista();
    $('#btnSalvarRel').onclick = salvarRelatorio;
    $('#btnSalvarCfg').onclick = salvarCfg;
    $('#btnEscolherLogo').onclick = function () { $('#inpLogo').click(); };
    $('#inpLogo').onchange = async function (e) {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      try {
        st.cfg.logo = await prepararLogo(f);
        await DB.cfg('servidor', st.cfg);
        mostrarLogo();
        toast('Logo carregado — toque em Salvar ajustes');
      } catch (err) { toast('Não consegui ler a imagem: ' + err.message, 4000); }
    };
    $('#btnRemoverLogo').onclick = async function () {
      st.cfg.logo = '';
      await DB.cfg('servidor', st.cfg);
      mostrarLogo();
      toast('Logo removido — toque em Salvar ajustes');
    };
    $('#btnTestar').onclick = testarConexao;
    $('#btnSincronizarTudo').onclick = async function () { toast('Sincronizando…'); const r = await Sync.sincronizar(); toast('Enviados: ' + (r.enviados || 0)); await renderChat(); atualizarSync(); };
    $('#btnRecuperar').onclick = async function () {
      toast('Buscando na nuvem…', 4000);
      try {
        const r = await Sync.restaurarDaNuvem();
        await listarRelatorios(); atualizarSync();
        toast(r.relatorios
          ? 'Recuperei ' + r.relatorios + ' visita(s) e ' + r.itens + ' registro(s). Veja na lista de conversas.'
          : 'Não havia nada novo na nuvem para trazer.', 6000);
      } catch (e) { toast('Não consegui recuperar: ' + e.message, 5000); }
    };
    $('#btnAnexo').onclick = function () { $('#inpArquivo').click(); };
    // botão verde: grava áudio; ✓ para a gravação; ➤ envia a observação escrita
    (function () {
      const b = $('#btnAudio');
      let tocou = false;
      const acao = function () {
        if (st.audio) pararAudio(false);
        else if (st.modoEnvio) enviarTexto();
        else iniciarAudio();
      };
      // no toque não deixa o teclado fechar ao enviar texto
      b.addEventListener('touchend', function (e) { if (e.cancelable) e.preventDefault(); tocou = true; acao(); });
      b.addEventListener('mousedown', function (e) { if (st.modoEnvio) e.preventDefault(); });
      b.addEventListener('click', function () { if (tocou) { tocou = false; return; } acao(); });
    })();
    $('#audCancelar').onclick = function () { pararAudio(true); };
    // saiu do app no meio da gravação: o iPhone corta o microfone, então fecha o áudio com o que já tem
    document.addEventListener('visibilitychange', function () { if (document.hidden && st.audio) pararAudio(false); });

    $('#btnApagarRel').onclick = async function () {
      if (!relEdicao || !relEdicao.id) return;
      if (!confirm('Apagar este relatório e todas as mídias locais?')) return;
      await DB.apagarRelatorio(relEdicao.id);
      relEdicao = null; st.rel = null;
      fechar('telaRel'); await listarRelatorios(); await renderChat();
      $('#tituloRel').textContent = 'Nenhum relatório aberto';
    };

    // texto simples
    const txt = $('#txtMsg');
    txt.addEventListener('input', function () {
      txt.style.height = 'auto'; txt.style.height = Math.min(110, txt.scrollHeight) + 'px';
      atualizarBotaoEnvio();
    });
    // Enter/retorno do teclado = nova linha (padrão do campo de texto); só o botão verde envia.
    // O botão ↵ também insere uma quebra de linha na posição do cursor.
    const btnLinha = $('#btnLinha');
    if (btnLinha) {
      btnLinha.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btnLinha.addEventListener('click', function () {
        const a = txt.selectionStart, b = txt.selectionEnd;
        txt.value = txt.value.slice(0, a) + '\n' + txt.value.slice(b);
        txt.selectionStart = txt.selectionEnd = a + 1;
        txt.dispatchEvent(new Event('input'));
        txt.focus();
      });
    }

    // arquivos (galeria / câmera nativa)
    $('#inpArquivo').onchange = async function (e) {
      const files = Array.prototype.slice.call(e.target.files || []);
      e.target.value = '';
      if (!files.length) return;
      if (!st.rel) { toast('Crie ou abra um relatório primeiro'); return; }
      await adicionarVarios(files);
    };

    ['#inpFoto', '#inpVideo'].forEach(function (sel) {
      $(sel).onchange = async function (e) {
        st.esperaCamera = 0;
        const f = e.target.files && e.target.files[0]; e.target.value = '';
        if (!f) return;
        await adicionarVarios([f]);
      };
    });

    // 📷＋ e a câmera foi fechada sem foto: o lote volta para a folha (as fotos não ficam esquecidas)
    const semFoto = function () {
      if (!st.esperaCamera) return;
      setTimeout(function () {
        if (st.esperaCamera && Date.now() - st.esperaCamera > 1200) { st.esperaCamera = 0; concluirLote(); }
      }, 1500);
    };
    $('#inpFoto').addEventListener('cancel', semFoto);
    window.addEventListener('focus', semFoto);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) semFoto(); });

    // KML — entra no cadastro da fazenda
    $('#inpKml').onchange = async function (e) {
      const f = e.target.files[0]; e.target.value = '';
      if (f) await Conta.importarKmlFazenda(f);
    };

    // câmera
    $('#camFechar').onclick = function () { fecharCamera(true); };
    $('#camTrocar').onclick = async function () {
      const vid = st.modoVideo;
      st.facing = st.facing === 'environment' ? 'user' : 'environment';
      fecharCamera(true); st.modoVideo = vid; await abrirCamera();
    };
    $('#camFecharV').onclick = function () { fecharCamera(true); };
    $('#camTrocarV').onclick = function () { if (!st.gravando) $('#camTrocar').onclick(); };
    ligarBotaoCamera();
    ligarObturador();

    // visor de mídia
    ligarEdicaoNoChat();

    $('#chat').addEventListener('click', async function (e) {
      const alvo = e.target.closest('[data-abrir]');
      if (!alvo) return;
      // num balão agrupado, o visor passa pelas fotos do grupo (deslizar ou ‹ ›)
      const grp = alvo.closest('[data-grupo]');
      const ids = grp ? grp.dataset.grupo.split(',') : [alvo.dataset.abrir];
      let pos = Math.max(0, ids.indexOf(alvo.dataset.abrir));
      const abrirUm = async function (id) {
        const it = st.itens.find(function (i) { return i.id === id; });
        if (!it) return null;
        const blob = await DB.lerMidia(it.id);
        let u = null;
        if (blob) u = objURL(blob);
        else if (it.midia) {
          if (!navigator.onLine) { toast('Sem internet: o original está na nuvem. Conecte para abrir.'); return null; }
          u = await Sync.urlMidia(it);
        }
        return u ? { it: it, u: u } : null;
      };
      const pr = await abrirUm(ids[pos]);
      if (!pr) return;
      const v = document.createElement('div'); v.className = 'visor';
      v.innerHTML = '<button class="fechar">✕</button><div class="v-corpo"></div>' + (ids.length > 1
        ? '<button type="button" class="v-nav ant" aria-label="Anterior">‹</button><button type="button" class="v-nav prox" aria-label="Próxima">›</button><div class="v-cont"></div>' : '');
      const corpo = v.querySelector('.v-corpo');
      const pintarV = function (x) {
        corpo.innerHTML = x.it.tipo === 'foto' ? '<img src="' + x.u + '">' : '<video src="' + x.u + '" controls autoplay playsinline></video>';
        const c = v.querySelector('.v-cont'); if (c) c.textContent = (pos + 1) + ' / ' + ids.length;
        const a = v.querySelector('.v-nav.ant'), b = v.querySelector('.v-nav.prox');
        if (a) a.disabled = pos === 0;
        if (b) b.disabled = pos === ids.length - 1;
      };
      const ir = async function (d) {
        const np = pos + d;
        if (np < 0 || np >= ids.length) return;
        const x = await abrirUm(ids[np]);
        if (!x) return;
        pos = np; pintarV(x);
      };
      pintarV(pr);
      v.onclick = function (ev) {
        const nav = ev.target.closest && ev.target.closest('.v-nav');
        if (nav) { ev.stopPropagation(); ir(nav.classList.contains('ant') ? -1 : 1); return; }
        if (ev.target === v || ev.target === corpo || ev.target.className === 'fechar') v.remove();
      };
      if (ids.length > 1) {
        let x0 = null;
        v.addEventListener('touchstart', function (ev) { x0 = ev.touches.length === 1 ? ev.touches[0].clientX : null; }, { passive: true });
        v.addEventListener('touchend', function (ev) {
          if (x0 === null || !ev.changedTouches.length) return;
          const dx = ev.changedTouches[0].clientX - x0; x0 = null;
          if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1);
        });
      }
      document.body.appendChild(v);
    });

    window.addEventListener('online', atualizarSync);
    window.addEventListener('offline', atualizarSync);
    Sync.aoMudar(async function (evt) {
      if (evt.tipo === 'fim' || evt.tipo === 'liberado') { renderChat(); atualizarSync(); }
      if (evt.tipo === 'item' && evt.estado === 'ok') atualizarSync();
      if (evt.tipo === 'fila') { listarRelatorios(); atualizarSync(); }
      // a fila subiu sozinha quando a internet voltou
      if (evt.tipo === 'publicado') {
        if (st.rel && st.rel.id === evt.id) { st.rel = await DB.get('relatorios', evt.id); await renderChat(); }
        await listarRelatorios(); atualizarSync();
        const r = await DB.get('relatorios', evt.id);
        toast('Relatório de ' + (evt.fazenda || '') + ' publicado — toque para pegar o link', 10000,
          function () { mostrarLink(evt.link, r); });
      }
    });
  }

  /* ---------------- init ---------------- */
  async function init() {
    const pelaNotificacao = /[?&]abrir=recs/.test(location.search);   // tocou no aviso de aplicação: abre nas recomendações
    // a lista de conversas já vem aberta no HTML (abre direto nela); só some quando o app abre em outra tela
    if (pelaNotificacao || /^#\/r\//.test(location.hash)) fechar('telaLista');
    ligarMedidaDeAltura();
    ligarEventos();
    Conta.ligar();
    // pede ao navegador para não apagar os dados do app quando o aparelho ficar cheio
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persisted().then(function (ja) {
        if (!ja) navigator.storage.persist().catch(function () {});
      }).catch(function () {});
    }
    await carregarCfg();

    // visitas guardadas no aparelho com a safra no formato antigo ("2026/27") passam para "2026/2027"
    try {
      for (const r of await DB.all('relatorios')) {
        const s = Conta.safraPadrao(r.safra);
        if (r.safra && s !== r.safra) { r.safra = s; await DB.put('relatorios', r); }
      }
    } catch (e) { /* segue com o que tem */ }

    // link do relatório: #/r/<id> abre direto a tela do cliente
    const alvo = (location.hash.match(/^#\/r\/(.+)$/) || [])[1];
    if (alvo) {
      abrirRelatorioPronto(alvo, false);
      window.addEventListener('hashchange', function () {
        const a = (location.hash.match(/^#\/r\/(.+)$/) || [])[1];
        if (a) abrirRelatorioPronto(a, false);
      });
    }

    try {
      if (/[?&]recuperar=1/.test(location.search)) {
        localStorage.setItem('vsl-recuperar', '1');
        history.replaceState(null, '', location.pathname);
      }
    } catch (e) {}
    await Sync.fixarDono();   // separa os dados de cada conta antes de listar ou sincronizar
    iniciarGPS();
    ligarToqueGps();
    dicaLocalizacaoIphone();
    Sync.autoSync();
    // ao sair do app a câmera é desligada (o iPhone mata a trilha de qualquer jeito)
    document.addEventListener('visibilitychange', function () { if (document.hidden && !st.gravando) pararStream(); });
    // cadastro (produtores, fazendas, safras) é da conta: confere a nuvem ao voltar para o app
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) Conta.atualizarSePrecisar().catch(function () {});
    });
    window.addEventListener('online', function () { setTimeout(function () { Conta.atualizarSePrecisar().catch(function () {}); }, 1500); });
    const ultimo = await DB.cfg('ultimo');
    if (!pelaNotificacao && !(location.hash || '').startsWith('#/r/')) await listarRelatorios();   // lista já preenchida
    if (ultimo) {
      const r = await DB.get('relatorios', ultimo);
      if (r) { await abrirRelatorio(ultimo, true); }   // a última conversa fica pronta por baixo da lista
    }
    if (!(await Sync.logado())) {
      await Conta.mostrarLogin();
    } else {
      await Conta.atualizarCadastro(navigator.onLine);
      await Sync.fixarDono();   // com o cadastro atualizado, confere de quem é cada relatório
      await recuperarSeSolicitado();
      Termos.checar();          // primeiro acesso (ou termos novos): tela de aceite por cima de tudo
    }
    // o app sempre abre na lista de relatórios; a última conversa fica pronta por baixo (seta ←)
    if (!st.rel) await renderChat();
    if (!alvo && !pelaNotificacao) { await listarRelatorios(); abrir('telaLista'); }
    // vídeo que ficou esperando a redução (app fechado no meio): retoma no primeiro toque
    try { st.videoEsperando = (await DB.all('itens')).some(function (i) { return i.sync_state === 'preparando'; }); } catch (e) {}
    const tocouApp = function () {
      if (!st.videoEsperando) return;
      if (!st.ctxVideo) st.ctxVideo = ctxDoToque(); else if (st.ctxVideo.state !== 'running') st.ctxVideo.resume().catch(function () {});
      setTimeout(processarFilaVideo, 300);
    };
    document.addEventListener('touchend', tocouApp, true);
    document.addEventListener('click', tocouApp, true);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && st.videoEsperando) setTimeout(processarFilaVideo, 800); });
    window.__appPronto = true;   // avisos (ex.: novidade do mapa) só depois daqui
    if (/[?&]abrir=clima/.test(location.search)) {
      try { history.replaceState(null, '', location.pathname); } catch (e) {}
      try { localStorage.setItem(LS_NOVO_CLIMA, '9'); } catch (e) {}
      abrirClimaQuandoPronto();
    } else novidadeClima();
    if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', function (ev) { if (ev.data && ev.data.abrir === 'clima') abrirClimaQuandoPronto(); });
    atualizarSync();
    atualizarBotaoEnvio();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  // Link de recuperação: amvs.ia.br/?recuperar=1 — traz da nuvem o que sumiu do aparelho
  async function recuperarSeSolicitado() {
    let ped = false;
    try { ped = !!localStorage.getItem('vsl-recuperar'); } catch (e) {}
    if (!ped || !navigator.onLine || !(await Sync.logado())) return;
    try {
      toast('Recuperando seus relatórios da nuvem…', 5000);
      const r = await Sync.restaurarDaNuvem();
      try { localStorage.removeItem('vsl-recuperar'); } catch (e) {}
      await listarRelatorios(); atualizarSync();
      if (r.abertos.length === 1) { await abrirRelatorio(r.abertos[0]); }
      toast(r.relatorios
        ? 'Recuperado: ' + r.relatorios + ' visita(s) e ' + r.itens + ' registro(s). Pode continuar.'
        : 'Não havia nada novo na nuvem para trazer.', 7000);
    } catch (e) { toast('Não consegui recuperar: ' + e.message + '. Abra o link de novo com internet.', 6000); }
  }

  global.App = {
    aoEntrar: async function () {
      Termos.checar();
      await recuperarSeSolicitado();
      await listarRelatorios();
      await renderChat();
      atualizarSync();
      Sync.sincronizar();
    },
    abrirRelatorio: function (id) { return abrirRelatorio(id); },   // o calendário abre a visita feita
    recarregarCfg: async function () { const c = await DB.cfg('servidor'); if (c) Object.assign(st.cfg, c); }   // logo da equipe trocado
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
