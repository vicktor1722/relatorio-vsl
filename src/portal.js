/* ============================================================
   portal.js — acesso da fazenda e do operador (amvs.ia.br/portal)
   O consultor cria logins no painel (Lavoura → Acessos) e escolhe as fazendas:
     • papel "fazenda": o produtor/gerente acompanha aplicações, mapas de área e
       variedade, evolução do plantio, estoque e custo por talhão (só leitura);
     • papel "operador": operador do pulverizador / encarregado vê as aplicações
       e marca o que aplicou — no app do consultor aparece como aplicado.
   Os dados continuam sendo da conta do consultor (dono_id); o login do portal
   só enxerga as fazendas liberadas para ele.
   ============================================================ */

import { conferirSenha, criarTokenPortal, hashSenha, lerTokenPortal, novoId } from './auth.js';
import { quadroPronto } from './quadros.js';
import { areasDaFazenda, comResumo, fazendaLocal, resumoDaLinha, resumosDe } from './resumokml.js';
import { blocosAgro } from './agrorel.js';
import { baseUnidade, comparativo, garantir as garantirAgro, modulosDe, regraCiclo, variedadePadrao } from './agro.js';
import { CATALOGO, REGRA_PADRAO, chaveCult, cicloMaterial, regraValida } from './cultivares.js';
import { dividirTalhao, haAplicada, haPlantada, lerLanc, parciaisDe, partesDe, plantioPorDia } from './plantiodia.js';
import { cicloDaConta, juntarPrevisao, previsaoTalhao } from './previsao.js';
import { climaDe, localDaFazenda, mercadoDaFazenda } from './mercado.js';
import { chuvaDaFazenda } from './chuva.js';
import { safraAtual, safraPadrao } from './safras.js';
import { grupoDaFazenda, mapaGrupos } from './estoquegrupo.js';
import { chavePublica, enviarParaConta, garantirPush } from './push.js';
import { salvar as salvarMidia } from './midia.js';
import { apagarChuva, lancarChuva, listarChuva } from './chuvatalhao.js';
import { avisarFazenda, contarAvisos, lerAvisos, listarAvisos } from './avisos.js';
import { apagarCarga, fecharTalhao, lancarCarga, listarRomaneios } from './romaneio.js';

const json = (o, status) => new Response(JSON.stringify(o), {
  status: status || 200,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' }
});
const txt = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 200);
const dia = (v) => { const s = String(v || '').trim(); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; };
const EMERG_DIAS = 4;   // germinação/emergência: dias depois do plantio
const hojeMT = () => new Date(Date.now() - 4 * 3600 * 1000).toISOString().slice(0, 10);
const somaDias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const FEM = /^(Dessecação|Adubação|Outra)/;
const ordTxt = (op, n) => (/^\s*\d+\s*[ºª°]/.test(op || '') ? op : n + (FEM.test(op) ? 'ª ' : 'º ') + op);   // operação que já traz o número fica como está
const PAPEIS = { fazenda: 'Fazenda', operador: 'Operador / encarregado' };
function lerJson(s, padrao) { try { const o = JSON.parse(s || ''); return o == null ? padrao : o; } catch (e) { return padrao; } }

let pronta = null;
function garantir(env) {
  if (!pronta) {
    pronta = env.DB.batch([
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS acessos_fazenda (
        id            TEXT PRIMARY KEY,
        dono_id       TEXT NOT NULL,
        nome          TEXT DEFAULT '',
        login         TEXT NOT NULL UNIQUE,
        senha_hash    TEXT NOT NULL,
        papel         TEXT NOT NULL DEFAULT 'fazenda',
        fazendas      TEXT DEFAULT '[]',
        ativo         INTEGER DEFAULT 1,
        criado_em     TEXT DEFAULT (datetime('now')),
        ultimo_acesso TEXT DEFAULT ''
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS acessos_dono ON acessos_fazenda (dono_id)')
    ]).catch((e) => { pronta = null; throw e; });
  }
  return pronta;
}

function semSenha(a) {
  return { id: a.id, nome: a.nome, login: a.login, papel: a.papel, fazendas: lerJson(a.fazendas, []), ativo: Number(a.ativo) !== 0,
    criado_em: a.criado_em, ultimo_acesso: a.ultimo_acesso || '' };
}

/* ---------------- gestão pelo consultor (/api/acessos*) ---------------- */
export async function rotasAcessos(env, req, me, rota) {
  await garantir(env);
  const mod = await modulosDe(env, me.id);
  if (!mod.plantio && !mod.recomendacoes) return json({ erro: 'Plantio/Recomendações não liberados para esta conta' }, 403);

  if (rota === '/api/acessos' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM acessos_fazenda WHERE dono_id = ? ORDER BY criado_em').bind(me.id).all();
    return json({ ok: true, acessos: (results || []).map(semSenha) });
  }

  if (rota === '/api/acessos/salvar' && req.method === 'POST') {
    const b = await req.json();
    const login = txt(b.login, 80).toLowerCase().replace(/\s+/g, '');
    const papel = b.papel === 'operador' ? 'operador' : 'fazenda';
    if (!/^[a-z0-9._@-]{3,80}$/.test(login)) return json({ erro: 'login: use de 3 a 80 letras, números, ponto, traço ou @ (sem espaço)' }, 400);
    // só fazendas desta conta
    const { results: minhas } = await env.DB.prepare('SELECT id FROM fazendas WHERE usuario_id = ?').bind(me.id).all();
    const ok = new Set((minhas || []).map((f) => f.id));
    const fazs = (Array.isArray(b.fazendas) ? b.fazendas : []).map(String).filter((id) => ok.has(id));
    if (!fazs.length) return json({ erro: 'escolha ao menos uma fazenda' }, 400);
    const outro = await env.DB.prepare('SELECT id, dono_id FROM acessos_fazenda WHERE login = ?').bind(login).first();
    if (outro && outro.id !== b.id) return json({ erro: 'esse login já está em uso; escolha outro' }, 409);
    if (b.id) {
      const a = await env.DB.prepare('SELECT * FROM acessos_fazenda WHERE id = ? AND dono_id = ?').bind(txt(b.id, 60), me.id).first();
      if (!a) return json({ erro: 'acesso não encontrado' }, 404);
      const senha = String(b.senha || '');
      if (senha && senha.length < 6) return json({ erro: 'a senha precisa de pelo menos 6 caracteres' }, 400);
      await env.DB.prepare('UPDATE acessos_fazenda SET nome = ?, login = ?, papel = ?, fazendas = ?, ativo = ?, senha_hash = ? WHERE id = ? AND dono_id = ?')
        .bind(txt(b.nome, 80), login, papel, JSON.stringify(fazs), b.ativo === false ? 0 : 1, senha ? await hashSenha(senha) : a.senha_hash, a.id, me.id).run();
      return json({ ok: true, id: a.id });
    }
    const senha = String(b.senha || '');
    if (senha.length < 6) return json({ erro: 'a senha precisa de pelo menos 6 caracteres' }, 400);
    const id = novoId('ac');
    await env.DB.prepare('INSERT INTO acessos_fazenda (id, dono_id, nome, login, senha_hash, papel, fazendas) VALUES (?,?,?,?,?,?,?)')
      .bind(id, me.id, txt(b.nome, 80), login, await hashSenha(senha), papel, JSON.stringify(fazs)).run();
    return json({ ok: true, id });
  }

  if (rota === '/api/acessos/apagar' && req.method === 'POST') {
    const b = await req.json();
    await env.DB.prepare('DELETE FROM acessos_fazenda WHERE id = ? AND dono_id = ?').bind(txt(b.id, 60), me.id).run();
    return json({ ok: true });
  }
  return json({ erro: 'rota não encontrada' }, 404);
}

/* ---------------- dados de uma fazenda para o portal ---------------- */

// estoque da fazenda: entradas − aplicado; "a aplicar" = recomendado e ainda não aplicado (mesma conta do app)
// categoria do produto no estoque: a do catálogo da conta; sem ela, pelo nome (produtos mais comuns)
const GRUPO_TIPO = { herbicida: 'Herbicidas', fungicida: 'Fungicidas', inseticida: 'Inseticidas', adjuvante: 'Adjuvantes', 'óleo / adjuvante': 'Adjuvantes',
  fertilizante: 'Fertilizantes e nutrição', 'nutrição': 'Fertilizantes e nutrição', micronutriente: 'Fertilizantes e nutrição', corretivo: 'Corretivos',
  'biológico': 'Biológicos', biologico: 'Biológicos', semente: 'Sementes' };
const GRUPO_NOME = [
  ['Herbicidas', ['24d', 'roundup', 'zapp', 'glifosato', 'climur', 'clorim', 'glufosinato', 'kennox', 'zethamaxx', 'atrivo', 'reglone', 'diquat', 'cletodim', 'atrazina', 'haloxifope', 'flumyzin', 'dualgold', 'decorum', 'lubraquat', 'wipeout', 'flumioxazina', 'imazetapir', 'metsulfurom', 'paraquat', 'saflufenacil', 'diclosulam', 'smetolacloro']],
  ['Fungicidas', ['clorotalonil', 'bravonil', 'mancozeb', 'unizeb', 'vessarya', 'evolution', 'teburaz', 'azimut', 'elatus', 'mitrion', 'score', 'armero', 'foxsupra', 'fox', 'difeno', 'tebuconazol', 'azoxistrobina', 'protioconazol', 'priori', 'sphere', 'cypress', 'orkestra', 'ativum', 'blavity']],
  ['Inseticidas', ['perito', 'acefato', 'clofenapir', 'clorfenapir', 'belt', 'expedition', 'metomy', 'metomil', 'epingle', 'piriproxi', 'elestal', 'instivo', 'karate', 'lasting', 'verdavis', 'vertimec', 'abamectina', 'etiprole', 'etiplore', 'ethiprole', 'engeo', 'ampligo', 'expedition', 'curyom', 'connect', 'premio', 'imidacloprido', 'tiametoxam', 'bifentrina', 'lambda']],
  ['Adjuvantes', ['iharol', 'oleo', 'sintronela', 'citronela', 'ctgreen', 'ctgren', 'kant', 'antiespuma', 'aurora', 'assist', 'nimbus', 'adjuvante', 'espalhante']],
  ['Fertilizantes e nutrição', ['bortrac', 'glytrel', 'yaranrhizo', 'nrhizo', 'superfosfato', 'boro', 'brave', 'sallvare', 'polyamine', 'magmill', 'maxraiz', 'map', 'kcl', 'cloretodepotassio', 'supertriplo', 'supersimples', 'ureia', 'manganes', 'cobalto', 'molibdenio', 'zinco']],
  ['Biológicos', ['azotrop', 'rhizotrop', 'nitrobiot', 'nuello', 'rizoderma', 'solunat', 'habitat', 'habtat', 'bradyrhizobium', 'azospirillum', 'inoculante']]
];
const ORDEM_GRUPO = ['Herbicidas', 'Fungicidas', 'Inseticidas', 'Adjuvantes', 'Fertilizantes e nutrição', 'Biológicos', 'Corretivos', 'Sementes', 'Outros'];
function grupoDe(nome, tipoCat) {
  const t = GRUPO_TIPO[String(tipoCat || '').trim().toLowerCase()];
  if (t) return t;
  const s = String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const [g, l] of GRUPO_NOME) if (l.some((k) => s.startsWith(k) || (k.length > 4 && s.includes(k)))) return g;
  return 'Outros';
}

