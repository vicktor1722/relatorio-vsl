/* ============================================================
   agro.js — telas de Plantio dos talhões e Recomendações (módulos novos)
   Só aparecem quando a conta tem o módulo liberado (GET /api/modulos).
   Funciona sem internet: guarda uma cópia no aparelho e uma fila de envios.
   ============================================================ */
(function (global) {
  'use strict';

  var LS = 'agro_v1';
  var ST = { email: '', mod: { plantio: false, recomendacoes: false, admin: false }, plantio: [], recs: [], produtos: [], estoque: [], colheita: [], ciclos: [], fila: [], ult: {} };

  var CULTURAS = [['soja', 'Soja'], ['milho', 'Milho'], ['algodao', 'Algodão'], ['feijao', 'Feijão'], ['sorgo', 'Sorgo'],
    ['pastagem', 'Pastagem'], ['pousio', 'Pousio'], ['outra', 'Outra cultura']];
  var NOME_CULT = {}; CULTURAS.forEach(function (c) { NOME_CULT[c[0]] = c[1]; });
  var OPS = ['Dessecação', 'Adubação de base', 'Adubação de cobertura', 'Plantio', 'Fungicida', 'Inseticida', 'Herbicida pós'];
  var TIPOS = ['Herbicida', 'Fungicida', 'Inseticida', 'Fertilizante', 'Corretivo', 'Adjuvante', 'Semente', 'Outro'];
  var UNIDADES = ['L/ha', 'mL/ha', 'kg/ha', 'g/ha', 't/ha'];
  var MODELOS = {
    'Dessecação pré-plantio': ['Dessecação', [['Glifosato 480', 2, 'L/ha'], ['Óleo mineral', 0.5, 'L/ha']]],
    'Fungicida na soja': ['Fungicida', [['Fungicida duplo mix', 0.4, 'L/ha'], ['Óleo mineral', 0.5, 'L/ha']]],
    'Adubação de base': ['Adubação de base', [['MAP', 200, 'kg/ha'], ['Cloreto de potássio (KCl 60%)', 150, 'kg/ha']]],
    'Inseticida': ['Inseticida', [['Inseticida piretroide', 0.15, 'L/ha']]]
  };
  var PADRAO = [
    ['Glifosato 480', 'Herbicida', 'glifosato 480 g/L', 2, 'L/ha', 0], ['Cletodim 240', 'Herbicida', 'cletodim 240 g/L', 0.4, 'L/ha', 0],
    ['Atrazina 500', 'Herbicida', 'atrazina 500 g/L', 3, 'L/ha', 0], ['Fungicida duplo mix', 'Fungicida', 'estrobilurina + triazol', 0.4, 'L/ha', 14],
    ['Fungicida multissítio', 'Fungicida', 'mancozebe 750 g/kg', 1.5, 'kg/ha', 10], ['Inseticida piretroide', 'Inseticida', 'lambda-cialotrina 50 g/L', 0.15, 'L/ha', 10],
    ['Inseticida neonicotinoide', 'Inseticida', 'imidacloprido + bifentrina', 0.25, 'L/ha', 14], ['Cloreto de potássio (KCl 60%)', 'Fertilizante', '60% K2O', 150, 'kg/ha', 0],
    ['MAP', 'Fertilizante', '52% P2O5 · 11% N', 200, 'kg/ha', 0], ['Superfosfato simples', 'Fertilizante', '18% P2O5 · 12% S', 300, 'kg/ha', 0],
    ['Calcário dolomítico', 'Corretivo', 'PRNT 85%', 2, 't/ha', 0], ['Gesso agrícola', 'Corretivo', '16% Ca · 15% S', 1, 't/ha', 0],
    ['Óleo mineral', 'Adjuvante', 'óleo mineral 760 g/L', 0.5, 'L/ha', 0], ['Semente de soja', 'Semente', 'cultivar a definir', 60, 'kg/ha', 0],
    ['Semente de braquiária', 'Semente', 'B. Marandu · VC 70%', 8, 'kg/ha', 0]
  ];

  /* ---------------- ajudantes ---------------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var p2 = function (n) { return ('0' + n).slice(-2); };
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function fmt(n, d) { return Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: d == null ? 1 : d, maximumFractionDigits: d == null ? 1 : d }); }
  function numBR(v) {
    v = String(v == null ? '' : v).trim(); if (!v) return 0;
    if (v.indexOf(',') >= 0) v = v.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
    var n = parseFloat(v); return isNaN(n) ? 0 : n;
  }
  function dataBR(i) { var p = String(i || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : '—'; }
  function curta(i) { return dataBR(i).slice(0, 5); }
  function addDias(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function difDias(a, b) { return Math.round((new Date(a + 'T12:00:00Z') - new Date(b + 'T12:00:00Z')) / 864e5); }
  function novoId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function cp(o) { return JSON.parse(JSON.stringify(o)); }
  function toast(m) { if (global.App && App.toast) App.toast(m); else { var e = document.createElement('div'); e.className = 'toast'; e.textContent = m; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 2600); } }
  var FEM = /^(Dessecação|Adubação|Outra)/;
  function ordTxt(op, n) { return /^\s*\d+\s*[ºª°]/.test(op || '') ? op : n + (FEM.test(op) ? 'ª ' : 'º ') + op; }
  function unid(u) { return String(u || '').split('/')[0]; }
  function liquido(u) { return /^(L|mL)\//.test(String(u || '')); }
  function volTotal(v, u) { return fmt(v, v < 10 ? 1 : 0) + ' ' + unid(u); }
  function doseTxt(d) { return fmt(d, d < 1 ? 2 : (d % 1 ? 1 : 0)); }
  function tanques(ha, hat, calda) {
    var n = Math.floor(ha / hat + 1e-9), resto = Math.round((ha - n * hat) * 10) / 10;
    var t = n + (n === 1 ? ' tanque cheio' : ' tanques cheios');
    if (resto > 0.05) t += ' + 1 com ' + fmt(resto) + ' ha (' + fmt(resto * calda, 0) + ' L de calda)';
    return t;
  }
  function espDe(c, esp) { return esp || (c === 'soja' ? 50 : c === 'milho' ? 70 : 0); }
  function daeDe(emerg) { if (!emerg) return null; var n = difDias(hoje(), emerg); return n >= 0 ? n : null; }

  /* ---------------- guardar / carregar ---------------- */
  function carregar() {
    try {
      var o = JSON.parse(localStorage.getItem(LS) || 'null');
      if (o && typeof o === 'object') Object.keys(ST).forEach(function (k) { if (o[k] !== undefined) ST[k] = o[k]; });
    } catch (e) { /* começa vazio */ }
  }
  function gravar() { try { localStorage.setItem(LS, JSON.stringify(ST)); } catch (e) { /* sem espaço */ } }

  /* ---------------- servidor ---------------- */
  async function chamar(rota, corpo) {
    var c = await Sync.conf();
    if (!c.token) { var e0 = new Error('sem login'); e0.rede = true; e0.semLogin = true; throw e0; }
    // tenta o endereço guardado e, se não alcançar, o endereço de onde o app foi aberto
    var bases = [String(c.api || '').replace(/\/$/, '')];
    if (/^https?:/.test(location.origin) && bases.indexOf(location.origin) < 0) bases.push(location.origin);
    var r, falha = '';
    for (var bi = 0; bi < bases.length && !r; bi++) {
      var corte = new AbortController(), t = setTimeout(function () { corte.abort(); }, 20000);
      try {
        r = await fetch(bases[bi] + rota, {
          method: corpo === undefined ? 'GET' : 'POST',
          headers: Object.assign({ Authorization: 'Bearer ' + c.token }, corpo === undefined ? {} : { 'Content-Type': 'application/json' }),
          body: corpo === undefined ? undefined : JSON.stringify(corpo), signal: corte.signal
        });
      } catch (e) { falha = ((e && e.name) ? e.name + ': ' : '') + ((e && e.message) || '') + ' em ' + bases[bi].replace(/^https?:\/\//, ''); }
      clearTimeout(t);
    }
    if (!r) { var er = new Error('sem conexão'); er.rede = true; er.detalhe = falha; throw er; }
    var j = null; try { j = await r.json(); } catch (e) { /* sem corpo */ }
    if (!r.ok) { var eh = new Error((j && j.erro) || ('HTTP ' + r.status)); eh.status = r.status; throw eh; }
    return j;
  }

  var enviando = false;
  async function descarregar() {
    if (enviando) return; enviando = true;
    try {
      while (ST.fila.length) {
        var it = ST.fila[0];
        try { await chamar(it.rota, it.corpo); ST.fila.shift(); gravar(); }
        catch (e) {
          if (e.rede) break;
          ST.fila.shift(); gravar(); toast('Não salvou na nuvem: ' + e.message);
        }
      }
    } finally { enviando = false; }
  }
  function enfileirar(rota, corpo) { ST.fila.push({ rota: rota, corpo: corpo }); gravar(); if (navigator.onLine) descarregar(); }

  async function atualizarModulos() {
    try {
      var c0 = await Sync.conf(), uid0 = (await Sync.meuId()) || '';
      if ((c0.email || '') !== (ST.email || '') || (uid0 && ST.uid && ST.uid !== uid0)) { ST = { email: c0.email || '', uid: uid0, mod: { plantio: false, recomendacoes: false, admin: false }, plantio: [], recs: [], produtos: [], estoque: [], colheita: [], ciclos: [], fila: [], ult: {} }; gravar(); }
      else if (uid0 && !ST.uid) { ST.uid = uid0; gravar(); }
      var m = await chamar('/api/modulos');
      ST.mod = { plantio: !!m.plantio, recomendacoes: !!m.recomendacoes, admin: !!m.admin };
      ST.erroMod = '';
      ST.checado = true;
      gravar();
    } catch (e) {
      // mantém o que já sabia, mas guarda o motivo para mostrar na tela do mapa
      ST.erroMod = e && e.semLogin ? 'sem login' : e && e.rede ? 'sem conexão' : ((e && e.status ? e.status + ' ' : '') + ((e && e.message) || 'erro'));
      ST.erroDet = (e && e.detalhe) || '';
      try { gravar(); } catch (e2) { /* sem espaço */ }
    }
    botoes();
  }

  async function baixar() {
    if (!navigator.onLine) return false;
    await descarregar();
    if (ST.fila.length) return false;
    try {
      var tudo = await Promise.all([
        ST.mod.plantio ? chamar('/api/agro/plantio') : null,
        ST.mod.recomendacoes ? chamar('/api/agro/recs') : null,
        ST.mod.recomendacoes ? chamar('/api/agro/produtos') : null,
        ST.mod.recomendacoes ? chamar('/api/agro/estoque').catch(function () { return null; }) : null,
        ST.mod.plantio ? chamar('/api/agro/colheita').catch(function () { return null; }) : null,
        ST.mod.plantio ? chamar('/api/agro/ciclos').catch(function () { return null; }) : null,
        chamar('/api/agro/lembretes').catch(function () { return null; }),
        chamar('/api/agro/lembretes/equipe?hoje=' + hoje()).catch(function () { return null; })
      ]);
      if (ST.fila.length) return false;
      if (tudo[0]) ST.plantio = tudo[0].plantio || [];
      if (tudo[1]) ST.recs = tudo[1].recs || [];
      if (tudo[2]) ST.produtos = tudo[2].produtos || [];
      if (tudo[3]) { ST.estoque = tudo[3].estoque || []; ST.grupos = tudo[3].grupos || {}; }
      if (tudo[4]) ST.colheita = tudo[4].colheita || [];
      if (tudo[5]) { ST.ciclos = tudo[5].ciclos || []; if (tudo[5].regra) ST.regra = tudo[5].regra; IDX = null; }
      if (tudo[6]) ST.lembretes = tudo[6].lembretes || [];
      if (tudo[7]) ST.lembEquipe = tudo[7].programadas || [];
      gravar(); atualizarSino(); avisarLembretesHoje();
      if (tudo[5]) await baixarCat(tudo[5].versao_cat);
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- cadastro (fazendas, safras) ---------------- */
  function cad() { return (global.Conta && Conta.dados && Conta.dados()) || {}; }
  function fazendas() { return (cad().fazendas || []).filter(function (f) { return f.talhoes && f.talhoes.features && f.talhoes.features.length; }); }
  function fazDe(id) { return (cad().fazendas || []).filter(function (f) { return f.id === id; })[0]; }
  function safras() { return (cad().safras || []).map(function (s) { return s.nome; }); }
  function talhoesDe(f) {
    if (!f || !f.talhoes || !f.talhoes.features) return [];
    // polígonos com o mesmo nome são um talhão só: uma linha, área somada (o mapa seleciona todos pelo nome)
    var por = {}, out = [];
    f.talhoes.features.forEach(function (ft) {
      var p = ft.properties || {}, nome = String(p.nome || ''); if (!nome) return;
      if (por[nome]) { por[nome].ha = Math.round((por[nome].ha + (Number(p.area_ha) || 0)) * 100) / 100; por[nome].partes++; return; }
      por[nome] = { nome: nome, ha: Number(p.area_ha) || 0, f: ft, partes: 1 }; out.push(por[nome]);
    });
    return out;
  }
  // área usada de um talhão: o talhão inteiro ou, se a recomendação pegar só uma parte, os ha informados
  function haUsada(total, p) { p = Number(p); return p > 0 && p < total ? p : total; }
  function haDe(f, nomes, parte) { var h = 0; talhoesDe(f).forEach(function (t) { if (nomes.indexOf(t.nome) >= 0) h += haUsada(t.ha, parte && parte[t.nome]); }); return Math.round(h * 10) / 10; }
  // quando aberto pelo mapa do relatório, só as fazendas do produtor daquele relatório
  var ESC = '';
  function fazEscopo() { return fazendas().filter(function (f) { return !ESC || f.produtor_id === ESC; }); }
  function opcoesFaz(sel) {
    return fazEscopo().map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === sel ? ' selected' : '') + '>' + esc(f.nome) + '</option>'; }).join('');
  }
  function opcoesSafra(sel) {
    var l = safras(); if (sel && l.indexOf(sel) < 0) l.unshift(sel);
    if (!l.length) return '<option value="">— sem safra —</option>';
    return l.map(function (s) { return '<option value="' + esc(s) + '"' + (s === sel ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('');
  }
  function fazPadrao() {
    var l = fazEscopo(); if (!l.length) return '';
    return l.some(function (f) { return f.id === ST.ult.faz; }) ? ST.ult.faz : l[0].id;
  }
  // fazenda e safra do relatório que está aberto no app (o app guarda em window.relAtualMapa ao abrir o mapa)
  function doRelatorio() {
    var r = global.relAtualMapa || {}, f = fazendas().filter(function (x) { return x.id === r.fazenda_id; })[0];
    return { faz: f ? f.id : '', prod: (f && f.produtor_id) || r.produtor_id || '', safra: r.safra && safras().indexOf(r.safra) >= 0 ? r.safra : '' };
  }
  // a última escolhida; senão a safra em andamento
  function safraPadrao() {
    var l = safras(), atual = cad().safra_atual;
    return ST.ult.safra && l.indexOf(ST.ult.safra) >= 0 ? ST.ult.safra : (atual && l.indexOf(atual) >= 0 ? atual : (l[0] || ''));
  }

  /* ---------------- telas ---------------- */
  function criarTela(id) {
    var d = document.createElement('div'); d.className = 'tela oculto ag-tela'; d.id = id; document.body.appendChild(d); return d;
  }
  function pintar(el, titulo, sub, acoes, corpo) {
    var rolo = $('.conteudo', el), y = rolo ? rolo.scrollTop : 0;
    el.innerHTML = '<header class="topo"><button class="voltar" data-a="voltar">←</button><div class="info"><h1>' + esc(titulo) + '</h1><p>' + esc(sub || '') +
      '</p></div>' + (acoes ? '<div class="acoes">' + acoes + '</div>' : '') + '</header><div class="conteudo">' + corpo + '</div>';
    var n = $('.conteudo', el); if (n) n.scrollTop = y;
  }
  function topoRolagem(el) { var n = $('.conteudo', el); if (n) n.scrollTop = 0; }

  /* =================== PLANTIO =================== */
  var tP = null, P = { faz: '', safra: '', ed: null, nome: '', outros: [], sel: [] };

  function linhaPlantio(fid, safra, nome) {
    return ST.plantio.filter(function (r) { return r.fazenda_id === fid && (r.safra || '') === (safra || '') && r.talhao === nome; })[0] || null;
  }
  function semTxt(r) { return r.sem_ha ? fmt(r.sem_m, 1) + ' sem/m · ' + fmt(r.sem_ha, 0) + ' sem/ha' : ''; }
  // DAE: cada talhão tem a sua data = emergência dele + DAE. Sem emergência informada, usa o plantio + 5 dias.
  // Calculado na hora a partir do plantio (se a emergência mudar, a data acompanha).
  var EMERG_APOS_PLANTIO = 4;   // germinação/emergência: 4 dias depois do plantio
  function baseDae(fid, safra, t) {
    var p = linhaPlantio(fid, safra, t); if (!p) return '';
    return p.data_emerg || (p.data_plantio ? addDias(p.data_plantio, EMERG_APOS_PLANTIO) : '');
  }
  function datasTal(r) {
    var d = dd(r), n = Number(d.dae) || 0, out = {};
    talDe(r).forEach(function (t) {
      var b = n > 0 ? baseDae(r.fazenda_id, r.safra, t) : '';
      out[t] = b ? addDias(b, n) : ((d.datas && d.datas[t]) || r.data_prevista || '');
    });
    return out;
  }
  function faixaDatas(r, so) {
    var m = datasTal(r), v = (so || talDe(r)).map(function (t) { return m[t]; }).filter(Boolean).sort();
    if (!v.length) return curta(r.data_prevista);
    return v[0] === v[v.length - 1] ? curta(v[0]) : curta(v[0]) + ' a ' + curta(v[v.length - 1]);
  }
  // área de plantio da fazenda nesta safra: todos os talhões menos os marcados como pastagem/pousio,
  // que ficam fora da conta (aparecem à parte)
  var SEM_PLANTIO = { pastagem: 1, pousio: 1 };
  // plantio lançado por dia pela fazenda (r.lanc): soma os hectares; sem lançamentos, data de plantio = talhão todo
  function lancDe(r) { var l = r && r.lanc; if (typeof l === 'string') { try { l = JSON.parse(l || '[]'); } catch (e) { l = []; } } return Array.isArray(l) ? l.filter(function (x) { return x && x.d && Number(x.ha) > 0; }) : []; }
  // talhão em partes (mais de uma variedade): [{variedade, ha, data_plantio}]; sem partes = o talhão todo da variedade da linha
  // a fazenda pode lançar outra variedade no plantio do dia (lanc[].v): com mais de uma, cada variedade é uma parte
  // (área já plantada dela e o 1º dia), igual ao servidor
  function partesDoLanc(r) {
    var l = lancDe(r); if (!l.some(function (x) { return x.v; })) return [];
    var g = {}, ordem = [], pr = (r && r.variedade) || '';
    l.slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }).forEach(function (x) {
      var v = x.v || pr; if (!g[v]) { g[v] = { variedade: v, ha: 0, data_plantio: x.d }; ordem.push(v); } g[v].ha += Number(x.ha);
    });
    if (ordem.length < 2 && ordem[0] === pr) return [];
    ordem.sort(function (a, b) { return a === pr ? -1 : b === pr ? 1 : 0; });
    return ordem.map(function (v) { g[v].ha = Math.round(g[v].ha * 100) / 100; return g[v]; });
  }
  function partesDe(r) {
    var dl = partesDoLanc(r); if (dl.length) return dl;
    var l = r && r.partes; if (typeof l === 'string') { try { l = JSON.parse(l || '[]'); } catch (e) { l = []; } }
    return Array.isArray(l) ? l.filter(function (x) { return x && Number(x.ha) > 0; }) : [];
  }
  // cada variedade plantada no talhão, como linhas separadas (para previsão de colheita e ciclos)
  function variedadesDe(r, area) {
    var pt = partesDe(r);
    if (!pt.length) return r ? [{ variedade: r.variedade || '', ha: area || 0, data_plantio: r.data_plantio || '' }] : [];
    return pt.map(function (x) { return { variedade: x.variedade || '', ha: Number(x.ha), data_plantio: x.data_plantio || r.data_plantio || '' }; });
  }
  function haPlantadaDe(r, area) {
    var l = lancDe(r);
    if (!l.length && partesDe(r).length) return Math.min(area || Infinity, partesDe(r).filter(function (x) { return x.data_plantio || (r && r.data_plantio); }).reduce(function (s, x) { return s + Number(x.ha); }, 0));
    if (!l.length) return r && r.data_plantio ? area : 0;
    return Math.min(area || Infinity, l.reduce(function (s, x) { return s + Number(x.ha); }, 0));
  }
  function resumoArea(fid, safra, tl) {
    var area = 0, nArea = 0, fora = 0, nomesFora = [], plantado = 0;
    tl.forEach(function (t) {
      var r = linhaPlantio(fid, safra, t.nome);
      if (r && SEM_PLANTIO[r.cultura]) { fora += t.ha; nomesFora.push(t.nome); return; }
      area += t.ha; nArea++;
      if (r && r.cultura) plantado += haPlantadaDe(r, t.ha);
    });
    return '<div class="ag-resumo-ha"><b>Área de plantio: ' + fmt(area) + ' ha</b> · ' + nArea + (nArea === 1 ? ' talhão' : ' talhões') +
      (plantado ? '<br>Plantado: ' + fmt(plantado) + ' ha (' + fmt(area ? plantado / area * 100 : 0) + '%)' : '') +
      (fora ? '<br><span style="color:#6B7B72;font-size:13px">Fora da conta (pastagem/pousio): ' + fmt(fora) + ' ha · ' + esc(nomesFora.join(', ')) + '</span>' : '') + '</div>';
  }

  /* chuva lançada por talhão pela fazenda (portal do dono/gerente): o consultor só vê, no mapa da tela do plantio */
  var CHV = { dados: {}, carregando: '', per: 'safra' };
  function chuvaCarregar(fid, safra) {
    var k = fid + '|' + safra;
    if (CHV.dados[k] || CHV.carregando === k || !navigator.onLine) return;
    CHV.carregando = k;
    chamar('/api/agro/chuva?fazenda_id=' + encodeURIComponent(fid) + '&safra=' + encodeURIComponent(safra))
      .then(function (r) { CHV.dados[k] = r.chuvas || []; }, function () { CHV.dados[k] = { erro: true }; })
      .then(function () { CHV.carregando = ''; if (P.mapa === 'chuva') pintarPlantio(); });
  }
  function corChuva(mm, max) {
    var par = [[0, [214, 234, 248]], [0.35, [130, 186, 232]], [0.65, [52, 128, 204]], [1, [14, 47, 102]]], t = max > 0 ? Math.min(1, mm / max) : 0;
    for (var i = 1; i < par.length; i++) if (t <= par[i][0]) {
      var a = par[i - 1], b = par[i], u = (t - a[0]) / (b[0] - a[0] || 1);
      return 'rgb(' + [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * u); }).join(',') + ')';
    }
    return 'rgb(14,47,102)';
  }
  function mapaChuva(f, tl) {
    chuvaCarregar(P.faz, P.safra);
    var l = CHV.dados[P.faz + '|' + P.safra], tot = {}, lotes = {}, ult = null, max = 0;
    var de = CHV.per === '30' ? addDias(hoje(), -29) : CHV.per === '7' ? addDias(hoje(), -6) : '';
    (Array.isArray(l) ? l : []).forEach(function (c) { if (de && c.data < de) return; tot[c.talhao] = (tot[c.talhao] || 0) + Number(c.mm); lotes[c.lote] = 1; if (!ult || c.data > ult.data) ult = c; });
    var ha = 0, mmha = 0;
    tl.forEach(function (t) { var v = tot[t.nome]; if (v) { max = Math.max(max, v); if (t.ha) { ha += t.ha; mmha += v * t.ha; } } });
    var cores = {}; Object.keys(tot).forEach(function (k) { cores[k] = { fill: corChuva(tot[k], max), txt: fmt(tot[k], tot[k] % 1 ? 1 : 0) + ' mm' }; });
    var n = Object.keys(lotes).length;
    var info = !Array.isArray(l) ? (l && l.erro ? 'Não deu para carregar a chuva agora.' : !navigator.onLine ? 'Sem internet: a chuva aparece quando conectar.' : 'Carregando a chuva…')
      : n ? '🌧️ Média ' + (Object.keys(tot).length < tl.length ? 'dos talhões com chuva' : 'da fazenda') + ' <b>' + fmt(ha ? mmha / ha : 0) + ' mm</b> · ' + n + (n === 1 ? ' chuva lançada' : ' chuvas lançadas') +
        (ult ? ' · última ' + curta(ult.data) + ' (' + fmt(ult.mm, ult.mm % 1 ? 1 : 0) + ' mm)' : '')
      : 'Nenhuma chuva lançada ' + (CHV.per === 'safra' ? 'nesta safra' : 'no período') + '. Quem lança é a fazenda, no portal (aba Clima).';
    return '<div class="ag-chips">' + [['safra', 'Safra'], ['30', '30 dias'], ['7', '7 dias']].map(function (x) {
        return '<button class="ag-chip' + (CHV.per === x[0] ? ' on' : '') + '" data-a="chper" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="ag-dica">' + info + '</div><div class="ag-mapa">' + mapaSVG(f, [], 'chnada', null, cores) + '</div>' +
      (max ? '<div class="ag-chesc"><span>0</span><i></i><span>' + fmt(max) + ' mm</span></div>' : '');
  }
  function abasMapa() {
    return '<div class="ag-abas"><button class="' + (P.mapa !== 'chuva' ? 'on' : '') + '" data-a="pmapa" data-v="plantio">🌱 Plantio</button>' +
      '<button class="' + (P.mapa === 'chuva' ? 'on' : '') + '" data-a="pmapa" data-v="chuva">🌧️ Clima</button></div>';
  }
  function mapaPlantio(f, tl) {
    if (P.mapa === 'chuva') return abasMapa() + mapaChuva(f, tl);
    return abasMapa() + mapaPlantio0(f, tl);
  }
  function mapaPlantio0(f, tl) {
    var feitos = tl.filter(function (t) { var r = linhaPlantio(P.faz, P.safra, t.nome); return r && (r.cultura || r.variedade || r.data_plantio); }).map(function (t) { return t.nome; });
    P.sel = P.sel.filter(function (n) { return tl.some(function (t) { return t.nome === n; }); });
    return '<div class="ag-dica">👆 Toque nos talhões do mapa para marcar onde lançar o plantio (pode marcar vários). Mais claro = já informado. Para os talhões pequenos, amplie com + / − ou com dois dedos.</div><div class="ag-mapa">' + mapaSVG(f, P.sel, 'ptog', feitos) + '</div>' +
      '<div class="ag-chips"><button class="ag-chip" data-a="ptodos">Todos</button><button class="ag-chip" data-a="plimpar">Limpar</button></div>' +
      (P.sel.length ? '<button class="btn" data-a="plancar">🌱 Lançar plantio em ' + P.sel.length + ' talhão(ões) · ' + fmt(haDe(f, P.sel)) + ' ha</button>' : '') +
      '<div class="ag-dica">Ou toque num talhão da lista abaixo para lançar só nele.</div>';
  }

  /* ----- catálogo de cultivares de soja (empresa → material com GMR) -----
     Baixado de /api/agro/cultivares e guardado no aparelho (só baixa de novo quando a versão muda).
     Materiais cadastrados pelo consultor ficam na tabela de ciclos (com empresa e GMR). */
  var LS_CAT = 'agro_cat', CAT = null, IDX = null;
  var REGRA_PADRAO = { gmr: 8, dias: 116, ponto: 14 }, FAIXA_TXT = { I: '< 7,9', II: '7,9 a 8,5', III: '> 8,5' };
  var TEC_FIM = /(ipro|i2x|rr|ce3|ce|e|xtd|tf|rsf)+$/;
  function lerCat() {
    if (!CAT) { try { CAT = JSON.parse(localStorage.getItem(LS_CAT) || 'null'); } catch (e) { CAT = null; } }
    return CAT && CAT.catalogo ? CAT : null;
  }
  async function baixarCat(versao) {
    var c = lerCat(); if (c && versao && c.versao === versao) return;
    try {
      var r = await chamar('/api/agro/cultivares');
      CAT = { versao: r.versao, fontes: r.fontes || {}, faixa: r.faixa || {}, catalogo: r.catalogo || [] }; IDX = null;
      try { localStorage.setItem(LS_CAT, JSON.stringify(CAT)); } catch (e) { /* sem espaço: fica só na memória */ }
    } catch (e) { /* sem internet: usa o que tiver */ }
  }
  function chaveCult(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function proprios() { return (ST.ciclos || []).filter(function (c) { return c.empresa; }); }
  // empresas com seus materiais: catálogo + cadastrados pelo consultor
  function empresasCat() {
    var c = lerCat(), m = {}, ordem = [];
    (c ? c.catalogo : []).forEach(function (e) {
      ordem.push(e[0]);
      m[e[0]] = e[2].map(function (it) { return { nome: it[0], gmr: it[1] || 0, faixa: it[1] ? '' : it[2], dae: it[1] ? (it[2] || 0) : 0, fonte: e[1].join(',') }; });
    });
    proprios().forEach(function (p) {
      if (!m[p.empresa]) { m[p.empresa] = []; ordem.push(p.empresa); }
      var k = chaveCult(p.variedade);
      m[p.empresa] = m[p.empresa].filter(function (x) { return chaveCult(x.nome) !== k; });
      m[p.empresa].push({ nome: p.variedade, gmr: Number(p.gmr) || 0, faixa: '', dae: 0, meu: true });
    });
    return { ordem: ordem, m: m };
  }
  function acharCult(nome) {
    if (!IDX) {
      IDX = {}; var E = empresasCat();
      var por = function (k, x) { if (k && !IDX[k]) IDX[k] = x; };
      E.ordem.forEach(function (emp) {
        E.m[emp].forEach(function (x) {
          var o = { empresa: emp, nome: x.nome, gmr: x.gmr, faixa: x.faixa, dae: x.dae, meu: x.meu }, k = chaveCult(x.nome), sm = k.replace(/^bmx/, '');
          if (x.meu) { IDX[k] = o; return; }
          por(k, o); por(sm, o); por(k.replace(TEC_FIM, ''), o); por(sm.replace(TEC_FIM, ''), o);
        });
      });
    }
    var k = chaveCult(nome).replace(/^brasmax/, 'bmx');
    return k ? (IDX[k] || IDX[k.replace(/^bmx/, '')] || IDX[k.replace(TEC_FIM, '')] || null) : null;
  }
  function regra() {
    var r = ST.regra || {}, g = Number(r.gmr), d = Number(r.dias), p = Number(r.ponto);
    return { gmr: g >= 3 && g <= 10 ? g : REGRA_PADRAO.gmr, dias: d >= 60 && d <= 250 ? d : REGRA_PADRAO.dias, ponto: r.ponto != null && p >= 0 && p <= 40 ? p : REGRA_PADRAO.ponto };
  }
  function cicloGmr(g, R) { R = R || regra(); return Math.round(R.dias + (Number(g) - R.gmr) * R.ponto); }
  function gmrFaixa(f) { var c = lerCat(); return (c && c.faixa && c.faixa[f]) || { I: 7.5, II: 8.2, III: 8.7 }[f] || 0; }
  function gTxt(g) { return Number(g).toFixed(1).replace('.', ','); }
  function linhaCiclo(v) { var k = chaveCult(v); return k ? (ST.ciclos || []).filter(function (x) { return chaveCult(x.variedade) === k; })[0] : null; }

  /* ----- previsão de colheita: data de plantio + ciclo do material (± 5 dias) -----
     Ciclo: dias informados à mão > GMR da cultivar pela regra (soja) > padrão da cultura (marcado "estimado"). */
  var CICLO_PADRAO = { soja: 115, milho: 135, algodao: 180, feijao: 90, sorgo: 120, outra: 120 };
  function cicloDe(r) {
    if (!r || !r.cultura || SEM_PLANTIO[r.cultura]) return null;
    var l = linhaCiclo(r.variedade);
    if (l && Number(l.dias) > 0) return { dias: Number(l.dias), est: false, fonte: 'informado' };
    if (r.cultura === 'soja') {
      var c = acharCult(r.variedade), g = (l && Number(l.gmr)) || (c && c.gmr) || 0;
      if (g) return { dias: cicloGmr(g), est: false, fonte: 'gmr', gmr: g };
      if (c && c.faixa) { g = gmrFaixa(c.faixa); return { dias: cicloGmr(g), est: true, fonte: 'faixa', gmr: g }; }
    }
    return CICLO_PADRAO[r.cultura] ? { dias: CICLO_PADRAO[r.cultura], est: true, fonte: 'padrao' } : null;
  }
  function previsaoDe(r) {
    if (!r || !r.data_plantio) return null;
    var c = cicloDe(r); if (!c) return null;
    return { data: addDias(r.data_plantio, c.dias), dias: c.dias, est: c.est };
  }
  function cicloTxt(c) {
    if (!c) return '';
    return c.dias + ' dias' + (c.fonte === 'gmr' ? ' (GMR ' + gTxt(c.gmr) + ')' : c.fonte === 'faixa' ? ' (GMR ~' + gTxt(c.gmr) + ', faixa do ZARC)' :
      c.fonte === 'informado' ? ' (informado)' : ' (padrão da cultura)');
  }

  /* ----- tela "Ciclo dos materiais": regra pelo GMR, materiais em uso, catálogo e cadastro ----- */
  function exRegra(R) { return [7.5, 8, 8.5].map(function (g) { return 'GMR ' + gTxt(g) + ' → ' + cicloGmr(g, R) + ' dias'; }).join(' · ') + ' (cada 0,1 de GMR = ' + String(Math.round(R.ponto) / 10).replace('.', ',') + ' dia)'; }
  function regraTela() {
    var R = {}; tP.querySelectorAll('[data-rg]').forEach(function (i) { R[i.dataset.rg] = numBR(i.value); });
    return { gmr: R.gmr || regra().gmr, dias: R.dias || regra().dias, ponto: R.ponto != null && !isNaN(R.ponto) ? R.ponto : regra().ponto };
  }
  function pintarCiclos() {
    if (P.cv === 'cat') return pintarCatCult();
    if (P.cv === 'novo') return pintarNovoMaterial();
    var R = regra(), m = {};
    ST.plantio.forEach(function (r) {
      if (!r.cultura || SEM_PLANTIO[r.cultura]) return;
      variedadesDe(r, 0).forEach(function (vv) {   // talhão em partes: cada variedade entra
        if (!vv.variedade) return;
        var k = chaveCult(vv.variedade), x = m[k] || (m[k] = { variedade: vv.variedade, cultura: r.cultura, fz: {} }); x.fz[r.fazenda_id] = 1;
      });
    });
    var l = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return a.variedade.localeCompare(b.variedade, 'pt-BR'); });
    var linhas = l.map(function (x) {
      var c = linhaCiclo(x.variedade), cat = x.cultura === 'soja' ? acharCult(x.variedade) : null, nf = Object.keys(x.fz).length;
      var gCat = cat && cat.gmr ? cat.gmr : 0, gUsado = (c && Number(c.gmr)) || gCat || (cat && cat.faixa ? gmrFaixa(cat.faixa) : 0);
      var sub = esc(NOME_CULT[x.cultura] || x.cultura) + ' · ' + nf + (nf === 1 ? ' fazenda' : ' fazendas');
      if (x.cultura === 'soja') sub += '<br>' + (cat ? esc(cat.empresa) + ' · ' + (gCat ? 'GMR ' + gTxt(gCat) : 'GMR faixa ' + FAIXA_TXT[cat.faixa] + ' (ZARC MT)') : 'fora do catálogo: informe o GMR') +
        (gUsado ? ' → pela regra <b>' + cicloGmr(gUsado, R) + ' dias</b>' : '') + (cat && cat.dae ? ' · empresa: ~' + cat.dae + ' dias após emergir no MT' : '');
      var ph = x.cultura === 'soja' && gUsado ? cicloGmr(gUsado, R) : (CICLO_PADRAO[x.cultura] || '');
      return '<div class="ag-colh"><div class="txt"><b>' + esc(x.variedade) + '</b><span>' + sub + '</span></div>' +
        (x.cultura === 'soja' ? '<label class="ag-mini">GMR<input inputmode="decimal" data-cg="' + esc(x.variedade) + '" value="' + (c && Number(c.gmr) ? gTxt(c.gmr) : '') + '" placeholder="' + (gCat ? gTxt(gCat) : '—') + '"></label>' : '') +
        '<label class="ag-mini">Dias<input inputmode="numeric" data-ciclo="' + esc(x.variedade) + '" data-cult="' + esc(x.cultura) + '" value="' + (c && Number(c.dias) ? c.dias : '') + '" placeholder="' + ph + '"></label></div>';
    }).join('');
    pintar(tP, 'Ciclo dos materiais', 'previsão de colheita', '',
      '<h2>Regra pelo grupo de maturação (soja)</h2>' +
      '<div class="ag-dica">O ciclo de cada cultivar sai do <b>GMR</b>: informe quantos dias (do plantio à colheita) leva o GMR de referência e quantos dias soma ou tira <b>a cada 1 ponto de GMR</b>.</div>' +
      '<div class="ag-regra"><label>GMR de referência<input inputmode="decimal" data-rg="gmr" value="' + gTxt(R.gmr) + '"></label>' +
      '<label>Dias do plantio à colheita<input inputmode="numeric" data-rg="dias" value="' + R.dias + '"></label>' +
      '<label>Dias por ponto de GMR<input inputmode="decimal" data-rg="ponto" value="' + String(R.ponto).replace('.', ',') + '"></label></div>' +
      '<div class="ag-dica" id="agRegraEx">' + exRegra(R) + '</div>' +
      '<div class="linha2"><button class="btn secundario" data-a="ccat">📚 Catálogo por empresa</button><button class="btn secundario" data-a="cnovo">＋ Cadastrar material</button></div>' +
      '<h2>Materiais em uso</h2>' +
      '<div class="ag-dica">GMR em branco = o do catálogo. <b>Dias</b> em branco = calculado pela regra (soja) ou padrão da cultura (milho 135…). Preencha os dias só para fixar um ciclo diferente.</div>' +
      (linhas || '<div class="aviso">Lance a variedade no plantio dos talhões para ela aparecer aqui.</div>') +
      '<button class="btn" data-a="salvarciclos">Salvar</button>');
  }
  function gravarCiclos() {
    var enviar = [], R = regraTela(), Ra = regra(), mudouRegra = R.gmr !== Ra.gmr || R.dias !== Ra.dias || R.ponto !== Ra.ponto;
    if (mudouRegra) ST.regra = { gmr: R.gmr, dias: Math.round(R.dias), ponto: R.ponto };
    tP.querySelectorAll('[data-ciclo]').forEach(function (inp) {
      var v = inp.dataset.ciclo, d = Math.round(numBR(inp.value)) || 0, gi = tP.querySelector('[data-cg="' + v.replace(/"/g, '\\"') + '"]');
      var g = gi ? Math.round(numBR(gi.value) * 10) / 10 || 0 : 0, ant = linhaCiclo(v) || {};
      if (g && (g < 3 || g > 10)) g = 0;
      if ((Number(ant.dias) || 0) === d && (Number(ant.gmr) || 0) === g) return;
      var row = { variedade: ant.variedade || v, cultura: inp.dataset.cult, dias: d, gmr: g, empresa: ant.empresa || '' };
      var k = chaveCult(v);
      ST.ciclos = (ST.ciclos || []).filter(function (y) { return chaveCult(y.variedade) !== k; });
      if (d || g || row.empresa) ST.ciclos.push(row);
      enviar.push(row);
    });
    IDX = null; gravar();
    if (enviar.length || mudouRegra) enfileirar('/api/agro/ciclos', mudouRegra ? { ciclos: enviar, regra: ST.regra } : { ciclos: enviar });
    toast(enviar.length || mudouRegra ? 'Ciclos salvos · previsão de colheita atualizada' : 'Nada mudou');
    P.ciclos = false; pintarPlantio();
  }
  function pintarCatCult() {
    var E = empresasCat(), c = lerCat(), R = regra();
    if (!E.ordem.length) { pintar(tP, 'Catálogo de cultivares', 'soja', '', '<div class="aviso">O catálogo ainda não foi baixado. Conecte à internet e abra de novo.</div>'); return; }
    if (E.ordem.indexOf(P.cemp) < 0) P.cemp = E.ordem[0];
    var it = (E.m[P.cemp] || []).slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }); });
    var fontes = {}; it.forEach(function (x) { String(x.fonte || '').split(',').forEach(function (f) { if (f && c && c.fontes[f]) fontes[c.fontes[f]] = 1; }); });
    pintar(tP, 'Catálogo de cultivares', it.length + ' materiais · ' + P.cemp, '',
      '<div class="campo"><label>Empresa</label><select data-c="cemp">' + E.ordem.map(function (e) { return '<option' + (e === P.cemp ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('') + '</select></div>' +
      it.map(function (x) {
        var g = x.gmr || (x.faixa ? gmrFaixa(x.faixa) : 0);
        return '<div class="ag-colh"><div class="txt"><b>' + esc(x.nome) + '</b><span>' +
          (x.gmr ? 'GMR ' + gTxt(x.gmr) : x.faixa ? 'GMR faixa ' + FAIXA_TXT[x.faixa] + ' (ZARC MT)' : 'sem GMR') +
          (g ? ' · ' + (x.gmr ? '' : '~') + cicloGmr(g, R) + ' dias' : '') + (x.dae ? ' · empresa: ~' + x.dae + ' dias após emergir no MT' : '') +
          (x.meu ? ' · cadastrado por você' : '') + '</span></div>' +
          (x.meu ? '<button class="ag-chip" data-a="cdel" data-v="' + esc(x.nome) + '">Remover</button>' : '') + '</div>';
      }).join('') +
      '<div class="ag-nota">Fonte: ' + esc(Object.keys(fontes).join(' · ') || 'cadastro próprio') + '. Quando a empresa separa o GMR por região, vale o do Mato Grosso (macrorregião 4). ' +
      'Materiais só com faixa vêm da lista oficial do ZARC/MAPA para o MT: informe o GMR exato em Ciclo dos materiais para afinar a previsão.</div>' +
      '<button class="btn secundario" data-a="cnovo">＋ Cadastrar material</button>');
  }
  function pintarNovoMaterial() {
    var E = empresasCat(), n = P.novo || (P.novo = { empresa: P.cemp || '', nome: '', gmr: '' });
    pintar(tP, 'Cadastrar material', 'soja', '',
      '<div class="campo"><label>Empresa</label><input data-n="empresa" list="agEmp" value="' + esc(n.empresa) + '" placeholder="Ex.: Brasmax" autocomplete="off">' +
      '<datalist id="agEmp">' + E.ordem.map(function (e) { return '<option value="' + esc(e) + '">'; }).join('') + '</datalist></div>' +
      '<div class="campo"><label>Nome da cultivar</label><input data-n="nome" value="' + esc(n.nome) + '" placeholder="Ex.: BMX Nova I2X" autocomplete="off"></div>' +
      '<div class="campo"><label>GMR (grupo de maturação)</label><input data-n="gmr" inputmode="decimal" value="' + esc(n.gmr) + '" placeholder="Ex.: 7,8"></div>' +
      '<div class="ag-dica" id="agNovoEx">' + exNovo(n) + '</div>' +
      '<button class="btn" data-a="csalvarnovo">Salvar material</button>');
  }
  function exNovo(n) { var g = numBR(n.gmr); return g >= 3 && g <= 10 ? 'Pela regra: ' + cicloGmr(g) + ' dias do plantio à colheita.' : 'O ciclo é calculado pelo GMR com a regra da tela anterior.'; }
  function gravarNovoMaterial() {
    var n = P.novo || {}, emp = String(n.empresa || '').trim(), nome = String(n.nome || '').trim().replace(/\s+/g, ' '), g = Math.round(numBR(n.gmr) * 10) / 10;
    if (!emp || !nome) { toast('Informe a empresa e o nome da cultivar'); return; }
    if (!(g >= 3 && g <= 10)) { toast('Informe o GMR (ex.: 7,8)'); return; }
    var k = chaveCult(nome), ant = linhaCiclo(nome) || {};
    var row = { variedade: nome, cultura: 'soja', dias: Number(ant.dias) || 0, gmr: g, empresa: emp };
    ST.ciclos = (ST.ciclos || []).filter(function (y) { return chaveCult(y.variedade) !== k; }); ST.ciclos.push(row);
    IDX = null; gravar(); enfileirar('/api/agro/ciclos', { ciclos: [row] });
    toast(nome + ' cadastrada em ' + emp); P.cemp = emp; P.novo = null; P.cv = 'cat'; pintarPlantio();
  }
  function removerMaterial(nome) {
    var ant = linhaCiclo(nome); if (!ant) return;
    if (!confirm('Remover ' + nome + ' do seu cadastro?')) return;
    var row = { variedade: ant.variedade, cultura: ant.cultura || 'soja', dias: Number(ant.dias) || 0, gmr: 0, empresa: '' }, k = chaveCult(nome);
    ST.ciclos = (ST.ciclos || []).filter(function (y) { return chaveCult(y.variedade) !== k; });
    if (row.dias) ST.ciclos.push(row);
    IDX = null; gravar(); enfileirar('/api/agro/ciclos', { ciclos: [row] }); pintarPlantio();
  }

  /* ----- colheita: média de sacas/ha de cada talhão (vai para o comparativo custo × produção do painel) ----- */
  function colheitaDe(fid, safra, nome) {
    return (ST.colheita || []).filter(function (c) { return c.fazenda_id === fid && (c.safra || '') === (safra || '') && c.talhao === nome; })[0] || null;
  }
  function resumoColheita(tl) {
    var ha = 0, sc = 0;
    tl.forEach(function (t) { var c = colheitaDe(P.faz, P.safra, t.nome); if (c && c.sc_ha) { ha += t.ha; sc += c.sc_ha * t.ha; } });
    return ha ? '🌾 Colheita: média ' + fmt(sc / ha) + ' sc/ha · ' + fmt(sc, 0) + ' sacas em ' + fmt(ha) + ' ha' : '';
  }
  function pintarColheita() {
    var f = fazDe(P.faz), tl = talhoesDe(f);
    var linhas = tl.map(function (t) {
      var c = colheitaDe(P.faz, P.safra, t.nome), r = linhaPlantio(P.faz, P.safra, t.nome);
      return '<div class="ag-colh"><div class="txt"><b>' + esc(t.nome) + '</b><span>' + (t.ha ? fmt(t.ha) + ' ha' : '') +
        (r && r.cultura ? ' · ' + esc(NOME_CULT[r.cultura] || r.cultura) + (r.variedade ? ' ' + esc(r.variedade) : '') : '') + '</span></div>' +
        '<input inputmode="decimal" data-colh="' + esc(t.nome) + '" value="' + (c && c.sc_ha ? String(c.sc_ha).replace('.', ',') : '') + '" placeholder="sc/ha"></div>';
    }).join('');
    pintar(tP, 'Colheita', (f ? f.nome + ' · ' : '') + P.safra, '',
      '<div class="ag-dica">Informe a média colhida de cada talhão em <b>sacas por hectare</b>. Deixe em branco o que ainda não colheu. ' +
      'No painel, essa produção é comparada com o gasto em produtos aplicados.</div>' +
      '<div class="campo"><label>Data da colheita</label><input type="date" id="agColhData" value="' + hoje() + '"></div>' +
      linhas + '<div class="ag-resumo-ha" id="agColhTot" style="margin-top:10px">' + (resumoColheita(tl) || 'Nenhuma colheita lançada ainda.') + '</div>' +
      '<button class="btn" data-a="salvarcolh">Salvar colheita</button>');
  }
  function gravarColheita() {
    var data = ($('#agColhData', tP) || {}).value || hoje(), enviar = [];
    tP.querySelectorAll('[data-colh]').forEach(function (inp) {
      var nome = inp.dataset.colh, sc = Math.max(0, numBR(inp.value)), ant = colheitaDe(P.faz, P.safra, nome);
      if ((ant ? ant.sc_ha : 0) === sc) return;
      ST.colheita = (ST.colheita || []).filter(function (c) { return !(c.fazenda_id === P.faz && (c.safra || '') === (P.safra || '') && c.talhao === nome); });
      if (sc) ST.colheita.push({ fazenda_id: P.faz, safra: P.safra, talhao: nome, sc_ha: sc, data: data });
      enviar.push({ talhao: nome, sc_ha: sc, data: data });
    });
    gravar();
    if (enviar.length) enfileirar('/api/agro/colheita', { fazenda_id: P.faz, safra: P.safra, talhoes: enviar });
    toast(enviar.length ? 'Colheita salva em ' + enviar.length + ' talhão(ões)' : 'Nada mudou');
    P.colh = false; pintarPlantio();
  }

  function pintarPlantio() {
    if (P.ciclos) return pintarCiclos();
    if (P.colh) return pintarColheita();
    if (P.ed) return pintarEditorPlantio();
    var f = fazDe(P.faz), tl = talhoesDe(f), feitos = 0;
    var cards = tl.map(function (t) {
      var r = linhaPlantio(P.faz, P.safra, t.nome); if (r && (r.cultura || r.variedade || r.data_plantio)) feitos++;
      var d = r ? daeDe(r.data_emerg) : null;
      var ch = colheitaDe(P.faz, P.safra, t.nome);
      var hpl = r && lancDe(r).length ? haPlantadaDe(r, t.ha) : 0;
      var vtx = r && partesDe(r).length ? partesDe(r).map(function (x) { return x.variedade + ' ' + fmt(x.ha) + ' ha'; }).join(' + ') : (r ? r.variedade : '');
      var l2 = r ? [vtx, r.data_plantio ? 'plantio ' + curta(r.data_plantio) : '', hpl && hpl < t.ha - 0.05 ? 'plantado ' + fmt(hpl) + ' de ' + fmt(t.ha) + ' ha' : '', d !== null ? 'DAE ' + d : (r.data_emerg ? 'ainda não emergiu' : ''), semTxt(r)].filter(Boolean).join(' · ') : '';
      if (ch && ch.sc_ha) l2 = (l2 ? l2 + ' · ' : '') + '🌾 ' + fmt(ch.sc_ha) + ' sc/ha';
      else { var pv = previsaoDe(r); if (pv) l2 = (l2 ? l2 + ' · ' : '') + 'colheita prev. ' + curta(pv.data) + (pv.est ? ' (estimado)' : ''); }
      return '<div class="lista-item ag-tal" data-a="edtal" data-v="' + esc(t.nome) + '"><div class="ic">' + (r && r.cultura ? '🌱' : '＋') + '</div><div class="txt"><b>' + esc(t.nome) + '</b><span>' +
        (t.ha ? fmt(t.ha) + ' ha' : '') + (r && r.cultura ? ' · ' + esc(NOME_CULT[r.cultura] || r.cultura) : '') + '</span>' +
        '<span>' + esc(l2 || 'toque para informar o plantio') + '</span></div></div>';
    }).join('');
    pintar(tP, 'Plantio dos talhões', tl.length ? feitos + ' de ' + tl.length + ' talhões informados' : 'sem talhões',
      '<button data-a="cultcat" title="Cultivares">📚</button>', '<div class="linha2"><div class="campo"><label>Fazenda</label><select data-c="faz">' + opcoesFaz(P.faz) + '</select></div>' +
      '<div class="campo"><label>Safra</label><select data-c="safra">' + opcoesSafra(P.safra) + '</select></div></div>' +
      (tl.length ? resumoArea(P.faz, P.safra, tl) + mapaPlantio(f, tl) +
        '<div class="linha2"><button class="btn secundario" data-a="ciclos">⏱ Ciclo dos materiais</button><button class="btn secundario" data-a="colheita">🌾 Lançar colheita</button></div>' +
        (resumoColheita(tl) ? '<div class="ag-dica">' + resumoColheita(tl) + '</div>' : '') + cards
        : '<div class="aviso">Esta fazenda ainda não tem talhões. Importe o KML em Produtores e fazendas.</div>') +
      '<div class="ag-nota">Cultura, variedade, datas e sementes alimentam o mapa por variedade e a evolução do plantio no relatório do cliente.</div>');
    if (!fazendas().length) $('.conteudo', tP).innerHTML = '<div class="aviso">Nenhuma fazenda com talhões. Importe o KML em Produtores e fazendas.</div>';
  }

  function pintarEditorPlantio() {
    var e = P.ed, t = talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome === P.nome; })[0] || { ha: 0 };
    var esp = espDe(e.cultura, e.espac_cm), d = daeDe(e.data_emerg);
    var vars = {}; ST.plantio.forEach(function (r) { if (r.variedade && (!e.cultura || r.cultura === e.cultura)) vars[r.variedade] = 1; });
    var outros = talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome !== P.nome; }).map(function (x) {
      return '<button class="ag-chip' + (P.outros.indexOf(x.nome) >= 0 ? ' on' : '') + '" data-a="outro" data-v="' + esc(x.nome) + '">' + esc(x.nome) + '</button>';
    }).join('');
    pintar(tP, P.nome, (t.ha ? fmt(t.ha) + ' ha · ' : '') + P.safra, '',
      '<div class="campo"><label>Cultura</label><select data-k="cultura"><option value="">— escolher —</option>' + CULTURAS.map(function (c) {
        return '<option value="' + c[0] + '"' + (c[0] === e.cultura ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select></div>' +
      campoVariedade(e, vars) +
      '<div class="linha2"><div class="campo"><label>Data de plantio</label><input type="date" data-k="data_plantio" value="' + esc(e.data_plantio) + '"></div>' +
      '<div class="campo"><label>Data de emergência</label><input type="date" data-k="data_emerg" value="' + esc(e.data_emerg) + '"></div></div>' +
      '<div class="ag-chips"><span>Emergência:</span><button class="ag-chip" data-a="emerg" data-v="4">plantio + 4 dias</button><button class="ag-chip" data-a="emerg" data-v="5">plantio + 5 dias</button></div>' +
      '<div class="ag-dica" id="agDae">' + daeTxt(e) + '</div>' + lancTxt(t) +
      '<div class="linha2"><div class="campo"><label>Espaçamento (cm)</label><input inputmode="decimal" data-k="espac_cm" value="' + (e.espac_cm ? String(e.espac_cm).replace('.', ',') : '') + '" placeholder="' + (esp || 'ex.: 50') + '"></div><div></div></div>' +
      '<div class="linha2"><div class="campo"><label>Sementes por metro</label><input inputmode="decimal" data-k="sem_m" value="' + (e.sem_m ? String(e.sem_m).replace('.', ',') : '') + '"></div>' +
      '<div class="campo"><label>Sementes por hectare</label><input inputmode="numeric" data-k="sem_ha" value="' + (e.sem_ha ? fmt(e.sem_ha, 0) : '') + '"></div></div>' +
      '<div class="ag-dica" id="agSem">' + semDica(e) + '</div>' +
      partesHtml(e, t) +
      (outros && !(e.extras || []).length ? '<div id="agOutros"' + (Number(e.haMain) > 0 ? ' hidden' : '') + '><h2>Aplicar também aos talhões</h2><div class="ag-chips">' + outros + '</div></div>' : '') +
      '<button class="btn" data-a="salvarplantio">Salvar</button><button class="btn perigo" data-a="limparplantio">Limpar plantio deste talhão</button>');
  }
  // plantio parcial: o talhão dividido em mais de uma variedade (cada uma com a área e a data dela)
  function nomesVariedade() {
    var v = {}; ST.plantio.forEach(function (r) { variedadesDe(r, 0).forEach(function (x) { if (x.variedade) v[x.variedade] = 1; }); });
    var E = empresasCat(); E.ordem.forEach(function (emp) { E.m[emp].forEach(function (x) { v[x.nome] = 1; }); });
    return Object.keys(v).sort(function (a, b) { return a.localeCompare(b, 'pt-BR', { numeric: true }); });
  }
  // plantio parcial com uma variedade só: parte do talhão plantada (o resto fica para plantar)
  function resumoParcial(e, t) {
    var h = Number(e.haMain) || 0;
    if (!h) return 'Sem área: vale o talhão inteiro.';
    if (t.ha && h > t.ha + 0.05) return '<b style="color:#C0392B">passa ' + fmt(h - t.ha) + ' ha da área do talhão (' + fmt(t.ha) + ' ha)</b>';
    return t.ha && h < t.ha - 0.05 ? '🌱 Plantio parcial: ' + fmt(h) + ' de ' + fmt(t.ha) + ' ha · faltam ' + fmt(t.ha - h) + ' ha' : 'Talhão inteiro ✔';
  }
  function resumoPartes(e, t) {
    var ex = e.extras || [], usa = (Number(e.haMain) || 0) + ex.reduce(function (s, x) { return s + (Number(x.ha) || 0); }, 0);
    var sobra = (t.ha || 0) - usa;
    return 'Total: <b>' + fmt(usa) + ' de ' + fmt(t.ha || 0) + ' ha</b>' + (sobra > 0.05 ? ' · ' + fmt(sobra) + ' ha sem variedade' : sobra < -0.05 ? ' · <b style="color:#C0392B">passa ' + fmt(-sobra) + ' ha da área do talhão</b>' : ' ✔');
  }
  function partesHtml(e, t) {
    var ex = e.extras || [];
    if (!ex.length) return '<div class="campo"><label>Área plantada (ha) · vazio = talhão inteiro' + (t.ha ? ' (' + fmt(t.ha) + ' ha)' : '') + '</label><input inputmode="decimal" data-k="haMain" value="' + (e.haMain ? String(e.haMain).replace('.', ',') : '') + '" placeholder="' + (t.ha ? fmt(t.ha) + ' (talhão inteiro)' : 'talhão inteiro') + '"></div>' +
      '<div class="ag-dica" id="agPartes">' + resumoParcial(e, t) + '</div>' +
      '<button class="btn secundario" data-a="pextra">＋ Outra variedade neste talhão</button>';
    var nomes = nomesVariedade();
    return '<h2>Plantio parcial · mais de uma variedade</h2>' +
      '<div class="campo"><label>Área de ' + esc(e.variedade || 'variedade acima') + ' (ha)</label><input inputmode="decimal" data-k="haMain" value="' + (e.haMain ? String(e.haMain).replace('.', ',') : '') + '" placeholder="ex.: 60"></div>' +
      ex.map(function (x, i) {
        return '<div class="ag-parte"><div class="campo"><label>Outra variedade ' + (i + 1) + '</label><input data-x="variedade" data-i="' + i + '" list="agVarsCat" value="' + esc(x.variedade) + '" placeholder="digite ou escolha (ex.: NEO 790 IPRO)" autocomplete="off"></div>' +
          '<div class="linha2"><div class="campo"><label>Área (ha)</label><input inputmode="decimal" data-x="ha" data-i="' + i + '" value="' + (x.ha ? String(x.ha).replace('.', ',') : '') + '"></div>' +
          '<div class="campo"><label>Data de plantio</label><input type="date" data-x="data_plantio" data-i="' + i + '" value="' + esc(x.data_plantio || e.data_plantio) + '"></div></div>' +
          '<div class="linha2"><div class="campo"><label>População · sementes/m</label><input inputmode="decimal" data-x="sem_m" data-i="' + i + '" value="' + (x.sem_m ? String(x.sem_m).replace('.', ',') : '') + '" placeholder="' + (e.sem_m ? String(e.sem_m).replace('.', ',') + ' (igual à de cima)' : 'ex.: 12') + '"></div>' +
          '<div class="campo"><label>Sementes/ha</label><input inputmode="numeric" data-x="sem_ha" data-i="' + i + '" value="' + (x.sem_ha ? fmt(x.sem_ha, 0) : '') + '" placeholder="' + (e.sem_ha ? fmt(e.sem_ha, 0) : '') + '"></div></div>' +
          '<button class="ag-link" data-a="pextradel" data-v="' + i + '">remover esta variedade</button></div>';
      }).join('') +
      '<datalist id="agVarsCat">' + nomes.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
      '<div class="ag-dica" id="agPartes">' + resumoPartes(e, t) + '</div>' +
      '<button class="btn secundario" data-a="pextra">＋ Mais uma variedade</button>';
  }

  // soja: escolhe a empresa e depois a cultivar do catálogo (com GMR); outras culturas ou "Outra": digita o nome
  function campoVariedade(e, vars) {
    var livre = '<input data-k="variedade" list="agVars" value="' + esc(e.variedade) + '" placeholder="Ex.: Cultivar A-7210" autocomplete="off">' +
      '<datalist id="agVars">' + Object.keys(vars).map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist>';
    var E = !e.cultura || e.cultura === 'soja' ? empresasCat() : { ordem: [] };
    if (!E.ordem.length) return '<div class="campo"><label>Variedade / híbrido</label>' + livre + '</div>' + (e.cultura ? '<div class="ag-dica" id="agCiclo">' + cicloEd(e) + '</div>' : '');
    var tit = e.cultura ? '' : ' (soja)';
    if (e.empresa == null) { var c0 = acharCult(e.variedade); e.empresa = c0 ? c0.empresa : (e.variedade ? '*' : ''); }
    var h = '<div class="campo"><label>Variedade' + tit + ': empresa</label><select data-k="empresa"><option value="">— escolher a empresa —</option>' +
      E.ordem.map(function (x) { return '<option value="' + esc(x) + '"' + (x === e.empresa ? ' selected' : '') + '>' + esc(x) + ' (' + E.m[x].length + ')</option>'; }).join('') +
      '<option value="*"' + (e.empresa === '*' ? ' selected' : '') + '>Outra / digitar o nome</option></select></div>';
    if (e.empresa === '*') h += '<div class="campo"><label>Variedade / híbrido</label>' + livre + '</div>';
    else if (e.empresa && E.m[e.empresa]) {
      var at = acharCult(e.variedade), selNome = at && at.empresa === e.empresa ? at.nome : '';
      var it = E.m[e.empresa].slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }); });
      h += '<div class="campo"><label>Variedade</label><select data-k="variedade"><option value="">— escolher a variedade —</option>' + it.map(function (x) {
        return '<option value="' + esc(x.nome) + '"' + (x.nome === selNome ? ' selected' : '') + '>' + esc(x.nome) + ' · ' + (x.gmr ? 'GMR ' + gTxt(x.gmr) : 'GMR ' + FAIXA_TXT[x.faixa]) + '</option>';
      }).join('') + '</select></div>';
    }
    return h + '<div class="ag-dica" id="agCiclo">' + cicloEd(e) + '</div>';
  }
  function cicloEd(e) {
    var c = e.variedade ? cicloDe({ cultura: e.cultura, variedade: e.variedade }) : null;
    if (!c) return !e.cultura || e.cultura === 'soja' ? 'Escolha a empresa e a variedade: o ciclo sai do grupo de maturação (GMR).' : 'Informe a variedade para a previsão de colheita.';
    return '⏱ Ciclo ' + cicloTxt(c) + (e.data_plantio ? ' · colheita prevista ' + curta(addDias(e.data_plantio, c.dias)) : '');
  }
  function lancTxt(t) {
    var l = lancDe(linhaPlantio(P.faz, P.safra, P.nome)); if (!l.length) return '';
    var tot = l.reduce(function (s, x) { return s + Number(x.ha); }, 0);
    return '<div class="ag-dica">🌱 <b>Plantio por dia (lançado pela fazenda):</b> ' + l.map(function (x) { return curta(x.d) + ' ' + fmt(x.ha) + ' ha' + (x.v ? ' ' + esc(x.v) : '') + (x.sem ? ' (' + fmt(x.sem, 1) + ' sem/m' + (x.esp ? ' a ' + fmt(x.esp) + ' cm' : '') + ')' : ''); }).join(' · ') +
      ' = ' + fmt(tot) + (t.ha ? ' de ' + fmt(t.ha) + ' ha' : ' ha') + '</div>';
  }
  function daeTxt(e) { var d = daeDe(e.data_emerg); return d === null ? (e.data_emerg ? 'ainda não emergiu' : 'Informe a data de emergência para contar os dias (DAE).') : 'DAE ' + d + ' · emergiu em ' + curta(e.data_emerg); }
  function semDica(e) { var esp = espDe(e.cultura, e.espac_cm); return e.sem_ha ? '= ' + fmt(e.sem_m, 1) + ' sementes/m a ' + esp + ' cm = ' + fmt(e.sem_ha, 0) + ' sementes/ha' : 'Informe sementes/m ou sementes/ha: a outra é calculada pelo espaçamento (' + (esp ? esp + ' cm' : 'informe o espaçamento') + ').'; }

  function entradaPlantio(inp) {
    var e = P.ed, k = inp.dataset.k; if (!e) return;
    if (k === 'haMain') { e.haMain = numBR(inp.value); var tt0 = talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome === P.nome; })[0] || { ha: 0 }, rp = $('#agPartes', tP); if (rp) rp.innerHTML = (e.extras || []).length ? resumoPartes(e, tt0) : resumoParcial(e, tt0); var ao = $('#agOutros', tP); if (ao) ao.hidden = Number(e.haMain) > 0; return; }
    if (k === 'empresa') {
      e.empresa = inp.value; var c = acharCult(e.variedade);
      if (e.empresa !== '*' && !(c && c.empresa === e.empresa)) e.variedade = '';
      if (e.empresa && e.empresa !== '*' && !e.cultura) e.cultura = 'soja';
      pintarPlantio(); return;
    }
    if (k === 'cultura' || k === 'variedade') {
      e[k] = inp.value;
      if (k === 'variedade' && inp.tagName === 'SELECT' && inp.value && !e.cultura) { e.cultura = 'soja'; pintarPlantio(); return; }
      if (k === 'cultura') { e.empresa = null; pintarPlantio(); } else { var ci = $('#agCiclo', tP); if (ci) ci.textContent = cicloEd(e); }
      return;
    }
    if (k === 'data_plantio' || k === 'data_emerg') {
      e[k] = inp.value; var d = $('#agDae', tP); if (d) d.textContent = daeTxt(e);
      var cc = $('#agCiclo', tP); if (cc) cc.textContent = cicloEd(e); return;
    }
    var esp = espDe(e.cultura, e.espac_cm);
    if (k === 'espac_cm') { e.espac_cm = numBR(inp.value); esp = espDe(e.cultura, e.espac_cm); if (e.sem_m && esp) e.sem_ha = Math.round(e.sem_m * 10000 / (esp / 100)); }
    if (k === 'sem_m') { e.sem_m = numBR(inp.value); e.sem_ha = (e.sem_m && esp) ? Math.round(e.sem_m * 10000 / (esp / 100)) : 0; }
    if (k === 'sem_ha') { e.sem_ha = Math.round(numBR(inp.value)); e.sem_m = (e.sem_ha && esp) ? Math.round(e.sem_ha * (esp / 100) / 10000 * 10) / 10 : 0; }
    var a = $('[data-k="sem_m"]', tP), b = $('[data-k="sem_ha"]', tP);
    if (k !== 'sem_m' && a) a.value = e.sem_m ? String(e.sem_m).replace('.', ',') : '';
    if (k !== 'sem_ha' && b) b.value = e.sem_ha ? fmt(e.sem_ha, 0) : '';
    var dc = $('#agSem', tP); if (dc) dc.textContent = semDica(e);
  }

  // talhão salvo inteiro com plantio por dia da fazenda a menos: entra o ajuste do que falta na data de plantio (igual ao servidor)
  function lancInteiro(antP, row, inteiro, nome) {
    var l = lancDe(antP).filter(function (x) { return !x.aj; }), soma = l.reduce(function (s, x) { return s + Number(x.ha); }, 0);
    var tt = talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome === nome; })[0] || { ha: 0 }, falta = Math.round((tt.ha - soma) * 100) / 100;
    if (inteiro && l.length && row.data_plantio && tt.ha > 0 && falta > 0.05) l = l.concat([{ d: row.data_plantio, ha: falta, por: 'Consultor (talhão inteiro)', aj: 1 }]);
    return l;
  }
  function vazioPlantio(e) { return !e.cultura && !e.variedade && !e.data_plantio && !e.data_emerg && !e.sem_m && !e.sem_ha; }
  function gravarPlantio(limpar) {
    var e = P.ed, enviar = [], ex = limpar ? [] : (e.extras || []);
    var parc = !limpar && !ex.length && Number(e.haMain) > 0;   // uma variedade só em parte do talhão
    var alvo = ex.length || parc ? [P.nome] : [P.nome].concat(P.outros);   // plantio parcial vale só para este talhão
    if (!limpar && !e.cultura) { toast('Escolha a cultura (Soja, Milho…) antes de salvar o plantio'); return; }
    var partes = [];
    if (parc) {
      var tp = talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome === P.nome; })[0] || { ha: 0 };
      if (tp.ha && Number(e.haMain) > tp.ha + 0.05) { toast('A área plantada (' + fmt(e.haMain) + ' ha) passa dos ' + fmt(tp.ha) + ' ha do talhão'); return; }
      if (!tp.ha || Number(e.haMain) < tp.ha - 0.05) partes = [{ variedade: e.variedade, ha: Number(e.haMain), data_plantio: e.data_plantio }];
    }
    if (ex.length) {
      var tt = talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome === P.nome; })[0] || { ha: 0 };
      if (!e.variedade) { toast('Escolha a variedade principal'); return; }
      if (!(Number(e.haMain) > 0)) { toast('Informe a área (ha) de ' + e.variedade); return; }
      for (var i = 0; i < ex.length; i++) {
        if (!String(ex[i].variedade || '').trim() || !(Number(ex[i].ha) > 0)) { toast('Preencha variedade e área da outra variedade ' + (i + 1)); return; }
      }
      var soma = Number(e.haMain) + ex.reduce(function (s, x) { return s + Number(x.ha); }, 0);
      if (tt.ha && soma > tt.ha + 0.05) { toast('As áreas somam ' + fmt(soma) + ' ha: passa dos ' + fmt(tt.ha) + ' ha do talhão'); return; }
      partes = [{ variedade: e.variedade, ha: Number(e.haMain), data_plantio: e.data_plantio, sem_m: Number(e.sem_m) || 0, sem_ha: Number(e.sem_ha) || 0 }].concat(ex.map(function (x) {
        // população da outra variedade: a dela, ou a mesma da variedade de cima se não preencheu
        return { variedade: String(x.variedade).trim(), ha: Number(x.ha), data_plantio: x.data_plantio || e.data_plantio,
          sem_m: Number(x.sem_m) || Number(e.sem_m) || 0, sem_ha: Number(x.sem_ha) || Number(e.sem_ha) || 0 };
      }));
    }
    alvo.forEach(function (nome) {
      var row = { fazenda_id: P.faz, safra: P.safra, talhao: nome, cultura: limpar ? '' : e.cultura, variedade: limpar ? '' : e.variedade,
        data_plantio: limpar ? '' : e.data_plantio, data_emerg: limpar ? '' : e.data_emerg,
        espac_cm: limpar ? 0 : (e.sem_m ? espDe(e.cultura, e.espac_cm) : (e.espac_cm || 0)), sem_m: limpar ? 0 : e.sem_m, sem_ha: limpar ? 0 : e.sem_ha };
      row.partes = nome === P.nome ? partes : [];
      var antP = linhaPlantio(P.faz, P.safra, nome); if (antP && antP.lanc && !limpar) row.lanc = lancInteiro(antP, row, !row.partes.length, nome);
      ST.plantio = ST.plantio.filter(function (r) { return !(r.fazenda_id === P.faz && (r.safra || '') === (P.safra || '') && r.talhao === nome); });
      if (!vazioPlantio(row)) ST.plantio.push(row);
      enviar.push(row);
    });
    gravar();
    enfileirar('/api/agro/plantio', { fazenda_id: P.faz, safra: P.safra, talhoes: enviar });
    P.sel = []; toast(limpar ? 'Plantio limpo' : 'Plantio salvo' + (alvo.length > 1 ? ' em ' + alvo.length + ' talhões' : ''));
    P.ed = null; P.outros = []; pintarPlantio();
  }

  function abrirPlantio() {
    if (!ST.mod.plantio) return;
    marcaVisto('plantio');
    var dr = doRelatorio(); ESC = dr.prod;
    P.faz = dr.faz || fazPadrao(); P.safra = dr.safra || safraPadrao(); P.ed = null; P.colh = false; P.ciclos = false; P.cv = ''; P.novo = null; P.outros = []; P.sel = [];
    tP.classList.remove('oculto'); pintarPlantio(); topoRolagem(tP);
    if (!lerCat()) baixarCat('').then(function () { IDX = null; if (!tP.classList.contains('oculto')) pintarPlantio(); });
    baixar().then(function (ok) { if (ok && !tP.classList.contains('oculto') && !P.ed) pintarPlantio(); });
  }

  function cliquePlantio(a, v, alvo) {
    if (a === 'voltar') { if (P.ciclos && P.cv === 'cat' && P.catFora) { P.ciclos = false; P.cv = ''; P.catFora = false; pintarPlantio(); } else if (P.ciclos && P.cv) { P.cv = P.cv === 'novo' && P.vemDe === 'cat' ? 'cat' : ''; P.novo = null; pintarPlantio(); } else if (P.ciclos) { P.ciclos = false; pintarPlantio(); } else if (P.colh) { P.colh = false; pintarPlantio(); } else if (P.ed) { P.ed = null; P.outros = []; pintarPlantio(); } else tP.classList.add('oculto'); return; }
    if (a === 'colheita') { P.colh = true; pintarPlantio(); topoRolagem(tP); return; }
    if (a === 'ciclos') { P.ciclos = true; P.cv = ''; P.catFora = false; pintarPlantio(); topoRolagem(tP); return; }
    if (a === 'ccat') { P.cv = 'cat'; pintarPlantio(); topoRolagem(tP); return; }
    if (a === 'cultcat') { P.ciclos = true; P.cv = 'cat'; P.catFora = true; pintarPlantio(); topoRolagem(tP); if (!lerCat()) baixarCat('').then(function () { if (P.cv === 'cat') pintarPlantio(); }); return; }
    if (a === 'cnovo') { P.vemDe = P.cv; P.cv = 'novo'; P.novo = null; pintarPlantio(); topoRolagem(tP); return; }
    if (a === 'csalvarnovo') { gravarNovoMaterial(); return; }
    if (a === 'cdel') { removerMaterial(v); return; }
    if (a === 'salvarciclos') { gravarCiclos(); return; }
    if (a === 'salvarcolh') { gravarColheita(); return; }
    if (a === 'pmapa') { P.mapa = v; pintarPlantio(); return; }
    if (a === 'chper') { CHV.per = v; pintarPlantio(); return; }
    if (a === 'chnada') return;
    if (a === 'ptog') { var kp = P.sel.indexOf(v); if (kp >= 0) P.sel.splice(kp, 1); else P.sel.push(v); pintarPlantio(); return; }
    if (a === 'ptodos') { P.sel = talhoesDe(fazDe(P.faz)).map(function (t) { return t.nome; }); pintarPlantio(); return; }
    if (a === 'plimpar') { P.sel = []; pintarPlantio(); return; }
    if (a === 'plancar') { if (!P.sel.length) return; var p0 = P.sel[0], resto = P.sel.slice(1); cliquePlantio('edtal', p0); P.outros = resto; pintarPlantio(); topoRolagem(tP); return; }
    if (a === 'edtal') {
      var r = linhaPlantio(P.faz, P.safra, v);
      P.nome = v; P.outros = [];
      var pts0 = r ? partesDe(r) : [];
      P.ed = r ? { cultura: r.cultura || '', variedade: r.variedade || '', data_plantio: r.data_plantio || '', data_emerg: r.data_emerg || '', espac_cm: r.espac_cm || 0, sem_m: r.sem_m || 0, sem_ha: r.sem_ha || 0,
          haMain: pts0.length ? Number(pts0[0].ha) : 0, extras: pts0.slice(1).map(function (x) { return { variedade: x.variedade || '', ha: Number(x.ha) || 0, data_plantio: x.data_plantio || '', sem_m: Number(x.sem_m) || 0, sem_ha: Number(x.sem_ha) || 0 }; }) }
        : { cultura: '', variedade: '', data_plantio: '', data_emerg: '', espac_cm: 0, sem_m: 0, sem_ha: 0 };
      pintarPlantio(); topoRolagem(tP); return;
    }
    if (a === 'emerg') {
      if (!P.ed.data_plantio) { toast('Informe primeiro a data de plantio'); return; }
      P.ed.data_emerg = addDias(P.ed.data_plantio, Number(v)); pintarPlantio(); return;
    }
    if (a === 'pextra') {
      var e0 = P.ed, t0 = talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome === P.nome; })[0] || { ha: 0 };
      e0.extras = e0.extras || [];
      if (!e0.extras.length && !e0.haMain) e0.haMain = 0;
      e0.extras.push({ variedade: '', ha: 0, data_plantio: e0.data_plantio || '' });
      pintarPlantio(); return;
    }
    if (a === 'pextradel') { P.ed.extras.splice(Number(v), 1); if (!P.ed.extras.length) P.ed.haMain = 0; pintarPlantio(); return; }
    if (a === 'outro') { var i = P.outros.indexOf(v); if (i >= 0) P.outros.splice(i, 1); else P.outros.push(v); pintarPlantio(); return; }
    if (a === 'salvarplantio') { gravarPlantio(false); return; }
    if (a === 'limparplantio') { if (confirm('Limpar o plantio de ' + P.nome + '?')) gravarPlantio(true); }
  }
  function mudancaPlantio(sel) {
    if (sel.dataset.c === 'cemp') { P.cemp = sel.value; pintarPlantio(); topoRolagem(tP); return; }
    if (sel.dataset.c === 'faz') { P.sel = []; P.faz = sel.value; ST.ult.faz = P.faz; gravar(); pintarPlantio(); }
    else if (sel.dataset.c === 'safra') { P.safra = sel.value; ST.ult.safra = P.safra; gravar(); pintarPlantio(); }
    else if (sel.dataset.k) entradaPlantio(sel);
  }

  /* =================== RECOMENDAÇÕES =================== */
  var tR = null, R = { view: 'lista', faz: '', filtro: 'todas', id: null, W: null, cy: 0, cm: 0, sel: '' };
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  function recDe(id) { return ST.recs.filter(function (r) { return r.id === id; })[0]; }
  function dd(r) { r.dados = r.dados || {}; return r.dados; }
  function talDe(r) { return dd(r).tal || []; }
  function feitoDe(r) { return dd(r).feito || {}; }
  function proxDe(r) { return dd(r).prox || {}; }
  function prodsDe(r) { return dd(r).prods || []; }
  function venc(r, t) { var f = feitoDe(r)[t]; return f && Number(dd(r).rep) > 0 ? addDias(f, Number(dd(r).rep)) : null; }
  function stRec(r) {
    var n = talDe(r).filter(function (t) { return feitoDe(r)[t]; }).length;
    return n === 0 ? 'Pendente' : n >= talDe(r).length ? 'Aplicada' : 'Em andamento';
  }
  // atrasada: tem talhão ainda não aplicado com a data prevista já passada (igual ao vermelho do calendário)
  function atrasadaRec(r) { return diasAtraso(r) > 0; }
  // dias de atraso = desde a data prevista mais antiga dos talhões ainda não aplicados (0 = em dia)
  function diasAtraso(r) {
    var dt = datasTal(r), h = hoje(), n = 0;
    talDe(r).forEach(function (t) { if (!feitoDe(r)[t] && dt[t] && dt[t] < h) n = Math.max(n, -difDias(dt[t], h)); });
    return n;
  }
  function selo(s) { return '<span class="badge ' + (s === 'Aplicada' ? 'pub' : s === 'Pendente' ? '' : 'fila') + '">' + s + '</span>'; }
  function situ(data, aviso) {
    var n = difDias(data, hoje());
    if (n < 0) return { k: 'venc', t: 'Vencida há ' + (-n) + ' dia' + (n < -1 ? 's' : '') };
    if (n === 0) return { k: 'hoje', t: 'Vence hoje' };
    if (n <= aviso) return { k: 'perto', t: 'Vence em ' + n + ' dia' + (n > 1 ? 's' : '') };
    return { k: 'ok', t: 'Em ' + n + ' dias' };
  }
  // aplicações da sequência que já foram programadas (e ainda não aplicadas): ficam em "Próximas aplicações" como programadas
  function programadasDe(fid) {
    var out = [], vistos = {};
    ST.recs.forEach(function (r) {
      if (r.fazenda_id !== fid) return;
      var d = dd(r), px = proxDe(r), g = {};
      talDe(r).forEach(function (t) {
        var v = px[t]; if (!v) return;
        var p = typeof v === 'string' ? recDe(v) : null;
        if (!p) {   // programadas antes desta versão: acha a próxima da sequência que tem esse talhão
          p = ST.recs.filter(function (x) { return x.fazenda_id === fid && x.id !== r.id && (Number(dd(x).num) || 1) === (Number(d.num) || 1) + 1 && talDe(x).indexOf(t) >= 0; })[0] || null;
        }
        if (!p || stRec(p) === 'Aplicada') return;
        (g[p.id] = g[p.id] || { p: p, tal: [] }).tal.push(t);
      });
      Object.keys(g).forEach(function (k) { if (vistos[k]) return; vistos[k] = 1; out.push({ d: g[k].p.data_prevista || '', p: g[k].p, tal: talDe(g[k].p) }); });
    });
    return out;
  }
  function alertasDe(fid) {
    var out = [];
    ST.recs.forEach(function (r) {
      if (r.fazenda_id !== fid) return;
      var d = dd(r); if (!(Number(d.rep) > 0) || !((Number(d.num) || 1) < (Number(d.total) || 1))) return;
      var g = {};
      talDe(r).forEach(function (t) { if (feitoDe(r)[t] && !proxDe(r)[t]) { var v = venc(r, t); (g[v] = g[v] || []).push(t); } });
      Object.keys(g).forEach(function (v) { out.push({ d: v, r: r, tal: g[v], sit: situ(v, Number(d.aviso) || 0) }); });
    });
    return out.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  }

  /* ----- lista ----- */
  function pintarRecs() {
    var v = R.view;
    if (v === 'det') return pintarOrdem();
    if (v === 'wiz') return pintarWiz();
    if (v === 'copiar') return pintarCopiar();
    if (v === 'prods') return pintarCatalogo();
    if (v === 'cal') return pintarCalendario();
    if (R.faz === '*') R.faz = fazPadrao();   // "todas as fazendas" só existe no calendário
    if (v === 'estoque') return pintarEstoque();
    var f = fazDe(R.faz);
    var lista = ST.recs.filter(function (r) { return r.fazenda_id === R.faz; }).filter(function (r) {
      var s = stRec(r);
      return R.filtro === 'todas' || (R.filtro === 'pend' && s === 'Pendente') || (R.filtro === 'and' && s === 'Em andamento') || (R.filtro === 'apl' && s === 'Aplicada') ||
        (R.filtro === 'atr' && atrasadaRec(r));
    }).sort(function (a, b) { return (b.data_prevista || '') < (a.data_prevista || '') ? -1 : 1; });
    if (R.filtro === 'atr') lista.reverse();   // atrasadas: a mais antiga primeiro
    var nAtr = ST.recs.filter(function (r) { return r.fazenda_id === R.faz && atrasadaRec(r); }).length;
    var pr = programadasDe(R.faz).map(function (e) {
      var d = dd(e.p), tt = Number(d.rep) > 0 || Number(d.num) > 1 ? ordTxt(e.p.operacao, Number(d.num) || 1) : e.p.operacao;
      return { d: e.d, h: '<div class="ag-alerta" style="border-left-color:#3B78C3"><div class="ag-ai">📅</div><div class="ag-ac"><b>' + esc(tt) + '</b> <span class="badge" style="background:#E3EEFA;color:#1F4E86">✓ Programada</span>' +
        '<span>' + curta(e.d) + ' · ' + esc(e.tal.join(', ')) + ' · ' + fmt(haDe(f, e.tal, d.parte)) + ' ha</span></div>' +
        '<button class="ag-peq" data-a="abrirrec" data-v="' + esc(e.p.id) + '">Ver</button></div>' };
    });
    var al = alertasDe(R.faz).map(function (e) {
      var d = dd(e.r), ic = e.sit.k === 'ok' ? '🟢' : e.sit.k === 'perto' ? '🟡' : '🔴';
      return '<div class="ag-alerta ' + e.sit.k + '"><div class="ag-ai">' + ic + '</div><div class="ag-ac"><b>' + esc(ordTxt(e.r.operacao, (Number(d.num) || 1) + 1)) + '</b> <span class="badge">' + esc(e.sit.t) + '</span>' +
        '<span>' + curta(e.d) + ' · ' + esc(e.tal.join(', ')) + ' · ' + fmt(haDe(f, e.tal, dd(e.r).parte)) + ' ha</span></div>' +
        '<button class="ag-peq" data-a="prog" data-v="' + esc(e.r.id) + '|' + e.d + '">Programar</button></div>';
    });
    al = al.map(function (h, i) { return { d: alertasDe(R.faz)[i].d, h: h }; }).concat(pr)
      .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }).map(function (x) { return x.h; }).join('');
    var cards = lista.map(function (r) {
      var d = dd(r), ha = haDe(f, talDe(r), d.parte), pf = haDe(f, talDe(r).filter(function (t) { return feitoDe(r)[t]; }), d.parte), pc = ha ? Math.round(pf / ha * 100) : 0;
      return '<div class="lista-item ag-rec" data-a="abrirrec" data-v="' + esc(r.id) + '"><div class="ic">📋</div><div class="txt"><b>' + esc(Number(d.rep) > 0 ? ordTxt(r.operacao, Number(d.num) || 1) : r.operacao) + '</b>' +
        '<span>' + faixaDatas(r) + ' · ' + talDe(r).length + ' talhão(ões) · ' + fmt(ha) + ' ha</span>' +
        '<span>' + esc(prodsDe(r).map(function (p) { return p[0]; }).join(' + ') || 'sem produtos') + '</span>' +
        '<div class="ag-barra"><i style="width:' + pc + '%"></i></div></div>' +
        '<div class="ag-selos">' + selo(stRec(r)) + (diasAtraso(r) ? '<span class="badge atr">Atrasada ' + diasAtraso(r) + (diasAtraso(r) === 1 ? ' dia' : ' dias') + '</span>' : '') + '</div></div>';
    }).join('');
    var filtros = [['todas', 'Todas'], ['pend', 'Pendentes'], ['and', 'Em andamento'], ['apl', 'Aplicadas'], ['atr', 'Atrasadas' + (nAtr ? ' (' + nAtr + ')' : '')]].map(function (x) {
      return '<button class="ag-chip' + (R.filtro === x[0] ? ' on' : '') + (x[0] === 'atr' ? ' atr' : '') + '" data-a="filtro" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    pintar(tR, 'Recomendações', f ? f.nome : '—', '<button data-a="catalogo" title="Produtos">🧪</button>',
      abasRec('lista') + '<div class="campo"><label>Fazenda</label><select data-c="faz">' + opcoesFaz(R.faz) + '</select></div>' +
      '<button class="btn" data-a="nova">+ Nova recomendação</button>' + cartaoPush() +
      (al ? '<h2>Próximas aplicações</h2>' + al : '') +
      '<div class="ag-chips" style="margin-top:14px">' + filtros + '</div>' +
      (cards || '<div class="aviso" style="margin-top:10px">' + (R.filtro === 'atr' ? 'Nenhuma aplicação atrasada nesta fazenda.' : 'Nenhuma recomendação aqui ainda.') + '</div>'));
    if (!fazendas().length) $('.conteudo', tR).innerHTML = '<div class="aviso">Nenhuma fazenda com talhões. Importe o KML em Produtores e fazendas.</div>';
  }

  // ícone 📅 da tela inicial: calendário de todas as fazendas
  function abrirCalendarioGeral() {
    ESC = ''; R.faz = '*'; R.view = 'cal'; R.inicio = true; R.W = null; R.cy = 0;
    tR.classList.remove('oculto'); pintarRecs(); topoRolagem(tR);
    baixar().then(function (ok) { atualizarSino(); if (ok && !tR.classList.contains('oculto') && R.view === 'cal') pintarRecs(); });
  }
  // bolinha vermelha com o número de aplicações perto
  function atualizarSino() {
    var acoes = document.querySelector('#telaLista .acoes'); if (!acoes) return;
    var b = document.getElementById('btnCalAg');
    if (!b) {
      b = document.createElement('button'); b.id = 'btnCalAg'; b.className = 'ag-calbtn'; b.title = 'Calendário';
      b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg><i></i>';
      b.onclick = abrirCalendarioGeral;
      acoes.insertBefore(b, acoes.firstChild);
    }
    b.style.display = '';   // calendário para todas as contas (visitas e lembretes); aplicações só com o módulo
    var lh = lembOcorr(hoje(), hoje()).filter(function (x) { return !x.feito; }).length;
    var n = (ST.mod.recomendacoes ? pertoDe('*').length : 0) + lh, i = b.querySelector('i');
    i.textContent = n > 9 ? '9+' : String(n); i.style.display = n ? '' : 'none';
    b.title = n ? n + ' compromisso(s) perto — calendário' : 'Calendário';
  }

  function abrirRecs() {
    if (!ST.mod.recomendacoes) return;
    R.inicio = false;
    marcaVisto('recs');
    var dr = doRelatorio(); ESC = dr.prod;
    R.faz = dr.faz || fazPadrao(); R.view = 'lista'; R.filtro = 'todas'; R.W = null;
    tR.classList.remove('oculto'); pintarRecs(); topoRolagem(tR);
    baixar().then(function (ok) { if (ok && !tR.classList.contains('oculto') && R.view === 'lista') pintarRecs(); });
  }


  /* ----- calendário ----- */
  function abasRec(at) {
    return '<div class="ag-abas"><button class="' + (at === 'lista' ? 'on' : '') + '" data-a="aba" data-v="lista">📋 Lista</button><button class="' + (at === 'cal' ? 'on' : '') + '" data-a="aba" data-v="cal">📅 Calendário</button>' +
      '<button class="' + (at === 'estoque' ? 'on' : '') + '" data-a="aba" data-v="estoque">📦 Estoque</button></div>';
  }

  /* ----- estoque de produtos da fazenda -----
     Entradas (compras) são lançadas aqui. A baixa sai sozinha das recomendações: o que foi marcado como
     aplicado sai do estoque; o que está recomendado e ainda não aplicado aparece como "a aplicar". */
  function baseUnidade(u) {
    var x = String(u || '').split('/')[0].trim();
    return x === 'mL' ? ['L', 0.001] : x === 'g' ? ['kg', 0.001] : x === 't' ? ['kg', 1000] : x === 'kg' ? ['kg', 1] : ['L', 1];
  }
  function chaveProd(n) { return String(n || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function brl(v) { return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  // estoque compartilhado (compra geral do produtor): as fazendas do grupo usam um estoque só
  function grupoIds(fid) { return (ST.grupos && ST.grupos[fid]) || [fid]; }
  function saldoFaz(fid) {
    var ids = grupoIds(fid), tls = {}, m = {};
    var tlDe = function (id) { return tls[id] || (tls[id] = talhoesDe(fazDe(id))); };
    var item = function (nome, un) { var k = chaveProd(nome) + '|' + un; return m[k] || (m[k] = { nome: nome, un: un, ent: 0, val: 0, qv: 0, apl: 0, prev: 0 }); };
    (ST.estoque || []).forEach(function (e) {
      if (ids.indexOf(e.fazenda_id) < 0) return;
      var x = item(e.produto, e.unidade || 'L'); x.ent += Number(e.qtd) || 0;
      if (Number(e.qtd) > 0 && Number(e.valor) > 0) { x.val += Number(e.valor); x.qv += Number(e.qtd); }
    });
    ST.recs.forEach(function (r) {
      if (ids.indexOf(r.fazenda_id) < 0) return;
      var d = dd(r), tl = tlDe(r.fazenda_id);
      talDe(r).forEach(function (t) {
        var tt = tl.filter(function (x) { return x.nome === t; })[0]; if (!tt) return;
        var ha = haUsada(tt.ha, d.parte && d.parte[t]), hf = haFeitaDe(d, t, ha);
        prodsDe(r).forEach(function (p) {
          if (!p[0]) return;
          var b = baseUnidade(p[2]), x = item(p[0], b[0]), dose = (Number(p[1]) || 0) * b[1];
          x.apl += dose * hf; x.prev += dose * (ha - hf);
        });
      });
    });
    return Object.keys(m).map(function (k) { var x = m[k]; x.custo = x.qv ? x.val / x.qv : 0; x.saldo = x.ent - x.apl; x.sobra = x.saldo - x.prev; return x; })
      .sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
  }
  function qtdTxt(q, un) { return fmt(q, Math.abs(q) < 100 ? 1 : 0) + ' ' + un; }
  // dados do estoque para o PDF/planilha (mesma conta da tela)
  function dadosEstoque(fid) {
    var f = fazDe(fid), l = saldoFaz(fid), valor = 0, gasto = 0, gIds = grupoIds(fid);
    l.forEach(function (x) { valor += Math.max(0, x.saldo) * x.custo; gasto += x.apl * x.custo; });
    var ents = (ST.estoque || []).filter(function (e) { return gIds.indexOf(e.fazenda_id) >= 0; }).slice().sort(function (a, b) { return (b.data || '') < (a.data || '') ? -1 : 1; });
    return { fazenda: f ? f.nome : '', compartilhado: gIds.map(function (id) { var x = fazDe(id); return x ? x.nome : ''; }).filter(Boolean), itens: l, valor: valor, gasto: gasto, entradas: ents };
  }
  function pintarEstoque() {
    var f = fazDe(R.faz), l = saldoFaz(R.faz), valor = 0, gasto = 0;
    var cards = l.map(function (x) {
      valor += Math.max(0, x.saldo) * x.custo; gasto += x.apl * x.custo;
      var falta = x.sobra < -0.0001;
      return '<div class="ag-est' + (falta ? ' falta' : '') + '" data-a="prodest" data-v="' + esc(x.nome) + '|' + x.un + '">' +
        '<div class="ag-est-top"><b>' + esc(x.nome) + '</b><em' + (x.saldo < 0 ? ' class="neg"' : '') + '>' + qtdTxt(x.saldo, x.un) + '</em></div>' +
        '<div class="ag-est-l"><span>Entradas ' + qtdTxt(x.ent, x.un) + '</span><span>Aplicado ' + qtdTxt(x.apl, x.un) + '</span><span>A aplicar ' + qtdTxt(x.prev, x.un) + '</span></div>' +
        '<div class="ag-est-l"><span class="' + (falta ? 'neg' : '') + '">' + (falta ? '⚠️ Faltam ' + qtdTxt(-x.sobra, x.un) + ' para as recomendações' : 'Sobra depois das recomendações: ' + qtdTxt(x.sobra, x.un)) + '</span>' +
        '<span>' + (x.custo ? brl(x.custo) + '/' + x.un : 'sem preço') + '</span></div></div>';
    }).join('');
    var gIds = grupoIds(R.faz), comp = gIds.length > 1 ? gIds.map(function (id) { var x = fazDe(id); return x ? x.nome : ''; }).filter(Boolean) : [];
    var hist = (ST.estoque || []).filter(function (e) { return gIds.indexOf(e.fazenda_id) >= 0; }).slice().sort(function (a, b) { return (b.data || '') < (a.data || '') ? -1 : 1; }).map(function (e) {
      return '<div class="lista-item" data-a="editent" data-v="' + esc(e.id) + '"><div class="txt"><b>' + esc(e.produto) + '</b><span>' + dataBR(e.data) + (e.obs ? ' · ' + esc(e.obs) : '') + '</span></div>' +
        '<span class="badge">' + (Number(e.qtd) < 0 ? '' : '+') + qtdTxt(Number(e.qtd) || 0, e.unidade || 'L') + (Number(e.valor) ? ' · ' + (e.moeda === 'USD' ? '<span class="ag-usd">US$ ' + fmt(Number(e.valor_moeda) || 0, 2) + '</span> · ' : '') + brl(e.valor) : '') + '</span></div>';
    }).join('');
    pintar(tR, 'Estoque', f ? f.nome : '—', '',
      abasRec('estoque') + '<div class="campo"><label>Fazenda</label><select data-c="faz">' + opcoesFaz(R.faz) + '</select></div>' +
      (comp.length ? '<div class="ag-dica">Estoque compartilhado: ' + esc(comp.join(', ')) + '. A compra é geral e as recomendações de todas dão baixa nele.</div>' : '') +
      '<button class="btn" data-a="entrada">+ Entrada de produto</button>' +
      (l.length ? '<div class="ag-resumo-ha ag-res-exp"><button class="ag-exp" data-a="expest" title="Exportar em PDF ou planilha" aria-label="Exportar estoque">⤓<small>Exportar</small></button>Valor em estoque: <b>' + brl(valor) + '</b><br>Gasto em produtos aplicados: <b>' + brl(gasto) + '</b></div>' + cards
        : '<div class="aviso" style="margin-top:10px">Nenhum produto ainda. Lance as entradas (compras) desta fazenda; as recomendações aplicadas dão baixa sozinhas.</div>') +
      (hist ? '<h2>Entradas lançadas</h2>' + hist : '') +
      '<div class="ag-nota">A baixa é automática: ao marcar uma recomendação como aplicada, dose × área sai do estoque. Desmarcar devolve. O preço médio das entradas vira o custo usado no comparativo do painel.</div>');
  }
  // toque no produto do estoque: trocar o nome (em todas as entradas dele), excluir o produto (todas as
  // entradas), abrir uma entrada para corrigir ou lançar outra. Vale para o estoque da fazenda (ou do grupo).
  function modalProdEstoque(v) {
    var i0 = String(v || '').lastIndexOf('|'), nome0 = v.slice(0, i0), un = v.slice(i0 + 1) || 'L', gIds = grupoIds(R.faz);
    var ents = (ST.estoque || []).filter(function (e) { return gIds.indexOf(e.fazenda_id) >= 0 && chaveProd(e.produto) === chaveProd(nome0) && (e.unidade || 'L') === un; })
      .sort(function (a, b) { return (b.data || '') < (a.data || '') ? -1 : 1; });
    var sd = saldoFaz(R.faz).filter(function (x) { return chaveProd(x.nome) === chaveProd(nome0) && x.un === un; })[0] || { apl: 0, prev: 0, ent: 0 };
    var emRec = sd.apl > 0.0001 || sd.prev > 0.0001;
    var nomes = {}; ST.produtos.forEach(function (x) { nomes[x.nome] = 1; }); saldoFaz(R.faz).forEach(function (x) { nomes[x.nome] = 1; });
    var ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>' + esc(nome0) + '</h3>' +
      (ents.length
        ? '<div class="campo"><label>Nome do produto</label><input id="peNome" list="peLista" value="' + esc(nome0) + '" autocomplete="off">' +
          '<datalist id="peLista">' + Object.keys(nomes).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist></div>' +
          '<div class="ag-dica">O nome muda em ' + (ents.length === 1 ? 'a entrada' : 'todas as ' + ents.length + ' entradas') + ' deste produto. Para a baixa automática, use o mesmo nome da recomendação.</div>' +
          '<button class="btn" data-m="nome">Salvar o nome</button>' +
          '<div style="font-weight:700;font-size:14px;margin:16px 0 4px">Entradas deste produto</div>' + ents.map(function (e) {
            return '<div class="lista-item" data-m="ent" data-id="' + esc(e.id) + '"><div class="txt"><b>' + dataBR(e.data) + '</b><span>' + (e.obs ? esc(e.obs) : 'toque para corrigir') + '</span></div>' +
              '<span class="badge">' + (Number(e.qtd) < 0 ? '' : '+') + qtdTxt(Number(e.qtd) || 0, e.unidade || 'L') + (Number(e.valor) ? ' · ' + brl(e.valor) : '') + '</span></div>'; }).join('')
        : '<div class="ag-dica">Este produto não tem entrada lançada: ele aparece porque está em recomendações. Para ele sair da lista, corrija o nome na recomendação.</div>') +
      '<button class="btn secundario" data-m="nova">+ Nova entrada deste produto</button>' +
      (ents.length ? '<button class="btn perigo" data-m="del">Excluir produto do estoque</button>' : '') +
      '<button class="btn secundario" data-m="no">Fechar</button></div>';
    document.body.appendChild(ov);
    ov.onclick = function (ev) {
      var alvo = ev.target.closest ? ev.target.closest('[data-m]') : null, m = alvo && alvo.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m === 'nova') { ov.remove(); modalEntrada(null, v); return; }
      if (m === 'ent') { var e1 = ents.filter(function (x) { return x.id === alvo.dataset.id; })[0]; ov.remove(); if (e1) modalEntrada(e1, null); return; }
      if (m === 'nome') {
        var novo = $('#peNome', ov).value.trim().replace(/\s+/g, ' ');
        if (!novo) { toast('Informe o nome do produto'); return; }
        if (novo === nome0) { ov.remove(); return; }
        var jaTem = chaveProd(novo) !== chaveProd(nome0) && (ST.estoque || []).some(function (e) { return gIds.indexOf(e.fazenda_id) >= 0 && chaveProd(e.produto) === chaveProd(novo) && (e.unidade || 'L') === un; });
        if (jaTem && !confirm('Já existe "' + novo + '" no estoque. Juntar as entradas de "' + nome0 + '" com ele?')) return;
        ents.forEach(function (e) { e.produto = novo; enfileirar('/api/agro/estoque', { id: e.id, fazenda_id: e.fazenda_id, produto: novo, unidade: e.unidade || 'L', qtd: Number(e.qtd) || 0, valor: Number(e.valor) || 0, data: e.data || hoje(), obs: e.obs || '', moeda: e.moeda === 'USD' ? 'USD' : 'BRL', valor_moeda: e.moeda === 'USD' ? Number(e.valor_moeda) || 0 : Number(e.valor) || 0, cambio: Number(e.cambio) || 0 }); });
        gravar(); ov.remove(); pintarRecs();
        toast(emRec ? 'Nome trocado nas entradas. As recomendações continuam com "' + nome0 + '"' : 'Nome do produto atualizado');
        return;
      }
      if (m === 'del') {
        var tot = ents.reduce(function (s, e) { return s + (Number(e.qtd) || 0); }, 0);
        if (!confirm('Excluir "' + nome0 + '" do estoque?\n\n' + (ents.length === 1 ? 'A entrada lançada' : 'As ' + ents.length + ' entradas lançadas') + ' (' + qtdTxt(tot, un) + ') ' + (ents.length === 1 ? 'será apagada' : 'serão apagadas') + '.' +
          (emRec ? '\n\nEle está em recomendações: continua na lista, sem estoque.' : ''))) return;
        var ids = {}; ents.forEach(function (e) { ids[e.id] = 1; });
        ST.estoque = ST.estoque.filter(function (x) { return !ids[x.id]; });
        ents.forEach(function (e) { enfileirar('/api/agro/estoque/apagar', { id: e.id }); });
        gravar(); ov.remove(); pintarRecs(); toast('Produto excluído do estoque');
      }
    };
  }
  var DOLAR_HOJE = 0;   // dólar do dia (preenche a entrada em dólar)
  function modalEntrada(e, pre) {
    var novo = !e, p0 = pre ? pre.split('|') : [];
    var cat = p0[0] ? prodCat(p0[0]) : null;
    e = e || { id: novoId('es'), fazenda_id: R.faz, produto: p0[0] || '', unidade: p0[1] || (cat ? baseUnidade(cat.unidade)[0] : 'L'), qtd: 0, valor: 0, data: hoje(), obs: '' };
    var nomes = {}; ST.produtos.forEach(function (x) { nomes[x.nome] = 1; }); saldoFaz(R.faz).forEach(function (x) { nomes[x.nome] = 1; });
    var moeda = e.moeda === 'USD' ? 'USD' : 'BRL', vIni = moeda === 'USD' ? Number(e.valor_moeda) || 0 : Number(e.valor) || 0;
    var ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>' + (novo ? 'Entrada de produto' : 'Editar entrada') + '</h3>' +
      '<div class="campo"><label>Produto</label><input id="enProd" list="enLista" value="' + esc(e.produto) + '" placeholder="Nome igual ao da recomendação" autocomplete="off">' +
      '<datalist id="enLista">' + Object.keys(nomes).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist></div>' +
      '<div class="linha2"><div class="campo"><label>Quantidade</label><input id="enQtd" inputmode="decimal" value="' + (e.qtd ? String(e.qtd).replace('.', ',') : '') + '" placeholder="ex.: 200"></div>' +
      '<div class="campo"><label>Unidade</label><select id="enUn"><option' + (e.unidade === 'L' ? ' selected' : '') + '>L</option><option' + (e.unidade === 'kg' ? ' selected' : '') + '>kg</option></select></div></div>' +
      '<div class="campo"><label>Moeda do valor</label><div class="ag-moeda"><button type="button" data-moeda="BRL">R$ Real</button><button type="button" data-moeda="USD">US$ Dólar</button></div></div>' +
      '<div class="linha2"><div class="campo"><label id="enPuL">Preço por unidade (R$)</label><input id="enPu" inputmode="decimal" value="' + (e.qtd && vIni ? fmt(vIni / e.qtd, 2) : '') + '"></div>' +
      '<div class="campo"><label id="enValL">Valor total (R$)</label><input id="enVal" inputmode="decimal" value="' + (vIni ? fmt(vIni, 2) : '') + '"></div></div>' +
      '<div id="enCambBox"><div class="linha2"><div class="campo"><label>Dólar do dia (R$)</label><input id="enCam" inputmode="decimal" value="' + (Number(e.cambio) ? String(e.cambio).replace('.', ',') : DOLAR_HOJE ? String(DOLAR_HOJE).replace('.', ',') : '') + '" placeholder="ex.: 5,89"></div><div></div></div>' +
      '<div class="ag-conv" id="enConv"></div></div>' +
      '<div class="linha2"><div class="campo"><label>Data</label><input type="date" id="enData" value="' + esc(e.data || hoje()) + '"></div>' +
      '<div class="campo"><label>Obs. (nota, fornecedor)</label><input id="enObs" value="' + esc(e.obs || '') + '"></div></div>' +
      '<div class="ag-dica">Para corrigir o estoque (perda, contagem), lance quantidade negativa.</div>' +
      '<button class="btn" data-m="ok">Salvar</button>' + (novo ? '' : '<button class="btn perigo" data-m="del">Excluir entrada</button>') + '<button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    var q = $('#enQtd', ov), pu = $('#enPu', ov), vt = $('#enVal', ov), cam = $('#enCam', ov);
    // em dólar: mostra o valor convertido em reais pelo dólar informado (fica guardado na entrada)
    var conv = function () {
      if (moeda !== 'USD') return;
      var v = numBR(vt.value), c = numBR(cam.value);
      $('#enConv', ov).innerHTML = v && c ? '= <b>' + brl(v * c) + '</b> em reais (US$ ' + fmt(v, 2) + ' × ' + String(c).replace('.', ',') + ')' : 'Informe o valor em dólar e o dólar do dia';
    };
    var modo = function () {
      ov.querySelectorAll('[data-moeda]').forEach(function (b) { b.classList.toggle('on', b.dataset.moeda === moeda); });
      var sm = moeda === 'USD' ? 'US$' : 'R$';
      $('#enPuL', ov).textContent = 'Preço por unidade (' + sm + ')'; $('#enValL', ov).textContent = 'Valor total (' + sm + ')';
      $('#enCambBox', ov).hidden = moeda !== 'USD'; conv();
    };
    ov.querySelectorAll('[data-moeda]').forEach(function (b) { b.onclick = function () { moeda = b.dataset.moeda; modo(); }; });
    var liga = function () { var n = numBR(q.value), u = numBR(pu.value); if (n && u) vt.value = fmt(n * u, 2); conv(); };
    q.addEventListener('input', liga); pu.addEventListener('input', liga); cam.addEventListener('input', conv);
    vt.addEventListener('input', function () { var n = numBR(q.value), v = numBR(vt.value); if (n && v) pu.value = fmt(v / n, 2); conv(); });
    modo();
    if (!Number(e.cambio)) chamar('/api/agro/dolar').then(function (r) {
      if (r && r.preco) { DOLAR_HOJE = Math.round(r.preco * 10000) / 10000; if (!cam.value) { cam.value = String(DOLAR_HOJE).replace('.', ','); conv(); } }
    }).catch(function () {});
    $('#enProd', ov).addEventListener('change', function () { var c = prodCat(this.value.trim()); if (c) $('#enUn', ov).value = baseUnidade(c.unidade)[0]; });
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m === 'del') {
        if (!confirm('Excluir esta entrada do estoque?')) return;
        ST.estoque = ST.estoque.filter(function (x) { return x.id !== e.id; }); gravar(); enfileirar('/api/agro/estoque/apagar', { id: e.id }); ov.remove(); pintarRecs(); return;
      }
      if (m !== 'ok') return;
      var nome = $('#enProd', ov).value.trim(), qtd = numBR(q.value);
      if (!nome) { toast('Informe o produto'); return; }
      if (!qtd) { toast('Informe a quantidade'); return; }
      var vDig = Math.max(0, numBR(vt.value)), cDig = numBR(cam.value);
      if (moeda === 'USD' && vDig && !(cDig > 0)) { toast('Informe o dólar do dia para converter em reais'); return; }
      var mov = { id: e.id, fazenda_id: e.fazenda_id || R.faz, produto: nome, unidade: $('#enUn', ov).value, qtd: qtd, data: $('#enData', ov).value || hoje(), obs: $('#enObs', ov).value.trim(),
        moeda: moeda, valor_moeda: vDig, cambio: moeda === 'USD' ? cDig : 0, valor: moeda === 'USD' ? Math.round(vDig * cDig * 100) / 100 : vDig };
      ST.estoque = ST.estoque || [];
      var i = ST.estoque.findIndex(function (x) { return x.id === mov.id; });
      if (i >= 0) ST.estoque[i] = mov; else ST.estoque.push(mov);
      gravar(); enfileirar('/api/agro/estoque', mov); ov.remove(); pintarRecs();
      toast(novo ? 'Entrada lançada no estoque' : 'Entrada atualizada');
    };
  }
  function eventosDe(fid) {
    var ev = [];
    ST.recs.forEach(function (r) {
      if (fid !== '*' && r.fazenda_id !== fid) return;
      if (fid === '*' && !fazDe(r.fazenda_id)) return;   // fazenda apagada
      var d = dd(r), pend = talDe(r).filter(function (t) { return !feitoDe(r)[t]; });
      var dt = datasTal(r), gp = {};
      pend.forEach(function (t) { if (dt[t]) (gp[dt[t]] = gp[dt[t]] || []).push(t); });
      Object.keys(gp).forEach(function (dia) { ev.push({ d: dia, k: 'prev', r: r, tal: gp[dia], txt: r.operacao + ' prevista' }); });
      var g = {}; talDe(r).forEach(function (t) { if (feitoDe(r)[t]) (g[feitoDe(r)[t]] = g[feitoDe(r)[t]] || []).push(t); });
      Object.keys(g).forEach(function (dia) { ev.push({ d: dia, k: 'apl', r: r, tal: g[dia], txt: r.operacao + ' aplicada' }); });
      if (Number(d.rep) > 0 && (Number(d.num) || 1) < (Number(d.total) || 1)) {
        var gg = {}; talDe(r).forEach(function (t) { if (feitoDe(r)[t] && !proxDe(r)[t]) { var v = venc(r, t); (gg[v] = gg[v] || []).push(t); } });
        Object.keys(gg).forEach(function (dia) { var st = situ(dia, Number(d.aviso) || 0); ev.push({ d: dia, k: 'prox-' + st.k, r: r, tal: gg[dia], sit: st, txt: ordTxt(r.operacao, (Number(d.num) || 1) + 1) }); });
      }
    });
    // colheita prevista (plantio + ciclo) dos talhões ainda não colhidos, por material
    var gc = {};
    ST.plantio.forEach(function (p) {
      if (fid !== '*' && p.fazenda_id !== fid) return;
      if (fid === '*' && !fazDe(p.fazenda_id)) return;
      var ch = colheitaDe(p.fazenda_id, p.safra, p.talhao); if (ch && ch.sc_ha) return;
      variedadesDe(p, 0).forEach(function (vv) {
        var q = Object.assign({}, p, { variedade: vv.variedade, data_plantio: vv.data_plantio });
        var pv = previsaoDe(q); if (!pv) return;
        var k = pv.data + '|' + p.fazenda_id + '|' + (q.variedade || p.cultura);
        var x = gc[k] || (gc[k] = { d: pv.data, k: 'colh', faz: p.fazenda_id, mat: q.variedade || NOME_CULT[p.cultura] || p.cultura, tal: [], est: pv.est });
        if (x.tal.indexOf(p.talhao) < 0) x.tal.push(p.talhao); if (pv.est) x.est = true;
      });
    });
    Object.keys(gc).forEach(function (k) { gc[k].txt = 'Colheita prevista · ' + gc[k].mat; ev.push(gc[k]); });
    // visitas feitas = relatórios de visita guardados no aparelho, no dia da visita
    // visita feita que deu baixa numa programada do mesmo dia aparece numa linha só (a da programada)
    var naProg = {};
    (ST.lembretes || []).forEach(function (l) { var bx = lerBx(l); Object.keys(bx).forEach(function (oc) { if (bx[oc] && bx[oc].rel && bx[oc].d === oc) naProg[bx[oc].rel + '|' + oc] = 1; }); });
    (VISITAS || []).forEach(function (v) {
      if (fid !== '*' && v.fazenda_id !== fid) return;
      if (naProg[v.id + '|' + v.d]) return;
      ev.push({ d: v.d, k: 'rel', v: v, txt: 'Visita feita' + (v.fazenda ? ' · ' + v.fazenda : '') });
    });
    // visitas e lembretes programados (os sem fazenda aparecem em qualquer fazenda)
    // visitas frequentes: as ocorrências em volta do mês aberto no calendário
    var m1 = R.cy ? R.cy + '-' + p2(R.cm + 1) + '-01' : hoje(), jde = addDias(m1, -40), jate = addDias(m1, 75);
    if (R.sel && R.sel < jde) jde = R.sel; if (R.sel && R.sel > jate) jate = R.sel;
    lembOcorr(jde, jate).forEach(function (l) {
      if (fid !== '*' && l.fazenda_id && l.fazenda_id !== fid) return;
      ev.push({ d: l.data, k: 'lemb', l: l, txt: txtLemb(l) });
    });
    return ev;
  }
  function horaMenos2(h) { var p = String(h).split(':'), m = ((Number(p[0]) || 0) * 60 + (Number(p[1]) || 0) - 120 + 1440) % 1440; return p2(Math.floor(m / 60)) + ':' + p2(m % 60); }
  // relatórios de visita do aparelho (o calendário mostra as visitas já feitas)
  var VISITAS = null;
  function carregarVisitas() {
    if (!global.DB) return;
    DB.all('relatorios').then(function (l) {
      var novo = (l || []).filter(function (r) { return r && (r.data_inicio || r.criado_em); }).map(function (r) {
        return { id: r.id, d: r.data_inicio || String(r.criado_em).slice(0, 10), fazenda_id: r.fazenda_id || '', fazenda: r.fazenda || '', servico: r.servico || '', responsavel: r.responsavel || '', status: r.status || '',
          obs: r.observacoes || '', criado: r.criado_em || '' };
      }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
      var mudou = JSON.stringify(novo) !== JSON.stringify(VISITAS); VISITAS = novo;
      if (conciliarBaixas()) mudou = true;
      if (mudou && tR && !tR.classList.contains('oculto') && R.view === 'cal') pintarCalendario();
    }).catch(function () { /* sem banco: segue sem as visitas feitas */ });
  }
  // registros de cada visita (para o resumo no PDF): quantidade por tipo, talhões e hora do 1º registro
  var VIS_RES = {};
  function resumirVisitas() {
    if (!global.DB) return Promise.resolve();
    return DB.all('itens').then(function (l) {
      var r = {};
      (l || []).forEach(function (it) {
        var x = r[it.relatorio_id] || (r[it.relatorio_id] = { foto: 0, video: 0, audio: 0, texto: 0, tal: [], ini: '' });
        if (x[it.tipo] != null) x[it.tipo]++;
        if (it.talhao && x.tal.indexOf(it.talhao) < 0) x.tal.push(it.talhao);
        if (it.capturado_em && (!x.ini || it.capturado_em < x.ini)) x.ini = it.capturado_em;
      });
      VIS_RES = r;
    }).catch(function () { /* segue sem o resumo */ });
  }
  function horaLocal(iso) { if (!iso) return ''; var d = new Date(iso); return isNaN(d) ? '' : p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function txtLemb(l) {
    var f = l.fazenda_id ? cadFazDe(l.fazenda_id) : null;
    return l.tipo === 'visita' ? 'Visita' + (f ? ' à ' + f.nome : ' na fazenda') : (l.titulo || 'Lembrete');
  }
  function cadFazDe(id) { return (cad().fazendas || []).filter(function (f) { return f.id === id; })[0] || null; }
  // prevista com a data já passada e ainda não aplicada = atrasada (vermelho), igual ao portal
  function corEv(e) { return e.k === 'rel' ? 'visf' : e.k === 'lemb' ? (e.l.tipo === 'visita' ? 'vis' : 'lem') : e.k === 'colh' ? 'colh' : e.k === 'prev' ? (e.d < hoje() ? 'venc' : 'prev') : e.k === 'apl' ? 'apl' : (e.sit.k === 'venc' || e.sit.k === 'hoje') ? 'venc' : e.sit.k === 'perto' ? 'perto' : 'ok'; }
  /* Aplicações perto (mesma regra do aviso no celular): previstas e próximas das sequências que vencem
     dentro do aviso da recomendação (padrão 3 dias) ou que atrasaram até 7 dias. */
  function pertoDe(fid) {
    return eventosDe(fid).filter(function (e) {
      if (e.k === 'apl' || e.k === 'colh' || e.k === 'lemb' || e.k === 'rel') return false;
      var a = dd(e.r).aviso == null ? 3 : Number(dd(e.r).aviso) || 0, n = difDias(e.d, hoje());
      return n <= a && n >= -7;
    }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  }
  function quandoTxt(iso) { var n = difDias(iso, hoje()); return n < 0 ? 'atrasada ' + (-n) + (n === -1 ? ' dia' : ' dias') : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : 'em ' + n + ' dias'; }
  // ícones do calendário: pulverizador = aplicação, colheitadeira = colheita
  var ICO_PULV = '<svg class="ag-ico pulv" viewBox="0 0 64 30" aria-hidden="true"><g fill="#38B6E8"><path d="M3.5 16 l-1.6 4.2 h3.2z M9.5 16 l-1.6 4.2 h3.2z M15.5 16 l-1.6 4.2 h3.2z M21 16 l-1.6 4.2 h3.2z M43 16 l-1.6 4.2 h3.2z M48.5 16 l-1.6 4.2 h3.2z M54.5 16 l-1.6 4.2 h3.2z M60.5 16 l-1.6 4.2 h3.2z"/></g><g stroke="currentColor" stroke-linecap="round" fill="none"><path d="M1.5 11.2 H24 M40 11.2 H62.5" stroke-width="1.6"/><path d="M2 15 H24 M40 15 H62" stroke-width="1.8"/><path d="M2 15 L5 11.2 L8 15 L11 11.2 L14 15 L17 11.2 L20 15 L23 11.2 M41 11.2 L44 15 L47 11.2 L50 15 L53 11.2 L56 15 L59 11.2 L62 15" stroke-width="1"/></g><g fill="#1F2A22"><rect x="2.8" y="15" width="1.4" height="1.4"/><rect x="8.8" y="15" width="1.4" height="1.4"/><rect x="14.8" y="15" width="1.4" height="1.4"/><rect x="20.3" y="15" width="1.4" height="1.4"/><rect x="42.3" y="15" width="1.4" height="1.4"/><rect x="47.8" y="15" width="1.4" height="1.4"/><rect x="53.8" y="15" width="1.4" height="1.4"/><rect x="59.8" y="15" width="1.4" height="1.4"/></g><rect x="23.2" y="15.5" width="4.4" height="13" rx="1.6" fill="#222"/><rect x="36.4" y="15.5" width="4.4" height="13" rx="1.6" fill="#222"/><rect x="25" y="14" width="14" height="4.2" rx="1" fill="currentColor"/><path d="M24.5 6.2 Q24.5 3.4 27.3 3.4 H36.7 Q39.5 3.4 39.5 6.2 V15 H24.5 Z" fill="currentColor"/><rect x="26.6" y="6" width="10.8" height="5.6" rx="1" fill="#24312A"/><path d="M27.6 7 h3 l-1.8 3.6 h-1.2z" fill="#fff" opacity=".35"/><rect x="30.8" y="1.6" width="2.4" height="1.8" rx=".6" fill="#F5B400"/><rect x="22.4" y="7.2" width="1.6" height="2.6" rx=".5" fill="#1F2A22"/><rect x="40" y="7.2" width="1.6" height="2.6" rx=".5" fill="#1F2A22"/></svg>';
  var ICO_VIS = '<svg class="ag-ico vis" viewBox="0 0 40 26" aria-hidden="true"><path d="M3 15 V11.5 Q3 10 4.5 10 H17 L21 4.5 Q21.8 3.5 23 3.5 H30 Q31.5 3.5 32.2 4.8 L35.5 10 Q37.5 10.4 37.5 12.5 V17.5 Q37.5 19 36 19 H4.5 Q3 19 3 17.5 Z" fill="currentColor"/><path d="M22.4 5.6 H29.6 L32.4 10 H19.6 Z" fill="#E8F1FB"/><rect x="5" y="11.6" width="12" height="1.6" rx=".8" fill="#fff" opacity=".55"/><circle cx="10.5" cy="19.5" r="4.6" fill="#222"/><circle cx="10.5" cy="19.5" r="2" fill="#CFCFCF"/><circle cx="29.5" cy="19.5" r="4.6" fill="#222"/><circle cx="29.5" cy="19.5" r="2" fill="#CFCFCF"/><rect x="34.6" y="12.2" width="2.6" height="2" rx=".6" fill="#FFD54A"/></svg>';   // visita na fazenda (caminhonete)
  var ICO_LEM = '<svg class="ag-ico lem" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4.2L4.3 16.4A1 1 0 0 0 5.2 18h13.6a1 1 0 0 0 .9-1.6L18 13.2V9a6 6 0 0 0-6-6z" fill="currentColor"/><path d="M9.5 19.5a2.5 2.5 0 0 0 5 0z" fill="currentColor"/></svg>';   // lembrete (sino)
  var ICO_COLH = '<svg class="ag-ico colh" viewBox="0 0 72 40" aria-hidden="true"><g stroke="#B8962E" stroke-width="1.2" stroke-linecap="round"><path d="M60.5 38.5 v-1.8 M63.5 38.5 v-1.5 M66.5 38.5 v-1.9 M69.5 38.5 v-1.4"/></g><path d="M44 11.2 L66 9.6 L66 12.2 L44 13.6 Z" fill="#1E8E3E"/><path d="M65.3 9.2 h3.2 l1.6 5.4 h-2.4 Z" fill="#222"/><path d="M33 15 L30.5 8.5 H50 L47.5 15 Z" fill="#167030"/><path d="M30 14.5 H57 Q60.5 14.5 61 18 L61.5 28.5 H30 Z" fill="#1E8E3E"/><path d="M33 23.5 Q45 20.6 61 20 L61.1 21.6 Q45 22.2 33 24.9 Z" fill="#F2C400"/><rect x="42" y="27.5" width="12" height="4.5" rx="1" fill="#167030"/><path d="M19.5 9 H31 V10.8 H19.5 Z" fill="#1E8E3E"/><rect x="24.3" y="6.6" width="1.8" height="2.4" rx=".6" fill="#F5A623"/><path d="M21 10.8 H30 V21 H22.6 Z" fill="#A9D3DC" stroke="#1F2A22" stroke-width=".9" stroke-linejoin="round"/><path d="M26.3 10.8 V21" stroke="#1F2A22" stroke-width=".8"/><rect x="20.5" y="21" width="10" height="3" fill="#1E8E3E"/><path d="M30 21 L30 28.5 L18 33.5 L16 29 Z" fill="#17803A"/><g stroke="#4F7F22" stroke-width="1.3" stroke-linecap="round" fill="none"><path d="M3 38.5 V24 M3 33 L0.8 30.5 M3 29 L5.4 26.6 M3 26 L1.2 23.8"/><path d="M8.2 38.5 V22.5 M8.2 31.5 L10.6 29.2 M8.2 27.5 L6 25.2 M8.2 25 L10.2 22.8"/></g><g fill="#7DAF3A"><ellipse cx="0.9" cy="30" rx="1.6" ry="1"/><ellipse cx="5.7" cy="26.2" rx="1.6" ry="1"/><ellipse cx="1.1" cy="23.3" rx="1.5" ry="1"/><ellipse cx="10.8" cy="28.8" rx="1.6" ry="1"/><ellipse cx="5.8" cy="24.8" rx="1.5" ry="1"/><ellipse cx="10.4" cy="22.3" rx="1.5" ry="1"/></g><g fill="#C9A227"><ellipse cx="3" cy="23.3" rx="1" ry="1.5"/><ellipse cx="4.1" cy="30.6" rx=".7" ry="1.2"/><ellipse cx="1.9" cy="27.4" rx=".7" ry="1.2"/><ellipse cx="8.2" cy="21.7" rx="1" ry="1.5"/><ellipse cx="9.3" cy="26.6" rx=".7" ry="1.2"/><ellipse cx="7.1" cy="29.8" rx=".7" ry="1.2"/></g><path d="M6.5 35 L9.5 30.5 H22 L24 33.5 L22 37 H8.5 Z" fill="#1E8E3E"/><path d="M8 35.5 L10.6 32.3 H19 L18.2 33.3 H11.4 L9.4 35.5 Z" fill="#F2C400"/><g stroke="#222" stroke-linecap="round"><circle cx="14.5" cy="26" r="5.8" fill="none" stroke-width="1.5"/><path d="M14.5 20.2 V31.8 M9.5 23.1 L19.5 28.9 M9.5 28.9 L19.5 23.1" stroke-width="1"/><path d="M14.5 20.2 l-1.6 -0.6 M19.5 23.1 l0.2 -1.7 M19.5 28.9 l1.4 1 M14.5 31.8 l1.6 .6 M9.5 28.9 l-.2 1.7 M9.5 23.1 l-1.4 -1" stroke-width=".9"/></g><circle cx="14.5" cy="26" r="1.4" fill="#1E8E3E"/><path d="M28.6 24 V35 M30.4 24 V35 M28.6 27 H30.4 M28.6 30 H30.4 M28.6 33 H30.4" stroke="#2DB24F" stroke-width=".6"/><circle cx="37" cy="30.5" r="8.3" fill="#222"/><circle cx="37" cy="30.5" r="4.3" fill="#F2C400"/><circle cx="37" cy="30.5" r="1.2" fill="#B89200"/><circle cx="56" cy="32.6" r="6.2" fill="#222"/><circle cx="56" cy="32.6" r="3.2" fill="#F2C400"/><circle cx="56" cy="32.6" r="0.9" fill="#B89200"/></svg>';
  var PESO = { venc: 5, hoje: 5, perto: 4, prev: 3, ok: 2, apl: 1 };
  function icoDia(es) {
    var ap = es.filter(function (e) { return e.k !== 'colh' && e.k !== 'lemb' && e.k !== 'rel'; }), co = es.filter(function (e) { return e.k === 'colh'; }), h = '';
    var lv = es.filter(function (e) { return e.k === 'lemb' && e.l.tipo === 'visita'; }), ll = es.filter(function (e) { return e.k === 'lemb' && e.l.tipo !== 'visita'; }), vf = es.filter(function (e) { return e.k === 'rel'; });
    if (ap.length) { var c = ap.map(corEv).sort(function (a, b) { return (PESO[b] || 0) - (PESO[a] || 0); })[0]; h += '<span class="c-' + c + '">' + ICO_PULV + '</span>'; }
    if (co.length) h += '<span class="c-colh">' + ICO_COLH + '</span>';
    if (lv.length) {
      var lvPend = lv.filter(function (e) { return !e.l.feito; }), lvVis = lv.filter(function (e) { return e.l.feito && bxDe(e.l); });
      if (lvPend.some(function (e) { return atrasoDe(e.l) > 0; })) h += '<span class="c-venc">' + ICO_VIS + '</span>';
      else if (!lvPend.length && lvVis.length) h += '<span class="c-visf">' + ICO_VIS + '</span>';
      else h += '<span class="c-vis' + (!lvPend.length ? ' feito' : '') + '">' + ICO_VIS + '</span>';
    }
    if (ll.length) h += '<span class="c-lem' + (ll.every(function (e) { return e.l.feito; }) ? ' feito' : '') + '">' + ICO_LEM + '</span>';
    if (vf.length) h += '<span class="c-visf">' + ICO_VIS + '</span>';
    return h;
  }
  function linhaEvento(e, todas) {
    if (e.k === 'rel') {
      var vv = e.v, st = vv.status === 'publicado' ? 'enviado' : vv.status === 'rascunho' ? 'em aberto' : vv.status === 'fila' ? 'aguardando envio' : '';
      return '<div class="ag-alerta c-visf" data-a="abrirvis" data-v="' + esc(vv.id) + '"><div class="ag-ai c-visf">' + ICO_VIS + '</div>' +
        '<div class="ag-ac"><b>' + esc(e.txt) + '</b>' + (st ? ' <span class="badge">' + st + '</span>' : '') +
        '<span>' + [vv.servico ? esc(vv.servico) : 'relatório de visita', vv.responsavel ? '👤 ' + esc(vv.responsavel) : ''].filter(Boolean).join(' · ') + '</span></div>' +
        '<button class="ag-peq" data-a="abrirvis" data-v="' + esc(vv.id) + '">Abrir</button></div>';
    }
    if (e.k === 'lemb') {
      var l = e.l, vis = l.tipo === 'visita', fl = l.fazenda_id ? cadFazDe(l.fazenda_id) : null;
      var lv = esc(l.id) + '|' + l.data, nr = Number(l.repetir) || 0, bxl = l.feito ? bxDe(l) : null, atr = !l.feito ? atrasoDe(l) : 0;
      if (bxl) {   // feita pela visita registrada na fazenda: uma linha só, com o relatório
        var vr = (VISITAS || []).filter(function (x) { return x.id === bxl.rel; })[0];
        return '<div class="ag-alerta c-visf" data-a="editlemb" data-v="' + lv + '"><div class="ag-ai c-visf">' + ICO_VIS + '</div>' +
          '<div class="ag-ac"><b>' + esc(e.txt) + '</b> <span class="badge">feita</span>' +
          '<span>' + (l.hora ? 'programada ' + esc(l.hora) + ' · ' : '') + (bxl.d && bxl.d !== l.data ? 'feita em ' + curta(bxl.d) : 'visita registrada') + (bxl.por ? ' por ' + esc(bxl.por) : '') +
            (vis && l.titulo ? ' · ' + esc(l.titulo) : '') + (vr && vr.servico ? '<br>' + esc(vr.servico) : '') + (l.responsavel ? (vr && vr.servico ? ' · ' : '<br>') + '👤 ' + esc(l.responsavel) : '') + '</span></div>' +
          (vr ? '<button class="ag-peq" data-a="abrirvis" data-v="' + esc(vr.id) + '">Abrir</button>' : '') + '</div>';
      }
      return '<div class="ag-alerta c-' + (atr ? 'venc' : vis ? 'vis' : 'lem') + (l.feito ? ' feito' : '') + '" data-a="editlemb" data-v="' + lv + '"><div class="ag-ai c-' + (atr ? 'venc' : vis ? 'vis' : 'lem') + '">' + (vis ? ICO_VIS : ICO_LEM) + '</div>' +
        '<div class="ag-ac"><b>' + esc(e.txt) + '</b>' + (l.feito ? ' <span class="badge">feito</span>' : '') + (atr ? ' <span class="badge">atrasada ' + atr + (atr === 1 ? ' dia' : ' dias') + '</span>' : '') +
        '<span>' + (l.hora ? '🕘 ' + esc(l.hora) + ' · ' : '') + (vis && l.titulo ? esc(l.titulo) : (!vis && fl ? esc(fl.nome) : (vis ? 'visita programada' : 'lembrete'))) + (l.obs ? ' · ' + esc(l.obs) : '') +
          (l.responsavel ? '<br>👤 ' + esc(l.responsavel) : '') + (nr ? '<br>🔁 a cada ' + nr + (nr === 1 ? ' dia' : ' dias') + (l.ate ? ' até ' + curta(l.ate) : '') : '') +
          (l.hora && !l.feito ? '<br>🔔 avisa de manhã e às ' + esc(horaMenos2(l.hora)) : '') + '</span></div>' +
        (!l.feito ? '<button class="ag-peq" data-a="feitolemb" data-v="' + lv + '">✓ Feito</button>' : '') + '</div>';
    }
    if (e.k === 'colh') {
      var fc = fazDe(e.faz), hac = haDe(fc, e.tal);
      return '<div class="ag-alerta c-colh"><div class="ag-ai c-colh">' + ICO_COLH + '</div><div class="ag-ac"><b>' + esc(e.txt) + '</b>' + (e.est ? ' <span class="badge">estimado</span>' : '') +
        '<span>' + (todas && fc ? '<b>' + esc(fc.nome) + '</b> · ' : '') + esc(e.tal.join(', ')) + ' · ' + fmt(hac) + ' ha · janela ' + curta(addDias(e.d, -5)) + ' a ' + curta(addDias(e.d, 5)) + '</span></div></div>';
    }
    var fe = fazDe(e.r.fazenda_id);
    return '<div class="ag-alerta c-' + corEv(e) + '" data-a="abrirrec" data-v="' + esc(e.r.id) + '"><div class="ag-ac"><b>' + esc(e.txt) + '</b>' + (e.sit ? ' <span class="badge">' + esc(e.sit.t) + '</span>' : '') +
      '<span>' + (todas && fe ? '<b>' + esc(fe.nome) + '</b> · ' : '') + esc(e.tal.join(', ')) + ' · ' + fmt(haDe(fe, e.tal, dd(e.r).parte)) + ' ha</span></div>' +
      (e.k.indexOf('prox-') === 0 ? '<button class="ag-peq" data-a="prog" data-v="' + esc(e.r.id) + '|' + e.d + '">Programar</button>' : '') + '</div>';
  }
  function pintarCalendario() {
    carregarVisitas();
    var todas = R.faz === '*', f = todas ? null : fazDe(R.faz), ev = eventosDe(R.faz), h = R.inicio ? '' : abasRec('cal');
    if (!R.cy) { var t0 = new Date(); R.cy = t0.getFullYear(); R.cm = t0.getMonth(); R.sel = hoje(); }
    var ini = new Date(Date.UTC(R.cy, R.cm, 1)).getUTCDay(), nd = new Date(Date.UTC(R.cy, R.cm + 1, 0)).getUTCDate(), g = '';
    ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].forEach(function (x) { g += '<div class="ag-dow">' + x + '</div>'; });
    for (var i = 0; i < ini; i++) g += '<div></div>';
    for (var d = 1; d <= nd; d++) {
      var iso = R.cy + '-' + p2(R.cm + 1) + '-' + p2(d), es = ev.filter(function (e) { return e.d === iso; });
      g += '<button class="ag-dia' + (iso === hoje() ? ' hoje' : '') + (iso === R.sel ? ' sel' : '') + '" data-a="calsel" data-v="' + iso + '"><span>' + d + '</span><i>' +
        icoDia(es) + '</i></button>';
    }
    h += '<div class="campo"><label>Fazenda</label><select data-c="faz"><option value="*"' + (todas ? ' selected' : '') + '>Todas as fazendas</option>' +
      (cad().fazendas || []).slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }).map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === R.faz ? ' selected' : '') + '>' + esc(x.nome) + '</option>'; }).join('') + '</select></div>' +
      '<div class="ag-calhead"><button data-a="calmes" data-v="-1">‹</button><b>' + MESES[R.cm].charAt(0).toUpperCase() + MESES[R.cm].slice(1) + ' de ' + R.cy + '</b><button data-a="calmes" data-v="1">›</button></div>' +
      '<div class="ag-grade">' + g + '</div>' +
      '<div class="ag-leg">' + (ST.mod.recomendacoes ? '<span class="c-prev">' + ICO_PULV + 'prevista</span><span class="c-apl">' + ICO_PULV + 'aplicada</span><span class="c-perto">' + ICO_PULV + 'próxima (perto)</span>' +
      '<span class="c-venc">' + ICO_PULV + 'vencida</span><span class="c-ok">' + ICO_PULV + 'próxima</span>' : '') + (ST.mod.plantio ? '<span class="c-colh">' + ICO_COLH + 'colheita prevista</span>' : '') +
      '<span class="c-vis">' + ICO_VIS + 'visita programada</span><span class="c-visf">' + ICO_VIS + 'visita feita</span><span class="c-lem">' + ICO_LEM + 'lembrete</span></div>';
    var ds = ev.filter(function (e) { return e.d === R.sel; });
    h += '<h2>' + dataBR(R.sel) + (R.sel === hoje() ? ' (hoje)' : '') + '</h2>' + (ds.length ? ds.map(function (e) { return linhaEvento(e, todas); }).join('') : '<div class="ag-dica">Nada neste dia.</div>');
    var jaS = {}, pl = lembOcorr(hoje(), addDias(hoje(), 400)).filter(function (l) { return !l.feito && (todas || !l.fazenda_id || l.fazenda_id === R.faz); })
      .sort(function (a, b) { return (a.data + (a.hora || '')) < (b.data + (b.hora || '')) ? -1 : 1; })
      .filter(function (l) { if (jaS[l.id]) return false; jaS[l.id] = 1; return true; }).slice(0, 6);   // visita frequente: só a próxima de cada uma
    var atrs = lembOcorr(addDias(hoje(), -400), addDias(hoje(), -1)).filter(function (l) { return atrasoDe(l) > 0 && (todas || l.fazenda_id === R.faz); })
      .sort(function (a, b) { return a.data < b.data ? -1 : 1; });
    if (atrs.length) h += '<h2>Visitas atrasadas</h2>' + atrs.map(function (l) {
      return '<div class="ag-quando">' + dataBR(l.data).slice(0, 5) + ' · atrasada</div>' + linhaEvento({ d: l.data, k: 'lemb', l: l, txt: txtLemb(l) }, todas);
    }).join('');
    if (pl.length) h += '<h2>Próximas visitas e lembretes</h2>' + pl.map(function (l) {
      return '<div class="ag-quando">' + dataBR(l.data).slice(0, 5) + ' · ' + quandoTxt(l.data).replace('atrasada', 'há') + '</div>' + linhaEvento({ d: l.data, k: 'lemb', l: l, txt: txtLemb(l) }, todas);
    }).join('');
    var pt = pertoDe(R.faz);
    if (pt.length) h += '<h2>Próximas aplicações</h2>' + pt.map(function (e) {
      return '<div class="ag-quando">' + dataBR(e.d).slice(0, 5) + ' · ' + quandoTxt(e.d) + '</div>' + linhaEvento(e, todas);
    }).join('');
    pintar(tR, 'Calendário', '',
      '<button class="ag-mais" data-a="novolemb" aria-label="Programar ou exportar" title="Programar ou exportar">＋</button>', h);
  }

  /* ----- visitas e lembretes programados ----- */
  // listas de dias guardadas como JSON (feitos/pular das visitas frequentes)
  function lstDias(v) {
    var a = v;
    if (typeof a === 'string') { try { a = JSON.parse(a || '[]'); } catch (e) { a = []; } }
    return Array.isArray(a) ? a.filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }) : [];
  }
  // dias de a até b (b − a). Nome próprio: difDias (lá em cima) é a − b e é usado no app todo
  function diasEntre(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  // dias de uma série (a cada n dias desde ini, até fim), só os que caem entre de e ate
  function diasSerie(ini, n, fim, de, ate, max) {
    var out = [], d = ini;
    if (!ini || !(n > 0)) return out;
    if (fim && fim < ate) ate = fim;
    if (d < de) d = addDias(ini, Math.ceil(diasEntre(ini, de) / n) * n);
    for (var k = 0; d <= ate && k < (max || 800); k++, d = addDias(d, n)) out.push(d);
    return out;
  }
  // todas as ocorrências entre de e ate: lembrete de um dia como está; visita frequente vira um item por dia (mesmo id, data do dia)
  function lembOcorr(de, ate) {
    var out = [];
    (ST.lembretes || []).forEach(function (l) {
      var n = Number(l.repetir) || 0;
      if (!n) { if (l.data >= de && l.data <= ate) out.push(l); return; }
      var pu = lstDias(l.pular), fe = lstDias(l.feitos);
      diasSerie(l.data, n, l.ate || '', de, ate).forEach(function (d) {
        if (pu.indexOf(d) < 0) out.push(Object.assign({}, l, { data: d, feito: fe.indexOf(d) >= 0 ? 1 : 0 }));
      });
    });
    return out;
  }
  /* ----- baixa da visita programada pela visita feita na fazenda -----
     O 1º registro (foto, áudio, vídeo ou texto) na conversa de uma fazenda, num dia, dá baixa nas visitas
     programadas DESTA conta para aquela fazenda: a do dia e as atrasadas (sem limite de dias; numa visita
     frequente, a do dia ou a última que passou). Visita programada para depois não muda. Desmarcada à mão
     ("não feita") não volta a dar baixa sozinha naquele mesmo dia. Visita de colega da equipe só dá baixa
     se ele escolher, ao começar a visita, que ela é a programada (programadasEquipe / baixa-equipe). */
  function lerBx(l) { var o = l && l.baixas; if (typeof o === 'string') { try { o = JSON.parse(o || '{}'); } catch (e) { o = {}; } } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  // baixa pela visita (com relatório) da ocorrência l.data, ou null
  function bxDe(l) { var x = lerBx(l)[l.data]; return x && x.rel ? x : null; }
  function ocorrPend(l, ate) {
    var n = Number(l.repetir) || 0;
    if (!n) return !Number(l.feito) && l.data <= ate ? l.data : '';
    if (!l.data || l.data > ate) return '';
    var fim = l.ate && l.ate < ate ? l.ate : ate, k = Math.floor(diasEntre(l.data, fim) / n);
    if (k < 0) return '';
    var d = addDias(l.data, k * n);
    return lstDias(l.feitos).indexOf(d) < 0 && lstDias(l.pular).indexOf(d) < 0 ? d : '';
  }
  // visita atrasada: a de um dia que passou sem baixa; na série, só a última que passou (a seguinte ainda não chegou)
  function atrasoDe(l) {
    if (l.tipo !== 'visita' || l.feito || !(l.data < hoje())) return 0;
    var n = Number(l.repetir) || 0;
    if (n && addDias(l.data, n) < hoje() && (!l.ate || addDias(l.data, n) <= l.ate)) return 0;
    return diasEntre(l.data, hoje());
  }
  var BAIXA_FEITA = {};   // visita (relatório) + dia já conferidos nesta abertura do app
  function baixaVisita(rel) {
    if (!rel || !rel.fazenda_id) return;
    var d = hoje(), k = rel.id + '|' + d;
    if (BAIXA_FEITA[k]) return;
    BAIXA_FEITA[k] = 1;
    var nomes = [];
    (ST.lembretes || []).slice().forEach(function (l) {
      if (l.tipo !== 'visita' || l.fazenda_id !== rel.fazenda_id) return;
      var oc = ocorrPend(l, d), bx = lerBx(l);
      if (!oc || (bx[oc] && bx[oc].nao === d)) return;
      bx[oc] = { rel: rel.id, d: d, por: '' };
      var nl = Object.assign({}, l, { baixas: bx });
      if (Number(l.repetir) > 0) nl.feitos = lstDias(l.feitos).concat([oc]); else nl.feito = 1;
      salvarLemb(nl);
      nomes.push(oc === d ? 'de hoje' : 'de ' + curta(oc));
    });
    // visita programada de um colega escolhida ao começar a visita
    if (rel.lemb_equipe && !BAIXA_FEITA['eq|' + rel.id]) {
      BAIXA_FEITA['eq|' + rel.id] = 1;
      var p = String(rel.lemb_equipe).split('|');
      if (p[0] && p[1]) {
        enfileirar('/api/agro/lembrete/baixa-equipe', { id: p[0], dia: p[1], rel: rel.id, d: d });
        ST.lembEquipe = (ST.lembEquipe || []).filter(function (x) { return !(x.id === p[0] && x.dia === p[1]); }); gravar();
      }
    }
    if (nomes.length) toast('✓ Visita programada ' + nomes.join(', ') + ' à ' + (rel.fazenda || 'fazenda') + ' marcada como feita', 4500);
  }
  // relatório salvo neste aparelho (visita na fazenda) que ainda não deu baixa: a do dia da visita ou a atrasada.
  // Cobre o relatório começado antes da visita programada ser criada, só com texto, ou numa versão antiga do app.
  function conciliarBaixas() {
    var hj = hoje(), ini = addDias(hj, -30), n = 0;
    (VISITAS || []).forEach(function (v) {
      if (!v.fazenda_id || !v.d || v.d > hj || v.d < ini) return;
      (ST.lembretes || []).slice().forEach(function (l) {
        if (l.tipo !== 'visita' || l.fazenda_id !== v.fazenda_id) return;
        var oc = ocorrPend(l, v.d), bx = lerBx(l);
        if (!oc || bx[oc]) return;   // já tem baixa, ou foi desmarcada à mão
        bx[oc] = { rel: v.id, d: v.d, por: '' };
        var nl = Object.assign({}, l, { baixas: bx });
        if (Number(l.repetir) > 0) nl.feitos = lstDias(l.feitos).concat([oc]); else nl.feito = 1;
        salvarLemb(nl); n++;
      });
    });
    return n > 0;
  }
  // visitas programadas dos colegas para esta fazenda (hoje ou atrasadas), para quem começa a visita escolher
  function programadasEquipe(fid) {
    return (ST.lembEquipe || []).filter(function (x) { return x.fazenda_id === fid && x.dia <= hoje(); })
      .map(function (x) { return { v: x.id + '|' + x.dia, txt: 'Visita de ' + (x.dono || 'colega') + ' · ' + curta(x.dia) + (x.hora ? ' ' + x.hora : '') + (x.titulo ? ' · ' + x.titulo : '') + (x.dia < hoje() ? ' (atrasada ' + diasEntre(x.dia, hoje()) + 'd)' : '') }; });
  }

  function salvarLemb(l) {
    ST.lembretes = ST.lembretes || [];
    l = Object.assign({}, l, { baixas: lerBx(l) });
    if (Number(l.repetir) > 0) l = Object.assign({}, l, { feito: 0, feitos: lstDias(l.feitos), pular: lstDias(l.pular), ate: l.ate || '' });
    else l = Object.assign({}, l, { repetir: 0, ate: '', feitos: [], pular: [] });
    var i = ST.lembretes.findIndex(function (x) { return x.id === l.id; });
    if (i >= 0) ST.lembretes[i] = l; else ST.lembretes.push(l);
    gravar(); enfileirar('/api/agro/lembrete', l); atualizarSino();
  }
  function apagarLemb(l) {
    ST.lembretes = (ST.lembretes || []).filter(function (x) { return x.id !== l.id; }); gravar(); enfileirar('/api/agro/lembrete/apagar', { id: l.id });
    atualizarSino();
  }
  // dOc = o dia da ocorrência tocada (visita frequente)
  function modalLembrete(l, dOc) {
    var novo = !l;
    var resps = (cad().responsaveis || []).map(function (x) { return x.nome; });
    l = l || { id: novoId('lb'), tipo: 'visita', fazenda_id: R.faz !== '*' ? R.faz : '', titulo: '', data: R.sel || hoje(), hora: '', obs: '', feito: 0, responsavel: resps.length === 1 ? resps[0] : (ST.ultResp || '') };
    if (l.responsavel && resps.indexOf(l.responsavel) < 0) resps.push(l.responsavel);
    var nRep = Number(l.repetir) || 0, serie = nRep > 0, feitosL = lstDias(l.feitos);
    if (!serie || !dOc) dOc = '';
    var ocFeita = !!dOc && feitosL.indexOf(dOc) >= 0;
    var fzs = (cad().fazendas || []).slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
    var ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>' + (novo ? 'Programar' : 'Editar') + '</h3>' +
      (dOc ? '<div class="ag-dica">🔁 Visita frequente — você tocou na de <b>' + dataBR(dOc) + '</b>' + (ocFeita ? ' (feita)' : '') + '. O que mudar aqui vale para todas.</div>' : '') +
      '<div class="ag-tipolemb"><button data-t="visita" class="' + (l.tipo === 'visita' ? 'on' : '') + '">' + ICO_VIS + 'Visita na fazenda</button>' +
      '<button data-t="lembrete" class="' + (l.tipo !== 'visita' ? 'on' : '') + '">' + ICO_LEM + 'Lembrete</button></div>' +
      '<div class="campo"><label id="lbFazLab">Fazenda</label><select id="lbFaz"><option value="">' + (l.tipo === 'visita' ? '— escolha a fazenda —' : '— nenhuma —') + '</option>' +
        fzs.map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === l.fazenda_id ? ' selected' : '') + '>' + esc(f.nome) + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label id="lbTitLab">' + (l.tipo === 'visita' ? 'Assunto da visita (opcional)' : 'O que lembrar') + '</label><input id="lbTit" maxlength="120" value="' + esc(l.titulo || '') + '" placeholder="' + (l.tipo === 'visita' ? 'Ex.: avaliar emergência do TH-05' : 'Ex.: ligar para o gerente') + '"></div>' +
      '<div class="campo"><label>Responsável</label><select id="lbResp"><option value="">' + (resps.length ? '— escolha —' : '— cadastre em Produtores e fazendas —') + '</option>' +
        resps.map(function (n) { return '<option' + (n === l.responsavel ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
      '<div class="linha2"><div class="campo"><label id="lbDataLab">' + (serie ? 'Primeira visita' : 'Dia') + '</label><input type="date" id="lbData" value="' + esc(l.data) + '"></div>' +
      '<div class="campo"><label>Hora (opcional)</label><input type="time" id="lbHora" value="' + esc(l.hora || '') + '"></div></div>' +
      '<div class="ag-freq"><div class="ag-freq-t">🔁 Visitas frequentes</div>' +
        '<div class="ag-seg"><button data-r="0" class="' + (serie ? '' : 'on') + '">Só uma vez</button><button data-r="1" class="' + (serie ? 'on' : '') + '">Repetir</button></div>' +
        '<div id="lbRepBox"' + (serie ? '' : ' style="display:none"') + '>' +
          '<div class="ag-freq-n">A cada <input type="number" id="lbN" min="1" max="365" inputmode="numeric" value="' + (nRep || 15) + '"> dias</div>' +
          '<div class="ag-chips">' + [7, 15, 21, 30].map(function (n) { return '<button class="ag-chip" data-n="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
          '<div class="campo"><label>Até (opcional)</label><input type="date" id="lbAte" value="' + esc(l.ate || '') + '"></div>' +
          '<div class="ag-freq-prox" id="lbProx"></div>' +
        '</div></div>' +
      '<div class="campo"><label>Observação (opcional)</label><input id="lbObs" maxlength="500" value="' + esc(l.obs || '') + '"></div>' +
      '<div class="ag-dica" id="lbDica"></div>' +
      '<button class="btn" data-m="ok">Salvar</button>' +
      (dOc ? (ocFeita ? '<button class="btn secundario" data-m="desfeito">Marcar ' + curta(dOc) + ' como não feita</button>' : '<button class="btn secundario" data-m="feitooc">✓ Marcar ' + curta(dOc) + ' como feita</button>') : '') +
      (novo ? '' : (!serie && l.feito ? '<button class="btn secundario" data-m="desfeito">Marcar como não feito</button>' : '') + '<button class="btn perigo" data-m="del">Excluir</button>') +
      '<button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    var tipo = l.tipo, repOn = serie;
    function nVal() { var n = Math.round(Number($('#lbN', ov).value) || 0); return n >= 1 && n <= 365 ? n : 0; }
    function pintarRep() {
      $('#lbRepBox', ov).style.display = repOn ? '' : 'none';
      ov.querySelectorAll('[data-r]').forEach(function (x) { x.classList.toggle('on', (x.dataset.r === '1') === repOn); });
      $('#lbDataLab', ov).textContent = repOn ? (tipo === 'visita' ? 'Primeira visita' : 'Primeiro dia') : 'Dia';
      var n = nVal(), d0 = $('#lbData', ov).value, ate = $('#lbAte', ov).value;
      ov.querySelectorAll('[data-n]').forEach(function (x) { x.classList.toggle('on', Number(x.dataset.n) === n); });
      var px = n && d0 ? diasSerie(d0, n, ate, d0 < hoje() ? hoje() : d0, addDias(hoje(), 3660), 5) : [];
      $('#lbProx', ov).innerHTML = !n ? 'Escolha de 1 a 365 dias' : !d0 ? 'Escolha o dia da primeira visita' : !px.length ? 'Nenhuma visita daqui para frente' :
        'Próximas: <b>' + px.slice(0, 4).map(curta).join(' · ') + '</b>' + (px.length > 4 ? ' …' : '');
      $('#lbDica', ov).innerHTML = repOn ? '🔔 O aviso chega no celular de manhã cedo em <b>cada dia de ' + (tipo === 'visita' ? 'visita' : 'lembrete') + '</b> (e 2 horas antes, com hora marcada).'
        : '🔔 O aviso chega no celular de manhã cedo, no dia (junto com o das aplicações). Com hora marcada, chega outro <b>2 horas antes</b>.';
    }
    pintarRep();
    ['#lbN', '#lbData', '#lbAte'].forEach(function (q) { $(q, ov).addEventListener('input', pintarRep); $(q, ov).addEventListener('change', pintarRep); });
    ov.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { repOn = b.dataset.r === '1'; pintarRep(); }; });
    ov.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { $('#lbN', ov).value = b.dataset.n; pintarRep(); }; });
    ov.querySelectorAll('[data-t]').forEach(function (b) {
      b.onclick = function () {
        tipo = b.dataset.t;
        ov.querySelectorAll('[data-t]').forEach(function (x) { x.classList.toggle('on', x === b); });
        $('#lbFaz', ov).options[0].textContent = tipo === 'visita' ? '— escolha a fazenda —' : '— nenhuma —';
        $('#lbTitLab', ov).textContent = tipo === 'visita' ? 'Assunto da visita (opcional)' : 'O que lembrar';
        $('#lbTit', ov).placeholder = tipo === 'visita' ? 'Ex.: avaliar emergência do TH-05' : 'Ex.: ligar para o gerente';
        pintarRep();
      };
    });
    function fim() { ov.remove(); atualizarSino(); pintarRecs(); }
    // excluir visita frequente: só o dia tocado, ou esse e os próximos
    function perguntarExcluir() {
      var md = ov.querySelector('.ag-mod'), d = dOc || l.data, primeira = d <= l.data;
      md.innerHTML = '<h3>Excluir visita frequente</h3><div class="ag-dica">🔁 Repete a cada ' + nRep + (nRep === 1 ? ' dia' : ' dias') + ' desde ' + dataBR(l.data) + '.</div>' +
        (dOc ? '<button class="btn secundario" data-m="delum">Excluir só a de ' + curta(dOc) + '</button>' : '') +
        '<button class="btn perigo" data-m="delprox">' + (primeira ? 'Excluir todas' : 'Excluir a de ' + curta(d) + ' e as próximas') + '</button>' +
        '<button class="btn secundario" data-m="no">Cancelar</button>';
    }
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m === 'del') {
        if (serie) { perguntarExcluir(); return; }
        if (!confirm('Excluir esta ' + (l.tipo === 'visita' ? 'visita' : 'lembrete') + '?')) return;
        apagarLemb(l); fim(); return;
      }
      if (m === 'delum') { salvarLemb(Object.assign({}, l, { pular: lstDias(l.pular).concat([dOc]) })); fim(); toast('Excluída a de ' + curta(dOc)); return; }
      if (m === 'delprox') {
        var d = dOc || l.data;
        if (d <= l.data) apagarLemb(l); else salvarLemb(Object.assign({}, l, { ate: addDias(d, -1) }));
        fim(); toast('Excluído'); return;
      }
      if (m === 'feitooc') { salvarLemb(Object.assign({}, l, { feitos: feitosL.concat([dOc]) })); fim(); toast('Marcado como feito'); return; }
      if (m === 'desfeito') {
        // baixa pela visita desmarcada: não volta a dar baixa sozinha hoje
        var bxD = lerBx(l), kD = dOc || l.data; if (bxD[kD]) bxD[kD] = { nao: hoje() };
        if (dOc) salvarLemb(Object.assign({}, l, { feitos: feitosL.filter(function (x) { return x !== dOc; }), baixas: bxD }));
        else salvarLemb(Object.assign({}, l, { feito: 0, baixas: bxD }));
        fim(); return;
      }
      if (m !== 'ok') return;
      var fz = $('#lbFaz', ov).value, tit = $('#lbTit', ov).value.trim(), dt = $('#lbData', ov).value;
      if (tipo === 'visita' && !fz) { toast('Escolha a fazenda da visita'); return; }
      if (tipo !== 'visita' && !tit) { toast('Escreva o que lembrar'); return; }
      if (!dt) { toast('Escolha o dia'); return; }
      var n = repOn ? nVal() : 0, ate = repOn ? $('#lbAte', ov).value : '';
      if (repOn && !n) { toast('Repetir a cada quantos dias? (1 a 365)'); return; }
      if (repOn && ate && ate < dt) { toast('A data final vem antes da primeira visita'); return; }
      var rp = $('#lbResp', ov).value;
      if (rp) ST.ultResp = rp;
      var nl = Object.assign({}, l, { tipo: tipo, fazenda_id: fz, titulo: tit, data: dt, hora: $('#lbHora', ov).value || '', obs: $('#lbObs', ov).value.trim(), responsavel: rp,
        repetir: n, ate: ate || '' });
      // mudou o começo ou o intervalo: os dias já marcados/excluídos que não caem mais na série saem da lista
      if (n) { var cai = function (d) { return d >= dt && diasEntre(dt, d) % n === 0; }; nl.feitos = lstDias(l.feitos).filter(cai); nl.pular = lstDias(l.pular).filter(cai); }
      salvarLemb(nl); ov.remove();
      R.sel = dOc && n ? dOc : dt; var dd0 = new Date(R.sel + 'T12:00:00'); R.cy = dd0.getFullYear(); R.cm = dd0.getMonth();
      pintarRecs();
      toast(novo ? (tipo === 'visita' ? (n ? 'Visita frequente programada' : 'Visita programada') : 'Lembrete salvo') + (n ? ': a cada ' + n + (n === 1 ? ' dia' : ' dias') + ' desde ' : ' para ') + dataBR(dt).slice(0, 5) : 'Atualizado');
    };
  }
  // no dia: mostra uma vez (ao abrir o app) as visitas e lembretes de hoje
  function avisarLembretesHoje() {
    var hj = hoje(), vistos = {};
    try { vistos = JSON.parse(localStorage.getItem('vsl-lemb-avisado') || '{}'); } catch (e) { vistos = {}; }
    var l = lembOcorr(hj, hj).filter(function (x) { return !x.feito && !vistos[x.id + '|' + hj]; });
    if (!l.length) return;
    l.forEach(function (x) { vistos[x.id + '|' + hj] = 1; });
    Object.keys(vistos).forEach(function (k) { if (k.split('|')[1] < hj) delete vistos[k]; });
    try { localStorage.setItem('vsl-lemb-avisado', JSON.stringify(vistos)); } catch (e) {}
    var m = '📅 Hoje: ' + l.map(function (x) { return (x.hora ? x.hora + ' ' : '') + txtLemb(x); }).join(' · ') + ' — toque para ver';
    if (global.App && App.toast) App.toast(m, 7000, abrirCalendarioGeral); else toast(m);
  }

  /* ----- compartilhar a ordem de campo (WhatsApp / PDF) ----- */
  function dadosOrdem(r) {
    var f = fazDe(r.fazenda_id), d = dd(r), nomes = talDe(r), tl = talhoesDe(f), ha = haDe(f, nomes, d.parte);
    var prods = prodsDe(r).filter(function (p) { return p[0]; });
    var liq = prods.some(function (p) { return liquido(p[2]); }), hat = d.calda ? d.tanque / d.calda : 0;
    return {
      fazenda: f ? f.nome : '', titulo: Number(d.rep) > 0 ? ordTxt(r.operacao, Number(d.num) || 1) : r.operacao,
      data: faixaDatas(r), ha: ha, obs: d.obs || '', resp: d.resp || '', prods: prods, porTal: Number(d.dae) > 0,
      hat: (liq && hat) ? hat : 0, calda: d.calda, tanque: d.tanque, nTanques: (liq && hat) ? tanques(ha, hat, d.calda) : '',
      tal: nomes.map(function (n) {
        var t = tl.filter(function (x) { return x.nome === n; })[0] || { ha: 0 };
        return { nome: n, ha: haUsada(t.ha, d.parte && d.parte[n]), total: t.ha, ok: feitoDe(r)[n] || '', data: datasTal(r)[n] || '' };
      })
    };
  }
  function textoOrdem(r) {
    var o = dadosOrdem(r), t = [];
    t.push('*ORDEM DE CAMPO - ' + o.titulo.toUpperCase() + '*');
    t.push(o.fazenda + ' · prevista ' + o.data + ' · ' + fmt(o.ha) + ' ha');
    if (o.resp) t.push('Quem aplica: ' + o.resp);
    if (o.obs) t.push('⚠️ ' + o.obs);
    t.push('', '*Ordem de mistura*');
    o.prods.forEach(function (p, i) { t.push((i + 1) + '. ' + p[0] + ' - ' + doseTxt(p[1]) + ' ' + p[2]); });
    if (o.hat) {
      t.push('', '*Por tanque de ' + fmt(o.tanque, 0) + ' L (' + fmt(o.hat, 0) + ' ha)*', 'Calda ' + fmt(o.calda, 0) + ' L/ha · ' + o.nTanques);
      o.prods.forEach(function (p) { t.push('• ' + p[0] + ': ' + fmt(p[1] * o.hat, p[1] * o.hat < 10 ? 2 : 1) + ' ' + unid(p[2])); });
    }
    t.push('', '*Talhões*');
    o.tal.forEach(function (x) {
      t.push('*' + x.nome + '* (' + fmt(x.ha) + (x.total > x.ha ? ' de ' + fmt(x.total) : '') + ' ha)' + (x.ok ? ' ✅ aplicado em ' + curta(x.ok) : (o.porTal && x.data ? ' ⏳ prevista ' + curta(x.data) : ' ⏳ pendente')));
      o.prods.forEach(function (p) { t.push('   ' + p[0] + ': ' + volTotal(p[1] * x.ha, p[2])); });
    });
    t.push('', '*Volume total* (' + fmt(o.ha) + ' ha)');
    o.prods.forEach(function (p) { t.push('• ' + p[0] + ': ' + volTotal(p[1] * o.ha, p[2])); });
    if (o.hat) t.push('• Calda total: ' + fmt(o.ha * o.calda, 0) + ' L');
    return t.join('\n');
  }
  // PDF simples (texto, A4) feito na hora, sem biblioteca - funciona offline
  // logo da empresa já convertido para JPEG antes do toque: na hora de compartilhar
  // o PDF sai sem esperar nada (o iPhone só deixa compartilhar logo depois do toque).
  // Vem de Ajustes neste aparelho; se aqui estiver vazio, do perfil da conta na nuvem (o mesmo do relatório).
  var LOGO_PDF = null;
  function prepararLogoPdf() {
    Sync.conf().then(async function (c) {
      var src = (c && c.logo) || '';
      EMP_PDF = { empresa: (c && c.empresa) || '', cidade: (c && c.cidade) || '' };
      // falta logo ou nome da empresa neste aparelho: busca no perfil da conta (o mesmo do relatório) e guarda aqui
      if ((!src || !EMP_PDF.empresa) && navigator.onLine) {
        try {
          var pf = await Sync.baixarPerfil();
          if (pf) {
            src = src || pf.logo || '';
            EMP_PDF = { empresa: EMP_PDF.empresa || pf.empresa || '', cidade: EMP_PDF.cidade || pf.cidade || '' };
            if ((pf.empresa && !c.empresa) || (pf.cidade && !c.cidade)) Sync.salvarConf({ empresa: EMP_PDF.empresa, cidade: EMP_PDF.cidade }).catch(function () {});
          }
        } catch (e) { /* sem rede: fica com o que tem */ }
      }
      var av = document.getElementById('ppEmp'); if (av) av.style.display = EMP_PDF.empresa ? 'none' : '';
      if (!src) return;
      if (LOGO_PDF && LOGO_PDF.src === src) return;
      var im = new Image();
      im.onload = function () {
        try {
          var cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0);
          LOGO_PDF = { src: src, w: cv.width, h: cv.height, bin: atob(cv.toDataURL('image/jpeg', 0.92).split(',')[1]) };
        } catch (e) { /* imagem que o navegador não deixa converter: PDF sai sem logo */ }
      };
      im.src = src;
    }).catch(function () {});
  }
  // PDF: o gerador fica em planopdf.js (o mesmo usado pelo painel)
  function pdfCh(s) { return global.PlanoPDF.ch(s); }
  function pdfRodape(pgs, W, M) { return global.PlanoPDF.rodape(pgs, W, M); }
  function pdfBytes(pgs, logo, W, H) { return global.PlanoPDF.bytes(pgs, logo, W, H); }
  // sem o compartilhar de arquivo (alguns Android): o PDF sobe e vai o link pelo WhatsApp
  function entregarPdf(bytes, nome, titulo) { return global.PlanoPDF.entregar(bytes, nome, titulo, toast, function (b, n) { return global.Sync.subirPdf(b, n); }); }
  function nomeArq(s) { return global.PlanoPDF.nomeArq(s); }
  function pdfOrdem(r) {
    var o = dadosOrdem(r), W = 595, H = 842, M = 40, pgs = [[]], y = 0, logo = LOGO_PDF, ch = pdfCh;
    function op(s) { pgs[pgs.length - 1].push(s); }
    function txt(x, yy, size, bold, s, cor) {
      var c = cor || [0.1, 0.1, 0.1];
      op('BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + c.join(' ') + ' rg ' + x + ' ' + yy + ' Td (' + ch(s) + ') Tj ET');
    }
    function rect(x, yy, w, h, c) { op(c.join(' ') + ' rg ' + x + ' ' + yy + ' ' + w + ' ' + h + ' re f'); }
    function linha(yy) { op('0.85 0.85 0.85 RG 0.6 w ' + M + ' ' + yy + ' m ' + (W - M) + ' ' + yy + ' l S'); }
    function novaPag() { pgs.push([]); y = H - M; }
    function cabe(h) { if (y - h < M + 30) novaPag(); }
    var VERDE = [0.106, 0.478, 0.263], BRANCO = [1, 1, 1], CINZA = [0.4, 0.4, 0.4], LARANJA = [0.75, 0.4, 0];
    rect(0, H - 104, W, 104, VERDE);
    var lx = W - M;
    if (logo) {
      var lh = Math.min(60, logo.h), lw = logo.w * lh / logo.h;
      if (lw > 150) { lw = 150; lh = logo.h * lw / logo.w; }
      lx = W - M - lw; var ly = H - 52 - lh / 2;
      rect(lx - 6, ly - 6, lw + 12, lh + 12, BRANCO);
      op('q ' + lw.toFixed(2) + ' 0 0 ' + lh.toFixed(2) + ' ' + lx.toFixed(2) + ' ' + ly.toFixed(2) + ' cm /Im1 Do Q');
    }
    txt(M, H - 34, 10, false, 'ORDEM DE CAMPO', BRANCO);
    // título comprido diminui e, se ainda não couber, quebra em duas linhas (Helvetica-Bold ≈ 0,6 da fonte por letra)
    var largT = lx - 16 - M, nT = Math.max(1, ch(o.titulo).length), tamT = Math.min(24, largT / (nT * 0.6));
    if (tamT >= 18) txt(M, H - 62, Math.floor(tamT), true, o.titulo, BRANCO);
    else {
      var cabeL = Math.floor(largT / (16 * 0.6)), pal = String(o.titulo).split(' '), l1 = '';
      while (pal.length && (l1 + ' ' + pal[0]).trim().length <= cabeL) l1 = (l1 + ' ' + pal.shift()).trim();
      var l2 = pal.join(' ');
      if (l2.length > cabeL) l2 = l2.slice(0, cabeL - 3) + '...';
      txt(M, H - 54, 16, true, l1 || o.titulo, BRANCO);
      if (l2) txt(M, H - 72, 16, true, l2, BRANCO);
    }
    txt(M, H - 90, 11, false, o.fazenda + '  -  prevista ' + o.data + '  -  ' + fmt(o.ha) + ' ha', BRANCO);
    y = H - 132;
    // texto longo quebra em linhas dentro da margem (Helvetica ≈ 0,48 da fonte por letra; negrito ≈ 0,52)
    function quebrar(s, size, bold) {
      var cabeL = Math.floor((W - 2 * M) / (size * (bold ? 0.52 : 0.48))), out = [], l = '';
      String(s || '').replace(/\s+/g, ' ').trim().split(' ').forEach(function (p) {
        while (p.length > cabeL) { if (l) { out.push(l); l = ''; } out.push(p.slice(0, cabeL)); p = p.slice(cabeL); }
        if ((l + ' ' + p).trim().length > cabeL) { out.push(l); l = p; } else l = (l + ' ' + p).trim();
      });
      if (l) out.push(l);
      return out;
    }
    function bloco(s, size, bold, cor) { quebrar(s, size, bold).forEach(function (l) { cabe(16); txt(M, y, size, bold, l, cor); y -= size + 4; }); y -= 4; }
    if (o.resp) bloco('Quem aplica: ' + o.resp, 11, false);
    if (o.obs) bloco('Atenção: ' + o.obs, 11, true, LARANJA);
    function sec(titulo) { cabe(60); y -= 10; txt(M, y, 13, true, titulo, VERDE); y -= 6; linha(y); y -= 16; }
    function par(a, b, bold, x2) { cabe(18); txt(M, y, 11, !!bold, a); if (b) txt(x2 || 400, y, 11, true, b); y -= 16; }
    sec('Ordem de mistura');
    o.prods.forEach(function (p, i) { par((i + 1) + '.  ' + p[0], doseTxt(p[1]) + ' ' + p[2]); });
    if (o.hat) {
      sec('Por tanque de ' + fmt(o.tanque, 0) + ' L (' + fmt(o.hat, 0) + ' ha)');
      txt(M, y, 10, false, 'Calda ' + fmt(o.calda, 0) + ' L/ha  -  ' + o.nTanques, CINZA); y -= 18;
      o.prods.forEach(function (p) { par(p[0], fmt(p[1] * o.hat, p[1] * o.hat < 10 ? 2 : 1) + ' ' + unid(p[2])); });
    }
    sec('Talhões');
    o.tal.forEach(function (x) {
      cabe(24 + 15 * o.prods.length);
      txt(M, y, 12, true, x.nome); txt(375, y, 11, false, fmt(x.ha) + (x.total > x.ha ? ' de ' + fmt(x.total) : '') + ' ha', CINZA);
      txt(480, y, 10, true, x.ok ? 'Aplicado ' + curta(x.ok) : (o.porTal && x.data ? 'Prevista ' + curta(x.data) : 'Pendente'), x.ok ? VERDE : LARANJA); y -= 15;
      o.prods.forEach(function (p) { txt(M + 14, y, 10, false, p[0]); txt(400, y, 10, true, volTotal(p[1] * x.ha, p[2])); y -= 14; });
      y -= 4;
    });
    sec('Volume total  (' + fmt(o.ha) + ' ha)');
    o.prods.forEach(function (p) { par(p[0], volTotal(p[1] * o.ha, p[2])); });
    if (o.hat) par('Calda total (' + fmt(o.calda, 0) + ' L/ha)', fmt(o.ha * o.calda, 0) + ' L');
    pdfRodape(pgs, W, M);
    return pdfBytes(pgs, logo, W, H);
  }
  function compartilharOrdem(tipo) {
    var r = recDe(R.id); if (!r) return;
    if (tipo === 'zap') { window.open('https://wa.me/?text=' + encodeURIComponent(textoOrdem(r)), '_blank'); return; }
    var o = dadosOrdem(r);
    entregarPdf(pdfOrdem(r), nomeArq('ordem-' + o.fazenda + '-' + o.titulo), 'Ordem de campo - ' + o.fazenda);
  }

  /* ----- PDF "Planejamento das Atividades": visitas e lembretes de um período (e, se marcar, as aplicações) ----- */
  var EMP_PDF = {};
  var DIA_SEM = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  function segundaDe(iso) { return addDias(iso, -((new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7)); }
  function diaSem(iso) { return DIA_SEM[new Date(iso + 'T12:00:00Z').getUTCDay()]; }
  function periodoTxt(de, ate) {
    if (de === ate) return dataBR(de);
    return (de.slice(0, 4) === ate.slice(0, 4) ? curta(de) : dataBR(de)) + ' a ' + dataBR(ate);
  }
  // o = { de, ate, resp ('*' = todos), faz ('*' = todas), apl, soUm (um responsável só: os sem responsável contam como dele) }
  function atividadesPeriodo(o) {
    var out = [];
    lembOcorr(o.de, o.ate).forEach(function (l) {
      if (o.resp !== '*' && (l.responsavel || '') !== o.resp && !(o.soUm && !l.responsavel)) return;
      if (o.faz !== '*' && l.fazenda_id && l.fazenda_id !== o.faz) return;
      out.push({ d: l.data, k: 'lemb', l: l, hora: l.hora || '' });
    });
    if (o.feitas) (VISITAS || []).forEach(function (v) {
      if (v.d < o.de || v.d > o.ate) return;
      if (o.faz !== '*' && v.fazenda_id !== o.faz) return;
      if (o.resp !== '*' && (v.responsavel || '') !== o.resp && !(o.soUm && !v.responsavel)) return;
      var rs = VIS_RES[v.id] || {};
      out.push({ d: v.d, k: 'rel', v: v, hora: horaLocal(rs.ini || v.criado) });
    });
    if (o.apl) eventosDe(o.faz).forEach(function (e) {
      if (e.k === 'lemb' || e.k === 'colh' || e.k === 'rel' || e.d < o.de || e.d > o.ate) return;
      out.push(Object.assign({ hora: '' }, e));
    });
    return out.sort(function (a, b) { var x = a.d + (a.hora || '99'), y = b.d + (b.hora || '99'); return x < y ? -1 : x > y ? 1 : 0; });
  }
  function descAtiv(e, todosResp) {
    if (e.k === 'rel') {
      var v = e.v, rs = VIS_RES[v.id] || { foto: 0, video: 0, audio: 0, texto: 0, tal: [] }, reg = [];
      [['foto', 'foto', 'fotos'], ['video', 'vídeo', 'vídeos'], ['audio', 'áudio', 'áudios'], ['texto', 'nota', 'notas']].forEach(function (t) {
        if (rs[t[0]]) reg.push(rs[t[0]] + ' ' + (rs[t[0]] === 1 ? t[1] : t[2])); });
      var ex = [];
      if (rs.tal && rs.tal.length) ex.push(['Talhões', rs.tal.slice().sort(function (x, y) { return String(x).localeCompare(String(y), 'pt-BR', { numeric: true }); }).join(', ')]);
      ex.push(['Registros', reg.length ? reg.join('  -  ') : 'nenhum registro']);
      if (v.obs) ex.push(['Observação', v.obs.replace(/[*_~]/g, '')]);
      if (v.status === 'publicado') ex.push(['Relatório', 'amvs.ia.br/r/' + v.id]);
      return { cor: 'visf', faz: v.fazenda_id || '', tit: 'Visita realizada' + (v.fazenda ? ' - ' + v.fazenda : ''), feito: true,
        sub: [v.servico, todosResp || v.responsavel ? (v.responsavel ? 'Responsável: ' + v.responsavel : '') : ''].filter(Boolean).join('  -  '),
        curto: v.fazenda || 'Visita', extra: ex };
    }
    if (e.k === 'lemb') {
      var l = e.l, vis = l.tipo === 'visita', fl = l.fazenda_id ? cadFazDe(l.fazenda_id) : null, sub = [];
      if (vis && l.titulo) sub.push(l.titulo);
      if (!vis && fl) sub.push(fl.nome);
      if (l.obs) sub.push(l.obs);
      if (todosResp && l.responsavel) sub.push('Responsável: ' + l.responsavel);
      return { cor: vis ? 'vis' : 'lem', faz: l.fazenda_id || '', tit: txtLemb(l), sub: sub.join('  -  '), feito: !!l.feito,
        curto: (vis ? (fl ? fl.nome : 'Visita') : (l.titulo || 'Lembrete')) + (l.hora ? ' ' + l.hora.replace(':00', 'h').replace(':', 'h') : '') };
    }
    var fe = fazDe(e.r.fazenda_id), d = dd(e.r), s2 = [];
    if (fe) s2.push(fe.nome);
    s2.push(e.tal.join(', ') + ' (' + fmt(haDe(fe, e.tal, d.parte)) + ' ha)');
    if (d.resp) s2.push('Quem aplica: ' + d.resp);
    return { cor: corEv(e), faz: e.r.fazenda_id, tit: e.txt + (e.sit ? ' (' + e.sit.t + ')' : ''), sub: s2.join('  -  '), feito: e.k === 'apl',
      curto: e.r.operacao + (fe ? ' - ' + fe.nome : '') };
  }
  function pdfPlano(o) {
    var todos = o.resp === '*', fz = o.faz !== '*' ? (fazDe(o.faz) || cadFazDe(o.faz)) : null;
    var at = atividadesPeriodo(o).map(function (e) { var x = descAtiv(e, todos); x.d = e.d; x.hora = e.hora; x.lemb = e.k === 'lemb' || e.k === 'rel'; return x; });
    return global.PlanoPDF.plano({ de: o.de, ate: o.ate, resp: o.resp, fazNome: fz ? fz.nome : '', apl: o.apl, feitas: o.feitas, ativ: at, logo: LOGO_PDF, empresa: EMP_PDF.empresa, cidade: EMP_PDF.cidade });
  }
  // botão ＋ do calendário: programar ou exportar o planejamento
  function menuMais() {
    var ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod ag-menu">' +
      '<button data-m="vis"><span class="ag-ai c-vis">' + ICO_VIS + '</span><b>Programar visita ou lembrete</b></button>' +
      '<button data-m="pdf"><span class="ag-ai">📄</span><b>Exportar planejamento em PDF</b></button>' +
      '<button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    ov.onclick = function (ev) {
      var b = ev.target.closest('[data-m]'), m = b ? b.dataset.m : (ev.target === ov ? 'no' : '');
      if (!m) return;
      ov.remove();
      if (m === 'vis') modalLembrete(null); else if (m === 'pdf') modalPlano();
    };
  }
  function modalPlano() {
    prepararLogoPdf();
    var resps = (cad().responsaveis || []).map(function (x) { return x.nome; });
    (ST.lembretes || []).forEach(function (l) { if (l.responsavel && resps.indexOf(l.responsavel) < 0) resps.push(l.responsavel); });
    var soUm = resps.length <= 1, pref = ST.planPdf || {};
    var rIni = resps.length === 1 ? resps[0] : (pref.resp && (pref.resp === '*' || resps.indexOf(pref.resp) >= 0) ? pref.resp : (ST.ultResp && resps.indexOf(ST.ultResp) >= 0 ? ST.ultResp : '*'));
    var seg = segundaDe(R.sel || hoje()), modo = pref.modo === 'per' ? 'per' : 'sem';
    var ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>Exportar planejamento</h3>' +
      '<div class="campo"><label>Responsável</label><select id="ppResp"><option value="*">Todos</option>' +
        resps.map(function (n) { return '<option' + (n === rIni ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label>Fazenda</label><select id="ppFaz"><option value="*">Todas as fazendas</option>' + opcoesFaz(R.faz) + '</select></div>' +
      '<label class="ag-lab">Período</label><div class="ag-tipolemb"><button data-p="sem">Semana</button><button data-p="per">Escolher datas</button></div>' +
      '<div class="ag-semnav" id="ppSem"><button data-w="-1" aria-label="Semana anterior">‹</button><b id="ppSemTxt"></b><button data-w="1" aria-label="Próxima semana">›</button></div>' +
      '<div class="linha2" id="ppPer"><div class="campo"><label>De</label><input type="date" id="ppDe" value="' + seg + '"></div>' +
        '<div class="campo"><label>Até</label><input type="date" id="ppAte" value="' + addDias(seg, 6) + '"></div></div>' +
      '<label class="ag-chk"><input type="checkbox" id="ppFeitas"' + (pref.feitas !== false ? ' checked' : '') + '> Incluir as visitas realizadas (resumo)</label>' +
      (ST.mod.recomendacoes ? '<label class="ag-chk"><input type="checkbox" id="ppApl"' + (pref.apl ? ' checked' : '') + '> Incluir as aplicações das fazendas</label>' : '<input type="checkbox" id="ppApl" hidden>') +
      '<div class="ag-dica" id="ppConta"></div>' +
      '<div class="ag-dica" id="ppEmp" style="' + (EMP_PDF.empresa ? 'display:none' : '') + '">🏢 Para sair o nome da sua empresa no cabeçalho, preencha <b>Empresa</b> em Ajustes.</div>' +
      '<button class="btn" data-m="ok">📄 Gerar PDF</button><button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    if (rIni === '*') $('#ppResp', ov).value = '*';
    function escolha() {
      var de = modo === 'sem' ? seg : $('#ppDe', ov).value, ate = modo === 'sem' ? addDias(seg, 6) : $('#ppAte', ov).value;
      return { de: de, ate: ate, resp: $('#ppResp', ov).value, faz: $('#ppFaz', ov).value, apl: $('#ppApl', ov).checked, feitas: $('#ppFeitas', ov).checked, soUm: soUm };
    }
    function atualizar() {
      ov.querySelectorAll('[data-p]').forEach(function (b) { b.classList.toggle('on', b.dataset.p === modo); });
      $('#ppSem', ov).style.display = modo === 'sem' ? '' : 'none';
      $('#ppPer', ov).style.display = modo === 'per' ? '' : 'none';
      $('#ppSemTxt', ov).textContent = periodoTxt(seg, addDias(seg, 6));
      var o = escolha(), c = $('#ppConta', ov);
      if (!o.de || !o.ate || o.ate < o.de) { c.textContent = 'Escolha o período (a data final depois da inicial).'; return; }
      if (difDias(o.ate, o.de) > 92) { c.textContent = 'Período muito longo: escolha até 3 meses.'; return; }
      var at = atividadesPeriodo(o), v = 0, l = 0, a = 0, f = 0;
      at.forEach(function (e) { if (e.k === 'rel') f++; else if (e.k !== 'lemb') a++; else if (e.l.tipo === 'visita') v++; else l++; });
      c.textContent = at.length ? '📋 ' + at.length + (at.length === 1 ? ' atividade' : ' atividades') + ' no período: ' +
        [v ? v + (v === 1 ? ' visita programada' : ' visitas programadas') : '', f ? f + (f === 1 ? ' visita realizada' : ' visitas realizadas') : '', l ? l + (l === 1 ? ' lembrete' : ' lembretes') : '', a ? a + (a === 1 ? ' aplicação' : ' aplicações') : ''].filter(Boolean).join(', ') + '.'
        : 'Nada programado neste período. O PDF sai com o calendário vazio.';
    }
    ov.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { modo = b.dataset.p; if (modo === 'per') { $('#ppDe', ov).value = seg; $('#ppAte', ov).value = addDias(seg, 6); } atualizar(); }; });
    ov.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { seg = addDias(seg, 7 * Number(b.dataset.w)); atualizar(); }; });
    ['#ppResp', '#ppFaz', '#ppApl', '#ppFeitas', '#ppDe', '#ppAte'].forEach(function (s) { $(s, ov).addEventListener('change', atualizar); });
    atualizar();
    carregarVisitas(); resumirVisitas().then(function () { setTimeout(atualizar, 150); });   // visitas do aparelho e o resumo delas, antes do toque em Gerar
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m !== 'ok') return;
      var o = escolha();
      if (!o.de || !o.ate || o.ate < o.de) { toast('Escolha o período'); return; }
      if (difDias(o.ate, o.de) > 92) { toast('Escolha um período de até 3 meses'); return; }
      ST.planPdf = { resp: o.resp, apl: o.apl, feitas: o.feitas, modo: modo }; gravar();
      var bytes = pdfPlano(o);
      ov.remove();
      entregarPdf(bytes, nomeArq('planejamento-' + (o.resp === '*' ? 'todos' : o.resp) + '-' + o.de), 'Planejamento das Atividades');
    };
  }

  /* ----- ordem de campo ----- */
  function pintarOrdem() {
    prepararLogoPdf();
    var r = recDe(R.id); if (!r) { R.view = 'lista'; return pintarRecs(); }
    var f = fazDe(r.fazenda_id), d = dd(r), ha = haDe(f, talDe(r), d.parte), pf = haDe(f, talDe(r).filter(function (t) { return feitoDe(r)[t]; }), d.parte), pc = ha ? Math.round(pf / ha * 100) : 0;
    var prods = prodsDe(r), liq = prods.some(function (p) { return liquido(p[2]); }), hat = d.calda ? d.tanque / d.calda : 0;
    var tl = talhoesDe(f), h = '<div class="ag-capa"><small>' + esc(f ? f.nome : '') + ' · prevista ' + faixaDatas(r) + '</small><h3>' +
      esc(Number(d.rep) > 0 ? ordTxt(r.operacao, Number(d.num) || 1) : r.operacao) + '</h3><div class="ag-barra b"><i style="width:' + pc + '%"></i></div><small>' + fmt(pf) + ' de ' + fmt(ha) + ' ha · ' + pc + '%</small></div>';
    if (d.obs) h += '<div class="ag-nota aviso-obs">⚠️ ' + esc(d.obs) + '</div>';
    if (d.resp) h += '<div class="ag-nota">Quem aplica: <b>' + esc(d.resp) + '</b></div>';
    h += '<div class="ag-sec"><b>Ordem de mistura</b>' + prods.map(function (p, i) {
      return '<div class="ag-mix"><b class="ag-ord">' + (i + 1) + '</b><span>' + esc(p[0]) + '</span><em>' + doseTxt(p[1]) + ' ' + esc(p[2]) + '</em></div>'; }).join('') + '</div>';
    if (liq && hat) h += '<div class="ag-sec azul"><b>💧 Por tanque de ' + fmt(d.tanque, 0) + ' L (' + fmt(hat, 0) + ' ha)</b><small>Calda ' + fmt(d.calda, 0) + ' L/ha · ' + tanques(ha, hat, d.calda) + '</small>' +
      prods.filter(function (p) { return p[0]; }).map(function (p) {
        return '<div class="ag-mix"><span>' + esc(p[0]) + '</span><em>' + fmt(p[1] * hat, p[1] * hat < 10 ? 2 : 1) + ' ' + esc(unid(p[2])) + '</em></div>'; }).join('') + '</div>';
    h += '<h2>Talhões</h2>';
    var pend = 0;
    talDe(r).forEach(function (nome) {
      var t = tl.filter(function (x) { return x.nome === nome; })[0] || { ha: 0 }, ok = feitoDe(r)[nome], hu = haUsada(t.ha, d.parte && d.parte[nome]); if (!ok) pend++;
      h += '<div class="ag-talc' + (ok ? ' ok' : '') + '"><div class="ag-tt"><b>' + esc(nome) + '</b><span>' + fmt(hu) + (hu < t.ha ? ' de ' + fmt(t.ha) : '') + ' ha' +
        (!ok && Number(d.dae) > 0 && datasTal(r)[nome] ? ' · 📅 ' + curta(datasTal(r)[nome]) : '') + '</span></div><div class="ag-tp">' +
        prods.map(function (p) { return '<div><span>' + esc(p[0]) + '</span><b>' + volTotal(p[1] * hu, p[2]) + '</b></div>'; }).join('') + '</div>' +
        (ok ? '<div class="ag-feito">✔ Aplicado em ' + curta(ok) + (d.feitoPor && d.feitoPor[nome] ? ' por ' + esc(d.feitoPor[nome]) : '') + regTalhao(d, nome) + (venc(r, nome) && (Number(d.num) || 1) < (Number(d.total) || 1) ? ' · 📅 próxima ' + curta(venc(r, nome)) : '') +
          ' <button class="ag-link" data-a="desfazer" data-v="' + esc(nome) + '">desfazer</button></div>'
          : parcTxt(d, nome, hu) + '<button class="btn" data-a="aplicar" data-v="' + esc(nome) + '">Marcar como aplicado</button>') + '</div>';
    });
    if (pend > 1) h += '<button class="btn secundario" data-a="aplicar" data-v="*">Marcar todos os pendentes como aplicados</button>';
    h += '<h2>Volume total</h2><div class="ag-sec"><small>' + fmt(ha) + ' ha · ' + talDe(r).length + ' talhão(ões)</small>' +
      prods.map(function (p) { return '<div class="ag-mix"><span>' + esc(p[0]) + '</span><em>' + volTotal(p[1] * ha, p[2]) + '</em></div>'; }).join('') +
      (liq && hat ? '<div class="ag-mix"><span>💧 Calda total (' + fmt(d.calda, 0) + ' L/ha)</span><em>' + fmt(ha * d.calda, 0) + ' L</em></div><small>' + tanques(ha, hat, d.calda) + '</small>' : '') + '</div>';
    var prox = alertasDe(r.fazenda_id).filter(function (e) { return e.r.id === r.id; });
    prox.forEach(function (e) {
      h += '<button class="btn secundario" data-a="prog" data-v="' + esc(r.id) + '|' + e.d + '">+ Programar ' + esc(ordTxt(r.operacao, (Number(d.num) || 1) + 1)) + ' (' + curta(e.d) + ' · ' + esc(e.tal.join(', ')) + ')</button>';
    });
    h += '<h2>Compartilhar</h2><div class="ag-sec"><small>Envie para o gerente ou o operador, sem depender do relatório do cliente.</small><div style="display:flex;gap:8px;margin-top:8px">' +
      '<button class="btn" style="flex:1" data-a="zap">📲 WhatsApp</button><button class="btn secundario" style="flex:1" data-a="pdf">📄 PDF</button></div></div>';
    h += '<label class="ag-sw"><input type="checkbox" data-a="mostrar"' + (r.mostrar ? ' checked' : '') + '> Mostrar no relatório do cliente <small style="color:#6B7B72;font-weight:400">(no app da fazenda e do operador aparece sempre)</small></label>' +
      (r.mostrar ? '<label class="ag-sw ag-sw2"><input type="checkbox" data-a="aplicrel"' + (dd(r).aplicRel ? ' checked' : '') + '> Mostrar também depois de aplicada <small style="color:#6B7B72;font-weight:400">(sem marcar, a aplicação concluída sai do relatório)</small></label>' : '') +
      '<button class="btn secundario" data-a="copiarrec">📋 Copiar para outra fazenda</button>' +
      '<button class="btn secundario" data-a="editarrec">Editar recomendação</button><button class="btn perigo" data-a="excluirrec">Excluir recomendação</button>';
    pintar(tR, 'Ordem de campo', f ? f.nome : '', '', h);
  }

  function salvarRecLocal(r) {
    var i = ST.recs.findIndex(function (x) { return x.id === r.id; });
    if (i >= 0) ST.recs[i] = r; else ST.recs.unshift(r);
    gravar();
    enfileirar('/api/agro/rec', { id: r.id, fazenda_id: r.fazenda_id, safra: r.safra, operacao: r.operacao, data_prevista: r.data_prevista, mostrar: r.mostrar, dados: r.dados });
    atualizarSino();
  }

  // registro de campo do operador (portal) para um talhão: horário, clima, observação e fotos
  // aplicação parcial lançada pelo operador no portal (d.parcial[talhão] = [{d, ha, por}])
  function parcDe(d, nome) { var l = d.parcial && d.parcial[nome]; return Array.isArray(l) ? l.filter(function (x) { return x && Number(x.ha) > 0; }) : []; }
  function haFeitaDe(d, nome, hu) { return d.feito && d.feito[nome] ? hu : Math.min(hu, parcDe(d, nome).reduce(function (s, x) { return s + Number(x.ha); }, 0)); }
  function parcTxt(d, nome, hu) {
    var l = parcDe(d, nome); if (!l.length) return '';
    var f = haFeitaDe(d, nome, hu);
    return '<div class="ag-feito" style="color:#9A6400">◐ Parcial: ' + fmt(f) + ' de ' + fmt(hu) + ' ha · faltam ' + fmt(Math.max(0, hu - f)) + ' ha<br>' +
      l.map(function (x) { return curta(x.d) + ' · ' + fmt(x.ha) + ' ha' + (x.por ? ' por ' + esc(x.por) : ''); }).join('<br>') + '</div>';
  }
  function regTalhao(d, nome) {
    var g = (d.aplicReg || []).filter(function (x) { return (x.talhoes || []).indexOf(nome) >= 0; }).pop();
    if (!g) return '';
    var n1 = function (v) { return String(Math.round(Number(v) * 10) / 10).replace('.', ','); };
    var l = [g.inicio ? g.inicio + (g.fim ? '–' + g.fim : '') : '', g.vento != null ? 'vento ' + n1(g.vento) + ' km/h' : '', g.temp != null ? n1(g.temp) + ' °C' : '', g.umid != null ? n1(g.umid) + '% umid.' : ''].filter(Boolean);
    return '<div class="ag-reg">' + (l.length ? esc(l.join(' · ')) : '') + (g.obs ? '<br>“' + esc(g.obs) + '”' : '') +
      ((g.fotos || []).length ? '<div class="ag-regf">' + g.fotos.map(function (k) { var u = '/img/' + encodeURIComponent(k); return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" loading="lazy" alt=""></a>'; }).join('') + '</div>' : '') + '</div>';
  }
  function modalAplicar(alvo) {
    var r = recDe(R.id), ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>Marcar como aplicado</h3><p class="ag-dica">' + esc(r.operacao) + ' · ' + (alvo === '*' ? 'todos os talhões pendentes' : esc(alvo)) + '</p>' +
      '<div class="campo"><label>Data da aplicação</label><input type="date" id="agDataApl" value="' + hoje() + '"></div>' +
      '<button class="btn" data-m="ok">Confirmar</button><button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m !== 'ok') return;
      var data = $('#agDataApl', ov).value; if (!data) { toast('Informe a data'); return; }
      var d = dd(r); d.feito = d.feito || {};
      (alvo === '*' ? talDe(r).filter(function (t) { return !d.feito[t]; }) : [alvo]).forEach(function (t) {
        d.feito[t] = data;
        if (d.feitoPor) delete d.feitoPor[t];        // marcado pelo consultor
        if (d.feitoPorId) delete d.feitoPorId[t];
      });
      ov.remove(); salvarRecLocal(r); pintarOrdem();
      toast('✔ Aplicação registrada · ' + stRec(r));
    };
  }

  /* ----- copiar uma recomendação para outra fazenda: produtos, doses e calda vão prontos; só escolhe os talhões ----- */
  function pintarCopiar() {
    var r = recDe(R.id); if (!r) { R.view = 'lista'; return pintarRecs(); }
    var d = dd(r), f = fazDe(r.fazenda_id), lf = fazEscopo();
    if (!R.copFaz || !fazDe(R.copFaz)) R.copFaz = (lf.filter(function (x) { return x.id !== r.fazenda_id; })[0] || lf[0] || {}).id || '';
    var h = '<div class="ag-sec"><b>' + esc(Number(d.rep) > 0 ? ordTxt(r.operacao, Number(d.num) || 1) : r.operacao) + '</b><small>de ' + esc(f ? f.nome : '') + '</small>' +
      prodsDe(r).filter(function (x) { return x[0]; }).map(function (x, i) { return '<small>' + (i + 1) + '. ' + esc(x[0]) + ' · ' + doseTxt(x[1]) + ' ' + esc(x[2]) + '</small>'; }).join('') +
      (d.calda ? '<small>💧 Calda ' + fmt(d.calda, 0) + ' L/ha · tanque ' + fmt(d.tanque || 0, 0) + ' L</small>' : '') + '</div>' +
      '<div class="campo"><label>Copiar para a fazenda</label><select data-c="copfaz">' + lf.map(function (x) {
        return '<option value="' + esc(x.id) + '"' + (x.id === R.copFaz ? ' selected' : '') + '>' + esc(x.nome) + (x.id === r.fazenda_id ? ' (mesma fazenda)' : '') + '</option>'; }).join('') + '</select></div>' +
      '<div class="ag-dica">Produtos, doses, calda e observação já vão preenchidos. Na próxima tela você só escolhe os talhões; dá para mudar o resto antes de salvar.</div>' +
      '<button class="btn" data-a="copiarok">Escolher os talhões →</button>';
    pintar(tR, 'Copiar recomendação', f ? f.nome : '', '', h);
  }
  function wCopia(r, fid) {
    var d = dd(r), W = novoW(fid);
    W.copia = true; W.safra = r.safra || W.safra; W.op = r.operacao; W.prods = cp(prodsDe(r)); W.calda = d.calda || 100; W.tanque = d.tanque || 3000;
    W.dae = d.dae || 0; W.data = r.data_prevista && r.data_prevista >= hoje() ? r.data_prevista : hoje(); W.resp = d.resp || ''; W.obs = d.obs || ''; W.mostrar = !!r.mostrar; W.aplicRel = !!d.aplicRel;
    W.rep = Number(d.rep) || 0; W.total = Number(d.total) || 1; W.aviso = d.aviso == null ? 3 : Number(d.aviso); W.repMan = true; W.num = Number(d.num) || 1;
    return W;
  }

  /* ----- assistente (Onde · O quê · Quando) ----- */
  /* copiar produtos e doses de outra aplicação: uma caixa só no passo "O quê" (talhões, data e intervalo continuam os desta) */
  function nomeRecCop(r) { return Number(dd(r).rep) > 0 ? ordTxt(r.operacao, Number(dd(r).num) || 1) : r.operacao; }
  function blocoCopiarProds(W) {
    var l = ST.recs.filter(function (r) { return r.id !== W.id && prodsDe(r).some(function (p) { return p && p[0]; }); });
    if (!l.length) return '';
    l.sort(function (a, b) { return String(b.data_prevista || '') < String(a.data_prevista || '') ? -1 : String(b.data_prevista || '') > String(a.data_prevista || '') ? 1 : 0; });
    var porFaz = {}, ordem = [W.faz];
    l.forEach(function (r) { if (!porFaz[r.fazenda_id]) { porFaz[r.fazenda_id] = []; if (r.fazenda_id !== W.faz) ordem.push(r.fazenda_id); } porFaz[r.fazenda_id].push(r); });
    var opts = ordem.filter(function (id) { return porFaz[id]; }).map(function (id) {
      var f = fazDe(id);
      return '<optgroup label="' + esc(f ? f.nome : 'Outra fazenda') + '">' + porFaz[id].slice(0, 15).map(function (r) {
        return '<option value="' + esc(r.id) + '">' + esc(nomeRecCop(r)) + ' · ' + curta(r.data_prevista || '') + ' · ' + esc(talDe(r).slice(0, 3).join(', ') + (talDe(r).length > 3 ? '…' : '')) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
    return '<div class="campo ag-copiar"><label>📋 Copiar produtos e doses de outra aplicação</label><select data-w="copprod"><option value="">Escolher aplicação…</option>' + opts + '</select></div>';
  }
  function novoW(fid) {
    return { passo: 1, id: null, faz: fid, safra: safraPadrao(), tal: [], op: '', prods: [], calda: 100, tanque: 3000, data: hoje(), resp: '', obs: '', mostrar: true,
      rep: 0, total: 1, aviso: 3, repMan: false, num: 1, origem: null, feito: {}, prox: {}, modelo: '', parte: {} };
  }
  function wDeRec(r) {
    var d = dd(r);
    return { passo: 1, id: r.id, faz: r.fazenda_id, safra: r.safra || '', tal: talDe(r).slice(), op: r.operacao, prods: cp(prodsDe(r)), calda: d.calda || 100, tanque: d.tanque || 3000, dae: d.dae || 0,
      data: r.data_prevista || hoje(), resp: d.resp || '', obs: d.obs || '', mostrar: !!r.mostrar, aplicRel: !!d.aplicRel, rep: Number(d.rep) || 0, total: Number(d.total) || 1, aviso: d.aviso == null ? 3 : Number(d.aviso),
      repMan: true, num: Number(d.num) || 1, origem: null, feito: cp(feitoDe(r)), prox: cp(proxDe(r)), modelo: '', parte: cp(d.parte || {}) };
  }
  function prodCat(nome) { return ST.produtos.filter(function (p) { return p.nome === nome; })[0]; }

  /* ---------------- zoom nos mapas de seleção: botões + / −, pinça e arrastar ---------------- */
  var ZW = 1000, MZ = { k: 1, x: 0, y: 0, id: '' }, zFeito = false, zGest = null, zSupr = 0;
  function zoomDe(id) { if (MZ.id !== id) MZ = { k: 1, x: 0, y: 0, id: id }; return MZ; }
  // número da parcela: só aparece quando fica legível na tela (letra de 7 px ou mais)
  function estPq(fs, escala, encosta) {
    var f = escala > 0 ? Math.min(fs, 20 / escala) : fs;   // ampliando muito, a letra não passa de 20 px na tela
    return 'font-size:' + f.toFixed(2) + 'px;stroke-width:' + (f * 0.16).toFixed(2) + 'px' + (encosta || fs * escala < 7 ? ';display:none' : '');
  }
  // número que encostaria no nome do bloco (letra do nome: a mesma conta do CSS de .ag-mapa text)
  function pqEncosta(x, y, fs, n, dt, gps, k) {
    var fg = 24 * (0.6 + 0.4 * k) / k, w = 0.62 * fs * n, h = fs * 1.1;
    if (dt) { var t = w; w = h; h = t; }
    return gps.some(function (g) { return Math.abs(g.x - x) * 2 < 0.62 * fg * g.n + fg * 0.4 + w && Math.abs(g.y - y) * 2 < fg * 1.2 + h; });
  }
  function zParcelas(svg) {
    var ts = svg.querySelectorAll('text.pq'); if (!ts.length) return;
    var vb = svg.viewBox.baseVal, lg = svg.getBoundingClientRect().width, e = vb && vb.width && lg ? lg / vb.width : 0;
    if (!e) return;
    var gps = [].map.call(svg.querySelectorAll('text.pb'), function (t) { return { x: Number(t.getAttribute('x')), y: Number(t.getAttribute('y')), n: t.textContent.length }; });
    [].forEach.call(ts, function (t) {
      var fs = Number(t.getAttribute('data-fs')) || 0;
      t.setAttribute('style', estPq(fs, e, pqEncosta(Number(t.getAttribute('x')), Number(t.getAttribute('y')), fs, t.textContent.length, t.hasAttribute('data-dt'), gps, MZ.k)));
    });
  }
  function zAplica(svg) {
    var z = MZ, H = Number(svg.getAttribute('data-h')) || 600, vw = ZW / z.k, vh = H / z.k;
    z.x = Math.max(0, Math.min(ZW - vw, z.x)); z.y = Math.max(0, Math.min(H - vh, z.y));
    svg.setAttribute('viewBox', z.x.toFixed(1) + ' ' + z.y.toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1));
    svg.style.setProperty('--zk', z.k.toFixed(2));
    svg.style.touchAction = z.k > 1 ? 'none' : 'pan-y';
    zParcelas(svg);
  }
  // posição de um ponto da tela dentro da área visível do mapa (0 a 1) e escala em px por unidade
  function zPonto(svg, cx, cy) {
    var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, s = Math.min(r.width / vb.width, r.height / vb.height) || 1;
    var ox = (r.width - vb.width * s) / 2, oy = (r.height - vb.height * s) / 2;
    return { fx: Math.max(0, Math.min(1, ((cx - r.left - ox) / s) / vb.width)), fy: Math.max(0, Math.min(1, ((cy - r.top - oy) / s) / vb.height)), s: s };
  }
  function zZoom(svg, k2, fx, fy) {
    var z = MZ, H = Number(svg.getAttribute('data-h')) || 600, vw = ZW / z.k, vh = H / z.k;
    k2 = Math.max(1, Math.min(10, k2));
    var px = z.x + vw * fx, py = z.y + vh * fy;
    z.k = k2; z.x = px - (ZW / k2) * fx; z.y = py - (H / k2) * fy;
    zAplica(svg);
  }
  function zoomIniciar() {
    if (zFeito) return; zFeito = true;
    var st = document.createElement('style');
    st.textContent = '.ag-zw{position:relative}.ag-zb{position:absolute;right:6px;top:6px;display:flex;flex-direction:column;gap:6px}' +
      '.ag-zb button{width:40px;height:40px;border-radius:10px;border:1px solid #cfd8d2;background:rgba(255,255,255,.96);font-size:21px;font-weight:700;line-height:1;color:#146034;box-shadow:0 1px 4px rgba(0,0,0,.18);padding:0;cursor:pointer}' +
      '.ag-mapa svg{touch-action:pan-y;user-select:none;-webkit-user-select:none}.ag-mapa .ag-poly{stroke-width:calc(3px / var(--zk,1))}.ag-mapa .ag-poly.on{stroke-width:calc(4px / var(--zk,1))}' +
      '.ag-mapa text{font-size:calc(24px * (0.6 + 0.4 * var(--zk,1)) / var(--zk,1));stroke-width:calc(4px / var(--zk,1))}';
    document.head.appendChild(st);
    var svgDe = function (n) { return n && n.closest ? n.closest('.ag-zw') && n.closest('.ag-zw').querySelector('svg') : null; };
    document.addEventListener('click', function (ev) {
      if (Date.now() - zSupr < 450 && ev.target.closest && ev.target.closest('.ag-zw')) { ev.stopPropagation(); ev.preventDefault(); return; }
      var b = ev.target.closest ? ev.target.closest('[data-z]') : null; if (!b) return;
      var svg = svgDe(b); if (!svg) return; ev.stopPropagation(); ev.preventDefault();
      var a = b.getAttribute('data-z');
      if (a === 'reset') zZoom(svg, 1, 0.5, 0.5); else zZoom(svg, MZ.k * (a === 'in' ? 1.7 : 1 / 1.7), 0.5, 0.5);
    }, true);
    var dist = function (t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); };
    document.addEventListener('touchstart', function (ev) {
      var svg = ev.target.closest ? ev.target.closest('.ag-zw svg') : null; if (!svg) { zGest = null; return; }
      var t = ev.touches;
      if (t.length === 2) {
        var m = zPonto(svg, (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2), H = Number(svg.getAttribute('data-h')) || 600;
        zGest = { svg: svg, tipo: 'pinca', d0: dist(t), k0: MZ.k, px: MZ.x + (ZW / MZ.k) * m.fx, py: MZ.y + (H / MZ.k) * m.fy, mov: true };
      } else if (t.length === 1) {
        zGest = { svg: svg, tipo: 'arrasta', sx: t[0].clientX, sy: t[0].clientY, x0: MZ.x, y0: MZ.y, mov: false };
      }
    }, { passive: true });
    document.addEventListener('touchmove', function (ev) {
      var g = zGest; if (!g) return; var t = ev.touches, H = Number(g.svg.getAttribute('data-h')) || 600;
      if (g.tipo === 'pinca' && t.length === 2) {
        ev.preventDefault();
        var m = zPonto(g.svg, (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2);
        var k2 = Math.max(1, Math.min(10, g.k0 * dist(t) / (g.d0 || 1)));
        MZ.k = k2; MZ.x = g.px - (ZW / k2) * m.fx; MZ.y = g.py - (H / k2) * m.fy; zAplica(g.svg);
      } else if (g.tipo === 'arrasta' && t.length === 1) {
        var dx = t[0].clientX - g.sx, dy = t[0].clientY - g.sy;
        if (Math.abs(dx) + Math.abs(dy) > 8) g.mov = true;
        if (MZ.k > 1 && g.mov) {
          ev.preventDefault();
          var s = zPonto(g.svg, 0, 0).s;
          MZ.x = g.x0 - dx / s; MZ.y = g.y0 - dy / s; zAplica(g.svg);
        }
      }
    }, { passive: false });
    var fim = function (ev) { if (zGest && zGest.mov && MZ.k > 1) zSupr = Date.now(); if (!ev.touches || !ev.touches.length) zGest = null; };
    document.addEventListener('touchend', fim, { passive: true }); document.addEventListener('touchcancel', fim, { passive: true });
    // computador: roda do mouse amplia, arrastar move
    document.addEventListener('wheel', function (ev) {
      var svg = ev.target.closest ? ev.target.closest('.ag-zw svg') : null; if (!svg) return;
      ev.preventDefault(); var m = zPonto(svg, ev.clientX, ev.clientY); zZoom(svg, MZ.k * (ev.deltaY < 0 ? 1.25 : 0.8), m.fx, m.fy);
    }, { passive: false });
    var mouse = null;
    document.addEventListener('mousedown', function (ev) {
      var svg = ev.target.closest ? ev.target.closest('.ag-zw svg') : null; if (!svg || MZ.k <= 1) return;
      mouse = { svg: svg, sx: ev.clientX, sy: ev.clientY, x0: MZ.x, y0: MZ.y, mov: false };
    });
    document.addEventListener('mousemove', function (ev) {
      if (!mouse) return; var dx = ev.clientX - mouse.sx, dy = ev.clientY - mouse.sy;
      if (Math.abs(dx) + Math.abs(dy) > 5) mouse.mov = true;
      if (mouse.mov) { var s = zPonto(mouse.svg, 0, 0).s; MZ.x = mouse.x0 - dx / s; MZ.y = mouse.y0 - dy / s; zAplica(mouse.svg); }
    });
    document.addEventListener('mouseup', function () { if (mouse && mouse.mov) zSupr = Date.now(); mouse = null; });
  }

  // ponto para escrever o nome do talhão: um só por talhão, mesmo em várias partes (no centro da maior parte).
  // talhão dividido em parcelas (3 ou mais partes juntas, que cobrem pelo menos 30% da caixa em volta delas):
  // o nome vai no meio do conjunto. Partes espalhadas (mesmo nome em lugares diferentes) seguem como antes.
  function grupoParcelas(g) {
    var polys = !g || g.type !== 'MultiPolygon' ? [] : (g.coordinates || []);
    if (polys.length < 3) return null;
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, soma = 0;
    polys.forEach(function (rings) {
      var r = rings && rings[0]; if (!r || r.length < 3) return;
      var a = 0;
      for (var i = 0, j = r.length - 1; i < r.length; j = i++) {
        a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
        if (r[i][0] < x0) x0 = r[i][0]; if (r[i][0] > x1) x1 = r[i][0]; if (r[i][1] < y0) y0 = r[i][1]; if (r[i][1] > y1) y1 = r[i][1];
      }
      soma += Math.abs(a / 2);
    });
    var caixa = (x1 - x0) * (y1 - y0);
    if (!(caixa > 0) || soma < caixa * 0.3) return null;
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, a: soma, x0: x0, x1: x1, y0: y0, y1: y1 };
  }
  function rotulosParte(g) {
    var gp = grupoParcelas(g); if (gp) return [{ x: gp.x, y: gp.y, a: gp.a }];
    var polys = !g ? [] : g.type === 'Polygon' ? [g.coordinates] : (g.coordinates || []), l = [];
    polys.forEach(function (rings) {
      var r = rings && rings[0]; if (!r || !r.length) return;
      var a = 0, cx = 0, cy = 0;
      for (var i = 0, j = r.length - 1; i < r.length; j = i++) { var f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += f; cx += (r[j][0] + r[i][0]) * f; cy += (r[j][1] + r[i][1]) * f; }
      if (Math.abs(a) < 1e-14) { cx = 0; cy = 0; r.forEach(function (p) { cx += p[0]; cy += p[1]; }); l.push({ x: cx / r.length, y: cy / r.length, a: 0 }); }
      else l.push({ x: cx / (3 * a), y: cy / (3 * a), a: Math.abs(a / 2) });
    });
    var max = l.reduce(function (m, p) { return Math.max(m, p.a); }, 0);
    return l.filter(function (p) { return p.a === max; }).slice(0, 1);
  }
  function mapaSVG(f, sel, act, feitos, cores) {
    var feats = (f && f.talhoes && f.talhoes.features) || [], minX = 180, minY = 90, maxX = -180, maxY = -90;
    var each = function (ft, cb) { var g = ft.geometry; if (!g) return; (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(cb); };
    feats.forEach(function (ft) { each(ft, function (rings) { rings.forEach(function (rg) { rg.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }); }); }); });
    if (maxX < minX) return '';
    var dx = (maxX - minX) || 0.001, dy = (maxY - minY) || 0.001; minX -= dx * 0.03; maxX += dx * 0.03; minY -= dy * 0.03; maxY += dy * 0.03;
    var Wd = 1000, H = Math.max(300, Math.round(Wd * ((maxY - minY) / (maxX - minX)) * Math.cos((minY + maxY) / 2 * Math.PI / 180)));
    var px = function (l) { return (l - minX) / (maxX - minX) * Wd; }, py = function (l) { return H - (l - minY) / (maxY - minY) * H; };
    var z = zoomDe((f && f.id) || ''), zvw = Wd / z.k, zvh = H / z.k;
    z.x = Math.max(0, Math.min(Wd - zvw, z.x)); z.y = Math.max(0, Math.min(H - zvh, z.y));
    var grp = {}, pqs = [], escala = Math.max(280, Math.min(window.innerWidth - 40, 900)) / zvw;   // px da tela por unidade (estimado: o desenho ainda não entrou)
    var s = '<div class="ag-zw"><svg viewBox="' + z.x.toFixed(1) + ' ' + z.y.toFixed(1) + ' ' + zvw.toFixed(1) + ' ' + zvh.toFixed(1) + '" data-h="' + H + '" style="--zk:' + z.k.toFixed(2) + (z.k > 1 ? ';touch-action:none' : '') + '"><rect width="' + Wd + '" height="' + H + '" fill="#F1F4F2"/>', txt = '';
    feats.forEach(function (ft) {
      var nome = (ft.properties && ft.properties.nome) || '', on = sel.indexOf(nome) >= 0, d = '', cx = 0, cy = 0, n = 0;
      each(ft, function (rings) {
        d += rings.map(function (rg, ri) { if (ri === 0) rg.forEach(function (q) { cx += px(q[0]); cy += py(q[1]); n++; }); return 'M' + rg.map(function (q) { return px(q[0]).toFixed(1) + ',' + py(q[1]).toFixed(1); }).join('L') + 'Z'; }).join(' ');
      });
      var cr = cores && cores[nome];
      s += '<path class="ag-poly' + (on ? ' on' : '') + (feitos && feitos.indexOf(nome) >= 0 ? ' feito' : '') + '" data-a="' + (act || 'wtog') + '" data-v="' + esc(nome) + '" d="' + d + '"' +
        (cores ? ' style="fill:' + (cr ? cr.fill : '#E3E8E5') + ';cursor:default"' : '') + '/>';
      // parcela de bloco dividido: só o número, do tamanho da parcela (aparece ao ampliar); o nome do bloco vai uma vez no meio
      var pr = ft.properties || {};
      if (pr.parcela_de && pr.parcela) {
        var G = grp[pr.parcela_de] || (grp[pr.parcela_de] = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }), bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
        each(ft, function (rings) { (rings[0] || []).forEach(function (q) { var x = px(q[0]), y = py(q[1]); bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }); });
        G.x0 = Math.min(G.x0, bx0); G.x1 = Math.max(G.x1, bx1); G.y0 = Math.min(G.y0, by0); G.y1 = Math.max(G.y1, by1);
        var tn = String(pr.parcela), dt = (bx1 - bx0) < (by1 - by0) * 0.7, lw = dt ? by1 - by0 : bx1 - bx0, lh = dt ? bx1 - bx0 : by1 - by0;
        var fsP = Math.min(16, lw * 0.8 / (0.62 * tn.length), lh * 0.8), cxP = (bx0 + bx1) / 2, cyP = (by0 + by1) / 2;
        if (fsP > 0.5) pqs.push({ x: cxP, y: cyP, fs: fsP, t: tn, dt: dt });
        return;
      }
      // o nome em cada parte do talhão (a informação extra só na maior parte)
      rotulosParte(ft.geometry).forEach(function (pt, ip) {
        var tx = px(pt.x).toFixed(0), ty = py(pt.y).toFixed(0);
        txt += '<text x="' + tx + '" y="' + ty + '" text-anchor="middle">' + (on ? '✔ ' : '') + esc(nome) +
          (cores && ip === 0 ? '<tspan x="' + tx + '" dy="26" style="font-size:21px">' + esc(cr ? cr.txt : '—') + '</tspan>' : '') + '</text>';
      });
    });
    var gps = [];
    Object.keys(grp).forEach(function (de) { var G = grp[de]; if (G.x1 > G.x0) gps.push({ x: (G.x0 + G.x1) / 2, y: (G.y0 + G.y1) / 2, n: de.length, t: de }); });
    pqs.forEach(function (q) {
      txt += '<text class="pq" data-fs="' + q.fs.toFixed(2) + '"' + (q.dt ? ' data-dt="1"' : '') + ' x="' + q.x.toFixed(1) + '" y="' + q.y.toFixed(1) + '" text-anchor="middle" dominant-baseline="central"' +
        (q.dt ? ' transform="rotate(-90 ' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + ')"' : '') + ' style="' + estPq(q.fs, escala, pqEncosta(q.x, q.y, q.fs, q.t.length, q.dt, gps, z.k)) + '">' + esc(q.t) + '</text>';
    });
    gps.forEach(function (g) { txt += '<text class="pb" x="' + g.x.toFixed(0) + '" y="' + g.y.toFixed(0) + '" text-anchor="middle" dominant-baseline="central">' + esc(g.t) + '</text>'; });
    return s + txt + '</svg><div class="ag-zb"><button type="button" data-z="in" title="Ampliar">+</button><button type="button" data-z="out" title="Reduzir">−</button><button type="button" data-z="reset" title="Mapa inteiro">⤢</button></div></div>';
  }

  // outras recomendações (mesma fazenda e safra) que pegam só uma parte deste talhão
  function outrasParte(W, n) {
    return ST.recs.filter(function (r) { return r.id !== W.id && r.fazenda_id === W.faz && (r.safra || '') === (W.safra || '') && talDe(r).indexOf(n) >= 0 && dd(r).parte && dd(r).parte[n]; })
      .map(function (r) { return { op: r.operacao, ha: Number(dd(r).parte[n]) || 0 }; });
  }
  function parteLimpa(W) { var o = {}; (W.tal || []).forEach(function (n) { if (W.parte && W.parte[n]) o[n] = W.parte[n]; }); return o; }
  function blocoParte(W, f) {
    if (!W.tal.length) return '';
    var tl = talhoesDe(f);
    return '<div class="ag-sec"><b>Área em cada talhão</b><small>Deixe em branco para o talhão inteiro. Se a aplicação for só em parte, digite os ha; depois faça outra recomendação para o restante.</small>' +
      W.tal.map(function (n) {
        var t = tl.filter(function (x) { return x.nome === n; })[0] || { ha: 0 }, outras = outrasParte(W, n);
        var resta = Math.round((t.ha - outras.reduce(function (s, o) { return s + o.ha; }, 0)) * 10) / 10;
        return '<div class="linha2" style="align-items:end;margin-top:8px"><div class="campo"><label>' + esc(n) + ' · ' + fmt(t.ha) + ' ha</label><input inputmode="decimal" data-w="parte" data-t="' + esc(n) +
          '" placeholder="' + fmt(t.ha) + '" value="' + (W.parte && W.parte[n] ? String(W.parte[n]).replace('.', ',') : '') + '"></div>' +
          (outras.length && resta > 0 && resta < t.ha ? '<button class="ag-chip" data-a="wresto" data-v="' + esc(n) + '">Usar o restante (' + fmt(resta) + ' ha)</button>' : '') + '</div>' +
          outras.map(function (o) { return '<small>Já em outra recomendação: ' + esc(o.op) + ' · ' + fmt(o.ha) + ' ha</small>'; }).join('');
      }).join('') + '</div>';
  }

  function pintarWiz() {
    var W = R.W, f = fazDe(W.faz), ha = haDe(f, W.tal, W.parte), h = '';
    var passos = ['Onde', 'O quê', 'Quando'].map(function (n, i) { return '<div class="ag-passo' + (W.passo === i + 1 ? ' on' : '') + (W.passo > i + 1 ? ' ok' : '') + '"><b>' + (W.passo > i + 1 ? '✔' : i + 1) + '</b>' + n + '</div>'; }).join('');
    h += '<div class="ag-passos">' + passos + '</div>';
    if (W.passo === 1) {
      var culturas = {}; ST.plantio.forEach(function (r) { if (r.fazenda_id === W.faz && (r.safra || '') === (W.safra || '') && r.cultura) culturas[r.cultura] = 1; });
      h += '<div class="campo"><label>Fazenda</label><select data-w="faz">' + opcoesFaz(W.faz) + '</select></div>' +
        '<div class="ag-dica">👆 Toque nos talhões do mapa para marcar onde vai a aplicação.</div><div class="ag-mapa">' + mapaSVG(f, W.tal) + '</div>' +
        '<div class="ag-chips"><button class="ag-chip" data-a="wtodos">Todos</button>' + Object.keys(culturas).map(function (k) {
          return '<button class="ag-chip" data-a="wcult" data-v="' + k + '">Só ' + esc((NOME_CULT[k] || k).toLowerCase()) + '</button>'; }).join('') + '<button class="ag-chip" data-a="wlimpar">Limpar</button></div>' +
        '<div class="ag-resumo-ha"><b>' + W.tal.length + '</b> talhão(ões) · <b>' + fmt(ha) + '</b> ha</div>' + blocoParte(W, f);
    } else if (W.passo === 2) {
      if (W.origem) { var ro = recDe(W.origem.id); h += '<div class="ag-seq">🔁 <b>' + esc(ordTxt(W.op, W.num)) + '</b> em ' + esc(W.tal.join(', ')) + ', data prevista <b>' + curta(W.data) + '</b> (intervalo de ' + W.rep + ' dias). A anterior foi com <b>' + esc(prodsDe(ro).map(function (p) { return p[0]; }).join(' + ')) + '</b>. Escolha os produtos desta: podem ser outros, só a data segue o intervalo.</div>'; }
      if (!ST.produtos.length) h += '<div class="ag-sec"><b>Seu catálogo de produtos está vazio</b><small>Carregue uma lista inicial (herbicidas, fungicidas, adubos…) e ajuste depois.</small><button class="btn secundario" data-a="padrao">Carregar lista inicial</button></div>';
      h += blocoCopiarProds(W);
      h += '<label class="ag-l">Comece por um modelo pronto (você ajusta depois)</label><div class="ag-chips">' + Object.keys(MODELOS).map(function (m) {
        return '<button class="ag-chip' + (W.modelo === m ? ' on' : '') + '" data-a="wmodelo" data-v="' + esc(m) + '">' + esc(m) + '</button>'; }).join('') + '<button class="ag-chip" data-a="wbranco">Em branco</button></div>';
      h += W.prods.map(function (p, i) {
        var tem = ST.produtos.some(function (x) { return x.nome === p[0]; });
        var opts = TIPOS.map(function (tp) {
          var l = ST.produtos.filter(function (x) { return (x.tipo || 'Outro') === tp; }); if (!l.length) return '';
          return '<optgroup label="' + tp + '">' + l.map(function (x) { return '<option value="' + esc(x.nome) + '"' + (x.nome === p[0] ? ' selected' : '') + '>' + esc(x.nome) + '</option>'; }).join('') + '</optgroup>';
        }).join('') + (p[0] && !tem ? '<option value="' + esc(p[0]) + '" selected>' + esc(p[0]) + '</option>' : '');
        return '<div class="ag-prod"><div class="ag-pt"><b class="ag-ord">' + (i + 1) + '</b><select data-w="prod" data-i="' + i + '"><option value="">Escolher produto…</option>' + opts + '</select>' +
          '<div class="ag-mv"><button data-a="wmover" data-v="' + i + '|-1">↑</button><button data-a="wmover" data-v="' + i + '|1">↓</button><button data-a="wdel" data-v="' + i + '">✕</button></div></div>' +
          '<div class="ag-dose"><button data-a="wdose" data-v="' + i + '|-1">−</button><input inputmode="decimal" data-w="dose" data-i="' + i + '" value="' + String(p[1]).replace('.', ',') + '">' +
          '<select data-w="un" data-i="' + i + '">' + UNIDADES.map(function (u) { return '<option' + (u === p[2] ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select>' +
          '<button data-a="wdose" data-v="' + i + '|1">+</button><div class="ag-tot">' + (ha ? 'total <b>' + volTotal(p[1] * ha, p[2]) + '</b>' : '—') + '</div></div></div>';
      }).join('');
      h += '<div class="ag-duas"><button class="btn secundario" data-a="waddprod">+ Adicionar produto</button><button class="btn secundario" data-a="novoprod">Cadastrar produto novo</button></div>';
      if (W.prods.some(function (p) { return liquido(p[2]); })) {
        var hat = W.tanque / (W.calda || 1);
        h += '<div class="ag-sec azul"><b>💧 Calda</b><div class="linha2" style="margin-top:6px"><div class="campo"><label>Vazão (L/ha)</label><input inputmode="numeric" data-w="calda" value="' + W.calda + '"></div>' +
          '<div class="campo"><label>Tanque do pulverizador (L)</label><input inputmode="numeric" data-w="tanque" value="' + W.tanque + '"></div></div>' +
          '<div class="ag-chips">' + [2000, 2500, 3000, 4000].map(function (v) { return '<button class="ag-chip' + (Number(W.tanque) === v ? ' on' : '') + '" data-a="wtanque" data-v="' + v + '">Jacto ' + v.toLocaleString('pt-BR') + ' L</button>'; }).join('') + '</div>' +
          '<small>Cada tanque cobre <b>' + fmt(hat, 0) + ' ha</b>' + (ha ? ' · ' + tanques(ha, hat, W.calda) : '') + '. Por tanque cheio, na ordem de mistura:</small>' +
          W.prods.filter(function (p) { return p[0]; }).map(function (p, i) { return '<div class="ag-mix"><span>' + (i + 1) + '. ' + esc(p[0]) + '</span><em>' + fmt(p[1] * hat, p[1] * hat < 10 ? 2 : 1) + ' ' + esc(unid(p[2])) + '</em></div>'; }).join('') + '</div>';
      }
    } else {
      var livre = !!W.opLivre || (!!W.op && OPS.indexOf(W.op) < 0);
      var op = W.op || 'Dessecação', resps = (cad().responsaveis || []).map(function (x) { return x.nome; });
      if (W.resp && resps.indexOf(W.resp) < 0) resps.unshift(W.resp);
      h += '<div class="linha2"><div class="campo"><label>Operação</label><select data-w="op">' + OPS.map(function (o) { return '<option' + (!livre && o === op ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '<option value="__outra"' + (livre ? ' selected' : '') + '>✏️ Escrever outra…</option></select>' + (livre ? '<input data-w="oplivre" placeholder="Digite a operação (ex.: Dessecação pré-plantio)" value="' + esc(W.op) + '" style="margin-top:6px">' : '') + '</div>' +
        '<div class="campo"><label>Data prevista</label><input type="date" data-w="data" value="' + esc(W.data) + '"></div></div>' +
        '<div class="campo"><label>Ou programar por DAE (dias após a emergência)</label><input inputmode="numeric" data-w="dae" placeholder="Ex.: 25" value="' + (W.dae || '') + '"></div>' +
        '<div class="ag-chips">' + [15, 20, 25, 30, 35, 40, 45, 50].map(function (v) { return '<button class="ag-chip' + (W.dae === v ? ' on' : '') + '" data-a="wdae" data-v="' + v + '">DAE ' + v + '</button>'; }).join('') + '</div>' +
        (W.dae && W.daeMsg ? '<div class="ag-dica">📆 ' + esc(W.daeMsg) + '</div>' : '') +
        '<div class="linha2"><div class="campo"><label>Quem aplica</label><select data-w="resp"><option value="">—</option>' + resps.map(function (n) { return '<option' + (n === W.resp ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label>Safra</label><select data-w="safra">' + opcoesSafra(W.safra) + '</select></div></div>' +
        '<div class="ag-rep"><label class="ag-sw"><input type="checkbox" data-w="repon"' + (W.rep > 0 ? ' checked' : '') + '> 🔁 Faz parte de uma sequência (1º, 2º, 3º fungicida…)</label>' +
        (W.rep > 0 ? '<div class="ag-g3"><div class="campo"><label>Próxima em (dias)</label><input inputmode="numeric" data-w="rep" value="' + W.rep + '"></div><div class="campo"><label>Nº de aplicações</label><input inputmode="numeric" data-w="total" value="' + W.total + '"></div><div class="campo"><label>Avisar (dias antes)</label><input inputmode="numeric" data-w="aviso" value="' + W.aviso + '"></div></div>' +
          '<div class="ag-dica">⏱ A contagem começa quando você marcar “aplicada”. Ex.: aplicou em ' + curta(W.data) + ' → a próxima (podem ser outros produtos) vence em <b>' + curta(addDias(W.data, W.rep)) + '</b>, e o alerta aparece aqui e no relatório do cliente ' + W.aviso + ' dia(s) antes.</div>' : '') + '</div>' +
        '<div class="campo"><label>Observação para a aplicação</label><textarea rows="2" data-w="obs" placeholder="Ex.: aplicar com vento abaixo de 10 km/h">' + esc(W.obs) + '</textarea></div>' +
        '<label class="ag-sw"><input type="checkbox" data-w="mostrar"' + (W.mostrar ? ' checked' : '') + '> Mostrar no relatório do cliente <small style="color:#6B7B72;font-weight:400">(no app da fazenda e do operador aparece sempre)</small></label>' +
        (W.mostrar ? '<label class="ag-sw ag-sw2"><input type="checkbox" data-w="aplicrel"' + (W.aplicRel ? ' checked' : '') + '> Mostrar também depois de aplicada <small style="color:#6B7B72;font-weight:400">(sem marcar, a aplicação concluída sai do relatório)</small></label>' : '') +
        '<div class="ag-sec"><b>Resumo</b><small>' + esc(op) + ' · ' + esc(f ? f.nome : '') + '</small>' +
        (W.rep > 0 ? '<small>🔁 ' + esc(ordTxt(op, W.num)) + ' de ' + W.total + ' · próxima ' + W.rep + ' dias depois · avisa ' + W.aviso + ' dia(s) antes</small>' : '') +
        '<small>' + esc(W.tal.join(', ')) + ' · <b>' + fmt(ha) + ' ha</b></small>' +
        W.prods.filter(function (p) { return p[0]; }).map(function (p, i) { return '<small>' + (i + 1) + '. ' + esc(p[0]) + ' · ' + doseTxt(p[1]) + ' ' + esc(p[2]) + ' → <b>' + volTotal(p[1] * ha, p[2]) + '</b></small>'; }).join('') + '</div>';
    }
    h += '<div class="ag-rodape">' + (W.passo > 1 ? '<button class="btn secundario" data-a="wvoltar">← Voltar</button>' : '') +
      (W.passo < 3 ? '<button class="btn" data-a="wprox">Continuar →</button>' : '<button class="btn" data-a="wsalvar">' + (W.id ? 'Salvar alterações' : 'Salvar recomendação') + '</button>') + '</div>';
    pintar(tR, W.origem ? 'Programar ' + ordTxt(W.op, W.num) : (W.id ? 'Editar recomendação' : W.copia ? 'Copiar recomendação' : 'Nova recomendação'), 'Passo ' + W.passo + ' de 3', '', h);
  }

  function wProx() {
    var W = R.W;
    if (W.passo === 1 && !W.tal.length) { toast('Toque em pelo menos um talhão do mapa'); return; }
    if (W.passo === 2 && !W.prods.filter(function (p) { return p[0]; }).length) { toast('Escolha ao menos um produto'); return; }
    W.passo++;
    if (W.passo === 3 && !W.repMan) {
      var iv = 0; W.prods.forEach(function (p) { var c = prodCat(p[0]); if (c && Number(c.intervalo_dias) > iv) iv = Number(c.intervalo_dias); });
      W.rep = iv; W.total = iv ? 3 : 1;
    }
    pintarWiz(); topoRolagem(tR);
  }

  function wSalvar() {
    var W = R.W;
    if (!W.tal.length) { toast('Escolha os talhões'); return; }
    var prods = W.prods.filter(function (p) { return p[0]; }).map(function (p) { return [p[0], p[1], p[2]]; });
    if (!prods.length) { toast('Escolha ao menos um produto'); return; }
    var antes = W.id ? recDe(W.id) : null;
    var r = {
      id: W.id || novoId('rc'), fazenda_id: W.faz, safra: W.safra || '', operacao: W.op || 'Dessecação', data_prevista: W.data, mostrar: !!W.mostrar,
      dados: { tal: W.tal.slice(), dae: W.dae || 0, prods: prods, calda: W.calda, tanque: W.tanque, resp: W.resp, obs: W.obs, rep: W.rep, num: W.num || 1, total: W.total, aviso: W.aviso,
        feito: antes ? cp(feitoDe(antes)) : {}, prox: antes ? cp(proxDe(antes)) : {}, parte: parteLimpa(W), aplicRel: !!W.aplicRel }
    };
    if (antes) { Object.keys(r.dados.feito).forEach(function (t) { if (r.dados.tal.indexOf(t) < 0) delete r.dados.feito[t]; }); }
    if (W.origem) {
      var o = recDe(W.origem.id);
      if (o) { var od = dd(o); od.prox = od.prox || {}; W.origem.tal.forEach(function (t) { od.prox[t] = r.id; }); salvarRecLocal(o); }
    }
    if (r.dados.dae > 0) { r.dados.datas = datasTal(r); } else delete r.dados.datas;
    salvarRecLocal(r);
    ST.ult.safra = r.safra; R.faz = r.fazenda_id; ST.ult.faz = R.faz; gravar();
    R.W = null; R.id = r.id; R.view = 'det'; pintarRecs(); topoRolagem(tR);
    toast('Recomendação salva');
  }

  function aplicaDae(n) {
    var W = R.W;
    if (!(n > 0)) { W.dae = 0; return; }
    W.dae = n;
    // uma data para cada talhão, pela emergência dele (ou plantio + 5 dias)
    var lista = W.tal.map(function (t) {
      var p = linhaPlantio(W.faz, W.safra, t), b = baseDae(W.faz, W.safra, t);
      return b ? { t: t, d: addDias(b, n), est: !(p && p.data_emerg) } : { t: t, d: '' };
    });
    var com = lista.filter(function (x) { return x.d; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    if (!com.length) { W.daeMsg = 'Nenhum talhão escolhido tem data de plantio ou emergência. Informe em 🌱 Plantio.'; pintarWiz(); return; }
    W.data = com[0].d;   // a primeira: ordena a lista e serve para talhão sem plantio
    var sem = lista.filter(function (x) { return !x.d; }).map(function (x) { return x.t; });
    W.daeMsg = 'DAE ' + n + ', uma data por talhão: ' + com.map(function (x) { return x.t + ' ' + curta(x.d) + (x.est ? '*' : ''); }).join(' · ') +
      (com.some(function (x) { return x.est; }) ? '. * sem emergência informada: plantio + ' + EMERG_APOS_PLANTIO + ' dias' : '') +
      (sem.length ? '. Sem plantio (fica ' + curta(W.data) + '): ' + sem.join(', ') : '') + '.';
    pintarWiz();
  }
  function entradaWiz(el) {
    var W = R.W, w = el.dataset.w, i = Number(el.dataset.i);
    if (w === 'faz') { W.faz = el.value; W.tal = []; ST.ult.faz = W.faz; gravar(); pintarWiz(); return; }
    if (w === 'copprod') {
      var rc = recDe(el.value); if (!rc) return;
      W.prods = cp(prodsDe(rc)).filter(function (p) { return p && p[0]; }); W.calda = dd(rc).calda || W.calda; W.tanque = dd(rc).tanque || W.tanque; W.modelo = '';
      pintarWiz(); toast('Copiado de ' + nomeRecCop(rc) + ': ' + W.prods.map(function (p) { return p[0]; }).join(' + ')); return;
    }
    if (w === 'prod') {
      var c = prodCat(el.value); W.prods[i][0] = el.value;
      if (c) { W.prods[i][1] = Number(c.dose) || 0; W.prods[i][2] = c.unidade || 'L/ha'; }
      pintarWiz(); return;
    }
    if (w === 'parte') {
      var tn = el.dataset.t, hv = numBR(el.value), tt = talhoesDe(fazDe(W.faz)).filter(function (x) { return x.nome === tn; })[0] || { ha: 0 };
      W.parte = W.parte || {};
      if (hv > 0 && hv < tt.ha) W.parte[tn] = Math.round(hv * 10) / 10; else delete W.parte[tn];
      pintarWiz(); return;
    }
    if (w === 'dose') { W.prods[i][1] = numBR(el.value); pintarWiz(); return; }
    if (w === 'un') { W.prods[i][2] = el.value; pintarWiz(); return; }
    if (w === 'calda') { W.calda = numBR(el.value) || 100; pintarWiz(); return; }
    if (w === 'tanque') { W.tanque = numBR(el.value) || 3000; pintarWiz(); return; }
    if (w === 'op') { if (el.value === '__outra') { W.opLivre = true; W.op = ''; pintarWiz(); var xo = document.querySelector('[data-w="oplivre"]'); if (xo) xo.focus(); return; } W.opLivre = false; W.op = el.value; return; }
    if (w === 'oplivre') { W.op = el.value; return; }
    if (w === 'dae') { aplicaDae(parseInt(el.value, 10)); return; }
    if (w === 'data') { var tinhaDae = W.dae; W.dae = 0; W.data = el.value; if (W.rep > 0 || tinhaDae) pintarWiz(); return; }
    if (w === 'resp') { W.resp = el.value; return; }
    if (w === 'safra') { W.safra = el.value; return; }
    if (w === 'obs') { W.obs = el.value; return; }
    if (w === 'mostrar') { W.mostrar = el.checked; pintarWiz(); return; }
    if (w === 'aplicrel') { W.aplicRel = el.checked; return; }
    if (w === 'repon') { W.repMan = true; W.rep = el.checked ? (W.rep || 14) : 0; W.total = el.checked ? Math.max(W.total, 2) : 1; pintarWiz(); return; }
    if (w === 'rep' || w === 'total' || w === 'aviso') {
      W.repMan = true; var v = parseInt(el.value, 10) || 0;
      W[w] = Math.max(w === 'aviso' ? 0 : 1, v); if (w === 'total' && W.total < 2) W.total = 2; pintarWiz();
    }
  }

  function cliqueWiz(a, v) {
    var W = R.W, p;
    if (a === 'wtog') { var k = W.tal.indexOf(v); if (k >= 0) W.tal.splice(k, 1); else W.tal.push(v); pintarWiz(); return true; }
    if (a === 'wtodos') { W.tal = talhoesDe(fazDe(W.faz)).map(function (t) { return t.nome; }); pintarWiz(); return true; }
    if (a === 'wlimpar') { W.tal = []; pintarWiz(); return true; }
    if (a === 'wresto') {
      var tw = talhoesDe(fazDe(W.faz)).filter(function (x) { return x.nome === v; })[0] || { ha: 0 };
      var jaw = outrasParte(W, v).reduce(function (s, o) { return s + o.ha; }, 0), rw = Math.round((tw.ha - jaw) * 10) / 10;
      W.parte = W.parte || {}; if (rw > 0 && rw < tw.ha) W.parte[v] = rw; else delete W.parte[v];
      pintarWiz(); return true;
    }
    if (a === 'wcult') {
      var nomes = ST.plantio.filter(function (r) { return r.fazenda_id === W.faz && (r.safra || '') === (W.safra || '') && r.cultura === v; }).map(function (r) { return r.talhao; });
      W.tal = talhoesDe(fazDe(W.faz)).map(function (t) { return t.nome; }).filter(function (n) { return nomes.indexOf(n) >= 0; }); pintarWiz(); return true;
    }
    if (a === 'wdae') { aplicaDae(Number(v)); return true; }
    if (a === 'wmodelo') { var m = MODELOS[v]; W.modelo = v; W.opLivre = false; W.op = m[0]; W.prods = cp(m[1]); pintarWiz(); return true; }
    if (a === 'wbranco') { W.modelo = ''; W.prods = []; pintarWiz(); return true; }
    if (a === 'waddprod') { W.prods.push(['', 1, 'L/ha']); pintarWiz(); return true; }
    if (a === 'wdel') { W.prods.splice(Number(v), 1); pintarWiz(); return true; }
    if (a === 'wmover') { p = v.split('|'); var i = Number(p[0]), j = i + Number(p[1]); if (j >= 0 && j < W.prods.length) { var x = W.prods[i]; W.prods[i] = W.prods[j]; W.prods[j] = x; pintarWiz(); } return true; }
    if (a === 'wdose') {
      p = v.split('|'); var q = W.prods[Number(p[0])], passo = q[1] >= 50 ? 10 : q[1] >= 5 ? 0.5 : q[1] >= 1 ? 0.1 : 0.05;
      q[1] = Math.max(0, Math.round((q[1] + Number(p[1]) * passo) * 100) / 100); pintarWiz(); return true;
    }
    if (a === 'wtanque') { W.tanque = Number(v); pintarWiz(); return true; }
    if (a === 'wprox') { wProx(); return true; }
    if (a === 'wvoltar') { W.passo--; pintarWiz(); topoRolagem(tR); return true; }
    if (a === 'wsalvar') { wSalvar(); return true; }
    if (a === 'padrao') { carregarPadrao().then(pintarWiz); return true; }
    if (a === 'novoprod') { modalProduto(null, function (pr) { W.prods.push([pr.nome, Number(pr.dose) || 1, pr.unidade || 'L/ha']); pintarWiz(); }); return true; }
    return false;
  }

  /* ----- catálogo de produtos ----- */
  async function carregarPadrao() {
    var ja = {}; ST.produtos.forEach(function (p) { ja[p.nome] = 1; });
    PADRAO.forEach(function (x) {
      if (ja[x[0]]) return;
      var pr = { id: novoId('pr'), nome: x[0], tipo: x[1], ingrediente: x[2], dose: x[3], unidade: x[4], intervalo_dias: x[5] };
      ST.produtos.push(pr); ST.fila.push({ rota: '/api/agro/produto', corpo: pr });
    });
    gravar(); if (navigator.onLine) await descarregar();
    toast('Lista inicial carregada');
  }

  function pintarCatalogo() {
    var h = '<button class="btn" data-a="pnovo">+ Novo produto</button>';
    if (!ST.produtos.length) h += '<div class="aviso" style="margin-top:10px">Catálogo vazio.</div><button class="btn secundario" data-a="padrao">Carregar lista inicial</button>';
    TIPOS.forEach(function (tp) {
      var l = ST.produtos.filter(function (p) { return (p.tipo || 'Outro') === tp; }); if (!l.length) return;
      h += '<h2>' + tp + '</h2>' + l.map(function (p) {
        return '<div class="lista-item" data-a="pedit" data-v="' + esc(p.id) + '"><div class="txt"><b>' + esc(p.nome) + '</b><span>' + esc(p.ingrediente || '') + '</span></div>' +
          '<span class="badge">' + doseTxt(Number(p.dose) || 0) + ' ' + esc(p.unidade) + (Number(p.intervalo_dias) ? ' · ' + p.intervalo_dias + ' d' : '') + '</span></div>';
      }).join('');
    });
    pintar(tR, 'Produtos', ST.produtos.length + ' no catálogo', '', h);
  }

  function modalProduto(p, depois) {
    var novo = !p; p = p || { id: novoId('pr'), nome: '', tipo: 'Fungicida', ingrediente: '', dose: 1, unidade: 'L/ha', intervalo_dias: 0 };
    var ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>' + (novo ? 'Novo produto' : 'Editar produto') + '</h3>' +
      '<div class="campo"><label>Nome</label><input id="pdNome" value="' + esc(p.nome) + '" placeholder="Ex.: Fungicida duplo mix"></div>' +
      '<div class="linha2"><div class="campo"><label>Tipo</label><select id="pdTipo">' + TIPOS.map(function (t) { return '<option' + (t === p.tipo ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label>Unidade</label><select id="pdUn">' + UNIDADES.map(function (u) { return '<option' + (u === p.unidade ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="campo"><label>Ingrediente ativo</label><input id="pdIng" value="' + esc(p.ingrediente) + '"></div>' +
      '<div class="linha2"><div class="campo"><label>Dose padrão</label><input id="pdDose" inputmode="decimal" value="' + String(p.dose).replace('.', ',') + '"></div>' +
      '<div class="campo"><label>Intervalo (dias)</label><input id="pdInt" inputmode="numeric" value="' + (Number(p.intervalo_dias) || '') + '" placeholder="só p/ sequências"></div></div>' +
      '<button class="btn" data-m="ok">Salvar</button>' + (novo ? '' : '<button class="btn perigo" data-m="del">Excluir produto</button>') + '<button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m === 'del') {
        if (!confirm('Excluir este produto do catálogo?')) return;
        ST.produtos = ST.produtos.filter(function (x) { return x.id !== p.id; }); gravar(); enfileirar('/api/agro/produto/apagar', { id: p.id }); ov.remove(); pintarRecs(); return;
      }
      if (m !== 'ok') return;
      var nome = $('#pdNome', ov).value.trim(); if (!nome) { toast('Informe o nome'); return; }
      var pr = { id: p.id, nome: nome, tipo: $('#pdTipo', ov).value, ingrediente: $('#pdIng', ov).value.trim(), dose: numBR($('#pdDose', ov).value), unidade: $('#pdUn', ov).value, intervalo_dias: Math.round(numBR($('#pdInt', ov).value)) };
      var i = ST.produtos.findIndex(function (x) { return x.id === p.id; });
      if (i >= 0) ST.produtos[i] = pr; else ST.produtos.push(pr);
      gravar(); enfileirar('/api/agro/produto', pr); ov.remove();
      if (depois) depois(pr); else pintarRecs();
    };
  }

  /* ----- cliques das recomendações ----- */
  function cliqueRecs(a, v, alvo) {
    if (R.view === 'wiz' && cliqueWiz(a, v)) return;
    if (a === 'voltar') {
      if (R.view === 'wiz') {
        if (!confirm('Descartar esta recomendação?')) return;
        R.view = R.W && (R.W.id || R.W.copia) ? 'det' : 'lista'; R.W = null; pintarRecs(); return;
      }
      if (R.view === 'copiar') { R.view = 'det'; pintarRecs(); return; }
      if (R.inicio && (R.view === 'cal' || (R.view === 'det' && R.de !== 'cal'))) { R.inicio = false; tR.classList.add('oculto'); atualizarSino(); return; }
      if (R.view === 'det' || R.view === 'prods' || R.view === 'cal' || R.view === 'estoque') { R.view = (R.view === 'det' && R.de === 'cal') ? 'cal' : 'lista'; R.de = ''; pintarRecs(); return; }
      tR.classList.add('oculto'); return;
    }
    if (a === 'aba') { R.view = v; R.inicio = false; pintarRecs(); topoRolagem(tR); return; }
    if (a === 'entrada') { modalEntrada(null, v); return; }
    if (a === 'expest') {   // exportar o estoque (PDF ou planilha)
      if (!global.PlanoPDF || !global.PlanoPDF.exportarEstoque) { toast('Atualize o app para exportar'); return; }
      prepararLogoPdf(); var de = dadosEstoque(R.faz); de.logo = LOGO_PDF; de.empresa = typeof EMP_PDF !== 'undefined' && EMP_PDF ? EMP_PDF.empresa : '';
      global.PlanoPDF.exportarEstoque(de, toast, function (b, n) { return global.Sync.subirPdf(b, n); }); return;
    }
    if (a === 'prodest') { modalProdEstoque(v); return; }
    if (a === 'push') { ativarAvisos(); return; }
    if (a === 'editent') { modalEntrada((ST.estoque || []).filter(function (x) { return x.id === v; })[0], null); return; }
    if (a === 'calsel') { R.sel = v; pintarCalendario(); return; }
    if (a === 'novolemb') { menuMais(); return; }
    if (a === 'pdfplan') { modalPlano(); return; }
    if (a === 'abrirvis') {
      if (global.App && App.abrirRelatorio) { R.inicio = false; tR.classList.add('oculto'); atualizarSino(); App.abrirRelatorio(v); }
      return;
    }
    if (a === 'editlemb') { var lp = String(v).split('|'), le = (ST.lembretes || []).filter(function (x) { return x.id === lp[0]; })[0]; if (le) modalLembrete(le, lp[1]); return; }
    if (a === 'feitolemb') {
      var fp = String(v).split('|'), lf = (ST.lembretes || []).filter(function (x) { return x.id === fp[0]; })[0];
      if (lf) {
        // visita frequente: marca só aquele dia; as próximas continuam
        if (Number(lf.repetir) > 0 && fp[1]) salvarLemb(Object.assign({}, lf, { feitos: lstDias(lf.feitos).concat([fp[1]]) }));
        else salvarLemb(Object.assign({}, lf, { feito: 1 }));
        pintarRecs(); toast('Marcado como feito');
      }
      return;
    }
    if (a === 'calmes') { R.cm += Number(v); if (R.cm < 0) { R.cm = 11; R.cy--; } if (R.cm > 11) { R.cm = 0; R.cy++; } pintarCalendario(); return; }
    if (a === 'filtro') { R.filtro = v; pintarRecs(); return; }
    if (a === 'nova') { R.W = novoW(R.faz); R.view = 'wiz'; pintarRecs(); topoRolagem(tR); return; }
    if (a === 'abrirrec') { R.de = R.view; R.id = v; R.view = 'det'; pintarRecs(); topoRolagem(tR); return; }
    if (a === 'catalogo') { R.view = 'prods'; pintarRecs(); return; }
    if (a === 'padrao') { carregarPadrao().then(pintarRecs); return; }
    if (a === 'pnovo') { modalProduto(null, null); return; }
    if (a === 'pedit') { modalProduto(ST.produtos.filter(function (x) { return x.id === v; })[0], null); return; }
    if (a === 'aplicar') { modalAplicar(v); return; }
    if (a === 'desfazer') {
      // aplicado pelo operador (portal): guarda qual marca foi desfeita, senão ela voltaria do servidor
      var r = recDe(R.id), dx = dd(r);
      if (dx.feitoPorId && dx.feitoPorId[v]) { dx.desfeitos = (dx.desfeitos && !Array.isArray(dx.desfeitos)) ? dx.desfeitos : {}; dx.desfeitos[v] = dx.feitoPorId[v]; delete dx.feitoPorId[v]; }
      if (dx.feitoPor) delete dx.feitoPor[v];
      delete dx.feito[v]; salvarRecLocal(r); pintarOrdem(); return;
    }
    if (a === 'zap' || a === 'pdf') { compartilharOrdem(a); return; }
    if (a === 'editarrec') { R.W = wDeRec(recDe(R.id)); R.view = 'wiz'; pintarRecs(); topoRolagem(tR); return; }
    if (a === 'copiarrec') { R.copFaz = ''; R.view = 'copiar'; pintarRecs(); topoRolagem(tR); return; }
    if (a === 'copiarok') {
      var rc = recDe(R.id); if (!rc || !R.copFaz) return;
      R.W = wCopia(rc, R.copFaz); R.view = 'wiz'; pintarRecs(); topoRolagem(tR); return;
    }
    if (a === 'excluirrec') {
      if (!confirm('Excluir esta recomendação? Isso também tira do relatório do cliente.')) return;
      var id = R.id; ST.recs = ST.recs.filter(function (x) { return x.id !== id; }); gravar(); enfileirar('/api/agro/rec/apagar', { id: id });
      R.view = 'lista'; pintarRecs(); return;
    }
    if (a === 'prog') {
      var pr = v.split('|'), o = recDe(pr[0]); if (!o) return;
      var od = dd(o), tl = talDe(o).filter(function (t) { return feitoDe(o)[t] && !proxDe(o)[t] && venc(o, t) === pr[1]; });
      var W = novoW(o.fazenda_id);
      W.safra = o.safra || W.safra; W.tal = tl.slice(); W.op = o.operacao; W.data = pr[1] < hoje() ? hoje() : pr[1]; W.rep = Number(od.rep) || 0; W.total = Number(od.total) || 1;
      W.aviso = od.aviso == null ? 3 : Number(od.aviso); W.repMan = true; W.num = (Number(od.num) || 1) + 1; W.calda = od.calda || 100; W.tanque = od.tanque || 3000;
      W.resp = od.resp || ''; W.mostrar = !!o.mostrar; W.origem = { id: o.id, tal: tl.slice() }; W.passo = 2;
      W.parte = {}; tl.forEach(function (n) { if (od.parte && od.parte[n]) W.parte[n] = od.parte[n]; });
      R.W = W; R.view = 'wiz'; pintarRecs(); topoRolagem(tR);
    }
  }
  function mudancaRecs(el) {
    if (R.view === 'wiz' && el.dataset.w) { entradaWiz(el); return; }
    if (el.dataset.c === 'faz') { R.faz = el.value; ST.ult.faz = R.faz; gravar(); pintarRecs(); return; }
    if (el.dataset.c === 'copfaz') { R.copFaz = el.value; return; }
    if (el.dataset.a === 'mostrar') { var r = recDe(R.id); r.mostrar = el.checked; salvarRecLocal(r); toast(el.checked ? 'Vai aparecer no relatório do cliente' : 'Escondida do relatório do cliente'); pintarRecs(); }
    if (el.dataset.a === 'aplicrel') { var ra = recDe(R.id), da = dd(ra); da.aplicRel = el.checked; salvarRecLocal(ra); toast(el.checked ? 'Depois de aplicada, continua no relatório do cliente' : 'Depois de aplicada, sai do relatório do cliente'); }
  }

  /* ---------------- aviso no celular das próximas aplicações (Web Push) ----------------
     No iPhone só funciona com o app instalado na Tela de Início (iOS 16.4 ou mais novo).
     O servidor manda todo dia de manhã a lista das aplicações dos próximos dias. */
  function pushPossivel() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function ehIphone() { return /iPhone|iPad|iPod/.test(navigator.userAgent); }
  function instalado() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function pushLigado() { return pushPossivel() && Notification.permission === 'granted' && !!ST.push; }
  function chaveBytes(b) {
    var s = String(b).replace(/-/g, '+').replace(/_/g, '/'), bin = atob(s + '==='.slice((s.length + 3) % 4)), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function assinarPush() {
    var reg = await navigator.serviceWorker.ready;
    var sub = await reg.pushManager.getSubscription();
    if (!sub) { var k = await chamar('/api/push/chave'); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBytes(k.chave) }); }
    await chamar('/api/push/assinar', { assinatura: sub.toJSON() });
    ST.push = true; gravar();
  }
  // chamado direto no toque (o iPhone só pergunta a permissão dentro de um toque)
  function ativarAvisos() {
    if (!pushPossivel()) {
      toast(ehIphone() && !instalado()
        ? 'No iPhone, os avisos só funcionam com o app na Tela de Início: no Safari toque em Compartilhar → Adicionar à Tela de Início, e abra o app por lá.'
        : 'Este aparelho não aceita notificações do app.');
      return;
    }
    try { localStorage.setItem('vsl-push-perguntado', '1'); } catch (e) {}
    Notification.requestPermission().then(async function (perm) {
      if (perm !== 'granted') { toast('Notificações bloqueadas. Libere em Ajustes → Notificações → AMVS Relatório.'); return; }
      try {
        await assinarPush();
        await chamar('/api/push/teste', {});
        toast('🔔 Avisos ligados. Todo dia de manhã chegam as aplicações dos próximos dias.');
        if (R.view === 'lista' && !tR.classList.contains('oculto')) pintarRecs();
      } catch (e) { toast('Não deu para ligar os avisos: ' + (e.message || e)); }
    });
  }
  // aparelho já autorizado: confirma a assinatura no servidor uma vez por abertura (troca de conta, assinatura renovada)
  function conferirPush() {
    if (!pushPossivel() || Notification.permission !== 'granted' || !navigator.onLine) return;
    assinarPush().catch(function () { /* tenta na próxima abertura */ });
  }
  function cartaoPush() {
    // já ligado, ou já perguntado no aceite dos termos: não pergunta de novo
    if (pushLigado()) return '';
    try { if (localStorage.getItem('vsl-push-perguntado')) return ''; } catch (e) {}
    return '<div class="ag-push"><span>🔔 Receba no celular, toda manhã, as aplicações dos próximos dias — mesmo com o app fechado.</span>' +
      '<button class="btn" data-a="push">Ativar avisos</button></div>';
  }

  /* ---------------- aviso de novidade (módulos liberados) ---------------- */
  function nv() { ST.novo = ST.novo || {}; return ST.novo; }
  function temModulo() { return !!(ST.mod && (ST.mod.plantio || ST.mod.recomendacoes)); }
  function marcaVisto(k) { if (!nv()[k]) { nv()[k] = true; gravar(); } botoes(); }
  function pontoNovo() { var b = $('#btnMapa'); if (b) b.classList.toggle('ag-ponto', temModulo() && !nv().mapa); }
  // aparece no máximo 7 vezes (uma por abertura do app); depois nunca mais.
  // A contagem fica numa chave própria: não volta a zero se os dados do mapa forem refeitos.
  var MAX_AVISO = 7, LS_AVISO = 'vsl-aviso-novo';
  function vezesAviso() { try { return Number(localStorage.getItem(LS_AVISO)) || 0; } catch (e) { return MAX_AVISO; } }
  function contaAviso(n) { try { localStorage.setItem(LS_AVISO, String(n)); } catch (e) {} }
  function avisoAcabou() { return nv().fim || nv().aviso || vezesAviso() >= MAX_AVISO; }   // aviso: já tinha tocado em Entendi na versão antiga
  var avisoTimer = null;
  function avisoNovo() {
    if (avisoTimer || !temModulo() || avisoAcabou()) return;
    avisoTimer = setInterval(function () {
      if (!temModulo() || avisoAcabou()) { clearInterval(avisoTimer); avisoTimer = null; return; }
      var b = $('#btnMapa');
      // só aparece quando a pessoa está dentro do relatório da fazenda (nenhuma outra tela por cima)
      // (e só depois que o app terminou de abrir: antes disso a lista inicial ainda vai aparecer por cima)
      if (!window.__appPronto || !b || !b.offsetParent || document.getElementById('agNovo') || document.querySelector('.tela:not(.oculto)')) return;
      var l = []; if (ST.mod.plantio) l.push('<b>Plantio dos talhões</b>'); if (ST.mod.recomendacoes) l.push('<b>Recomendações</b>');
      var d = document.createElement('div'); d.id = 'agNovo'; d.className = 'ag-novo';
      d.innerHTML = '<div class="ag-novo-card"><div class="ag-novo-ic">🌱</div><h3>Novidade no app!</h3>' +
        '<p>Agora você pode usar ' + l.join(' e ') + ', tudo pelo mapa da fazenda.</p>' +
        '<p class="ag-novo-como">Como acessar: toque em <b>🗺️ Mapa</b> no topo da tela e escolha ' + (ST.mod.plantio ? '<b>🌱 Plantio</b>' : '') + (ST.mod.plantio && ST.mod.recomendacoes ? ' ou ' : '') + (ST.mod.recomendacoes ? '<b>📋 Recomendações</b>' : '') + '.</p>' +
        '<button class="btn" id="agNovoVer">Abrir o mapa</button><button class="btn secundario" id="agNovoOk">Entendi</button></div>';
      document.body.appendChild(d);
      contaAviso(vezesAviso() + 1);
      clearInterval(avisoTimer);   // uma vez por abertura do app
      var fecha = function () { d.remove(); };
      document.getElementById('agNovoOk').onclick = fecha;
      // abriu o mapa pelo aviso: já conhece a novidade, não precisa mais
      document.getElementById('agNovoVer').onclick = function () { nv().fim = true; gravar(); contaAviso(MAX_AVISO); fecha(); var m = $('#btnMapa'); if (m) m.click(); };
    }, 1500);
  }

  /* ---------------- botões dentro da tela "Mapa da visita" ---------------- */
  function botoes() {
    var c = $('#telaMapa .conteudo'); if (!c) return;
    var box = document.getElementById('agMapaAcoes');
    if (!box) {
      box = document.createElement('div'); box.id = 'agMapaAcoes'; box.className = 'ag-mapa-acoes';
      box.innerHTML = '<button class="btn secundario" id="btnAbrirPlantio">🌱 Plantio</button><button class="btn secundario" id="btnAbrirRecs">📋 Recomendações</button>';
      c.insertBefore(box, c.firstChild);
      document.getElementById('btnAbrirPlantio').onclick = abrirPlantio;
      document.getElementById('btnAbrirRecs').onclick = abrirRecs;
    }
    document.getElementById('btnAbrirPlantio').classList.toggle('oculto', !ST.mod.plantio);
    document.getElementById('btnAbrirRecs').classList.toggle('oculto', !ST.mod.recomendacoes);
    box.classList.toggle('oculto', !ST.mod.plantio && !ST.mod.recomendacoes);
    document.getElementById('btnAbrirPlantio').classList.toggle('novo', !!ST.mod.plantio && !nv().plantio);
    document.getElementById('btnAbrirRecs').classList.toggle('novo', !!ST.mod.recomendacoes && !nv().recs);
    // se a conta tem módulo marcado mas o app não conseguiu liberar, mostra o motivo (em vez de ficar mudo)
    var er = document.getElementById('agErro');
    var msg = '';
    if (!temModulo()) {
      if (ST.erroMod === 'sem login') msg = 'Este aparelho está sem login ativo (não é falta de internet). Entre de novo em Ajustes com seu e-mail e senha para liberar Plantio e Recomendações.';
      else if (ST.erroMod && ST.erroMod !== 'sem conexão') msg = 'Não consegui verificar os módulos desta conta (' + ST.erroMod + '). ' + (/401|sess/i.test(ST.erroMod) ? 'Saia da conta e entre de novo, em Ajustes.' : 'Feche e abra o app com internet.');
      else if (ST.erroMod === 'sem conexão') msg = 'Sem conexão com o servidor para liberar Plantio e Recomendações (' + (ST.erroDet || 'sem detalhe') + '). Abra o app com internet.';
      else if (ST.checado) msg = 'Plantio e Recomendações não estão liberados para a conta ' + (ST.email || '?') + '. Se deveria ter acesso, saia e entre de novo em Ajustes.';
    }
    if (msg) {
      if (!er) { er = document.createElement('div'); er.id = 'agErro'; er.className = 'ag-dica'; c.insertBefore(er, c.firstChild); }
      er.textContent = msg;
    } else if (er) { er.remove(); }
    pontoNovo(); avisoNovo(); atualizarSino();
  }

  /* ---------------- aviso de versão nova (o iPhone deixa o app aberto por dias) ---------------- */
  var BUILD = 'BUILD_ID=2026-10-18b;';
  var vVerif = 0;
  function verificarVersao() {
    if (!navigator.onLine || document.getElementById('agAtualiza') || Date.now() - vVerif < 60000) return;
    vVerif = Date.now();
    fetch('/?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var m = /BUILD_ID=([0-9a-z-]+);/.exec(t || '');
      if (!m || ('BUILD_ID=' + m[1] + ';') === BUILD || document.getElementById('agAtualiza')) return;
      var d = document.createElement('div'); d.id = 'agAtualiza';
      d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9998;background:#146034;color:#fff;border-radius:12px;padding:10px 12px;display:flex;align-items:center;gap:10px;font-size:14px;box-shadow:0 4px 16px rgba(0,0,0,.3)';
      d.innerHTML = '<span style="flex:1">🔄 Tem uma versão nova do app.</span><button style="background:#fff;color:#146034;border:0;border-radius:8px;padding:8px 12px;font-weight:700">Atualizar</button>';
      d.querySelector('button').onclick = function () { location.reload(); };
      document.body.appendChild(d);
    }).catch(function () { /* sem rede: tenta depois */ });
  }

  function ligarTela(el, clique, muda) {
    el.addEventListener('click', function (ev) {
      var n = ev.target.closest('[data-a]'); if (!n || !el.contains(n)) return;
      if (n.tagName === 'INPUT' || n.tagName === 'SELECT') return;
      clique(n.dataset.a, n.dataset.v, n);
    });
    el.addEventListener('change', function (ev) { var n = ev.target; if (n.tagName === 'INPUT' || n.tagName === 'SELECT' || n.tagName === 'TEXTAREA') muda(n); });
  }

  async function ligar() {
    carregar();
    var c = await Sync.conf(), uid = (await Sync.meuId()) || '';
    if ((c.email || '') !== (ST.email || '') || (uid && ST.uid && ST.uid !== uid)) { ST = { email: c.email || '', uid: uid, mod: { plantio: false, recomendacoes: false, admin: false }, plantio: [], recs: [], produtos: [], estoque: [], colheita: [], ciclos: [], fila: [], ult: {} }; gravar(); }
    else if (uid && !ST.uid) { ST.uid = uid; gravar(); }
    tP = criarTela('telaPlantio'); tR = criarTela('telaRecs');
    ligarTela(tP, cliquePlantio, mudancaPlantio); ligarTela(tR, cliqueRecs, mudancaRecs);
    // plantio: digitar nos campos de texto atualiza na hora, sem redesenhar a tela
    tR.addEventListener('input', function (ev) { var n = ev.target; if (R.W && n.dataset && n.dataset.w === 'obs') R.W.obs = n.value; if (R.W && n.dataset && n.dataset.w === 'oplivre') R.W.op = n.value; });
    tP.addEventListener('input', function (ev) {
      var n = ev.target;
      if (n.dataset && n.dataset.k && n.tagName === 'INPUT') entradaPlantio(n);
      if (n.dataset && n.dataset.x && P.ed && P.ed.extras) {   // plantio parcial: outra variedade do talhão
        var px = P.ed.extras[Number(n.dataset.i)]; if (!px) return;
        px[n.dataset.x] = n.dataset.x === 'ha' ? numBR(n.value) : n.value;
        if (n.dataset.x === 'sem_m' || n.dataset.x === 'sem_ha') {   // população: uma calcula a outra pelo espaçamento da linha de cima
          var espX = espDe(P.ed.cultura, P.ed.espac_cm);
          if (n.dataset.x === 'sem_m') { px.sem_m = numBR(n.value); px.sem_ha = px.sem_m && espX ? Math.round(px.sem_m * 10000 / (espX / 100)) : 0; }
          else { px.sem_ha = Math.round(numBR(n.value)); px.sem_m = px.sem_ha && espX ? Math.round(px.sem_ha * (espX / 100) / 10000 * 10) / 10 : 0; }
          var outro = tP.querySelector('[data-x="' + (n.dataset.x === 'sem_m' ? 'sem_ha' : 'sem_m') + '"][data-i="' + n.dataset.i + '"]');
          if (outro) outro.value = n.dataset.x === 'sem_m' ? (px.sem_ha ? fmt(px.sem_ha, 0) : '') : (px.sem_m ? String(px.sem_m).replace('.', ',') : '');
        }
        var rp = $('#agPartes', tP); if (rp) rp.innerHTML = resumoPartes(P.ed, talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome === P.nome; })[0] || { ha: 0 });
      }
      if (n.dataset && n.dataset.rg) { var ex = $('#agRegraEx', tP); if (ex) ex.textContent = exRegra(regraTela()); }
      if (n.dataset && n.dataset.n && P.novo) { P.novo[n.dataset.n] = n.value; var en = $('#agNovoEx', tP); if (en) en.textContent = exNovo(P.novo); }
      if (n.dataset && n.dataset.colh) {   // colheita: total na hora
        var ha = 0, sc = 0, f = fazDe(P.faz);
        tP.querySelectorAll('[data-colh]').forEach(function (i) { var v = numBR(i.value), t = talhoesDe(f).filter(function (x) { return x.nome === i.dataset.colh; })[0]; if (v && t) { ha += t.ha; sc += v * t.ha; } });
        var tot = $('#agColhTot', tP); if (tot) tot.textContent = ha ? '🌾 Média ' + fmt(sc / ha) + ' sc/ha · ' + fmt(sc, 0) + ' sacas em ' + fmt(ha) + ' ha' : 'Nenhuma colheita lançada ainda.';
      }
    });
    zoomIniciar();
    botoes();
    var bm = $('#btnMapa'); if (bm) bm.addEventListener('click', function () { marcaVisto('mapa'); atualizarModulos(); });
    window.addEventListener('online', function () { atualizarModulos().then(descarregar); verificarVersao(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { atualizarModulos().then(descarregar); verificarVersao(); } });
    atualizarModulos().then(function () { conferirPush(); return baixar(); });   // lembretes e visitas: todas as contas
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') atualizarSino(); });
    // tocou na notificação: abre direto a recomendação do aviso (ou as recomendações da fazenda dele).
    // Espera a conta e as fazendas carregarem (app fechado: antes abria a tela vazia, "Nenhuma fazenda com talhões")
    var abrirPeloAviso = function (q) {
      q = q || {};
      var n = 0, tl = document.getElementById('telaLista');
      var mostrar = function () {
        if (!ST.mod.recomendacoes) return;
        if (tl) tl.classList.add('oculto');
        abrirRecs();
        if (q.faz && fazDe(q.faz)) { R.faz = q.faz; pintarRecs(); }
        var r = q.rec ? ST.recs.filter(function (x) { return x.id === q.rec; })[0] : null;
        if (r) { R.faz = r.fazenda_id; R.de = 'lista'; R.id = r.id; R.view = 'det'; pintarRecs(); topoRolagem(tR); }
        return !!r;
      };
      var tenta = function () {
        if ((!fazendas().length || !ST.mod.recomendacoes) && ++n < 40) return setTimeout(tenta, 400);   // até ~16 s
        if (mostrar() || !q.rec) return;
        baixar().then(function () { if (!tR.classList.contains('oculto')) mostrar(); });   // recomendação nova: baixa e abre
      };
      tenta();
    };
    var qAviso = function (s) { var p = new URLSearchParams(s); return { rec: p.get('rec') || '', faz: p.get('faz') || '' }; };
    if (/[?&]abrir=recs/.test(location.search)) {
      var qa = qAviso(location.search);
      try { history.replaceState(null, '', location.pathname); } catch (e) {}
      setTimeout(function () { abrirPeloAviso(qa); }, 800);
    }
    if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', function (ev) { if (ev.data && ev.data.abrir === 'recs') abrirPeloAviso(ev.data); if (ev.data && ev.data.abrir === 'cal') abrirCalPeloAviso(); });
    // tocou no aviso das visitas/lembretes do dia: abre o calendário em hoje
    var abrirCalPeloAviso = function () { abrirCalendarioGeral(); };
    if (/[?&]abrir=cal/.test(location.search)) {
      try { history.replaceState(null, '', location.pathname); } catch (e) {}
      setTimeout(abrirCalPeloAviso, 1800);
    }
    prepararLogoPdf();
    setTimeout(verificarVersao, 4000);
  }

  // se algo impedir os módulos de iniciar, mostra o motivo na tela do mapa (em vez de ficar mudo)
  function falhaLigar(e) {
    try {
      var c = $('#telaMapa .conteudo'); if (!c) return;
      var er = document.getElementById('agErro');
      if (!er) { er = document.createElement('div'); er.id = 'agErro'; er.className = 'ag-dica'; c.insertBefore(er, c.firstChild); }
      er.textContent = 'Plantio e Recomendações não iniciaram neste aparelho (' + ((e && e.message) || e || 'erro') + '). Feche e abra o app; se continuar, me mande esta mensagem.';
    } catch (x) { /* nada a fazer */ }
  }

  global.Agro = { ligar: ligar, atualizarModulos: atualizarModulos, assinarPush: assinarPush, baixaVisita: baixaVisita, programadasEquipe: programadasEquipe };
  document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { ligar().catch(function (e) { falhaLigar(e); }); }, 400); });
})(window);
