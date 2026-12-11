/* ============================================================
   conta.js — entrar na conta e cadastro de produtores e fazendas
   ============================================================ */
(function (global) {
  'use strict';

  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const abrir = id => $('#' + id).classList.remove('oculto');
  const fechar = id => $('#' + id).classList.add('oculto');
  const aviso = (el, txt, ok) => { el.innerHTML = txt ? '<div class="aviso"' + (ok ? ' style="background:#DCF8C6;color:#146034"' : '') + '>' + esc(txt) + '</div>' : ''; };

  let modoCriar = false;
  let cadastro = { produtores: [], fazendas: [], safras: [], responsaveis: [] };
  let fazendaEdicao = null, produtorEdicao = null, kmlPendente = null;

  /* ---------------- login ---------------- */

  async function mostrarLogin() {
    const q = await Sync.quemSou();
    // não apaga o que a pessoa já está digitando (o aviso de sessão pode chegar no meio do login)
    if (!$('#loginEmail').value) $('#loginEmail').value = q.email || '';
    abrir('telaLogin');
  }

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
  // número de cada parcela só quando cabe nela na tela (deitado ou em pé); longe, fica só o nome do bloco
  function numerosParcelas(mapa, pqs, blocos) {
    const ver = function () {
      pqs.forEach(function (l) {
        const tt = l.getTooltip(), el = tt && tt.getElement(); if (!el) return;
        const b = l.getBounds(), p1 = mapa.latLngToContainerPoint(b.getNorthWest()), p2 = mapa.latLngToContainerPoint(b.getSouthEast());
        const w = Math.abs(p2.x - p1.x), h = Math.abs(p2.y - p1.y);
        el.style.display = ''; el.classList.remove('mp-vert');
        const ow = el.offsetWidth, oh = el.offsetHeight, deitado = w >= ow + 4 && h >= oh + 2, emPe = !deitado && h >= ow + 4 && w >= oh + 2;
        if (emPe) el.classList.add('mp-vert');
        el.style.display = deitado || emPe ? '' : 'none';
        try { tt.update(); } catch (e) {}
      });
      // número que encosta no nome do bloco fica escondido
      setTimeout(function () {
        (blocos || []).forEach(function (bl) {
          const be = bl.getElement && bl.getElement(), bx = be && (be.firstElementChild || be).getBoundingClientRect(); if (!bx || !bx.width) return;
          pqs.forEach(function (l) {
            const tt = l.getTooltip(), el = tt && tt.getElement(); if (!el || el.style.display === 'none') return;
            const r = el.getBoundingClientRect();
            if (r.left < bx.right && r.right > bx.left && r.top < bx.bottom && r.bottom > bx.top) el.style.display = 'none';
          });
        });
      }, 0);
    };
    mapa.whenReady(ver); mapa.on('zoomend', ver);
  }
  function alternarModo() {
    modoCriar = !modoCriar;
    $('#loginExtra').classList.toggle('oculto', !modoCriar);
    $('#btnEntrar').textContent = modoCriar ? 'Criar conta e entrar' : 'Entrar';
    $('#btnAlternarConta').textContent = modoCriar ? 'Já tenho conta' : 'Criar uma conta';
    aviso($('#loginMsg'), '');
  }

  async function entrar() {
    const email = $('#loginEmail').value.trim();
    const senha = $('#loginSenha').value;
    const msg = $('#loginMsg');
    if (!email || !senha) { aviso(msg, 'Preencha e-mail e senha.'); return; }
    // se o aparelho era de outra conta, os dados dela não podem aparecer para a nova
    // (os relatórios de cada conta ficam separados no aparelho: nada é apagado nem misturado)
    let outraConta = false;
    $('#btnEntrar').disabled = true;
    aviso(msg, modoCriar ? 'Criando conta…' : 'Entrando…');
    try {
      if (modoCriar) {
        await Sync.registrar({
          email, senha,
          nome: $('#loginNome').value.trim(),
          convite: $('#loginConvite').value.trim()
        });
      } else {
        await Sync.entrar(email, senha);
      }
      $('#loginSenha').value = '';
      verSenha(false);
      aviso(msg, '');
      fechar('telaLogin');
      outraConta = (await Sync.fixarDono()).mudou;
      if (outraConta) await Sync.limparIdentidadeLocal();
      try {
        const perfil = await Sync.baixarPerfil();
        if (perfil && (perfil.empresa || perfil.cidade || perfil.logo || perfil.telefone || perfil.email)) {
          const c = (await DB.cfg('servidor')) || {};
          await DB.cfg('servidor', Object.assign(c, {
            empresa: perfil.empresa || c.empresa || '',
            cidade: perfil.cidade || c.cidade || '',
            telefone: perfil.telefone || c.telefone || '',
            email: perfil.email || c.email || '',
            logo: perfil.logo || c.logo || '',
            logo_equipe: perfil.logo_equipe || c.logo_equipe || ''
          }));
        }
      } catch (e) { /* segue sem perfil */ }
      await atualizarCadastro(true);
      await Sync.fixarDono();
      if (outraConta) { location.reload(); return; }   // recarrega para limpar o que estava na tela
      if (global.App && App.aoEntrar) await App.aoEntrar();
    } catch (e) {
      aviso(msg, e.message);
    } finally {
      $('#btnEntrar').disabled = false;
    }
  }

  async function trocarServidor() {
    const atual = (await Sync.conf()).api;
    const novo = prompt('Endereço do servidor:', atual);
    if (novo) { await Sync.salvarConf({ api: novo.trim().replace(/\/$/, '') }); aviso($('#loginMsg'), 'Servidor atualizado.', true); }
  }

  /* ---------------- cadastro ---------------- */

  let estadoCadastro = { falha: null, conta: '' };
  let ultimaBaixa = 0;

  async function atualizarCadastro(baixar) {
    if (baixar) {
      estadoCadastro = { falha: null, conta: String((await Sync.conf()).email || '') };
      ultimaBaixa = Date.now();
    }
    try {
      cadastro = baixar ? await Sync.baixarCadastro() : await Sync.cadastroLocal();
    } catch (e) {
      estadoCadastro.falha = e.message || 'erro';
      cadastro = await Sync.cadastroLocal();
    }
    renderCadastro();
    preencherSelecoes();
    if (baixar && cadastro && cadastro.logo_equipe) logoDaEquipe(cadastro.logo_equipe).catch(function () {});
    return cadastro;
  }

  // equipe "tudo em comum": o relatório sai com o logo e a empresa do Adm; baixa de novo só quando ele muda
  async function logoDaEquipe(marca) {
    const c = (await DB.cfg('servidor')) || {};
    if (c.logo_equipe === marca) return;
    const perfil = await Sync.baixarPerfil();
    if (!perfil || !perfil.logo) return;
    await DB.cfg('servidor', Object.assign(c, { empresa: perfil.empresa || c.empresa || '', cidade: perfil.cidade || c.cidade || '', logo: perfil.logo, logo_equipe: marca }));
    if (global.App && App.recarregarCfg) await App.recarregarCfg();
  }

  // atualização silenciosa ao voltar para o app, para vários celulares da mesma conta ficarem iguais
  async function atualizarSePrecisar() {
    if (!navigator.onLine || Date.now() - ultimaBaixa < 30000) return;
    if (!(await Sync.logado())) return;
    await atualizarCadastro(true);
  }

  // o mesmo cliente nunca é cadastrado duas vezes: confere a lista da nuvem antes de criar
  const norm = function (s) { return String(s || '').trim().replace(/\s+/g, ' ').toLowerCase(); };
  async function jaCadastrado(tipo, nome, produtorId) {
    if (navigator.onLine) await atualizarCadastro(true);
    const lista = tipo === 'produtor' ? (cadastro.produtores || []) : (cadastro.fazendas || []);
    return lista.find(function (x) {
      return norm(x.nome) === norm(nome) && (tipo === 'produtor' || (x.produtor_id || '') === (produtorId || ''));
    });
  }

  function statusCadastro() {
    let el = $('#avisoCadastro');
    if (!el) {
      const ref = $('#btnNovaFazenda');
      if (!ref || !ref.parentNode) return;
      el = document.createElement('div'); el.id = 'avisoCadastro';
      ref.parentNode.insertBefore(el, ref);
    }
    const quando = cadastro.em ? new Date(cadastro.em) : null;
    const hh = quando && !isNaN(quando)
      ? quando.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' +
        quando.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—';
    if (estadoCadastro.falha) {
      el.className = 'aviso';
      el.innerHTML = '⚠️ Não consegui atualizar da nuvem agora (' + esc(estadoCadastro.falha) + '). ' +
        'Mostrando a última lista salva neste aparelho (' + hh + '). Toque em 🔄 para tentar de novo.';
    } else {
      el.className = '';
      el.innerHTML = '<div style="font-size:12px;color:#6B7B72;margin:0 2px 10px">Atualizado da nuvem em ' + hh +
        (estadoCadastro.conta ? ' · conta ' + esc(estadoCadastro.conta) : '') +
        ' — a lista é a mesma em todos os aparelhos desta conta.</div>';
    }
  }

  function renderCadastro() {
    const f = cadastro.fazendas || [], p = cadastro.produtores || [], sa = cadastro.safras || [], rs = cadastro.responsaveis || [];
    $('#subCadastro').textContent = f.length + ' fazenda(s) · ' + p.length + ' produtor(es) · ' + sa.length + ' safra(s)';
    statusCadastro();

    // as safras já vêm prontas para escolher (2026/2027, 2027/2028…); só uma antiga fora da lista pode ser removida
    const prontas = sa.filter(x => x.pronta).map(x => x.nome);
    $('#listaSafras').innerHTML = (prontas.length ? '<div class="ag-nota">Prontas para escolher, sem precisar cadastrar: <b>' +
      esc(prontas.join(' · ')) + '</b></div>' : '') +
      sa.filter(x => !x.pronta).map(function (x) {
        return '<div class="lista-item"><div class="ic">🌱</div><div class="txt"><b>' + esc(x.nome) +
          '</b><span>safra cadastrada antes</span></div>' +
          '<button class="badge" data-safra="' + esc(x.id) + '">remover</button></div>';
      }).join('');

    const maxResp = cadastro.max_responsaveis || 4;
    $('#contaResp').textContent = '(' + rs.length + ' de ' + maxResp + ')';
    $('#btnNovoResp').disabled = rs.length >= maxResp;
    $('#listaResp').innerHTML = rs.length ? rs.map(function (x) {
      return '<div class="lista-item"><div class="ic">🧑‍🌾</div><div class="txt"><b>' + esc(x.nome) +
        '</b><span>aparece na escolha de responsável do relatório</span></div>' +
        '<button class="badge" data-resp="' + esc(x.id) + '">remover</button></div>';
    }).join('') : '<div class="aviso">Nenhum responsável cadastrado. Toque em <b>+ Novo responsável</b> (até ' + maxResp + ').</div>';

    $('#listaFazendas').innerHTML = f.length ? f.map(function (x) {
      const prod = p.find(y => y.id === x.produtor_id);
      return '<div class="lista-item" data-fazenda="' + esc(x.id) + '">' +
        '<div class="ic">🌾</div><div class="txt"><b>' + esc(x.nome) + '</b><span>' +
        (prod ? esc(prod.nome) + ' · ' : '') +
        (x.n_talhoes ? x.n_talhoes + ' talhões · ' + Math.round(x.area_ha || 0) + ' ha' : 'sem KML') +
        (x.pendente ? ' · <em class="pend">⏳ aguardando internet</em>' : '') +
        (x.equipe ? ' · de ' + esc(x.dono_nome || 'outra conta da equipe') : '') +
        '</span></div><span class="badge">' + (x.equipe ? 'da equipe' : 'editar') + '</span></div>';
    }).join('') : '<div class="aviso">Nenhuma fazenda cadastrada.</div>';

    $('#listaProdutores').innerHTML = p.length ? p.map(function (x) {
      const n = f.filter(y => y.produtor_id === x.id).length;
      return '<div class="lista-item" data-produtor="' + esc(x.id) + '">' +
        '<div class="ic">👤</div><div class="txt"><b>' + esc(x.nome) + '</b><span>' +
        (x.telefone ? esc(x.telefone) + ' · ' : '') + n + ' fazenda(s)' + (x.pendente ? ' · <em class="pend">⏳ aguardando internet</em>' : '') +
        (x.equipe ? ' · de ' + esc(x.dono_nome || 'outra conta da equipe') : '') + '</span></div>' +
        '<span class="badge">' + (x.equipe ? 'da equipe' : 'editar') + '</span></div>';
    }).join('') : '<div class="aviso">Nenhum produtor cadastrado.</div>';

    document.querySelectorAll('[data-safra]').forEach(el => el.onclick = async function () {
      const s = (cadastro.safras || []).find(x => x.id === el.dataset.safra);
      if (!s || !confirm('Remover a safra ' + s.nome + ' do cadastro?')) return;
      await Sync.apagarCadastro('safra', s.id);
      await atualizarCadastro(false);
    });
    document.querySelectorAll('[data-resp]').forEach(el => el.onclick = async function () {
      const r = (cadastro.responsaveis || []).find(x => x.id === el.dataset.resp);
      if (!r || !confirm('Remover ' + r.nome + ' dos responsáveis? Os relatórios já feitos continuam com o nome dele.')) return;
      try { await Sync.apagarCadastro('responsavel', r.id); await atualizarCadastro(false); }
      catch (e) { alert('Não removeu: ' + e.message); }
    });
    // cadastro de outra conta da equipe (ex.: do Adm): usa nos relatórios, plantio e recomendações, mas só quem cadastrou altera
    const daEquipe = (x, tipo) => {
      if (!x || !x.equipe) return false;
      alert(tipo + ' "' + x.nome + '" foi cadastrad' + (tipo === 'Fazenda' ? 'a' : 'o') + ' por ' + (x.dono_nome || 'outra conta da equipe') +
        '. Você pode usar nos relatórios, no plantio e nas recomendações; só quem cadastrou altera ou apaga.');
      return true;
    };
    document.querySelectorAll('[data-fazenda]').forEach(el => el.onclick = () => { if (!daEquipe(fazendaPorId(el.dataset.fazenda), 'Fazenda')) abrirFazenda(el.dataset.fazenda); });
    document.querySelectorAll('[data-produtor]').forEach(el => el.onclick = () => { if (!daEquipe(produtorPorId(el.dataset.produtor), 'Produtor')) abrirProdutor(el.dataset.produtor); });
  }

  // "2026/27" → "2026/2027" (o mesmo padrão do servidor)
  function safraPadrao(s) {
    return String(s == null ? '' : s).trim()
      .replace(/^(\d{4})\s*[\/-]\s*(\d{2}|\d{4})$/, function (m, a, b) { return a + '/' + (b.length === 2 ? a.slice(0, 2) + b : b); });
  }

  function sugestaoSafra() {
    const d = new Date();
    const a = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
    return a + '/' + (a + 1);
  }

  // pede o nome e cadastra o responsável (até 4 por conta). Devolve o nome salvo ou null.
  async function novoResponsavel() {
    const maxResp = cadastro.max_responsaveis || 4;
    if ((cadastro.responsaveis || []).length >= maxResp) {
      alert('Já são ' + maxResp + ' responsáveis. Remova um em Cadastro para cadastrar outro.'); return null;
    }
    if (!navigator.onLine) { alert('Sem internet: conecte para cadastrar o responsável.'); return null; }
    const nome = prompt('Nome do responsável:', '');
    if (!nome || !nome.trim()) return null;
    try {
      await Sync.salvarResponsavel(nome.trim());
      await atualizarCadastro(false);
      return nome.trim().replace(/\s+/g, ' ');
    } catch (e) { alert('Não salvou: ' + e.message); return null; }
  }

  function preencherSelecoes() {
    const p = cadastro.produtores || [], f = cadastro.fazendas || [], sa = cadastro.safras || [], rs = cadastro.responsaveis || [];

    const selResp = $('#fResponsavel');
    if (selResp) {
      const v = selResp.value && selResp.value !== '__novo__' ? selResp.value : (selResp.dataset.pendente || '');
      const ops = rs.map(x => '<option value="' + esc(x.nome) + '">' + esc(x.nome) + '</option>');
      // nome já gravado no relatório e que não está mais na lista (ex.: digitado antes, ou removido) continua escolhível
      if (v && !rs.some(x => x.nome === v)) ops.unshift('<option value="' + esc(v) + '">' + esc(v) + '</option>');
      const podeNovo = rs.length < (cadastro.max_responsaveis || 4);
      selResp.innerHTML = '<option value="">— selecione —</option>' + ops.join('') +
        (podeNovo ? '<option value="__novo__">＋ Novo responsável…</option>' : '');
      selResp.value = v;
      if (selResp.value !== v) selResp.value = '';
    }

    const selSafra = $('#fSafraSel');
    if (selSafra) {
      const v = safraPadrao(selSafra.value || selSafra.dataset.pendente || cadastro.safra_atual || sugestaoSafra());
      let ops = sa.map(x => '<option value="' + esc(x.nome) + '">' + esc(x.nome) + '</option>');
      if (v && !sa.some(x => x.nome === v)) ops.unshift('<option value="' + esc(v) + '">' + esc(v) + '</option>');
      selSafra.innerHTML = (sa.length || v ? '' : '<option value="">— cadastre uma safra —</option>') + ops.join('');
      if (v) selSafra.value = v;
    }
    const opcoesProd = '<option value="">— selecione —</option>' +
      p.map(x => '<option value="' + esc(x.id) + '">' + esc(x.nome) + '</option>').join('');

    const selFazProd = $('#fzProdutor');
    if (selFazProd) { const v = selFazProd.value; selFazProd.innerHTML = opcoesProd; selFazProd.value = v; }

    const selRelProd = $('#fProdutorSel');
    if (selRelProd) { const v = selRelProd.value; selRelProd.innerHTML = opcoesProd; selRelProd.value = v; }

    const selRelFaz = $('#fFazendaSel');
    if (selRelFaz) {
      const prodSel = selRelProd ? selRelProd.value : '';
      const lista = prodSel ? f.filter(x => x.produtor_id === prodSel || !x.produtor_id) : f;
      const v = selRelFaz.value;
      selRelFaz.innerHTML = '<option value="">— selecione —</option>' +
        lista.map(x => '<option value="' + esc(x.id) + '">' + esc(x.nome) + '</option>').join('');
      selRelFaz.value = v;
      mostrarTalhoesDaFazenda();
    }
  }

  function fazendaPorId(id) { return (cadastro.fazendas || []).find(x => x.id === id) || null; }
  function produtorPorId(id) { return (cadastro.produtores || []).find(x => x.id === id) || null; }

  function mostrarTalhoesDaFazenda() {
    const info = $('#fTalhoesInfo'); if (!info) return;
    const f = fazendaPorId($('#fFazendaSel').value);
    info.textContent = f
      ? (f.n_talhoes ? '📐 ' + f.n_talhoes + ' talhões · ' + Math.round(f.area_ha || 0) + ' ha, já importados'
                     : '⚠️ esta fazenda ainda não tem KML')
      : '';
  }

  /* ---------------- produtor ---------------- */

  function abrirProdutor(id) {
    produtorEdicao = id ? produtorPorId(id) : null;
    const p = produtorEdicao || {};
    $('#tituloProdutor').textContent = id ? 'Editar produtor' : 'Novo produtor';
    $('#pNome').value = p.nome || ''; $('#pDoc').value = p.documento || '';
    $('#pTel').value = p.telefone || ''; $('#pObs').value = p.observacoes || '';
    $('#btnApagarProdutor').classList.toggle('oculto', !id);
    abrir('telaProdutor');
  }

  // salvo sem internet: avisa uma vez por abertura do app (o selo ⏳ fica na lista até subir)
  let avisouSemRede = false;
  function avisoSemRede() {
    if (!Sync.foiSemRede() || avisouSemRede) return;
    avisouSemRede = true;
    alert('Sem internet: ficou salvo neste celular e já pode ser usado nos relatórios. Vai para a nuvem sozinho quando a internet voltar.');
  }

  async function salvarProdutor() {
    const nome = $('#pNome').value.trim();
    if (!nome) { alert('Informe o nome do produtor.'); return; }
    $('#btnSalvarProdutor').disabled = true;
    try {
      if (!produtorEdicao) {
        const ja = await jaCadastrado('produtor', nome);
        if (ja) {
          alert('O produtor "' + ja.nome + '" já está cadastrado nesta conta. Para alterar, toque nele na lista.');
          fechar('telaProdutor'); return;
        }
      }
      await Sync.salvarProdutor({
        id: produtorEdicao ? produtorEdicao.id : null, nome: nome,
        documento: $('#pDoc').value.trim(), telefone: $('#pTel').value.trim(),
        observacoes: $('#pObs').value.trim()
      });
      if (Sync.foiRepetido()) alert('Esse produtor já estava cadastrado em outro aparelho. Mantive o cadastro que já existe.');
      avisoSemRede();
      await atualizarCadastro(false);
      fechar('telaProdutor');
    } catch (e) { alert('Não salvou: ' + e.message); }
    finally { $('#btnSalvarProdutor').disabled = false; }
  }

  /* ---------------- fazenda ---------------- */

  function abrirFazenda(id) {
    fazendaEdicao = id ? fazendaPorId(id) : null;
    kmlPendente = null;
    const f = fazendaEdicao || {};
    $('#tituloFazenda').textContent = id ? 'Editar fazenda' : 'Nova fazenda';
    $('#fzNome').value = f.nome || ''; $('#fzMunicipio').value = f.municipio || '';
    $('#fzUf').value = f.uf || '';
    preencherSelecoes();
    $('#fzProdutor').value = f.produtor_id || '';
    $('#fzCampoNomeBox').classList.add('oculto');
    statusKmlFazenda(f.talhoes || null, f.n_talhoes, f.area_ha);
    $('#btnApagarFazenda').classList.toggle('oculto', !id);
    abrir('telaFazenda');
  }

  function statusKmlFazenda(gj, n, area) {
    // polígonos com o mesmo nome contam como um talhão só
    const qtd = gj && gj.features ? new Set(gj.features.map((x) => String((x.properties && x.properties.nome) || '').trim().toLowerCase())).size : (n || 0);
    const ha = gj && gj.features
      ? gj.features.reduce((s, x) => s + ((x.properties && x.properties.area_ha) || 0), 0)
      : (area || 0);
    $('#fzStatusKml').innerHTML = '<div class="ic">📐</div><div class="txt"><b>' +
      (qtd ? qtd + ' talhões · ' + ha.toFixed(1) + ' ha' : 'Nenhum talhão carregado') + '</b><span>' +
      (qtd ? 'toque no mapa abaixo para conferir' : 'Importe o KML da fazenda') + '</span></div>';
    // com o desenho dos talhões: mapa com satélite; o total vai no título e o "Trocar KML" fica ao lado da lista
    const temMapa = !!(gj && gj.features && gj.features.length);
    $('#fzStatusKml').classList.toggle('oculto', temMapa);
    $('#btnFzKml').classList.toggle('oculto', temMapa);
    $('#fzTotal').textContent = temMapa ? qtd + (qtd === 1 ? ' talhão · ' : ' talhões · ') + ha.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' ha' : '';
    desenharTalhoes(gj);
  }

  // Leaflet (o mesmo do mapa de chuva), carregado só quando a tela precisa
  let promLeaflet = null, mapaFz = null;
  function carregarLeaflet() {
    if (window.L && window.L.map) return Promise.resolve();
    if (promLeaflet) return promLeaflet;
    promLeaflet = new Promise(function (ok, erro) {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
      document.head.appendChild(css);
      const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
      s.onload = function () { ok(); }; s.onerror = function () { promLeaflet = null; erro(new Error('sem mapa')); };
      document.head.appendChild(s);
    });
    return promLeaflet;
  }
  function mapaTalhoes(box, gj) {
    if (mapaFz) { try { mapaFz.remove(); } catch (e) {} mapaFz = null; }
    const m = L.map(box, { attributionControl: false, zoomSnap: 0.5 });
    mapaFz = m;
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }).addTo(m);
    // um rótulo por talhão (na maior parte, quando o talhão tem várias)
    const maior = {};
    const camada = L.geoJSON(gj, {
      style: function () { return { color: '#FFD54A', weight: 2, fillColor: '#FFD54A', fillOpacity: 0.12 }; },
      onEachFeature: function (f, l) {
        const nm = String((f.properties && f.properties.nome) || '').trim(), a = Number(f.properties && f.properties.area_ha) || 0;
        if (nm && (!maior[nm] || a > maior[nm].a)) maior[nm] = { l: l, a: a, f: f };
      }
    }).addTo(m);
    const pqs = [], grpL = {};
    Object.keys(maior).forEach(function (nm) {
      const gpl = grupoParcelas(maior[nm].f && maior[nm].f.geometry);   // talhão em parcelas: o nome no meio do conjunto
      if (gpl) { L.tooltip({ permanent: true, direction: 'center', className: 'fz-rot' }).setLatLng([gpl.y, gpl.x]).setContent(esc(nm)).addTo(m); return; }
      const pr = (maior[nm].f && maior[nm].f.properties) || {};
      if (pr.parcela_de && pr.parcela) {   // parcela de bloco dividido: só o número, quando couber; o nome do bloco vai no meio
        const l = maior[nm].l, bb = l.getBounds(), de = String(pr.parcela_de);
        l.bindTooltip(esc(String(pr.parcela)), { permanent: true, direction: 'center', className: 'fz-rot fz-parc' }); pqs.push(l);
        if (grpL[de]) grpL[de].extend(bb); else grpL[de] = L.latLngBounds(bb.getSouthWest(), bb.getNorthEast());
        return;
      }
      maior[nm].l.bindTooltip(esc(nm), { permanent: true, direction: 'center', className: 'fz-rot' });
    });
    const blocos = Object.keys(grpL).map(function (de) { return L.tooltip({ permanent: true, direction: 'center', className: 'fz-rot fz-bloco' }).setLatLng(grpL[de].getCenter()).setContent(esc(de)).addTo(m); });
    if (pqs.length) numerosParcelas(m, pqs, blocos);
    const enquadrar = function () { try { m.invalidateSize(); m.fitBounds(camada.getBounds(), { padding: [14, 14] }); } catch (e) {} };
    enquadrar();
    // a tela pode estar abrindo (ainda sem tamanho): enquadra de novo
    setTimeout(enquadrar, 120); setTimeout(enquadrar, 450);
    return enquadrar;
  }

  // mapa + lista dos talhões na tela da fazenda
  function desenharTalhoes(gj) {
    const mapa = $('#fzMapa'), lista = $('#fzListaTalhoes');
    if (!gj || !gj.features || !gj.features.length) {
      mapa.classList.add('oculto'); mapa.innerHTML = ''; lista.innerHTML = '';
      return;
    }
    mapa.classList.remove('oculto'); mapa.classList.remove('cheia');
    mapa.innerHTML = '<div class="fz-mapa-box"></div><button type="button" class="fz-cheia" aria-label="Tela cheia">⛶</button>';
    const box = mapa.querySelector('.fz-mapa-box'), bt = mapa.querySelector('.fz-cheia');
    let enquadrar = null;
    carregarLeaflet().then(function () { enquadrar = mapaTalhoes(box, gj); })
      .catch(function () { box.innerHTML = Geo.svgTalhoes(gj); });   // sem internet: o desenho de antes
    bt.onclick = function () {
      const cheia = mapa.classList.toggle('cheia');
      bt.textContent = cheia ? '✕' : '⛶'; bt.setAttribute('aria-label', cheia ? 'Fechar tela cheia' : 'Tela cheia');
      if (enquadrar) setTimeout(enquadrar, 60);
    };
    const linhas = gj.features.map(function (f) {
      const a = f.properties.area_ha;
      return '<tr><td style="padding:4px 8px 4px 0">' + esc(f.properties.nome) + '</td>' +
        '<td style="padding:4px 0;text-align:right;color:#667781">' + (a ? a.toFixed(1) + ' ha' : '—') + '</td></tr>';
    }).join('');
    lista.innerHTML = '<div class="fz-dica">Use + e − (ou dois dedos) para aproximar · ⛶ abre em tela cheia</div>' +
      '<div class="fz-lista"><details><summary>Ver lista de talhões (' + gj.features.length + ')</summary>' +
      '<table style="width:100%;font-size:13.5px;margin-top:6px">' + linhas + '</table></details>' +
      '<button type="button" class="fz-troca">Trocar KML</button></div>';
    lista.querySelector('.fz-troca').onclick = function () { $('#inpKml').click(); };
  }

  // seletor de qual atributo vira o nome do talhão
  function montarSeletorNome(gj) {
    const box = $('#fzCampoNomeBox'), sel = $('#fzCampoNome'), amo = $('#fzCampoNomeAmostra');
    const opcoes = Geo.atributos(gj);
    if (!opcoes.length) { box.classList.add('oculto'); return; }
    box.classList.remove('oculto');
    sel.innerHTML = opcoes.map(function (o) {
      return '<option value="' + esc(o.chave) + '">' + esc(o.rotulo) + '</option>';
    }).join('');
    const mostrarAmostra = function () {
      const o = opcoes.find(function (x) { return x.chave === sel.value; });
      amo.textContent = o && o.amostra ? 'Ex.: ' + o.amostra : '';
    };
    sel.onchange = function () {
      Geo.aplicarNome(kmlPendente, sel.value);
      mostrarAmostra();
      statusKmlFazenda(kmlPendente);
    };
    mostrarAmostra();
  }

  async function salvarFazenda() {
    const nome = $('#fzNome').value.trim();
    if (!nome) { alert('Informe o nome da fazenda.'); return; }
    $('#btnSalvarFazenda').disabled = true;
    try {
      if (!fazendaEdicao) {
        const ja = await jaCadastrado('fazenda', nome, $('#fzProdutor').value || '');
        if (ja) {
          alert('A fazenda "' + ja.nome + '" já está cadastrada para esse produtor. Para alterar, toque nela na lista.');
          fechar('telaFazenda'); return;
        }
      }
      const corpo = {
        id: fazendaEdicao ? fazendaEdicao.id : null,
        nome: nome,
        produtor_id: $('#fzProdutor').value || null,
        municipio: $('#fzMunicipio').value.trim(),
        uf: $('#fzUf').value.trim().toUpperCase()
      };
      if (kmlPendente) corpo.talhoes = kmlPendente;
      else if (fazendaEdicao && fazendaEdicao.talhoes) corpo.talhoes = fazendaEdicao.talhoes;
      await Sync.salvarFazenda(corpo);
      if (Sync.foiRepetido()) alert('Essa fazenda já estava cadastrada em outro aparelho. Mantive o cadastro que já existe.');
      avisoSemRede();
      await atualizarCadastro(false);
      fechar('telaFazenda');
    } catch (e) { alert('Não salvou: ' + e.message); }
    finally { $('#btnSalvarFazenda').disabled = false; }
  }

  async function importarKmlFazenda(file) {
    try {
      const gj = await Geo.importarArquivo(file);
      if (!gj.features.length) { alert('Nenhum polígono encontrado no arquivo.'); return; }
      kmlPendente = gj;
      montarSeletorNome(gj);
      statusKmlFazenda(gj);
    } catch (e) { alert('Erro no KML: ' + e.message); }
  }

  // "Mostrar" / "Ocultar" a senha do login (sem argumento, alterna)
  function verSenha(mostrar) {
    const i = $('#loginSenha'), b = $('#btnVerSenha');
    if (mostrar === undefined) mostrar = i.type === 'password';
    i.type = mostrar ? 'text' : 'password';
    b.textContent = mostrar ? 'Ocultar' : 'Mostrar';
    b.setAttribute('aria-pressed', mostrar ? 'true' : 'false');
  }

  /* ---------------- ligações ---------------- */

  function ligar() {
    $('#btnEntrar').onclick = entrar;
    $('#btnAlternarConta').onclick = alternarModo;
    if ($('#btnTrocarServidor')) $('#btnTrocarServidor').onclick = trocarServidor;
    $('#loginSenha').addEventListener('keydown', e => { if (e.key === 'Enter') entrar(); });
    $('#btnVerSenha').onclick = function () { verSenha(); $('#loginSenha').focus(); };

    $('#btnAbrirCadastro').onclick = async function () { await atualizarCadastro(true); abrir('telaCadastro'); };
    $('#btnAtualizarCadastro').onclick = async function () {
      const b = this; b.disabled = true;
      const el = $('#avisoCadastro');
      if (el) { el.className = ''; el.innerHTML = '<div style="font-size:12px;color:#6B7B72;margin:0 2px 10px">Atualizando da nuvem…</div>'; }
      try { await atualizarCadastro(true); } finally { b.disabled = false; }
    };
    $('#btnNovoProdutor').onclick = () => abrirProdutor(null);
    $('#btnNovaFazenda').onclick = () => abrirFazenda(null);
    $('#btnNovoResp').onclick = async function () { await novoResponsavel(); };
    $('#fResponsavel').addEventListener('change', async function () {
      const sel = this;
      if (sel.value !== '__novo__') { sel.dataset.pendente = sel.value; return; }
      const nome = await novoResponsavel();
      sel.dataset.pendente = nome || sel.dataset.pendente || '';
      if (!nome) sel.dataset.pendente = '';
      preencherSelecoes();
      sel.value = nome || '';
    });
    $('#btnSalvarProdutor').onclick = salvarProdutor;
    $('#btnSalvarFazenda').onclick = salvarFazenda;
    $('#btnFzKml').onclick = () => $('#inpKml').click();

    $('#btnApagarProdutor').onclick = async function () {
      if (!produtorEdicao || !confirm('Apagar este produtor do cadastro?')) return;
      await Sync.apagarCadastro('produtor', produtorEdicao.id);
      await atualizarCadastro(false); fechar('telaProdutor');
    };
    $('#btnApagarFazenda').onclick = async function () {
      if (!fazendaEdicao || !confirm('Apagar esta fazenda e seus talhões do cadastro?')) return;
      await Sync.apagarCadastro('fazenda', fazendaEdicao.id);
      await atualizarCadastro(false); fechar('telaFazenda');
    };

    const selProd = $('#fProdutorSel'), selFaz = $('#fFazendaSel');
    if (selProd) selProd.onchange = preencherSelecoes;
    if (selFaz) selFaz.onchange = mostrarTalhoesDaFazenda;

    $('#btnSair').onclick = async function () {
      if (!confirm('Sair da conta? Os relatórios já salvos continuam neste aparelho.')) return;
      await Sync.sair();
      location.reload();
    };

    Sync.aoMudar(function (evt) {
      if (evt.tipo === 'sem-sessao') mostrarLogin();
      // cadastro mudou (ex.: o que foi feito sem internet subiu): redesenha a lista e as escolhas
      if (evt.tipo === 'cadastro') { Sync.cadastroLocal().then(function (c) { cadastro = c; renderCadastro(); preencherSelecoes(); }).catch(function () {}); }
    });
  }

  global.Conta = {
    ligar, mostrarLogin, atualizarCadastro, atualizarSePrecisar, fazendaPorId, produtorPorId,
    importarKmlFazenda, preencherSelecoes, safraPadrao,
    telaFazendaAberta: () => !$('#telaFazenda').classList.contains('oculto'),
    dados: () => cadastro
  };
})(window);