export function estoqueDe(entradas, recs, areas, catalogo) {
  const chave = (n) => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const m = {};
  const item = (nome, un) => { const k = chave(nome) + '|' + un; return m[k] || (m[k] = { nome, un, ent: 0, val: 0, qv: 0, apl: 0, prev: 0 }); };
  entradas.forEach((e) => {
    const x = item(e.produto, e.unidade || 'L'); x.ent += Number(e.qtd) || 0;
    if (Number(e.qtd) > 0 && Number(e.valor) > 0) { x.val += Number(e.valor); x.qv += Number(e.qtd); }
  });
  recs.forEach((r) => {
    const d = r.dados, parte = d.parte || {};
    (d.tal || []).forEach((t) => {
      const tot = (r.areas || areas)[t] || 0, p = Number(parte[t]), ha = p > 0 && p < tot ? p : tot, hf = haAplicada(d, t, ha);
      (d.prods || []).forEach((pr) => {
        if (!pr || !pr[0]) return;
        const [un, f] = baseUnidade(pr[2]), x = item(pr[0], un), dose = (Number(pr[1]) || 0) * f;
        x.apl += dose * hf; x.prev += dose * (ha - hf);
      });
    });
  });
  const r2 = (v) => Math.round(v * 100) / 100;
  const tipoCat = {}; (catalogo || []).forEach((p) => { if (p.nome && p.tipo) tipoCat[chave(p.nome)] = p.tipo; });
  return Object.values(m).map((x) => {
    const custo = x.qv ? x.val / x.qv : 0, saldo = x.ent - x.apl, g = grupoDe(x.nome, tipoCat[chave(x.nome)]);
    return { produto: x.nome, unidade: x.un, grupo: g, ordem: ORDEM_GRUPO.indexOf(g), entradas: r2(x.ent), aplicado: r2(x.apl), a_aplicar: r2(x.prev), saldo: r2(saldo),
      sobra: r2(saldo - x.prev), custo_unit: r2(custo), valor_saldo: r2(Math.max(0, saldo) * custo), gasto: r2(x.apl * custo) };
  }).sort((a, b) => a.produto.localeCompare(b.produto, 'pt-BR'));
}

// data prevista de cada talhão (DAE pela emergência, senão a data da recomendação) — igual ao app
function datasTal(r, plantio) {
  const d = r.dados, n = Number(d.dae) || 0, out = {};
  (d.tal || []).forEach((t) => {
    let data = (d.datas && d.datas[t]) || r.data_prevista || '';
    if (n > 0) {
      const p = plantio[safraPadrao(r.safra) + '|' + t];
      const base = p ? (p.data_emerg || (p.data_plantio ? somaDias(p.data_plantio, 5) : '')) : '';
      if (base) data = somaDias(base, n);
    }
    out[t] = data;
  });
  return out;
}

// ciclo de cada material plantado: informado pelo consultor ou calculado pelo GMR (catálogo de cultivares)
async function ciclosDoPlantio(env, dono, plantio, linhas) {
  const regra = await regraCiclo(env, dono), vistos = {}, out = [];
  // cada variedade plantada (talhão em partes: as variedades de todas as partes)
  plantio.forEach((p) => partesDe(p, 0).map((x) => x.variedade).concat(p.variedade || []).forEach((v) => {
    const k = chaveCult(v);
    if (!k || vistos[k]) return; vistos[k] = 1;
    const linha = linhas.filter((l) => chaveCult(l.variedade) === k)[0];
    const c = cicloMaterial(v, p.cultura, linha, regra);
    if (c) out.push({ variedade: v, cultura: p.cultura, dias: c.dias, gmr: c.gmr || 0, fonte: c.fonte });
  }));
  return out;
}

// notificação para o consultor: "✔ Aplicação lançada · FAZENDA — Herbicida pós · TH-05 (20 de 50 ha) · por …"
async function avisarConsultor(env, dono, r, d, talhoes, parcial, quem, data, regId) {
  await garantirPush(env);
  const f = await areasDaFazenda(env, r.fazenda_id);
  const areas = (f && f.areas) || {}, parte = d.parte || {};
  const haTal = (t) => { const tot = areas[t] || 0, p = Number(parte[t]); return p > 0 && p < tot ? p : tot; };
  const n1 = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');
  const tal = parcial
    ? parcial.t + ' (' + n1(parcial.ha) + ' de ' + n1(haTal(parcial.t)) + ' ha · parcial)'
    : talhoes.join(', ') + ' · ' + n1(talhoes.reduce((s, t) => s + haTal(t), 0)) + ' ha';
  const op = Number(d.rep) > 0 ? ordTxt(r.operacao, Number(d.num) || 1) : r.operacao;
  const dm = String(data).split('-');
  const msg = {
    title: (parcial ? '◐ Aplicação parcial lançada · ' : '✔ Aplicação lançada · ') + ((f && f.nome) || 'fazenda'),
    body: op + ' · ' + tal + '\npor ' + quem + ' · ' + dm[2] + '/' + dm[1],
    url: '/?abrir=recs&rec=' + encodeURIComponent(r.id) + '&faz=' + encodeURIComponent(r.fazenda_id),   // tocar abre esta recomendação no app
    tag: 'aplic-' + (regId || r.id + '-' + Date.now().toString(36))   // um aviso por lançamento (não substitui o anterior)
  };
  // histórico (sininho) do dono/gerente da fazenda e do painel do consultor
  await avisarFazenda(env, r.fazenda_id, dono, 'aplicacao', msg).catch(() => {});
  return enviarParaConta(env, dono, msg);
}

