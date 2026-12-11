/* ============================================================
   sync.js — conversa com o servidor (login, cadastro, relatórios)
   Tudo funciona offline: a fila fica no aparelho até a conexão voltar.
   ============================================================ */
(function (global) {
  'use strict';

  let rodando = false;
  const ouvintes = [];
  const emitir = (evt) => ouvintes.forEach(f => { try { f(evt); } catch (e) {} });

  /* A sessão fica guardada em dois lugares (banco do app + localStorage).
     Se um deles for limpo pelo navegador, o outro ainda mantém o login. */
  const CHAVE_LOCAL = 'vsl-sessao';

  function lerLocal() {
    try { return JSON.parse(localStorage.getItem(CHAVE_LOCAL) || 'null'); } catch (e) { return null; }
  }
  function gravarLocal(c) {
    try {
      localStorage.setItem(CHAVE_LOCAL, JSON.stringify({
        api: c.api || '', token: c.token || null, nome: c.nome || '', email: c.email || ''
      }));
    } catch (e) {}
  }

  async function conf() {
    let c = null;
    try { c = await DB.cfg('servidor'); } catch (e) { c = null; }
    c = c || {};
    const l = lerLocal();
    if (!c.token && l && l.token) {          // banco limpo: recupera do localStorage
      c.token = l.token;
      c.nome = c.nome || l.nome || '';
      c.email = c.email || l.email || '';
      if (!c.api && l.api) c.api = l.api;
      try { await DB.cfg('servidor', c); } catch (e) {}
    }
    if (!c.api) c.api = 'https://relatorio-vsl.vicktorlima17.workers.dev';
    return c;
  }

  async function salvarConf(novo) {
    const c = Object.assign(await conf(), novo || {});
    await DB.cfg('servidor', c);
    gravarLocal(c);
    return c;
  }

  async function chamar(rota, opcoes) {
    const o = opcoes || {};
    const c = await conf();
    const cab = Object.assign({}, o.headers || {});
    if (c.token) cab.Authorization = 'Bearer ' + c.token;

    // nunca deixa a tela travada esperando a rede
    const corte = new AbortController();
    const relogio = setTimeout(function () { corte.abort(); }, o.timeout || 20000);
    let r;
    try {
      r = await fetch(c.api.replace(/\/$/, '') + rota, {
        method: o.method || 'GET', headers: cab, body: o.body, signal: corte.signal
      });
    } catch (e) {
      clearTimeout(relogio);
      throw new Error(e.name === 'AbortError' ? 'servidor não respondeu' : 'sem conexão');
    }
    clearTimeout(relogio);
    const txt = await r.text();
    let j = null; try { j = JSON.parse(txt); } catch (e) {}
    if (r.status === 401) {
      // no login, 401 quer dizer e-mail/senha errados — não é sessão expirada
      if (rota === '/api/entrar' || rota === '/api/registrar') {
        const er = new Error((j && j.erro) || 'e-mail ou senha incorretos');
        er.precisaCodigo = !!(j && j.precisaCodigo);   // conta administradora: falta o código de confirmação
        throw er;
      }
      emitir({ tipo: 'sem-sessao' }); throw new Error('sessão expirada');
    }
    if (!r.ok) { const er = new Error((j && j.erro) || ('HTTP ' + r.status)); er.precisaCodigo = !!(j && j.precisaCodigo); throw er; }
    return j;
  }

  const comJson = (rota, dados, metodo) => chamar(rota, {
    method: metodo || 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados)
  });

  /* ---------------- conta ---------------- */

  async function entrar(email, senha) {
    const r = await comJson('/api/entrar', { email, senha });
    await salvarConf({ token: r.token, nome: r.nome, email: r.email });
    return r;
  }

  async function registrar(dados) {
    const r = await comJson('/api/registrar', dados);
    await salvarConf({ token: r.token, nome: r.nome, email: r.email });
    return r;
  }

  async function sair() {
    try { localStorage.removeItem(CHAVE_LOCAL); } catch (e) {}
    DB.setDono(null);
    await salvarConf({ token: null });
    await DB.cfg('cadastro', { produtores: [], fazendas: [], safras: [], responsaveis: [], em: null });
  }

  /* ---------------- de quem são os dados deste aparelho ---------------- */
  // id da conta que está logada (vem de dentro do token)
  async function meuId() {
    const c = await conf();
    if (!c || !c.token) return null;
    try {
      const corpo = String(c.token).split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
      const m = /"id":"([^"]+)"/.exec(atob(corpo + '==='.slice((corpo.length + 3) % 4)));
      return m ? m[1] : null;
    } catch (e) { return null; }
  }

  // Define o dono dos dados que aparecem agora e separa o que é de outra conta.
  // Relatórios antigos (sem dono) ficam com quem tem a fazenda/produtor deles no cadastro; os outros
  // ficam escondidos (não são apagados) e voltam quando a conta certa entrar.
  async function fixarDono() {
    const id = await meuId();
    DB.setDono(id);
    if (!id) return { id: null, mudou: false };
    const antes = await DB.cfg('ultimoDono');
    const mudou = !!antes && antes !== id;
    await DB.cfg('ultimoDono', id);
    const cad = mudou ? { fazendas: [], produtores: [] } : await cadastroLocal();   // na troca de conta o cadastro guardado ainda é o da outra
    const fz = new Set((cad.fazendas || []).map(function (f) { return f.id; }));
    const pr = new Set((cad.produtores || []).map(function (p) { return p.id; }));
    const temCad = fz.size > 0 || pr.size > 0;
    const mapa = {};
    for (const r of await DB.todos('relatorios')) {
      let d;
      if (r.dono && r.dono !== '?' && r.dono !== id) d = r.dono;                       // já é de outra conta
      else if (r.dono === id) d = id;
      else if ((r.fazenda_id && fz.has(r.fazenda_id)) || (r.produtor_id && pr.has(r.produtor_id))) d = id;
      else if (!r.fazenda_id && !r.produtor_id) d = temCad || !mudou ? id : '?';       // sem vínculo: fica com quem usa
      else if (temCad || mudou) d = '?';                                               // é de outra conta: esconde
      else d = r.dono;                                                                  // sem cadastro para julgar: não mexe
      mapa[r.id] = d;
      if (d !== undefined && d !== r.dono) { r.dono = d; await DB.putRaw('relatorios', r); }
    }
    for (const i of await DB.todos('itens')) {
      const d = mapa[i.relatorio_id];
      if (d !== undefined && i.dono !== d) { i.dono = d; await DB.putRaw('itens', i); }
    }
    return { id: id, mudou: mudou };
  }

  // Troca de conta: limpa só a identidade (empresa, logo, cadastro). Os relatórios ficam guardados no aparelho,
  // escondidos, até a conta deles entrar de novo.
  async function limparIdentidadeLocal() {
    const c = await conf();
    delete c.empresa; delete c.cidade; delete c.telefone; delete c.email; delete c.logo;
    await DB.cfg('servidor', c);
    await DB.cfg('cadastro', { produtores: [], fazendas: [], safras: [], responsaveis: [], em: null });
    await DB.cfg('ultimo', null);
  }

  // Outra conta entrou neste aparelho: zera tudo que era da conta anterior
  // (relatórios, fotos, identidade da empresa, cadastro). Mantém só o login e o endereço do servidor.
  async function limparDadosLocais() {
    for (const loja of ['relatorios', 'itens', 'midias']) await DB.limpar(loja);
    const c = await conf();
    delete c.empresa; delete c.cidade; delete c.telefone; delete c.email; delete c.logo;
    await DB.cfg('servidor', c);
    await DB.cfg('cadastro', { produtores: [], fazendas: [], safras: [], responsaveis: [], em: null });
    await DB.cfg('ultimo', null);
  }

  async function logado() {
    const c = await conf();
    return !!c.token;
  }

  async function quemSou() {
    const c = await conf();
    return { nome: c.nome || '', email: c.email || '', api: c.api };
  }

  /* ---------------- identidade da empresa ---------------- */

  async function salvarPerfil(perfil) {
    if (!(await logado())) return null;
    return comJson('/api/perfil', perfil);
  }

  async function baixarPerfil() {
    if (!(await logado())) return null;
    const r = await chamar('/api/perfil');
    return r.perfil || null;
  }

  /* ---------------- cadastro ---------------- */

  async function cadastroLocal() {
    const c = (await DB.cfg('cadastro')) || { produtores: [], fazendas: [], em: null };
    if (!c.safras) c.safras = [];
    if (!c.responsaveis) c.responsaveis = [];
    return c;
  }

  /* ---------- cadastro sem internet: fica no aparelho (fila) e sobe sozinho quando a conexão voltar ---------- */
  const semRede = (e) => /sem conex|não respondeu|failed to fetch|networkerror|load failed/i.test(String((e && e.message) || e));
  const idLocal = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const LISTA = { produtor: 'produtores', fazenda: 'fazendas', safra: 'safras', responsavel: 'responsaveis' };
  // a fila é de cada conta (outra conta entrando no aparelho não leva nem apaga o que é da primeira)
  async function filaCad() { const f = (await DB.cfg('cadastro_fila')) || {}; return ((f.porDono || {})[(await meuId()) || '?'] || []).slice(); }
  async function gravarFilaCad(itens) {
    const f = (await DB.cfg('cadastro_fila')) || {}, k = (await meuId()) || '?';
    f.porDono = f.porDono || {};
    if (itens.length) f.porDono[k] = itens; else delete f.porDono[k];
    await DB.cfg('cadastro_fila', f);
  }
  // o que ainda não subiu aparece por cima do cadastro guardado (com o selo "aguardando internet")
  function aplicarFila(cad, fila) {
    fila.forEach(function (x) {
      const lista = cad[LISTA[x.tipo]]; if (!lista) return;
      const id = x.op === 'apagar' ? x.id : x.dados.id, i = lista.findIndex(function (e) { return e.id === id; });
      if (x.op === 'apagar') { if (i >= 0) lista.splice(i, 1); return; }
      const reg = Object.assign({}, i >= 0 ? lista[i] : {}, x.dados, { pendente: true });
      if (x.tipo === 'fazenda') {
        const fs = (reg.talhoes && reg.talhoes.features) || [];
        reg.n_talhoes = fs.length; reg.area_ha = fs.reduce(function (s, t) { return s + ((t.properties && t.properties.area_ha) || 0); }, 0);
      }
      if (i >= 0) lista[i] = reg; else lista.push(reg);
    });
    return cad;
  }
  let salvoSemRede = false;   // o último cadastro ficou no aparelho (sem internet)
  async function guardarSemRede(tipo, dados) {
    const fila = await filaCad();
    dados = Object.assign({}, dados);
    const novo = !dados.id;
    if (novo) dados.id = idLocal(tipo === 'produtor' ? 'p' : 'f');
    const j = fila.findIndex(function (x) { return x.op === 'salvar' && x.tipo === tipo && x.dados.id === dados.id; });
    if (j >= 0) fila[j].dados = Object.assign({}, fila[j].dados, dados);   // feito sem internet e mudado de novo: junta
    else fila.push({ op: 'salvar', tipo: tipo, dados: dados, novo: novo });
    await gravarFilaCad(fila);
    await DB.cfg('cadastro', aplicarFila(await cadastroLocal(), fila));
    salvoSemRede = true; repetidoNoServidor = false;
    emitir({ tipo: 'cadastro' });
    return dados.id;
  }
  // troca o id do aparelho pelo do servidor (outro celular já tinha cadastrado o mesmo): fila e relatórios
  async function trocarIdCadastro(tipo, de, para, fila) {
    fila.forEach(function (x) {
      if (x.op === 'salvar' && x.tipo === tipo && x.dados.id === de) x.dados.id = para;
      if (x.op === 'apagar' && x.tipo === tipo && x.id === de) x.id = para;
      if (tipo === 'produtor' && x.op === 'salvar' && x.tipo === 'fazenda' && x.dados.produtor_id === de) x.dados.produtor_id = para;
    });
    const campo = tipo === 'produtor' ? 'produtor_id' : 'fazenda_id';
    for (const r of await DB.all('relatorios')) if (r[campo] === de) { r[campo] = para; await DB.put('relatorios', r); }
  }
  let emCad = false;
  async function sincronizarCadastro() {
    if (emCad || !navigator.onLine) return 0;
    const fila = await filaCad();
    if (!fila.length) return 0;
    emCad = true;
    let feitos = 0;
    try {
      while (fila.length) {
        const x = fila[0];
        try {
          if (x.op === 'apagar') await comJson('/api/apagar', { tipo: x.tipo, id: x.id });
          else {
            const r = await comJson(x.tipo === 'produtor' ? '/api/produtor' : '/api/fazenda', Object.assign({}, x.dados, { novo: !!x.novo }));
            if (r && r.id && r.id !== x.dados.id) await trocarIdCadastro(x.tipo, x.dados.id, r.id, fila);
          }
        } catch (e) {
          if (semRede(e) || /sess|401/i.test(String(e.message))) break;   // sem internet ou sem login: tenta na próxima
          console.log('cadastro recusado pelo servidor:', e.message);       // erro do próprio cadastro: não trava a fila
        }
        fila.shift(); feitos++;
        await gravarFilaCad(fila);
      }
    } finally { emCad = false; }
    if (feitos) { try { await baixarCadastro(); } catch (e) { /* fica o local */ } }
    return feitos;
  }

  // talhão que mudou de nome no servidor: ajusta uma vez as cópias do aparelho (mapa dos relatórios e talhão dos registros)
  // centro aproximado de um desenho (média dos pontos)
  function centroFt(ft) {
    let sx = 0, sy = 0, n = 0;
    (function anda(c) { if (!Array.isArray(c)) return; if (typeof c[0] === 'number' && typeof c[1] === 'number') { sx += c[0]; sy += c[1]; n++; return; } c.forEach(anda); })(ft && ft.geometry && ft.geometry.coordinates);
    return n ? [sx / n, sy / n] : null;
  }
  const nomeDe = function (p) { return String((p && (p.nome || p.name || p.Name || p.NOME)) || '').trim(); };
  // separar um talhão em partes (x.separar = {de, para:[...]}): cada desenho "de" no mapa copiado dos relatórios
  // recebe o nome do desenho mais perto no mapa atual da fazenda. Marca própria ('sep|'), porque o app antigo
  // marca a ordem como feita sem saber separar.
  async function aplicarSeparar(x, fazendas, feitos, rels) {
    const k = 'sep|' + x.chave + '|' + x.fazenda_id;
    if (feitos[k]) return;
    const fz = (fazendas || []).filter(function (f) { return f && f.id === x.fazenda_id; })[0];
    const alvo = fz && fz.talhoes && fz.talhoes.features ? fz.talhoes.features.filter(function (ft) { return x.separar.para.indexOf(nomeDe(ft && ft.properties)) >= 0; })
      .map(function (ft) { return { nome: nomeDe(ft.properties), c: centroFt(ft) }; }).filter(function (a) { return a.c; }) : [];
    if (!alvo.length) return;   // o mapa novo ainda não chegou: tenta na próxima vez
    for (const r of rels) {
      if (r.fazenda_id !== x.fazenda_id || !r.talhoes || !r.talhoes.features) continue;
      let n = 0;
      r.talhoes.features.forEach(function (ft) {
        const p = ft && ft.properties; if (!p || p.nome !== x.separar.de) return;
        const c = centroFt(ft); if (!c) return;
        let m = null, dm = Infinity;
        alvo.forEach(function (a) { const d = Math.pow(a.c[0] - c[0], 2) + Math.pow(a.c[1] - c[1], 2); if (d < dm) { dm = d; m = a; } });
        if (m) { p.nome = m.nome; n++; }
      });
      if (n) await DB.put('relatorios', r);
    }
    feitos[k] = new Date().toISOString();
  }

  // os desenhos com o nome "nome" viram um desenho só (MultiPolygon), com a área somada; devolve se mudou
  function umDesenho(gj, nome) {
    const fs = (gj && gj.features) || [];
    const l = fs.filter(function (ft) { return ft && ft.properties && ft.properties.nome === nome && ft.geometry && (ft.geometry.type === 'Polygon' || ft.geometry.type === 'MultiPolygon'); });
    if (l.length < 2) return false;
    let polys = [], ha = 0;
    l.forEach(function (ft) { polys = polys.concat(ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates); ha += Number(ft.properties.area_ha) || 0; });
    l[0].geometry = { type: 'MultiPolygon', coordinates: polys };
    l[0].properties.area_ha = Math.round(ha * 10000) / 10000;
    gj.features = fs.filter(function (ft) { return l.indexOf(ft) <= 0; });
    return true;
  }

  async function aplicarRenomeios(lista, fazendas) {
    if (!lista.length) return;
    const feitos = (await DB.cfg('renomeios_feitos')) || {};
    // unir: marca própria ('uni|'), porque o app antigo só troca o nome e já dá a ordem como feita
    const novos = lista.filter(function (x) { return x.separar ? !feitos['sep|' + x.chave + '|' + x.fazenda_id] : x.unir ? !feitos['uni|' + x.chave + '|' + x.fazenda_id] : !feitos[x.chave + '|' + x.fazenda_id]; });
    if (!novos.length) return;
    const rels = await DB.all('relatorios'), itens = await DB.all('itens');
    for (const x of novos) {
      if (x.separar) { await aplicarSeparar(x, fazendas, feitos, rels); continue; }
      const M = x.mapa || {}, troca = function (s) { return Object.prototype.hasOwnProperty.call(M, s) ? M[s] : s; };
      const ids = {};
      for (const r of rels) {
        if (r.fazenda_id !== x.fazenda_id) continue;
        ids[r.id] = 1;
        if (r.talhoes && r.talhoes.features) {
          let n = 0;
          r.talhoes.features.forEach(function (ft) { const p = ft && ft.properties; if (p && M[p.nome]) { p.nome = troca(p.nome); n++; } });
          if (x.unir && umDesenho(r.talhoes, x.unir)) n++;
          if (n) await DB.put('relatorios', r);
        }
      }
      for (const it of itens) {
        if (!ids[it.relatorio_id] || !M[it.talhao]) continue;
        it.talhao = troca(it.talhao);
        await DB.put('itens', it);
      }
      feitos[x.chave + '|' + x.fazenda_id] = new Date().toISOString();
      if (x.unir) feitos['uni|' + x.chave + '|' + x.fazenda_id] = feitos[x.chave + '|' + x.fazenda_id];
    }
    await DB.cfg('renomeios_feitos', feitos);
  }

  async function baixarCadastro() {
    // manda a versão dos mapas que o aparelho já tem: o servidor só devolve o KML das fazendas que mudaram
    const antes = await cadastroLocal(), guardado = {};
    (antes.fazendas || []).forEach(function (f) { if (f && f.id && f.talhoes && f.atualizado_em) guardado[f.id] = f; });
    const tenho = Object.keys(guardado).map(function (id) { return id + '~' + guardado[id].atualizado_em; }).join(',');
    const r = await chamar('/api/cadastro?kml_tenho=' + encodeURIComponent(tenho));
    const dados = { produtores: r.produtores || [], fazendas: r.fazendas || [], safras: r.safras || [], safra_atual: r.safra_atual || '', responsaveis: r.responsaveis || [], max_responsaveis: r.max_responsaveis || 4, logo_equipe: r.logo_equipe || '', em: new Date().toISOString() };
    dados.fazendas.forEach(function (f) {
      if (f.kml_igual) { f.talhoes = guardado[f.id] ? guardado[f.id].talhoes : null; delete f.kml_igual; return; }
      if (typeof f.talhoes === 'string' && f.talhoes) {
        try { f.talhoes = JSON.parse(f.talhoes); } catch (e) { f.talhoes = null; }
      }
    });
    await aplicarRenomeios(r.renomeios || [], dados.fazendas).catch(function () {});
    aplicarFila(dados, await filaCad());   // o que foi feito sem internet e ainda não subiu continua aparecendo
    await DB.cfg('cadastro', dados);
    emitir({ tipo: 'cadastro' });
    return dados;
  }

  async function salvarSafra(s) {
    const r = await comJson('/api/safra', s);
    await baixarCadastro();
    return r.id;
  }

  async function salvarResponsavel(nome) {
    const r = await comJson('/api/responsavel', { nome: nome });
    await baixarCadastro();
    return r.id;
  }

  let repetidoNoServidor = false;   // o último cadastro já existia na conta (outro aparelho tinha criado)

  // com internet vai direto para a nuvem; sem internet (ou se a conexão cair) fica no aparelho e sobe depois
  async function salvarCadastro(tipo, dados) {
    salvoSemRede = false;
    const pend = dados.id && (await filaCad()).some(function (x) { return x.op === 'salvar' && x.tipo === tipo && x.dados.id === dados.id; });
    if (navigator.onLine && !pend) {
      try {
        const r = await comJson(tipo === 'produtor' ? '/api/produtor' : '/api/fazenda', dados);
        repetidoNoServidor = !!r.repetido;
        await baixarCadastro();
        return r.id;
      } catch (e) { if (!semRede(e)) throw e; }
    }
    const id = await guardarSemRede(tipo, dados);
    if (navigator.onLine) sincronizarCadastro().catch(function () {});   // ainda na fila: tenta subir já
    return id;
  }
  async function salvarProdutor(p) { return salvarCadastro('produtor', p); }
  async function salvarFazenda(f) { return salvarCadastro('fazenda', f); }

  async function apagarCadastro(tipo, id) {
    let fila = await filaCad();
    // feito sem internet e ainda não subiu: só tira da fila
    const local = fila.some(function (x) { return x.op === 'salvar' && x.tipo === tipo && x.dados.id === id && x.novo; });
    if (!local && navigator.onLine) {
      try { await comJson('/api/apagar', { tipo, id }); await baixarCadastro(); return; }
      catch (e) { if (!semRede(e)) throw e; }
    }
    fila = fila.filter(function (x) { return !(x.op === 'salvar' && x.tipo === tipo && x.dados.id === id); });
    if (!local) fila.push({ op: 'apagar', tipo: tipo, id: id });
    await gravarFilaCad(fila);
    const cad = await cadastroLocal(), l = cad[LISTA[tipo]];
    if (l) { const i = l.findIndex(function (e) { return e.id === id; }); if (i >= 0) l.splice(i, 1); }
    await DB.cfg('cadastro', cad);
    emitir({ tipo: 'cadastro' });
  }

  /* ---------------- relatórios ---------------- */

  function payloadRel(rel) {
    return {
      id: rel.id, produtor_id: rel.produtor_id || null, fazenda_id: rel.fazenda_id || null,
      produtor: rel.produtor, fazenda: rel.fazenda, safra: rel.safra, servico: rel.servico,
      responsavel: rel.responsavel, data_inicio: rel.data_inicio, data_fim: rel.data_fim,
      observacoes: rel.observacoes, talhoes: rel.talhoes,
      status: rel.status, publicado_em: rel.publicado_em
    };
  }
  async function enviarRelatorio(rel) {
    await comJson('/api/relatorio', payloadRel(rel));
  }

  // Assinatura do que já foi enviado de cada relatório: se nada mudou e não há item pendente,
  // a rodada pula o relatório em vez de refazer uma chamada de rede por relatório a cada minuto.
  let sigs = null;
  async function carregarSigs() {
    if (sigs) return;
    try { sigs = (await DB.cfg('sigRel')) || {}; } catch (e) { sigs = {}; }
    if (!sigs._t || Date.now() - sigs._t > 6 * 3600 * 1000) sigs = { _t: Date.now() };   // a cada 6 h confere tudo de novo
  }
  async function salvarSigs() { try { await DB.cfg('sigRel', sigs); } catch (e) {} }

  /* Envia UM registro. Sempre lê o registro de novo no aparelho antes de enviar e antes de marcar "enviado":
     a rodada de envio pode durar minutos (fotos, sinal fraco) e, nesse tempo, a pessoa pode ter editado a
     observação/legenda ou apagado o registro. Antes, a cópia antiga guardada no começo da rodada era gravada
     por cima e a edição se perdia (no aparelho e na nuvem). Agora: apagado → não envia; editado durante o
     envio → continua na fila e sobe de novo com o texto novo. */
  async function enviarItem(ref) {
    const item = await DB.get('itens', ref.id);
    if (!item) return 'apagado';
    if (item.sync_state === 'ok') { Object.assign(ref, item); return 'ok'; }
    item.sync_state = 'enviando'; await DB.put('itens', item);
    const enviado = { legenda: item.legenda || '', talhao: item.talhao || null, talhao_id: item.talhao_id || null, pos: item.pos != null ? item.pos : null };
    let midia = item.midia || null;
    if (item.tipo !== 'texto' && !midia) {
      const blob = await DB.lerMidia(item.id);
      if (!blob) throw new Error('mídia ausente no aparelho');
      const r = await chamar('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': item.mime || 'application/octet-stream',
          'X-Item-Id': item.id, 'X-Rel-Id': item.relatorio_id
        },
        body: blob,
        timeout: 120000
      });
      midia = r.midia;
    }
    await comJson('/api/item', {
      id: item.id, relatorio_id: item.relatorio_id, tipo: item.tipo,
      legenda: item.legenda || '', midia: midia, mime: item.mime,
      duracao_s: item.duracao_s, bytes: item.bytes,
      lat: item.lat, lon: item.lon, precisao_m: item.precisao_m, altitude_m: item.altitude_m,
      talhao: item.talhao, talhao_id: item.talhao_id,
      capturado_em: item.capturado_em, ordem: item.ordem, pos: item.pos != null ? item.pos : null
    });
    const agora = await DB.get('itens', item.id);
    if (!agora) return 'apagado';                      // apagado enquanto subia: não volta para o aparelho
    const mudou = (agora.legenda || '') !== enviado.legenda || (agora.talhao || null) !== enviado.talhao ||
      (agora.talhao_id || null) !== enviado.talhao_id || (agora.pos != null ? agora.pos : null) !== enviado.pos;
    agora.midia = agora.midia || midia;
    agora.sync_state = mudou ? 'pendente' : 'ok';      // editado durante o envio: sobe de novo com o texto novo
    agora.erro = null;
    await DB.put('itens', agora);
    Object.assign(ref, agora);
    return agora.sync_state;
  }


  /* ---------------- liberar o aparelho depois de sincronizar ----------------
     A foto/vídeo fica guardada no aparelho até subir. Só depois de conferir que o
     arquivo está de fato na nuvem é que o original sai do aparelho (fica a miniatura). */

  // Endereço que vai nos links dos clientes: sempre o domínio próprio, mesmo que este aparelho
  // tenha aberto/instalado o app pelo endereço antigo (workers.dev).
  const DOMINIO_PUBLICO = 'https://amvs.ia.br';
  async function baseLink() {
    const c = await conf();
    let b = String(c.api || '').replace(/\/$/, '');
    try { if (/\.workers\.dev$/i.test(new URL(b).hostname)) b = DOMINIO_PUBLICO; } catch (e) {}
    return b || DOMINIO_PUBLICO;
  }
  function linkPublico(link) {
    return String(link || '').replace(/^https?:\/\/[^/]*\.workers\.dev/i, DOMINIO_PUBLICO);
  }

  // PDF gerado no celular → nuvem, para mandar o link pelo WhatsApp (celular que não compartilha arquivo)
  async function subirPdf(bytes, nome) {
    const r = await chamar('/api/pdf', { method: 'POST', headers: { 'Content-Type': 'application/pdf', 'X-Nome': encodeURIComponent(nome || 'relatorio.pdf') },
      body: new Blob([bytes], { type: 'application/pdf' }), timeout: 60000 });
    if (!r || !r.url) throw new Error('não subiu');
    return linkPublico(r.url);
  }

  async function urlMidia(item) {
    if (!item || !item.midia) return null;
    const c = await conf();
    return c.api.replace(/\/$/, '') + '/img/' + encodeURIComponent(item.midia);
  }

  async function estaNaNuvem(item) {
    try {
      const u = await urlMidia(item); if (!u) return false;
      const corte = new AbortController();
      const t = setTimeout(function () { corte.abort(); }, 15000);
      const r = await fetch(u, { signal: corte.signal, cache: 'no-store' });
      clearTimeout(t);
      const ok = r.ok;
      try { if (r.body) r.body.cancel(); } catch (e) {}
      return ok;
    } catch (e) { return false; }
  }

  function miniatura(blob) {
    return new Promise(function (res) {
      const u = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = function () {
        try {
          const lado = Math.max(im.naturalWidth, im.naturalHeight) || 1;
          const e = Math.min(1, 720 / lado);
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(im.naturalWidth * e));
          cv.height = Math.max(1, Math.round(im.naturalHeight * e));
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) {
            URL.revokeObjectURL(u);
            if (!b) return res(null);
            b.arrayBuffer().then(function (buf) { res({ bytes: buf, tipo: 'image/jpeg' }); }, function () { res(null); });
          }, 'image/jpeg', 0.72);
        } catch (e) { URL.revokeObjectURL(u); res(null); }
      };
      im.onerror = function () { URL.revokeObjectURL(u); res(null); };
      im.src = u;
    });
  }

  // Capa do link no WhatsApp: a primeira foto do relatório, reduzida (a prévia não carrega foto de vários MB).
  // Usa a foto (ou a miniatura) do aparelho; se ela não estiver aqui, baixa da nuvem uma vez.
  function reduzir(blob, lado) {
    return new Promise(function (res) {
      const u = URL.createObjectURL(blob), im = new Image();
      im.onload = function () {
        try {
          const e = Math.min(1, lado / (Math.max(im.naturalWidth, im.naturalHeight) || 1));
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(im.naturalWidth * e)); cv.height = Math.max(1, Math.round(im.naturalHeight * e));
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) { URL.revokeObjectURL(u); res(b); }, 'image/jpeg', 0.75);
        } catch (e) { URL.revokeObjectURL(u); res(null); }
      };
      im.onerror = function () { URL.revokeObjectURL(u); res(null); };
      im.src = u;
    });
  }
  async function garantirCapa(rel) {
    const fotos = (await DB.itensDoRelatorio(rel.id)).filter(function (i) { return i.tipo === 'foto' && i.midia && i.sync_state === 'ok'; });
    const primeira = fotos[0];
    if (!primeira || rel.capa_ok === primeira.id) return;
    let blob = (await DB.lerMidia(primeira.id)) || (await DB.lerMini(primeira.id));
    if (!blob) {
      const u = await urlMidia(primeira);
      const r = u ? await fetch(u) : null;
      blob = r && r.ok ? await r.blob() : null;
    }
    const leve = blob ? await reduzir(blob, 1000) : null;
    if (!leve) return;
    await chamar('/api/capa', { method: 'POST', headers: { 'Content-Type': 'image/jpeg', 'X-Item-Id': primeira.id, 'X-Rel-Id': rel.id }, body: leve, timeout: 60000 });
    const atual = await DB.get('relatorios', rel.id);
    if (atual) { atual.capa_ok = primeira.id; await DB.put('relatorios', atual); }
    rel.capa_ok = primeira.id;
  }

  async function liberarItem(item) {
    if (!item || item.tipo === 'texto' || item.sync_state !== 'ok' || !item.midia) return false;
    if (!(await DB.temOriginal(item.id))) return false;
    if (!(await estaNaNuvem(item))) return false;          // sem confirmação, o original fica
    let mini = null;
    if (item.tipo === 'foto') {
      const blob = await DB.lerMidia(item.id);
      mini = blob ? await miniatura(blob) : null;
      if (!mini) return false;                              // não deu para gerar a miniatura: não arrisca
    }
    await DB.liberarMidia(item.id, mini);
    return true;
  }

  // Traz de volta o que a conta já enviou para a nuvem e não está mais neste aparelho
  // (relatórios e registros; as fotos continuam na nuvem e aparecem de lá).
  async function restaurarDaNuvem() {
    if (!navigator.onLine) throw new Error('sem conexão');
    const j = await chamar('/api/restaurar');
    const locais = new Set((await DB.all('relatorios')).map(function (r) { return r.id; }));
    const novos = (j.relatorios || []).filter(function (r) { return !locais.has(r.id); });
    const ids = new Set(novos.map(function (r) { return r.id; }));
    let nRel = 0, nIt = 0;
    for (const r of novos) {
      let talh = r.talhoes;
      if (typeof talh === 'string') { try { talh = talh ? JSON.parse(talh) : null; } catch (e) { talh = null; } }
      await DB.put('relatorios', {
        id: r.id, produtor_id: r.produtor_id || null, fazenda_id: r.fazenda_id || null,
        produtor: r.produtor || '', fazenda: r.fazenda || '', safra: r.safra || '', servico: r.servico || '',
        responsavel: r.responsavel || '', data_inicio: r.data_inicio, data_fim: r.data_fim,
        observacoes: r.observacoes || '', talhoes: talh || null,
        status: r.status || 'rascunho', publicado_em: r.publicado_em || null,
        criado_em: r.criado_em || new Date().toISOString()
      });
      nRel++;
    }
    const jaTem = new Set((await DB.all('itens')).map(function (i) { return i.id; }));
    for (const i of (j.itens || [])) {
      if (!ids.has(i.relatorio_id) || jaTem.has(i.id)) continue;
      await DB.put('itens', Object.assign({}, i, { sync_state: 'ok', erro: null }));
      nIt++;
    }
    return {
      relatorios: nRel, itens: nIt,
      abertos: novos.filter(function (r) { return r.status !== 'publicado'; }).map(function (r) { return r.id; })
    };
  }

  async function liberarSincronizados() {
    if (!navigator.onLine) return 0;
    let n = 0;
    try {
      const todos = await DB.all('itens');
      for (const it of todos) { if (await liberarItem(it)) n++; }
    } catch (e) {}
    if (n) emitir({ tipo: 'liberado', n: n });
    return n;
  }

  // pausa enquanto o consultor muda a ordem das fotos (nada sobe no meio da troca)
  let pausado = false;
  function pausar(v) { pausado = !!v; }
  async function sincronizar(relIdOpcional) {
    if (pausado) return { pausado: true, enviados: 0, falhas: 0 };
    if (!(await logado())) { emitir({ tipo: 'sem-sessao' }); return { erro: 'sem-sessao' }; }
    if (!navigator.onLine) { emitir({ tipo: 'offline' }); return { erro: 'offline' }; }
    await sincronizarCadastro().catch(function () {});   // produtor/fazenda feitos sem internet antes dos relatórios
    // pedido de um relatório específico (ex.: acabou de salvar uma foto) espera a rodada em andamento
    // terminar, em vez de ser descartado e só subir no próximo minuto
    while (rodando) {
      if (!relIdOpcional) return { rodando: true };
      await new Promise(function (r) { setTimeout(r, 300); });
    }
    rodando = true; emitir({ tipo: 'inicio' });
    let enviados = 0, falhas = 0, refazer = false;
    try {
      await carregarSigs();
      const relatorios = await DB.all('relatorios');
      // o que está na fila de publicação vai primeiro
      relatorios.sort(function (a, b) { return (b.na_fila ? 1 : 0) - (a.na_fila ? 1 : 0); });
      for (const rel of relatorios) {
        if (relIdOpcional && rel.id !== relIdOpcional) continue;
        // 'preparando' = vídeo sendo reduzido no aparelho: sobe quando terminar
        const itens = (await DB.itensDoRelatorio(rel.id)).filter(i => i.sync_state !== 'ok' && i.sync_state !== 'preparando');
        const sig = JSON.stringify(payloadRel(rel));
        if (!itens.length && sigs[rel.id] === sig) {                   // nada mudou: não gasta rede
          try { await garantirCapa(rel); } catch (e) { /* tenta na próxima rodada */ }
          continue;
        }
        try { await enviarRelatorio(rel); sigs[rel.id] = sig; }
        catch (e) { falhas++; emitir({ tipo: 'erro', msg: e.message }); continue; }

        let prox = 0;
        const trabalhador = async function () {
          while (prox < itens.length) {
            const item = itens[prox++];
            try {
              emitir({ tipo: 'item', id: item.id, estado: 'enviando' });
              const res = await enviarItem(item);
              if (res === 'apagado') continue;
              if (res === 'pendente') { refazer = true; emitir({ tipo: 'item', id: item.id, estado: 'pendente' }); continue; }
              enviados++; emitir({ tipo: 'item', id: item.id, estado: 'ok' });
              try { await liberarItem(item); } catch (e) {}
            } catch (e) {
              // grava o erro no registro como está AGORA no aparelho (não na cópia do começo da rodada)
              const at = await DB.get('itens', item.id).catch(function () { return null; });
              if (at) { at.sync_state = 'erro'; at.erro = e.message; await DB.put('itens', at); }
              falhas++; emitir({ tipo: 'item', id: item.id, estado: 'erro', msg: e.message });
            }
          }
        };
        await Promise.all([trabalhador(), trabalhador(), trabalhador()]);   // até 3 itens ao mesmo tempo
        try { await garantirCapa(rel); } catch (e) { /* tenta na próxima rodada */ }
      }
    } finally {
      rodando = false;
      await salvarSigs();
      emitir({ tipo: 'fim', enviados, falhas });
    }
    // algum registro foi editado enquanto subia: nova rodada logo em seguida para levar o texto novo
    if (refazer) setTimeout(function () { sincronizar().catch(function () {}); }, 1500);
    return { enviados, falhas };
  }

  async function publicar(rel) {
    if (!(await logado())) throw new Error('entre na sua conta para publicar');
    // vídeo ainda esperando a redução: na hora de publicar vai o original, para não travar o envio
    for (const i of await DB.itensDoRelatorio(rel.id)) {
      if (i.sync_state === 'preparando') { i.sync_state = 'pendente'; await DB.put('itens', i); }
    }
    await sincronizar(rel.id);
    // registro editado enquanto subia (ou que ficou para trás sem erro): tenta de novo antes de desistir
    for (let n = 0; n < 2; n++) {
      const resto = (await DB.itensDoRelatorio(rel.id)).filter(i => i.sync_state !== 'ok');
      if (!resto.length || resto.some(i => i.sync_state === 'erro') || !navigator.onLine) break;
      await sincronizar(rel.id);
    }
    const pend = (await DB.itensDoRelatorio(rel.id)).filter(i => i.sync_state !== 'ok');
    if (pend.length) throw new Error(pend.length + ' item(ns) ainda não subiram. Tente de novo com internet.');

    rel.status = 'publicado';
    rel.publicado_em = new Date().toISOString();
    // término = dia em que o relatório foi fechado (se ficou na fila offline, o dia em que entrou na fila)
    rel.data_fim = diaLocal(rel.fila_desde || rel.publicado_em);
    rel.na_fila = false;
    await DB.put('relatorios', rel);
    await enviarRelatorio(rel);
    const r = await comJson('/api/publicar', { id: rel.id });
    return linkPublico(r.link);
  }

  /* ---------------- fila de publicação (offline) ----------------
     Sem internet o relatório é marcado como "na fila": fica fechado para
     edição, guardado no aparelho, e sobe sozinho quando a conexão voltar. */

  // dia (AAAA-MM-DD) no fuso do aparelho
  function diaLocal(iso) {
    const d = iso ? new Date(iso) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  async function marcarParaEnvio(rel) {
    rel.na_fila = true;
    rel.status = 'fila';
    rel.fila_desde = new Date().toISOString();
    rel.data_fim = diaLocal(rel.fila_desde);
    await DB.put('relatorios', rel);
    emitir({ tipo: 'fila', id: rel.id });
    return rel;
  }

  async function cancelarEnvio(rel) {
    rel.na_fila = false;
    rel.fila_desde = null;
    rel.status = 'rascunho';
    await DB.put('relatorios', rel);
    emitir({ tipo: 'fila', id: rel.id });
    return rel;
  }

  // chamada pelo autoSync: tenta publicar tudo que está esperando
  let publicando = false;
  async function publicarPendentes() {
    if (publicando) return [];
    if (!navigator.onLine) return [];
    if (!(await logado())) return [];
    publicando = true;
    const prontos = [];
    try {
      const rels = (await DB.all('relatorios')).filter(function (r) {
        return r.na_fila && r.status !== 'publicado';
      });
      for (const rel of rels) {
        try {
          const link = await publicar(rel);
          prontos.push({ rel: rel, link: link });
          emitir({ tipo: 'publicado', id: rel.id, link: link, fazenda: rel.fazenda || '' });
        } catch (e) {
          emitir({ tipo: 'fila-erro', id: rel.id, msg: e.message });
        }
      }
    } finally {
      publicando = false;
    }
    return prontos;
  }

  async function status() {
    const c = await conf();
    const r = await fetch(c.api.replace(/\/$/, '') + '/api/status');
    return r.json();
  }

  let emRodada = false;
  async function rodada() {
    if (emRodada || !navigator.onLine) return;
    emRodada = true;
    try {
      await sincronizarCadastro();    // produtor/fazenda feitos sem internet sobem antes dos relatórios que usam eles
      await publicarPendentes();      // o que está na fila de publicação vai primeiro
      await sincronizar();
      await liberarSincronizados();
    } finally {
      emRodada = false;
    }
  }

  function autoSync() {
    window.addEventListener('online', function () { setTimeout(rodada, 1200); });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && navigator.onLine) rodada();
    });
    setInterval(rodada, 60000);
    if (navigator.onLine) setTimeout(rodada, 2500);
  }

  global.Sync = {
    conf, salvarConf, entrar, registrar, sair, logado, quemSou,
    pausar, subirPdf, cadastroLocal, baixarCadastro, salvarProdutor, salvarFazenda, salvarSafra, salvarResponsavel, apagarCadastro,
    sincronizarCadastro, foiSemRede: function () { return salvoSemRede; }, cadastroPendente: async function () { return (await filaCad()).length; },
    salvarPerfil, baixarPerfil,
    meuId, fixarDono, limparIdentidadeLocal, limparDadosLocais, restaurarDaNuvem, baseLink, linkPublico, foiRepetido: function () { return repetidoNoServidor; }, urlMidia, liberarSincronizados, sincronizar, publicar, marcarParaEnvio, cancelarEnvio, publicarPendentes, rodada,
    status, autoSync, aoMudar: f => ouvintes.push(f),
    clima: (lat, lon) => chamar('/api/clima?lat=' + Number(lat).toFixed(3) + '&lon=' + Number(lon).toFixed(3), { timeout: 12000 }),
    chuvaMapa: () => chamar('/api/mapachuva.json', { timeout: 30000 }),
    baseApi: async () => (await conf()).api.replace(/\/$/, '')
  };
})(window);