// todas as fazendas do acesso juntas: talhões com o nome da fazenda na frente ("SANTA PAULA · TH-05"),
// evolução do plantio somando todas as áreas e as aplicações de cada fazenda em sequência
async function dadosTodas(env, acesso, safraPedida) {
  let safra = safraPadrao(safraPedida || '');
  let lista = [];
  for (const fid of acesso.lista) { const d = await dadosFazenda(env, acesso, fid, safra); if (d) lista.push(d); }
  const safras = [...new Set(lista.flatMap((d) => d.safras || []))].sort().reverse();
  if (!safra) {
    safra = safras[0] || '';
    if (lista.some((d) => d.safra !== safra)) {   // cada fazenda escolheu a sua safra mais nova: refaz com a mesma
      lista = [];
      for (const fid of acesso.lista) { const d = await dadosFazenda(env, acesso, fid, safra); if (d) lista.push(d); }
    }
  }
  lista.sort((x, y) => x.fazenda.nome.localeCompare(y.fazenda.nome, 'pt-BR'));
  const pre = (d) => d.fazenda.nome + ' · ';
  const html = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const feats = [];
  lista.forEach((d) => ((d.mapa && d.mapa.features) || []).forEach((f) => feats.push(Object.assign({}, f, {
    properties: Object.assign({}, f.properties, { nome: pre(d) + ((f.properties || {}).nome || '') })
  }))));
  const mapa = feats.length ? { type: 'FeatureCollection', features: feats } : null;
  // evolução do plantio de todas as áreas (linhas do banco, com o plantio por dia)
  const nomeFaz = {}; lista.forEach((d) => { nomeFaz[d.fazenda.id] = d.fazenda.nome; });
  const ids = Object.keys(nomeFaz);
  const brutos = ids.length ? ((await env.DB.prepare('SELECT * FROM plantio WHERE usuario_id = ? AND fazenda_id IN (' + ids.map(() => '?').join(',') + ')')
    .bind(acesso.dono_id, ...ids).all()).results || []) : [];
  const daSafra = (p) => !safra || !p.safra || safraPadrao(p.safra) === safra;
  const plantioBruto = brutos.filter(daSafra).map((p) => Object.assign({}, p, { talhao: nomeFaz[p.fazenda_id] + ' · ' + p.talhao }));
  const bl = blocosAgro({ plantio: plantioBruto, recs: [], mapa }) || {};
  // estoque: soma por produto e unidade
  const est = {}, gruposVistos = {};
  lista.forEach((d) => {
    const g = d.estoque_grupo && d.estoque_grupo.id;   // estoque compartilhado: conta uma vez só
    if (g) { if (gruposVistos[g]) return; gruposVistos[g] = 1; }
    (d.estoque || []).forEach((x) => {
    const k = x.produto.toLowerCase() + '|' + x.unidade, e = est[k] || (est[k] = { produto: x.produto, unidade: x.unidade, grupo: x.grupo, ordem: x.ordem, entradas: 0, aplicado: 0, a_aplicar: 0, saldo: 0, sobra: 0, valor_saldo: 0, gasto: 0, _q: 0, _v: 0 });
    ['entradas', 'aplicado', 'a_aplicar', 'saldo', 'sobra', 'valor_saldo', 'gasto'].forEach((c) => { e[c] += Number(x[c]) || 0; });
    if (x.custo_unit) { e._q += Number(x.entradas) || 0; e._v += (Number(x.entradas) || 0) * x.custo_unit; }
    });
  });
  const r2 = (v) => Math.round(v * 100) / 100;
  const estoque = Object.values(est).map((e) => ({ produto: e.produto, unidade: e.unidade, grupo: e.grupo, ordem: e.ordem, entradas: r2(e.entradas), aplicado: r2(e.aplicado), a_aplicar: r2(e.a_aplicar),
    saldo: r2(e.saldo), sobra: r2(e.sobra), custo_unit: e._q ? r2(e._v / e._q) : 0, valor_saldo: r2(e.valor_saldo), gasto: r2(e.gasto) }))
    .sort((x, y) => x.produto.localeCompare(y.produto, 'pt-BR'));
  const custos = lista.filter((d) => d.custo && d.custo.talhoes);
  const ciclos = {}; lista.forEach((d) => (d.ciclos || []).forEach((c) => { ciclos[chaveCult(c.variedade)] = c; }));
  return {
    todas: true,
    fazenda: { id: '*', nome: 'Todas as fazendas', produtor: [...new Set(lista.map((d) => d.fazenda.produtor).filter(Boolean))].join(', ') },
    safra, safras, mapa,
    plantio: lista.flatMap((d) => (d.plantio || []).map((p) => Object.assign({}, p, { talhao: pre(d) + p.talhao }))),
    aplicacoes: lista.flatMap((d) => (d.aplicacoes || []).map((x) => Object.assign({}, x, {
      fazenda: d.fazenda.nome,
      tal: (x.tal || []).map((t) => Object.assign({}, t, { chave: pre(d) + t.nome }))
    }))).sort((x, y) => (x.data < y.data ? -1 : x.data > y.data ? 1 : 0)),
    blocos: acesso.papel === 'operador' ? {} : {
      evolucao: bl.evolucao || '', mapaVar: bl.mapaVar || '',
      proximas: lista.map((d) => {
        const b = d.blocos || {}, corpo = (b.proximas || '') + (b.aplicacoes || '');
        return corpo ? '<h2 class="talhao fz-tit">🌾 ' + html(d.fazenda.nome) + '</h2>' + corpo : '';
      }).join(''),
      aplicacoes: ''
    },
    estoque,
    custo: custos.length ? { talhoes: custos.flatMap((d) => d.custo.talhoes.map((t) => Object.assign({}, t, { nome: pre(d) + t.nome }))),
      sem_preco: [...new Set(custos.flatMap((d) => d.custo.sem_preco || []))] } : null,
    colheita: lista.flatMap((d) => (d.colheita || []).map((c) => Object.assign({}, c, { talhao: pre(d) + c.talhao }))),
    mapaPartes: lista.flatMap((d) => (d.mapaPartes || []).map((x) => Object.assign({}, x, { properties: Object.assign({}, x.properties, { talhao: pre(d) + x.properties.talhao }) }))),
    ciclos: Object.values(ciclos),
    graf: (() => {   // todas as fazendas juntas: soma as áreas e os dias
      const lin = {};
      lista.forEach((d) => ((d.graf && d.graf.linha) || []).forEach((x) => { lin[x.d] = (lin[x.d] || 0) + x.ha; }));
      return { total_ha: Math.round(lista.reduce((s, d) => s + ((d.graf && d.graf.total_ha) || 0), 0) * 10) / 10,
        linha: Object.keys(lin).sort().map((d) => ({ d, ha: Math.round(lin[d] * 100) / 100 })),
        prev: juntarPrevisao(lista.flatMap((d) => (d.graf && d.graf.prev) || [])) };
    })()
  };
}

// talhões com mais de uma variedade: o desenho dividido em faixas proporcionais à área de cada uma
function partesDoMapa(mapa, plantio, areas) {
  const out = [];
  ((mapa && mapa.features) || []).forEach((f) => {
    const nome = (f.properties || {}).nome, p = plantio.filter((x) => x.talhao === nome)[0];
    if (!p) return;
    const pts = partesDe(p, areas[nome] || 0).filter((x) => x.variedade);
    if (pts.length < 2) return;
    dividirTalhao(f.geometry, pts).forEach((x) => out.push({ type: 'Feature', properties: { talhao: nome, variedade: x.variedade, ha: x.ha },
      geometry: { type: 'MultiPolygon', coordinates: x.aneis.map((r) => [r]) } }));
  });
  return out;
}

// op.leve: sem custo, blocos do relatório e mapa (resumo do painel do consultor); op.todas: inclui aplicações ocultas da fazenda
async function dadosFazenda(env, acesso, fid, safraPedida, op) {
  op = op || {};
  // painel (leve) não precisa do desenho: lê só o resumo do mapa; o portal completo lê o KML para o mapa
  // op.pre: dados já carregados em lote pelo painel (Fazendas hoje) — sem consultas por fazenda
  const P = op.pre || null;
  const f = P ? P.f : await comResumo(env, () => env.DB.prepare('SELECT f.id, f.nome, f.resumo, length(f.talhoes) AS kml_len' + (op.leve ? '' : ', f.talhoes') +
      ', p.nome AS produtor FROM fazendas f LEFT JOIN produtores p ON p.id = f.produtor_id WHERE f.id = ? AND f.usuario_id = ?')
    .bind(fid, acesso.dono_id).first());
  if (!f) return null;
  const dono = acesso.dono_id;
  // estoque compartilhado: entradas e recomendações de todas as fazendas do grupo
  const grp = P ? P.grp : await grupoDaFazenda(env, fid).catch(() => ({ id: fid, ids: [fid] }));
  const outras = grp.ids.filter((x) => x !== fid), qm = (l) => l.map(() => '?').join(',');
  const [pl, rc, es, co, ci, cat, rcG] = P ? [P.pl, P.rc, P.es, P.co, P.ci, P.cat, P.rcG] : await Promise.all([
    env.DB.prepare('SELECT * FROM plantio WHERE usuario_id = ? AND fazenda_id = ?').bind(dono, fid).all(),
    env.DB.prepare('SELECT * FROM recomendacoes WHERE usuario_id = ? AND fazenda_id = ? ORDER BY data_prevista, criado_em').bind(dono, fid).all(),
    env.DB.prepare('SELECT * FROM estoque_agro WHERE usuario_id = ? AND fazenda_id IN (' + qm(grp.ids) + ')').bind(dono, ...grp.ids).all().catch(() => ({ results: [] })),
    env.DB.prepare('SELECT * FROM colheita WHERE usuario_id = ? AND fazenda_id = ?').bind(dono, fid).all().catch(() => ({ results: [] })),
    env.DB.prepare('SELECT * FROM ciclos WHERE usuario_id = ?').bind(dono).all().catch(() => ({ results: [] })),
    env.DB.prepare('SELECT nome, tipo FROM produtos_agro WHERE usuario_id = ?').bind(dono).all().catch(() => ({ results: [] })),
    outras.length ? comResumo(env, () => env.DB.prepare('SELECT r.dados, f.id AS fid, f.nome AS fnome, f.resumo, length(f.talhoes) AS kml_len FROM recomendacoes r JOIN fazendas f ON f.id = r.fazenda_id WHERE r.usuario_id = ? AND r.fazenda_id IN (' + qm(outras) + ')')
      .bind(dono, ...outras).all()).catch(() => ({ results: [] })) : { results: [] }
  ]);
  const recs = (rc.results || []).map((r) => ({ id: r.id, safra: r.safra || '', operacao: r.operacao || '', data_prevista: r.data_prevista || '',
    mostrar: Number(r.mostrar) !== 0, dados: lerJson(r.dados, {}) }));
  const plantioTodas = pl.results || [];
  const safras = [...new Set(plantioTodas.map((p) => safraPadrao(p.safra)).concat(recs.map((r) => safraPadrao(r.safra))).filter(Boolean))].sort().reverse();
  const safra = safraPadrao(safraPedida || '') || safras[0] || '';
  const daSafra = (x) => !safra || !x.safra || safraPadrao(x.safra) === safra;
  const plantio = plantioTodas.filter(daSafra);
  const mapa = op.leve ? null : lerJson(f.talhoes, null);
  const areas = (op.leve ? ((await resumosDe(env, [f]))[f.id] || {}).areas : resumoDaLinha(f).areas) || {};
  const nomesG = {}, rsG = await resumosDe(env, (rcG.results || []).map((r) => ({ id: r.fid, resumo: r.resumo, kml_len: r.kml_len })));
  const recsGrupo = (rcG.results || []).map((r) => { nomesG[r.fid] = r.fnome; return { dados: lerJson(r.dados, {}), areas: (rsG[r.fid] && rsG[r.fid].areas) || {} }; });
  const nomesGrupo = P ? P.nomesGrupo : grp.ids.length > 1 ? (await env.DB.prepare('SELECT nome FROM fazendas WHERE id IN (' + qm(grp.ids) + ')').bind(...grp.ids).all().catch(() => ({ results: [] }))).results.map((x) => x.nome) : [];
  const porTal = {}; plantio.forEach((p) => { porTal[safraPadrao(p.safra) + '|' + p.talhao] = p; });
  const base = { fazenda: { id: f.id, nome: f.nome, produtor: f.produtor || '' }, safra, safras, mapa,
    plantio: plantio.map((p) => ({ talhao: p.talhao, cultura: p.cultura, variedade: p.variedade, data_plantio: p.data_plantio, data_emerg: p.data_emerg,
      sem_m: Number(p.sem_m) || 0, espac_cm: Number(p.espac_cm) || 0, sem_ha: Number(p.sem_ha) || 0,
      partes: (() => { const l = partesDe(p, areas[p.talhao] || 0); return l.length > 1 || (l[0] && l[0].ha < (areas[p.talhao] || 0) - 0.05) ? l : []; })(),
      lanc: lerLanc(p), ha_plantada: Math.round(haPlantada(p, areas[p.talhao] || 0) * 100) / 100 })) };

  // aplicações em formato de lista (as duas visões usam)
  const hoje = hojeMT();
  // todas as aplicações aparecem para a fazenda e o operador; "mostrar" vale só para o relatório do cliente
  const aplicacoes = recs.filter(daSafra).map((r) => {
    const d = r.dados, num = Number(d.num) || 1, datas = datasTal(r, porTal), feito = d.feito || {};
    const tal = (d.tal || []).map((t) => {
      const tot = areas[t] || 0, p = Number((d.parte || {})[t]), ha = p > 0 && p < tot ? p : tot;
      const parc = feito[t] ? [] : parciaisDe(d, t).map((x) => ({ id: x.id, d: x.d, ha: x.ha, por: x.por || '', meu: x.porId === acesso.id }));
      return { nome: t, ha: Math.round(ha * 100) / 100, data: datas[t] || '', feito: feito[t] || '', por: (d.feitoPor || {})[t] || '', parc,
        feitoHa: Math.round(haAplicada(d, t, ha) * 100) / 100,
        meu: String((d.feitoPorId || {})[t] || '').split('|')[0] === acesso.id };
    });
    const pend = tal.filter((t) => !t.feito);
    const prox = pend.map((t) => t.data).filter(Boolean).sort()[0] || '';
    const registros = (d.aplicReg || []).map((g) => Object.assign({}, g, { porId: undefined,
      fotos: (g.fotos || []).map((k) => '/img/' + encodeURIComponent(k)) }));
    return { id: r.id, titulo: Number(d.rep) > 0 ? ordTxt(r.operacao, num) : r.operacao, safra: r.safra, data: prox || r.data_prevista, registros,
      prods: (d.prods || []).filter((p) => p && p[0]).map((p) => ({ nome: p[0], dose: Number(p[1]) || 0, unidade: p[2] || 'L/ha' })),
      calda: Number(d.calda) || 0, tanque: Number(d.tanque) || 0, obs: d.obs || '', resp: d.resp || '', tal,
      status: !pend.length ? 'aplicada' : pend.length < tal.length || tal.some((t) => t.feitoHa > 0) ? 'andamento' : 'pendente', atrasada: !!(prox && prox < hoje) };
  });

  if (acesso.papel === 'operador') return Object.assign(base, { aplicacoes });

  // no app da fazenda (dono, gerente) a programação mostra todas; "mostrar" vale só para o relatório do cliente
  const bl = op.leve ? {} : blocosAgro({ plantio, recs: recs.filter(daSafra), mapa }) || {};
  let custo = null;
  if (op.custo !== false && !op.leve) {
    try {
      const cp = await comparativo(env, { id: dono }, false, safra);
      custo = (cp.fazendas || []).filter((x) => x.id === fid)[0] || null;
    } catch (e) { custo = null; }
  }
  return Object.assign(base, {
    aplicacoes,
    blocos: { evolucao: bl.evolucao || '', mapaVar: bl.mapaVar || '', proximas: bl.topo || '', aplicacoes: bl.fim || '' },
    estoque: estoqueDe(es.results || [], recs.concat(recsGrupo), areas, cat.results || []),
    estoque_grupo: grp.ids.length > 1 ? { id: grp.id, fazendas: nomesGrupo } : null,
    custo: custo ? { talhoes: custo.talhoes, sem_preco: custo.sem_preco } : null,
    colheita: (co.results || []).filter(daSafra).map((c) => ({ talhao: c.talhao, sc_ha: c.sc_ha, data: c.data || '', fonte: c.fonte || '' })),
    romaneio: op.leve || P ? null : await listarRomaneios(env, dono, fid, safra || safraAtual()).then((x) => ({ cargas: x.romaneios, destinos: x.destinos })).catch(() => null),
    mapaPartes: op.leve ? [] : partesDoMapa(mapa, plantio, areas),
    ciclos: op.leve ? [] : await ciclosDoPlantio(env, dono, plantio, ci.results || []),
    graf: await grafPlantio(env, dono, plantio, areas, (co.results || []).filter(daSafra), ci.results || [], P ? P.regra : null)
  });
}

// dados dos gráficos (evolução do plantio ⇄ previsão de colheita), iguais aos do painel
async function grafPlantio(env, dono, plantio, areas, colheita, linhasCiclo, regraPre) {
  const fora = { pastagem: 1, pousio: 1 }, naoPl = {}, lin = {}, colhido = {};
  plantio.forEach((p) => { if (fora[p.cultura]) naoPl[p.talhao] = 1; });
  colheita.forEach((c) => { if (Number(c.sc_ha) > 0) colhido[c.talhao] = 1; });
  const total = Object.keys(areas).filter((t) => !naoPl[t]).reduce((s, t) => s + areas[t], 0);
  const cicloDe = cicloDaConta(linhasCiclo, regraPre || await regraCiclo(env, dono));
  const prev = [];
  plantio.forEach((p) => {
    if (!p.cultura || fora[p.cultura]) return;
    const ha = areas[p.talhao] || 0;
    plantioPorDia(p, ha).forEach((x) => { lin[x.d] = (lin[x.d] || 0) + x.ha; });
    prev.push(...previsaoTalhao(p, ha, cicloDe, colhido[p.talhao]));
  });
  return { total_ha: Math.round(total * 10) / 10, linha: Object.keys(lin).sort().map((d) => ({ d, ha: Math.round(lin[d] * 100) / 100 })), prev: juntarPrevisao(prev) };
}

/* ---------------- rotas públicas do portal (/api/portal/*) ---------------- */
async function acessoDaRequisicao(req, env) {
  const cab = req.headers.get('Authorization') || '';
  const tk = await lerTokenPortal(env, cab.startsWith('Bearer ') ? cab.slice(7) : '');
  if (!tk) return null;
  const a = await env.DB.prepare('SELECT * FROM acessos_fazenda WHERE id = ?').bind(tk.pid).first();
  if (!a || Number(a.ativo) === 0) return null;
  const mod = await modulosDe(env, a.dono_id);
  if (!mod.plantio && !mod.recomendacoes) return null;   // a conta do consultor perdeu os módulos
  a.lista = lerJson(a.fazendas, []);
  return a;
}

// painel do consultor (aba Fazendas): os mesmos números que o dono vê no Início
/* dados de várias fazendas para o painel (Fazendas hoje) com poucas consultas: carrega tudo junto
   (IN em lotes) e entrega a cada fazenda o mesmo que dadosFazenda leria sozinha. faz: [{id, usuario_id, nome, produtor, resumo, kml_len}] */
export async function dadosPainelLote(env, faz, op) {
  const G = await mapaGrupos(env).catch(() => ({}));
  const ids = faz.map((f) => f.id), donos = [...new Set(faz.map((f) => f.usuario_id))];
  const todos = new Set(ids); ids.forEach((id) => (G[id] || []).forEach((x) => todos.add(x)));
  const emLotes = async (sql, lista, extra) => {
    const out = [];
    for (let i = 0; i < lista.length; i += 90) {
      const parte = lista.slice(i, i + 90);
      const r = await env.DB.prepare(sql.replace('(?)', '(' + parte.map(() => '?').join(',') + ')') + (extra || '')).bind(...parte).all().catch(() => ({ results: [] }));
      out.push(...(r.results || []));
    }
    return out;
  };
  const listaTodos = [...todos];
  const [pl, rc, es, co, ci, cat, rg, fzG] = await Promise.all([
    emLotes('SELECT * FROM plantio WHERE fazenda_id IN (?)', ids),
    emLotes('SELECT * FROM recomendacoes WHERE fazenda_id IN (?)', listaTodos, ' ORDER BY data_prevista, criado_em'),
    emLotes('SELECT * FROM estoque_agro WHERE fazenda_id IN (?)', listaTodos),
    emLotes('SELECT * FROM colheita WHERE fazenda_id IN (?)', ids),
    emLotes('SELECT * FROM ciclos WHERE usuario_id IN (?)', donos),
    emLotes('SELECT usuario_id, nome, tipo FROM produtos_agro WHERE usuario_id IN (?)', donos),
    emLotes('SELECT usuario_id, gmr, dias, ponto FROM ciclo_regra WHERE usuario_id IN (?)', donos),
    comResumo(env, () => emLotes('SELECT id, nome, resumo, length(talhoes) AS kml_len FROM fazendas WHERE id IN (?)', listaTodos))
  ]);
  const por = (l, k) => { const m = {}; l.forEach((x) => { (m[x[k]] = m[x[k]] || []).push(x); }); return m; };
  const plF = por(pl, 'fazenda_id'), rcF = por(rc, 'fazenda_id'), esF = por(es, 'fazenda_id'), coF = por(co, 'fazenda_id'), ciU = por(ci, 'usuario_id'), catU = por(cat, 'usuario_id');
  const regraU = {}; rg.forEach((r) => { regraU[r.usuario_id] = regraValida(r); });
  const fzM = {}; fzG.forEach((x) => { fzM[x.id] = x; });
  const meu = (l, dono) => (l || []).filter((x) => x.usuario_id === dono);
  return Promise.all(faz.map((f) => {
    const dono = f.usuario_id, lst = G[f.id], grp = lst ? { id: lst[0], ids: lst } : { id: f.id, ids: [f.id] };
    const outras = grp.ids.filter((x) => x !== f.id);
    const rcG = [];
    outras.forEach((o) => meu(rcF[o], dono).forEach((r) => { const z = fzM[o] || {}; rcG.push({ dados: r.dados, fid: o, fnome: z.nome || '', resumo: z.resumo, kml_len: z.kml_len }); }));
    const pre = {
      f: { id: f.id, nome: f.nome, produtor: f.produtor, resumo: f.resumo, kml_len: f.kml_len }, grp,
      pl: { results: meu(plF[f.id], dono) }, rc: { results: meu(rcF[f.id], dono) },
      es: { results: [].concat(...grp.ids.map((g) => meu(esF[g], dono))) }, co: { results: meu(coF[f.id], dono) },
      ci: { results: ciU[dono] || [] }, cat: { results: (catU[dono] || []).map((x) => ({ nome: x.nome, tipo: x.tipo })) }, rcG: { results: rcG },
      nomesGrupo: grp.ids.length > 1 ? grp.ids.map((g) => (fzM[g] || {}).nome).filter(Boolean) : [], regra: regraU[dono] || regraValida(REGRA_PADRAO)
    };
    return dadosFazenda(env, { id: '__painel', dono_id: dono, papel: 'fazenda', nome: 'Consultor', lista: [f.id] }, f.id, '', Object.assign({ todas: true, pre }, op || {})).catch(() => null);
  }));
}

export async function dadosParaPainel(env, dono, fid, op) {
  return dadosFazenda(env, { id: '__painel', dono_id: dono, papel: 'fazenda', nome: 'Consultor', lista: [fid] }, fid, '', Object.assign({ todas: true }, op || {}));
}

export async function rotasPortal(env, req, rota, url, ctx) {
  await garantir(env);
  if (req.method === 'OPTIONS') return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' } });

  if (rota === '/api/portal/entrar' && req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const login = txt(b.login, 80).toLowerCase().replace(/\s+/g, '');
    const a = login ? await env.DB.prepare('SELECT * FROM acessos_fazenda WHERE login = ?').bind(login).first() : null;
    if (!a || !(await conferirSenha(String(b.senha || ''), a.senha_hash))) return json({ erro: 'login ou senha incorretos' }, 401);
    if (Number(a.ativo) === 0) return json({ erro: 'este acesso está desativado. Fale com o consultor.' }, 403);
    await env.DB.prepare('UPDATE acessos_fazenda SET ultimo_acesso = ? WHERE id = ?').bind(new Date().toISOString(), a.id).run();
    return json({ ok: true, token: await criarTokenPortal(env, a) });
  }

  const a = await acessoDaRequisicao(req, env);
  if (!a) return json({ erro: 'sessão expirada, entre de novo' }, 401);

  /* ----- sininho: histórico de avisos do dono/gerente ----- */
  if (rota === '/api/portal/avisos' && req.method === 'GET') {
    if (a.papel === 'operador') return json({ ok: true, avisos: [], nao_lidas: 0 });
    if (url.searchParams.get('so') === 'n') return json({ ok: true, nao_lidas: await contarAvisos(env, 'portal:' + a.id) });
    return json({ ok: true, avisos: await listarAvisos(env, 'portal:' + a.id, 100), nao_lidas: await contarAvisos(env, 'portal:' + a.id) });
  }
  if (rota === '/api/portal/avisos/lidas' && req.method === 'POST') return json(await lerAvisos(env, 'portal:' + a.id));

  /* ----- aviso no celular do operador (5h00) ----- */
  if (rota === '/api/portal/push/chave') return json({ ok: true, chave: await chavePublica(env) });
  if (rota === '/api/portal/push/assinar' && req.method === 'POST') {
    await garantirPush(env);
    const b = await req.json().catch(() => ({}));
    const s = b.assinatura || {}, k = s.keys || {}, endpoint = String(s.endpoint || '');
    if (!/^https:\/\//.test(endpoint) || !k.p256dh || !k.auth) return json({ erro: 'assinatura inválida' }, 400);
    await env.DB.prepare(`INSERT INTO push_assinaturas (endpoint, usuario_id, p256dh, auth) VALUES (?,?,?,?)
        ON CONFLICT(endpoint) DO UPDATE SET usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth`)
      .bind(endpoint.slice(0, 1000), 'portal:' + a.id, String(k.p256dh).slice(0, 200), String(k.auth).slice(0, 100)).run();
    return json({ ok: true });
  }

  /* ----- foto do registro da aplicação ----- */
  if (rota === '/api/portal/foto' && req.method === 'POST') {
    const tipo = String(req.headers.get('Content-Type') || '').split(';')[0];
    if (!/^image\/(jpeg|png|webp)$/.test(tipo)) return json({ erro: 'envie a foto em JPEG' }, 400);
    const dados = await req.arrayBuffer();
    if (!dados.byteLength || dados.byteLength > 5 * 1024 * 1024) return json({ erro: 'foto grande demais (máx. 5 MB)' }, 400);
    const id = txt(req.headers.get('X-Foto-Id'), 60).replace(/[^a-z0-9]/gi, '') || novoId('f');
    const r = await salvarMidia(env, { chave: 'aplic/' + a.dono_id + '/' + id + (tipo === 'image/png' ? '.png' : '.jpg'), mime: tipo, dados });
    return json({ ok: true, midia: r.chave });
  }

  if (rota === '/api/portal/eu') {
    const ids = a.lista;
    const fazs = ids.length ? (await env.DB.prepare('SELECT f.id, f.nome, p.nome AS produtor FROM fazendas f LEFT JOIN produtores p ON p.id = f.produtor_id WHERE f.usuario_id = ? AND f.id IN (' + ids.map(() => '?').join(',') + ')')
      .bind(a.dono_id, ...ids).all()).results || [] : [];
    const dono = await env.DB.prepare('SELECT nome FROM usuarios WHERE id = ?').bind(a.dono_id).first();
    return json({ ok: true, nome: a.nome || a.login, papel: a.papel, papel_nome: PAPEIS[a.papel] || a.papel, consultor: (dono && dono.nome) || '',
      fazendas: fazs.sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR')) });
  }

  if (rota === '/api/portal/fazenda') {
    const fid = txt(url.searchParams.get('id'), 80);
    // "Todas as fazendas": acesso da fazenda com mais de uma fazenda vê tudo junto
    if (fid === '*' && a.lista.length > 1) return quadroPronto(env, ctx, req, 'portal|' + a.id + '|' + a.papel + '|*|' + (url.searchParams.get('safra') || ''), 1800,
      async () => Object.assign({ ok: true }, await dadosTodas(env, a, url.searchParams.get('safra'))));
    if (!a.lista.includes(fid)) return json({ erro: 'fazenda não liberada para este acesso' }, 403);
    // quadro pronto por acesso (o operador vê só as aplicações; a fazenda vê tudo)
    return quadroPronto(env, ctx, req, 'portal|' + a.id + '|' + a.papel + '|' + fid + '|' + (url.searchParams.get('safra') || ''), 1800, async () => {
      const d = await dadosFazenda(env, a, fid, url.searchParams.get('safra'));
      return d ? Object.assign({ ok: true }, d) : json({ erro: 'fazenda não encontrada' }, 404);
    });
  }

  // tela Início: tempo na fazenda e mercado (praça mais próxima); com "Todas", a fazenda escolhida em loc
  if (rota === '/api/portal/inicio') {
    let fid = txt(url.searchParams.get('loc') || url.searchParams.get('id'), 80);
    if (!a.lista.includes(fid)) fid = a.lista[0];
    if (!fid) return json({ erro: 'nenhuma fazenda liberada' }, 404);
    const f = await fazendaLocal(env, fid);   // centro do mapa pronto (resumo), sem abrir o KML
    if (!f) return json({ erro: 'fazenda não encontrada' }, 404);
    const local = await localDaFazenda(f);
    let frete = null;
    try { const r = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind('frete:' + fid).first(); frete = r ? JSON.parse(r.valor) : null; } catch (e) { frete = null; }
    const [clima, mercado] = await Promise.all([
      local ? climaDe(local.lat, local.lon).catch((e) => ({ erro: 'previsão do tempo indisponível agora' })) : null,
      a.papel === 'operador' ? null : mercadoDaFazenda(env, local, frete).catch(() => null)
    ]);
    return new Response(JSON.stringify({ ok: true, fazenda: { id: f.id, nome: f.nome, municipio: f.municipio || '', uf: f.uf || '' }, local, clima, mercado }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  // chuva dos próximos 15 dias e mapa da chuva (só dono/gerente); atualiza todo dia às 4h30 de MT
  if (rota === '/api/portal/chuva') {
    if (a.papel === 'operador') return json({ erro: 'disponível para o acesso da fazenda' }, 403);
    let fid = txt(url.searchParams.get('loc') || url.searchParams.get('id'), 80);
    if (!a.lista.includes(fid)) fid = a.lista[0];
    const f = fid ? await env.DB.prepare('SELECT id, nome, talhoes, municipio, uf FROM fazendas WHERE id = ?').bind(fid).first() : null;
    if (!f) return json({ erro: 'fazenda não encontrada' }, 404);
    return json(Object.assign({ ok: true, fazenda: { id: f.id, nome: f.nome } }, await chuvaDaFazenda(env, f)));
  }

  // frete da fazenda até o porto (R$/t), usado na formação do preço da soja; rt vazio = volta ao estimado
  if (rota === '/api/portal/frete' && req.method === 'POST') {
    if (a.papel === 'operador') return json({ erro: 'só o acesso da fazenda informa o frete' }, 403);
    const b = await req.json().catch(() => ({}));
    const fid = txt(b.id, 80);
    if (!a.lista.includes(fid)) return json({ erro: 'fazenda não liberada para este acesso' }, 403);
    const rt = Math.round(Number(String(b.rt == null ? '' : b.rt).replace(',', '.')) * 100) / 100;
    const porto = ['Paranaguá', 'Rio Grande', 'Santos'].includes(b.porto) ? b.porto : '';
    if (b.rt !== '' && b.rt != null && !(rt > 0 && rt < 2000)) return json({ erro: 'frete inválido (R$ por tonelada)' }, 400);
    const v = JSON.stringify({ rt: rt > 0 ? rt : 0, porto, em: hojeMT(), por: a.nome || a.login });
    await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind('frete:' + fid, v).run();
    return json({ ok: true });
  }

  // gerente da fazenda lança a área plantada no dia (ou apaga um lançamento)
  /* ----- chuva por talhão (aba Clima): o dono/gerente lança; operador não ----- */
  if (rota.startsWith('/api/portal/pluvio')) {
    if (a.papel === 'operador') return json({ erro: 'a chuva é lançada pelo acesso da fazenda' }, 403);
    const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const fid = txt(req.method === 'POST' ? b.fazenda : url.searchParams.get('fazenda'), 80);
    if (!a.lista.includes(fid)) return json({ erro: 'fazenda não liberada para este acesso' }, 403);
    if (rota === '/api/portal/pluvio' && req.method === 'GET') return json(Object.assign({ ok: true }, await listarChuva(env, a.dono_id, fid, safraPadrao(txt(url.searchParams.get('safra'), 40)))));
    if (rota === '/api/portal/pluvio' && req.method === 'POST') {
      const f = await areasDaFazenda(env, fid, a.dono_id);
      if (!f) return json({ erro: 'fazenda não encontrada' }, 404);
      const data = dia(b.data), mm = Math.round(Number(String(b.mm == null ? '' : b.mm).replace(',', '.')) * 10) / 10;
      if (!data || data > hojeMT()) return json({ erro: 'informe a data da chuva (hoje ou antes)' }, 400);
      if (!(mm > 0 && mm <= 500)) return json({ erro: 'informe os milímetros (de 0,1 a 500)' }, 400);
      const tal = [...new Set((Array.isArray(b.talhoes) ? b.talhoes : []).map((t) => txt(t, 80)))].filter((t) => t in f.areas);
      if (!tal.length) return json({ erro: 'escolha os talhões' }, 400);
      const lc = await lancarChuva(env, a.dono_id, fid, data, mm, tal, (a.nome || a.login) + ' (fazenda)');
      // histórico (sininho) dos outros donos/gerentes da fazenda e do painel do consultor
      const dm = data.split('-');
      await avisarFazenda(env, fid, a.dono_id, 'chuva', { title: '🌧️ Chuva lançada · ' + String(mm).replace('.', ',') + ' mm · ' + (f.nome || 'fazenda'),
        body: tal.slice(0, 8).join(', ') + (tal.length > 8 ? ' + ' + (tal.length - 8) : '') + ' · ' + dm[2] + '/' + dm[1] + '\npor ' + (a.nome || a.login) }, a.id).catch(() => {});
      return json(Object.assign({ ok: true, mm, data }, lc));
    }
    if (rota === '/api/portal/pluvio/apagar' && req.method === 'POST') return json(Object.assign({ ok: true }, await apagarChuva(env, a.dono_id, fid, txt(b.lote, 60))));
    return json({ erro: 'rota não encontrada' }, 404);
  }

  // romaneio da colheita: o gerente lança cada carga (peso, umidade, impureza, placa, destino) e termina o talhão
  if (rota.startsWith('/api/portal/romaneio') && req.method === 'POST') {
    if (a.papel === 'operador') return json({ erro: 'a colheita é lançada pelo acesso da fazenda' }, 403);
    const b = await req.json().catch(() => ({}));
    const fid = txt(b.fazenda, 80);
    if (!a.lista.includes(fid)) return json({ erro: 'fazenda não liberada para este acesso' }, 403);
    const f = await areasDaFazenda(env, fid, a.dono_id);
    if (!f) return json({ erro: 'fazenda não encontrada' }, 404);
    await garantirAgro(env);
    const o = { dono: a.dono_id, fid, areas: f.areas, safra: safraPadrao(txt(b.safra, 40)) || safraAtual(), por: (a.nome || a.login) + ' (fazenda)', porId: a.id };
    let r;
    if (rota === '/api/portal/romaneio') r = await lancarCarga(env, o, b);
    else if (rota === '/api/portal/romaneio/apagar') r = await apagarCarga(env, o, b.id);
    else if (rota === '/api/portal/romaneio/fechar') {
      r = await fecharTalhao(env, o, b.talhao, b.fechar !== false);
      if (r.fechado) {
        await avisarFazenda(env, fid, a.dono_id, 'colheita', { title: '🌾 Talhão colhido · ' + txt(b.talhao, 80) + ' · ' + String(r.sc_ha).replace('.', ',') + ' sc/ha',
          body: (f.nome || 'fazenda') + '\npor ' + (a.nome || a.login) }, a.id).catch(() => {});
      }
    } else return json({ erro: 'rota não encontrada' }, 404);
    return json(r, r.erro ? 400 : 200);
  }

  if (rota === '/api/portal/plantio' && req.method === 'POST') {
    if (a.papel === 'operador') return json({ erro: 'o plantio por dia é lançado pelo acesso da fazenda' }, 403);
    const b = await req.json().catch(() => ({}));
    const fid = txt(b.fazenda, 80);
    if (!a.lista.includes(fid)) return json({ erro: 'fazenda não liberada para este acesso' }, 403);
    const f = await areasDaFazenda(env, fid, a.dono_id);
    if (!f) return json({ erro: 'fazenda não encontrada' }, 404);
    const areas = f.areas, talhao = txt(b.talhao, 80), data = dia(b.data);
    if (!(talhao in areas)) return json({ erro: 'talhão não encontrado no mapa da fazenda' }, 400);
    // o que vier errado é corrigido aqui em vez de recusar (o gerente não vê aviso de erro)
    const dataOk = data && data <= somaDias(hojeMT(), 1) ? data : hojeMT();   // sem data ou no futuro → hoje
    await garantirAgro(env);
    const safra = safraPadrao(txt(b.safra, 40)) || safraAtual();   // fazenda ainda sem safra na tela → a safra em andamento (nunca grava sem safra)
    const ant = await env.DB.prepare('SELECT * FROM plantio WHERE fazenda_id = ? AND safra = ? AND talhao = ? AND usuario_id = ?')
      .bind(fid, safra, talhao, a.dono_id).first();
    const area = areas[talhao] || 0;
    let ha = Math.round(Number(String(b.ha || '').replace(',', '.')) * 100) / 100;
    // sementes por metro e espaçamento (cm): corrige unidade trocada; vazio → os do talhão
    const nb = (v) => Number(String(v == null ? '' : v).replace(',', '.')) || 0;
    let sem = Math.round(nb(b.sem_m) * 10) / 10, esp = nb(b.espac_cm);
    if (esp > 0 && esp < 2) esp = esp * 100;                // 0,45 (metro) → 45 cm
    else if (esp > 150 && esp <= 1500) esp = esp / 10;      // 450 (mm) → 45 cm
    esp = Math.round(esp * 10) / 10;
    if (!(esp >= 10 && esp <= 150)) esp = (ant && Number(ant.espac_cm)) || 0;
    if (!(sem > 0 && sem < 80)) sem = (ant && Number(ant.sem_m)) || 0;
    // cada lançamento fica guardado, mesmo dois no mesmo dia (variedades ou turnos diferentes); para corrigir, apaga o errado.
    // Antes, lançar de novo no mesmo dia trocava o anterior e um plantio sumia sem aviso.
    let l = lerLanc(ant);
    const regId = txt(b.reg_id, 40);
    if (b.apagar) {
      const idA = txt(b.id, 40), haA = Number(b.ha_lanc) || 0;
      const i = idA ? l.findIndex((x) => !x.aj && x.id === idA)
        : haA > 0 ? l.findIndex((x) => !x.aj && x.d === dataOk && Math.abs(x.ha - haA) < 0.005) : -1;
      if (i >= 0) l.splice(i, 1);
      else if (!idA && !(haA > 0)) l = l.filter((x) => x.d !== dataOk || x.aj);   // app antigo: apaga os do dia (o ajuste do consultor fica)
    } else if (regId && l.some((x) => x.id === regId)) {
      return json({ ok: true, ha: (l.find((x) => x.id === regId) || {}).ha || 0, data: dataOk, repetido: true });   // o mesmo envio de novo (toque duplo, rede): não duplica
    }
    if (!b.apagar) {
      const outros = l.reduce((s, x) => s + x.ha, 0);
      const falta = Math.round(Math.max(0, area - outros) * 100) / 100;
      if (!(ha > 0)) ha = falta;                       // sem hectares → o que falta do talhão
      if (area && ha > falta) ha = falta;              // passou da área → lança só o que faltava
      // variedade diferente da principal do talhão: fica marcada no lançamento (talhão com mais de uma variedade)
      const vNova = variedadePadrao(txt(b.variedade, 80), txt(b.cultura, 20) || (ant && ant.cultura) || 'soja');
      const vOutra = vNova && ant && ant.variedade && vNova !== ant.variedade ? { v: vNova } : {};
      const novoL = Object.assign({ d: dataOk, ha, por: (a.nome || a.login) + ' (fazenda)' }, sem ? { sem } : {}, esp ? { esp } : {}, vOutra);
      // app antigo (sem reg_id) reenviando o mesmo lançamento: não duplica
      const igual = !regId && l.some((x) => !x.aj && x.d === novoL.d && Math.abs(x.ha - novoL.ha) < 0.005 && (x.v || '') === (novoL.v || '') && (x.sem || 0) === (novoL.sem || 0) && (x.esp || 0) === (novoL.esp || 0));
      if (ha > 0 && !igual) l.push(Object.assign(novoL, { id: regId || ('l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)) }));
      // talhão já todo plantado: nada a somar (salva o resto normalmente)
    }
    l.sort((x, y) => (x.d < y.d ? -1 : 1));
    const cultura = txt(b.cultura, 20) || (ant && ant.cultura) || 'soja';
    // a variedade principal do talhão não muda ao lançar outra: a outra fica no lançamento do dia (lanc[].v)
    const variedade = (ant && ant.variedade) || variedadePadrao(txt(b.variedade, 80), cultura);
    // data de plantio do talhão = primeiro dia lançado (é dela que sai a previsão de colheita)
    const dp = l.length ? l[0].d : (ant ? ant.data_plantio || '' : '');
    // germinação (emergência) automática: 4 dias depois do plantio; se o consultor mudou a data à mão, fica a dele
    const manual = ant && ant.data_emerg && ant.data_plantio && ant.data_emerg !== somaDias(ant.data_plantio, EMERG_DIAS);
    const emerg = manual ? ant.data_emerg : (dp ? somaDias(dp, EMERG_DIAS) : '');
    // sementes do talhão = as do último lançamento (o app do consultor e o relatório usam estas)
    const ult = l.filter((x) => x.sem && x.esp).slice(-1)[0];
    const semM = ult ? ult.sem : (ant && Number(ant.sem_m)) || 0, espCm = ult ? ult.esp : (ant && Number(ant.espac_cm)) || 0;
    const semHa = semM && espCm ? Math.round(semM * 1000000 / espCm) : (ant && Number(ant.sem_ha)) || 0;
    await env.DB.prepare(`INSERT INTO plantio (fazenda_id, safra, talhao, usuario_id, cultura, variedade, data_plantio, data_emerg, espac_cm, sem_m, sem_ha, lanc, atualizado_em)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))
        ON CONFLICT(fazenda_id, safra, talhao) DO UPDATE SET cultura = excluded.cultura, variedade = excluded.variedade,
          data_plantio = excluded.data_plantio, data_emerg = excluded.data_emerg, espac_cm = excluded.espac_cm, sem_m = excluded.sem_m,
          sem_ha = excluded.sem_ha, lanc = excluded.lanc, atualizado_em = datetime('now')
        WHERE plantio.usuario_id = excluded.usuario_id`)
      .bind(fid, safra, talhao, a.dono_id, cultura, variedade, dp, emerg, espCm, semM, semHa, JSON.stringify(l)).run();
    return json({ ok: true, ha: b.apagar ? 0 : ha, data: dataOk, completo: !b.apagar && !(ha > 0) });
  }

  // lista de cultivares de soja (para o gerente escolher a variedade ao lançar o plantio)
  // = catálogo + os materiais que o consultor (e a equipe dele) cadastrou com empresa no app/painel (ex.: Stine)
  if (rota === '/api/portal/cultivares') {
    const cat = CATALOGO.map((e) => [e[0], e[2].map((x) => x[0])]);
    try {
      const { donosDe } = await import('./equipe.js');
      const donos = await donosDe(env, a.dono_id);
      const { results } = await env.DB.prepare("SELECT variedade, empresa FROM ciclos WHERE usuario_id IN (" + donos.map(() => '?').join(',') + ") AND COALESCE(empresa, '') != ''").bind(...donos).all();
      (results || []).forEach((c) => {
        const emp = String(c.empresa).trim(), v = String(c.variedade || '').trim();
        if (!emp || !v) return;
        let e = cat.find((x) => chaveCult(x[0]) === chaveCult(emp) || chaveCult(x[0]).startsWith(chaveCult(emp)));
        if (!e) { e = [emp, []]; cat.push(e); }
        if (!e[1].some((n) => chaveCult(n) === chaveCult(v))) e[1].push(v);
      });
    } catch (x) { /* sem materiais cadastrados: só o catálogo */ }
    return new Response(JSON.stringify({ ok: true, catalogo: cat }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, max-age=300' } });
  }

  // operador ou gerente da fazenda marca (ou desfaz) a aplicação de talhões
  if (rota === '/api/portal/aplicar' && req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const r = await env.DB.prepare('SELECT * FROM recomendacoes WHERE id = ? AND usuario_id = ?').bind(txt(b.rec_id, 60), a.dono_id).first();
    if (!r || !a.lista.includes(r.fazenda_id)) return json({ erro: 'aplicação não encontrada' }, 404);
    const d = lerJson(r.dados, {});
    const data = dia(b.data) || hojeMT();
    if (data > somaDias(hojeMT(), 1)) return json({ erro: 'a data da aplicação não pode ser no futuro' }, 400);
    d.feito = d.feito || {}; d.feitoPor = d.feitoPor || {}; d.feitoPorId = d.feitoPorId || {};
    d.parcial = d.parcial && typeof d.parcial === 'object' ? d.parcial : {};
    const tal = (Array.isArray(b.talhoes) ? b.talhoes : []).map(String).filter((t) => (d.tal || []).includes(t));
    if (!tal.length) return json({ erro: 'escolha os talhões' }, 400);
    const quem = (a.nome || a.login) + ' (' + (a.papel === 'operador' ? 'operador' : 'fazenda') + ')';
    d.aplicReg = Array.isArray(d.aplicReg) ? d.aplicReg : [];
    // a mesma marcação reenviada (fila sem internet) não duplica
    const regId = txt(b.reg_id, 60);
    if (!b.desfazer && regId && d.aplicReg.some((g) => g.id === regId)) return json({ ok: true, repetido: true });
    const temParc = (t) => parciaisDe(d, t).length > 0;
    const salvar = async () => {
      await env.DB.prepare("UPDATE recomendacoes SET dados = ?, atualizado_em = datetime('now') WHERE id = ?").bind(JSON.stringify(d), r.id).run();
      return json({ ok: true });
    };
    // desfaz uma parte lançada (só a do próprio acesso) e o registro de campo dela
    if (b.desfazer && b.parc_id) {
      const t = tal[0], x = parciaisDe(d, t).filter((y) => y.id === txt(b.parc_id, 60))[0];
      if (!x || x.porId !== a.id) return json({ erro: 'só dá para desfazer o que você lançou' }, 403);
      d.parcial[t] = parciaisDe(d, t).filter((y) => y.id !== x.id);
      if (!d.parcial[t].length) delete d.parcial[t];
      d.aplicReg = d.aplicReg.filter((g) => g.id !== x.id);
      return salvar();
    }
    // parte do talhão (um talhão só): soma às partes já lançadas; completou a área → talhão aplicado
    let haParc = Math.round(Number(String(b.ha == null ? '' : b.ha).replace(',', '.')) * 100) / 100;
    if (!b.desfazer && haParc > 0) {
      if (tal.length !== 1) return json({ erro: 'aplicação parcial é lançada um talhão por vez' }, 400);
      const t = tal[0];
      if (d.feito[t]) return json({ erro: 'este talhão já está marcado como aplicado' }, 400);
      const f = await areasDaFazenda(env, r.fazenda_id);
      const tot = ((f && f.areas) || {})[t] || 0, p = Number((d.parte || {})[t]), haTal = p > 0 && p < tot ? p : tot;
      const ja = haAplicada(d, t, haTal);
      if (haTal && ja + haParc < haTal - 0.05) {
        const id = regId || novoId('rg');
        (d.parcial[t] = parciaisDe(d, t)).push({ id, d: data, ha: haParc, por: quem, porId: a.id });
        b.reg_id = id; b._parcial = { t, ha: haParc };
      } else haParc = 0;   // fechou o talhão: marca aplicado normalmente
    }
    const marcados = [];
    if (b._parcial) marcados.push(b._parcial.t);
    else tal.forEach((t) => {
      if (b.desfazer) {
        // só desfaz o que o próprio acesso marcou
        if (String(d.feitoPorId[t] || '').split('|')[0] !== a.id) return;
        delete d.feito[t]; delete d.feitoPor[t]; delete d.feitoPorId[t];
      } else {
        if (d.feito[t] && !String(d.feitoPorId[t] || '').startsWith(a.id + '|')) return;   // já aplicado por outra pessoa
        d.feito[t] = data; d.feitoPor[t] = quem; d.feitoPorId[t] = a.id + '|' + Date.now().toString(36);
        marcados.push(t);
      }
    });
    if (b.desfazer) {
      // tira o talhão do registro; registro sem talhão some
      d.aplicReg = d.aplicReg.map((g) => Object.assign({}, g, { talhoes: (g.talhoes || []).filter((t) => d.feito[t] || (g.parc && temParc(t))) })).filter((g) => g.talhoes.length);
    } else if (marcados.length) {
      const g = b.registro && typeof b.registro === 'object' ? b.registro : {};
      const hora = (v) => { const x = String(v || '').trim(); return /^\d{2}:\d{2}$/.test(x) ? x : ''; };
      const numero = (v, min, max) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return v === '' || v == null || !Number.isFinite(n) || n < min || n > max ? null : Math.round(n * 10) / 10; };
      d.aplicReg.push({
        id: txt(b.reg_id, 60) || novoId('rg'), talhoes: marcados, data, parc: b._parcial ? b._parcial.ha : undefined, inicio: hora(g.inicio), fim: hora(g.fim),
        vento: numero(g.vento, 0, 150), temp: numero(g.temp, -10, 60), umid: numero(g.umid, 0, 100),
        obs: txt(g.obs, 500), fotos: (Array.isArray(g.fotos) ? g.fotos : []).map((k) => txt(k, 200)).filter((k) => k.startsWith('aplic/' + a.dono_id + '/')).slice(0, 6),
        por: quem, porId: a.id, em: txt(b.em, 30) || new Date().toISOString()
      });
    }
    const resp = await salvar();
    // avisa no celular do consultor (dono da fazenda) que o operador lançou a aplicação
    if (!b.desfazer && marcados.length) {
      const aviso = avisarConsultor(env, a.dono_id, r, d, marcados, b._parcial, quem, data, txt(b.reg_id, 60)).catch(() => {});
      if (ctx && ctx.waitUntil) ctx.waitUntil(aviso); else await aviso;
    }
    return resp;
  }

  return json({ erro: 'rota não encontrada' }, 404);
}
