/* ============================================================
   agro.js — plantio dos talhões e recomendações (módulos novos)
   Tudo criado sozinho na primeira chamada (sem migração manual).

   Quem enxerga o quê:
     • a conta administradora sempre tem os dois módulos;
     • as outras contas só recebem se (1) a chave geral "liberar para os demais"
       estiver ligada E (2) o administrador marcou o módulo para aquela conta.
   ============================================================ */

import { listarChuva } from './chuvatalhao.js';
import { contaTitular, contasDoAdmin, donosDe, equipeDe } from './equipe.js';
import { mapaGrupos } from './estoquegrupo.js';
import { novoId } from './auth.js';
import { safraAtual, safraPadrao } from './safras.js';
import { haAplicada, lancComAjuste, partesDe, plantioPorDia } from './plantiodia.js';
import { cicloDaConta, juntarPrevisao, previsaoTalhao } from './previsao.js';
import { areasDaFazenda, comResumo, resumosDe } from './resumokml.js';
import { novoTalhao, renomearTalhao } from './renomeio.js';
import { CATALOGO, FONTES_CULT, GMR_FAIXA, REGRA_PADRAO, nomeOficial, regraValida } from './cultivares.js';
import { mercadoGeral } from './mercado.js';
import { apagarCarga, fecharTalhao, garantirRom, lancarCarga, listarRomaneios } from './romaneio.js';

let pronta = null;

export function garantir(env) {
  if (!pronta) {
    pronta = env.DB.batch([
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS modulos_usuario (
        usuario_id   TEXT PRIMARY KEY,
        plantio      INTEGER DEFAULT 0,
        recomendacoes INTEGER DEFAULT 0,
        atualizado_em TEXT DEFAULT (datetime('now'))
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS plantio (
        fazenda_id   TEXT NOT NULL,
        safra        TEXT NOT NULL DEFAULT '',
        talhao       TEXT NOT NULL,
        usuario_id   TEXT NOT NULL,
        cultura      TEXT DEFAULT '',
        variedade    TEXT DEFAULT '',
        data_plantio TEXT DEFAULT '',
        data_emerg   TEXT DEFAULT '',
        espac_cm     REAL DEFAULT 0,
        sem_m        REAL DEFAULT 0,
        sem_ha       REAL DEFAULT 0,
        atualizado_em TEXT DEFAULT (datetime('now')),
        PRIMARY KEY (fazenda_id, safra, talhao)
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS produtos_agro (
        id          TEXT PRIMARY KEY,
        usuario_id  TEXT NOT NULL,
        nome        TEXT NOT NULL,
        tipo        TEXT DEFAULT '',
        ingrediente TEXT DEFAULT '',
        dose        REAL DEFAULT 0,
        unidade     TEXT DEFAULT 'L/ha',
        intervalo_dias INTEGER DEFAULT 0,
        criado_em   TEXT DEFAULT (datetime('now'))
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS recomendacoes (
        id           TEXT PRIMARY KEY,
        usuario_id   TEXT NOT NULL,
        fazenda_id   TEXT NOT NULL,
        safra        TEXT DEFAULT '',
        operacao     TEXT DEFAULT '',
        data_prevista TEXT DEFAULT '',
        mostrar      INTEGER DEFAULT 1,
        dados        TEXT DEFAULT '{}',
        criado_em    TEXT DEFAULT (datetime('now')),
        atualizado_em TEXT DEFAULT (datetime('now'))
      )`),
      // estoque de cada fazenda: só as entradas (compras/ajustes). A saída é calculada das
      // recomendações aplicadas (dose × área), então desfazer uma aplicação devolve ao estoque.
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS estoque_agro (
        id          TEXT PRIMARY KEY,
        usuario_id  TEXT NOT NULL,
        fazenda_id  TEXT NOT NULL,
        produto     TEXT NOT NULL,
        unidade     TEXT DEFAULT 'L',
        qtd         REAL DEFAULT 0,
        valor       REAL DEFAULT 0,
        data        TEXT DEFAULT '',
        obs         TEXT DEFAULT '',
        criado_em   TEXT DEFAULT (datetime('now'))
      )`),
      // produtividade colhida de cada talhão (sacas/ha), por safra
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS colheita (
        fazenda_id  TEXT NOT NULL,
        safra       TEXT NOT NULL DEFAULT '',
        talhao      TEXT NOT NULL,
        usuario_id  TEXT NOT NULL,
        sc_ha       REAL DEFAULT 0,
        data        TEXT DEFAULT '',
        atualizado_em TEXT DEFAULT (datetime('now')),
        PRIMARY KEY (fazenda_id, safra, talhao)
      )`),
      // ciclo (dias do plantio à colheita) de cada material, informado uma vez pelo consultor
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS ciclos (
        usuario_id  TEXT NOT NULL,
        variedade   TEXT NOT NULL,
        cultura     TEXT DEFAULT '',
        dias        INTEGER DEFAULT 0,
        atualizado_em TEXT DEFAULT (datetime('now')),
        PRIMARY KEY (usuario_id, variedade)
      )`),
      // regra do ciclo pelo grupo de maturação: GMR de referência = X dias, cada ponto de GMR = Y dias
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS ciclo_regra (
        usuario_id  TEXT PRIMARY KEY,
        gmr         REAL DEFAULT 8,
        dias        INTEGER DEFAULT 116,
        ponto       REAL DEFAULT 14,
        atualizado_em TEXT DEFAULT (datetime('now'))
      )`),
      // lembretes e visitas programadas (calendário do app): aviso no celular de manhã no dia
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS lembretes_agro (
        id          TEXT PRIMARY KEY,
        usuario_id  TEXT NOT NULL,
        fazenda_id  TEXT DEFAULT '',
        tipo        TEXT DEFAULT 'visita',
        titulo      TEXT DEFAULT '',
        data        TEXT NOT NULL,
        hora        TEXT DEFAULT '',
        obs         TEXT DEFAULT '',
        feito       INTEGER DEFAULT 0,
        criado_em   TEXT DEFAULT (datetime('now'))
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS lembretes_dia ON lembretes_agro (usuario_id, data)'),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS estoque_faz ON estoque_agro (usuario_id, fazenda_id)'),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS recs_faz ON recomendacoes (usuario_id, fazenda_id)'),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS plantio_usr ON plantio (usuario_id, fazenda_id)')
    ]).then(() => colunasCiclos(env)).catch((e) => { pronta = null; throw e; });
  }
  return pronta;
}

// colunas novas da tabela ciclos: GMR informado e empresa (materiais cadastrados pelo consultor)
// + plantio lançado por dia pelo gerente da fazenda (plantio.lanc)
async function colunasCiclos(env) {
  for (const c of ['ciclos ADD COLUMN gmr REAL DEFAULT 0', "ciclos ADD COLUMN empresa TEXT DEFAULT ''", "plantio ADD COLUMN lanc TEXT DEFAULT ''", "plantio ADD COLUMN partes TEXT DEFAULT ''",
                   "lembretes_agro ADD COLUMN responsavel TEXT DEFAULT ''",
                   // visitas frequentes: repete a cada N dias a partir de data (até "ate"); feitos/pular = listas JSON de dias
                   'lembretes_agro ADD COLUMN repetir INTEGER DEFAULT 0', "lembretes_agro ADD COLUMN ate TEXT DEFAULT ''",
                   "lembretes_agro ADD COLUMN feitos TEXT DEFAULT ''", "lembretes_agro ADD COLUMN pular TEXT DEFAULT ''",
                   // baixa pela visita feita na fazenda: { "dia da visita programada": { rel, d (dia da visita), por } } ou { nao: dia } (desmarcada)
                   "lembretes_agro ADD COLUMN baixas TEXT DEFAULT ''",
                   // entrada do estoque em dólar: valor na moeda lançada e o dólar usado (valor continua em R$)
                   'estoque_agro ADD COLUMN moeda TEXT', 'estoque_agro ADD COLUMN valor_moeda REAL', 'estoque_agro ADD COLUMN cambio REAL']) {
    try { await env.DB.prepare('ALTER TABLE ' + c).run(); } catch (e) { /* já existe */ }
  }
}

// soja: nome da variedade no padrão do catálogo ("Olimpo" → "BMX Olimpo IPRO"); outras culturas ficam como digitado
export function variedadePadrao(variedade, cultura) {
  const v = String(variedade || '').trim();
  if (!v || (cultura && cultura !== 'soja')) return v;
  return nomeOficial(v) || v;
}

// dados antigos: troca nomes curtos ou escritos de outro jeito pelo nome do catálogo, no plantio e no ciclo
// dos materiais (uma vez por instância, como a padronização das safras)
let variedadesOk = false;
export async function padronizarVariedades(env) {
  if (variedadesOk) return;
  variedadesOk = true;
  try {
    await garantir(env);
    const vs = (await env.DB.prepare("SELECT DISTINCT variedade AS v FROM plantio WHERE variedade != '' AND (cultura = 'soja' OR cultura = '' OR cultura IS NULL)").all()).results || [];
    for (const { v } of vs) {
      const n = variedadePadrao(v, 'soja');
      if (n === v) continue;
      await env.DB.prepare("UPDATE plantio SET variedade = ? WHERE variedade = ? AND (cultura = 'soja' OR cultura = '' OR cultura IS NULL)").bind(n, v).run();
    }
    const cs = (await env.DB.prepare("SELECT DISTINCT variedade AS v FROM ciclos WHERE (cultura = 'soja' OR cultura = '' OR cultura IS NULL) AND (empresa = '' OR empresa IS NULL)").all()).results || [];
    for (const { v } of cs) {
      const n = variedadePadrao(v, 'soja');
      if (n === v) continue;
      // o ciclo informado no nome antigo passa para o nome novo (se o novo ainda não tinha); depois sai o antigo
      await env.DB.prepare(`UPDATE ciclos SET dias = (SELECT o.dias FROM ciclos o WHERE o.usuario_id = ciclos.usuario_id AND o.variedade = ?1),
          gmr = CASE WHEN gmr > 0 THEN gmr ELSE (SELECT o.gmr FROM ciclos o WHERE o.usuario_id = ciclos.usuario_id AND o.variedade = ?1) END
        WHERE variedade = ?2 AND dias = 0 AND EXISTS (SELECT 1 FROM ciclos o WHERE o.usuario_id = ciclos.usuario_id AND o.variedade = ?1)`).bind(v, n).run();
      await env.DB.prepare('UPDATE OR IGNORE ciclos SET variedade = ? WHERE variedade = ?').bind(n, v).run();
      await env.DB.prepare('DELETE FROM ciclos WHERE variedade = ?').bind(v).run();
    }
  } catch (e) {
    variedadesOk = false;   // tenta de novo na próxima requisição
  }
}

export async function regraCiclo(env, uid) {
  try {
    const r = await env.DB.prepare('SELECT gmr, dias, ponto FROM ciclo_regra WHERE usuario_id = ?').bind(uid).first();
    return regraValida(r || REGRA_PADRAO);
  } catch (e) { return regraValida(REGRA_PADRAO); }
}

// muda quando o catálogo (src/cultivares.js) é atualizado: o app baixa de novo
export const VERSAO_CAT = '2026-11-25';

const json = (o, status) => new Response(JSON.stringify(o), {
  status: status || 200,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});

/* ---------------- permissões ---------------- */

async function ehAdm(env, id) {
  try {
    const u = await env.DB.prepare('SELECT admin FROM usuarios WHERE id = ?').bind(id).first();
    return !!(u && Number(u.admin) === 1);
  } catch (e) { return false; }
}

async function liberadoGeral(env) {
  try {
    const r = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'agro_liberado'").first();
    return !!(r && String(r.valor) === '1');
  } catch (e) { return false; }
}

// o que esta conta pode usar agora
export async function modulosDe(env, usuarioId) {
  await garantir(env);
  if (!usuarioId) return { plantio: false, recomendacoes: false, admin: false };
  if (await ehAdm(env, usuarioId)) return { plantio: true, recomendacoes: true, admin: true };
  if (!(await liberadoGeral(env))) return { plantio: false, recomendacoes: false, admin: false };
  // usuário comum de uma equipe: os módulos são os da conta do Adm
  const titular = await contaTitular(env, usuarioId);
  const r = await env.DB.prepare('SELECT plantio, recomendacoes FROM modulos_usuario WHERE usuario_id = ?')
    .bind(titular).first();
  return { plantio: !!(r && r.plantio), recomendacoes: !!(r && r.recomendacoes), admin: false };
}

// painel do administrador: todas as contas com as marcações
export async function modulosAdmin(env) {
  await garantir(env);
  const { results } = await env.DB.prepare(`
    SELECT u.id, u.email, u.nome, u.admin, m.plantio, m.recomendacoes
      FROM usuarios u LEFT JOIN modulos_usuario m ON m.usuario_id = u.id
     ORDER BY u.criado_em`).all();
  // acessos só à Timeline não usam módulos: ficam fora da lista
  try { const { results: lt } = await env.DB.prepare('SELECT id FROM usuarios WHERE leitor_de IS NOT NULL').all(); const fora = new Set((lt || []).map((x) => x.id)); results.splice(0, results.length, ...results.filter((u) => !fora.has(u.id))); } catch (e) {}
  return {
    ok: true,
    liberado: await liberadoGeral(env),
    contas: (results || []).map((u) => ({
      id: u.id, email: u.email, nome: u.nome || '', admin: Number(u.admin) === 1,
      plantio: Number(u.admin) === 1 ? true : !!u.plantio,
      recomendacoes: Number(u.admin) === 1 ? true : !!u.recomendacoes
    }))
  };
}

export async function salvarModulos(env, b) {
  await garantir(env);
  if (b && typeof b.liberado === 'boolean') {
    await env.DB.prepare("INSERT INTO config (chave, valor) VALUES ('agro_liberado', ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor")
      .bind(b.liberado ? '1' : '0').run();
  }
  if (b && b.id) {
    await env.DB.prepare(`INSERT INTO modulos_usuario (usuario_id, plantio, recomendacoes, atualizado_em)
        VALUES (?,?,?,datetime('now'))
        ON CONFLICT(usuario_id) DO UPDATE SET plantio = excluded.plantio,
          recomendacoes = excluded.recomendacoes, atualizado_em = datetime('now')`)
      .bind(String(b.id), b.plantio ? 1 : 0, b.recomendacoes ? 1 : 0).run();
  }
  return modulosAdmin(env);
}

/* ---------------- ajudantes ---------------- */

const txt = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 200);
const num = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const dia = (v) => { const s = String(v || '').trim(); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; };
// visitas programadas: baixas pela visita feita ({ dia: {rel, d, por} | {nao: dia} }) e dias das séries
function lerBaixas(v) { let o = v; if (typeof o === 'string') { try { o = JSON.parse(o || '{}'); } catch (e) { o = {}; } } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
function baixasLimpa(v) {
  const o = lerBaixas(v), out = {};
  Object.keys(o).filter((k) => dia(k)).sort().slice(-200).forEach((k) => {
    const x = o[k] || {};
    out[k] = x.nao ? { nao: dia(x.nao) } : { rel: txt(x.rel, 60), d: dia(x.d), por: txt(x.por, 80) };
  });
  return Object.keys(out).length ? JSON.stringify(out) : '';
}
function listaDiasJ(v) { let a = v; if (typeof a === 'string') { try { a = JSON.parse(a || '[]'); } catch (e) { a = []; } } return Array.isArray(a) ? a.filter((x) => dia(x)) : []; }
const somaDiasL = (iso, n) => { const t = new Date(iso + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
// ocorrência pendente de uma visita programada até o dia "ate": a do próprio dia ou a atrasada
// (visita de um dia: a data, se não foi feita; série: a do dia ou a última que passou, se não foi feita nem pulada)
export function ocorrPendente(l, ate) {
  const n = Number(l.repetir) || 0;
  if (!n) return !Number(l.feito) && l.data <= ate ? l.data : '';
  if (!l.data || l.data > ate) return '';
  const fim = l.ate && l.ate < ate ? l.ate : ate;
  const k = Math.floor(Math.round((Date.parse(fim + 'T12:00:00Z') - Date.parse(l.data + 'T12:00:00Z')) / 864e5) / n);
  if (k < 0) return '';
  const d = somaDiasL(l.data, k * n);
  return listaDiasJ(l.feitos).indexOf(d) < 0 && listaDiasJ(l.pular).indexOf(d) < 0 ? d : '';
}

// relatório (visita) na fazenda num dia: dá baixa nas visitas programadas DESTA conta para aquela fazenda,
// a do dia ou a atrasada (série: a do dia ou a última que passou). Visita desmarcada à mão ("não feita") não volta.
// Cobre relatório feito em outro aparelho, só com texto, ou em versão antiga do app (a baixa na hora é feita no celular).
export async function baixaPorRelatorio(env, uid, fazendaId, diaVis, relId) {
  const d = dia(diaVis);
  if (!uid || !fazendaId || !d) return 0;
  const { results } = await env.DB.prepare(`SELECT * FROM lembretes_agro WHERE usuario_id = ? AND tipo = 'visita' AND fazenda_id = ? AND data <= ?
      AND (feito = 0 OR repetir > 0)`).bind(uid, fazendaId, d).all().catch(() => ({ results: [] }));
  let n = 0;
  for (const l of results || []) {
    const dOc = ocorrPendente(l, d);
    if (!dOc) continue;
    const bxs = lerBaixas(l.baixas);
    if (bxs[dOc]) continue;   // já tem baixa, ou foi desmarcada à mão
    bxs[dOc] = { rel: txt(relId, 60), d, por: '' };
    if (Number(l.repetir) > 0) {
      const fe = listaDiasJ(l.feitos); if (fe.indexOf(dOc) < 0) fe.push(dOc);
      await env.DB.prepare('UPDATE lembretes_agro SET feitos = ?, baixas = ? WHERE id = ?').bind(JSON.stringify(fe.sort().slice(-400)), baixasLimpa(bxs), l.id).run();
    } else {
      await env.DB.prepare('UPDATE lembretes_agro SET feito = 1, baixas = ? WHERE id = ?').bind(baixasLimpa(bxs), l.id).run();
    }
    n++;
  }
  return n;
}
// uma vez: relatórios dos últimos 14 dias dão baixa nas visitas programadas que ficaram pendentes
export async function baixasRetroativas(env) {
  const ch = 'baixa:visitas-1612';
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(ch).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  await env.DB.prepare("INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO NOTHING").bind(ch, JSON.stringify({ rodando: new Date().toISOString() })).run();
  const hojeL = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10), ini = somaDiasL(hojeL, -14);
  const { results } = await env.DB.prepare(`SELECT id, usuario_id, fazenda_id, substr(data_inicio, 1, 10) AS d FROM relatorios
      WHERE fazenda_id IS NOT NULL AND fazenda_id <> '' AND substr(data_inicio, 1, 10) BETWEEN ? AND ? ORDER BY data_inicio`).bind(ini, hojeL).all().catch(() => ({ results: [] }));
  let baixas = 0;
  for (const r of results || []) baixas += await baixaPorRelatorio(env, r.usuario_id, r.fazenda_id, r.d, r.id).catch(() => 0);
  const out = { em: new Date().toISOString(), relatorios: (results || []).length, baixas };
  await env.DB.prepare('UPDATE config SET valor = ? WHERE chave = ?').bind(JSON.stringify(out), ch).run();
  return out;
}

// talhões salvos pelo consultor (nome → true = inteiro, false = parcial) que têm plantio por dia da fazenda:
// inteiro completa o que falta com um ajuste na data de plantio; parcial tira o ajuste. Talhão sem lançamento da fazenda não muda.
export async function ajustarInteiro(env, fid, dono, safra, inteiro) {
  const nomes = Object.keys(inteiro || {});
  if (!nomes.length) return 0;
  const { results } = await env.DB.prepare("SELECT talhao, data_plantio, lanc FROM plantio WHERE fazenda_id = ? AND safra = ? AND usuario_id = ? AND COALESCE(lanc, '') NOT IN ('', '[]')")
    .bind(fid, safra, dono).all();
  const linhas = (results || []).filter((r) => Object.prototype.hasOwnProperty.call(inteiro, r.talhao));
  if (!linhas.length) return 0;
  const areas = ((await areasDaFazenda(env, fid)) || {}).areas || {};
  const cmds = [];
  for (const r of linhas) {
    const novo = lancComAjuste(r, Number(areas[r.talhao]) || 0, inteiro[r.talhao]);
    if (novo) cmds.push(env.DB.prepare('UPDATE plantio SET lanc = ? WHERE fazenda_id = ? AND safra = ? AND talhao = ? AND usuario_id = ?').bind(JSON.stringify(novo), fid, safra, r.talhao, dono));
  }
  if (cmds.length) await env.DB.batch(cmds);
  return cmds.length;
}

// fazenda que esta conta pode usar: a própria ou da equipe (donosDe). Devolve também o dono (usuario_id):
// o que for lançado nela fica gravado em nome do dono.
async function fazendaDoUsuario(env, usuarioId, fazendaId) {
  const f = await env.DB.prepare('SELECT id, nome, talhoes, usuario_id FROM fazendas WHERE id = ?').bind(fazendaId).first();
  if (!f) return null;
  if (f.usuario_id === usuarioId) return f;
  return (await donosDe(env, usuarioId)).includes(f.usuario_id) ? f : null;
}
const marcasDe = (l) => l.map(() => '?').join(',');

function lerDados(s) {
  try { const o = JSON.parse(s || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
}

// feitoPorId[t] = "idDoAcesso|quando": marca única de cada aplicação feita pelo portal.
// desfeitos[t] guarda a marca que o consultor desfez — uma marca nova do operador não é afetada.
export function mesclarOperador(ant, novo) {
  const porId = ant.feitoPorId || {}, des = (novo.desfeitos && typeof novo.desfeitos === 'object' && !Array.isArray(novo.desfeitos)) ? novo.desfeitos : {};
  novo.feito = novo.feito || {};
  Object.keys(porId).forEach((t) => {
    if (!ant.feito || !ant.feito[t] || des[t] === porId[t]) return;
    if (!novo.feito[t]) novo.feito[t] = ant.feito[t];
    if (novo.feito[t] === ant.feito[t]) {
      novo.feitoPorId = Object.assign({}, novo.feitoPorId, { [t]: porId[t] });
      novo.feitoPor = Object.assign({}, novo.feitoPor, { [t]: (ant.feitoPor || {})[t] || '' });
    }
  });
  // marcas de quem aplicou só valem para talhões que continuam aplicados
  ['feitoPor', 'feitoPorId'].forEach((k) => { if (novo[k]) Object.keys(novo[k]).forEach((t) => { if (!novo.feito[t]) delete novo[k][t]; }); });
  // aplicação parcial do operador: só o portal escreve; aqui vale a do servidor
  if (ant.parcial && typeof ant.parcial === 'object') novo.parcial = ant.parcial; else delete novo.parcial;
  const temParc = (t) => !!(novo.parcial && Array.isArray(novo.parcial[t]) && novo.parcial[t].length);
  // registro de campo do operador (clima, foto, observação): só o portal escreve; aqui vale o do servidor
  const reg = (Array.isArray(ant.aplicReg) ? ant.aplicReg : [])
    .map((g) => Object.assign({}, g, { talhoes: (g.talhoes || []).filter((t) => novo.feito[t] || temParc(t)) })).filter((g) => g.talhoes.length);
  if (reg.length) novo.aplicReg = reg; else delete novo.aplicReg;
  return novo;
}

function linhaRec(r) {
  return {
    id: r.id, fazenda_id: r.fazenda_id, safra: r.safra || '', operacao: r.operacao || '',
    data_prevista: r.data_prevista || '', mostrar: Number(r.mostrar) !== 0,
    dados: lerDados(r.dados), atualizado_em: r.atualizado_em
  };
}

/* ---------------- dados do relatório do cliente ---------------- */

// o que entra no relatório público: só o que o dono do relatório pode usar
export async function dadosParaRelatorio(env, rel) {
  try {
    if (!rel || !rel.usuario_id || !rel.fazenda_id) return null;
    const mod = await modulosDe(env, rel.usuario_id);
    if (!mod.plantio && !mod.recomendacoes) return null;
    const out = { plantio: [], recs: [], mapa: null };
    // fazenda da equipe (ex.: do Adm): os lançamentos estão em nome do dono da fazenda
    const f = await fazendaDoUsuario(env, rel.usuario_id, rel.fazenda_id);
    const dono = (f && f.usuario_id) || rel.usuario_id;
    if (mod.plantio) {
      const { results } = await env.DB.prepare(
        'SELECT * FROM plantio WHERE usuario_id = ? AND fazenda_id = ? AND safra IN (?, ?)')
        .bind(dono, rel.fazenda_id, safraPadrao(rel.safra), rel.safra || '').all();   // padrão ou como foi gravado
      out.plantio = results || [];
      if (f && f.talhoes) { try { out.mapa = JSON.parse(f.talhoes); } catch (e) { /* sem mapa */ } }
    }
    if (mod.recomendacoes) {
      const { results } = await env.DB.prepare(
        'SELECT * FROM recomendacoes WHERE usuario_id = ? AND fazenda_id = ? AND mostrar = 1 ORDER BY data_prevista')
        .bind(dono, rel.fazenda_id).all();
      out.recs = (results || []).filter((r) => !rel.safra || !r.safra || safraPadrao(r.safra) === safraPadrao(rel.safra)).map(linhaRec);
    }
    if (!out.plantio.length && !out.recs.length) return null;
    return out;
  } catch (e) {
    return null;     // o relatório nunca pode quebrar por causa dos módulos novos
  }
}

/* ---------------- visão geral do plantio (painel do administrador) ---------------- */

const SEM_PLANTIO = { pastagem: 1, pousio: 1 };

// fazendas de contas que o administrador não libera: viram uma linha só, sem nome, com a soma das áreas,
// das datas (evolução do plantio), das culturas, das variedades e da colheita prevista
function ocultarDemais(S, faz, ver, r1) {
  const minhas = [], outras = [];
  S.fazendas.forEach((f) => ((faz[f.id] && ver.has(faz[f.id].dono)) ? minhas : outras).push(f));
  S.sem_lancamento = (S.sem_lancamento || []).filter((f) => faz[f.id] && ver.has(faz[f.id].dono));
  if (!outras.length) { S.fazendas = minhas; return; }
  const D = { id: '_demais', nome: 'Demais usuários', produtor: outras.length + (outras.length === 1 ? ' fazenda' : ' fazendas') + ' · só os totais',
    conta: '', n: outras.length, oculta: true, total_ha: 0, plantado_ha: 0, fora_ha: 0, primeira: '', ultima: '', variedades: [] };
  const lin = {}, cu = {}, va = {}, prev = [];
  outras.forEach((f) => {
    D.total_ha += f.total_ha; D.plantado_ha += f.plantado_ha; D.fora_ha += f.fora_ha || 0;
    if (f.primeira && (!D.primeira || f.primeira < D.primeira)) D.primeira = f.primeira;
    if (f.ultima && (!D.ultima || f.ultima > D.ultima)) D.ultima = f.ultima;
    (f.linha || []).forEach((x) => { lin[x.d] = (lin[x.d] || 0) + x.ha; });
    (f.culturas || []).forEach((c) => { const o = cu[c.cultura] || (cu[c.cultura] = { cultura: c.cultura, ha: 0, plantado: 0 }); o.ha += c.ha; o.plantado += c.plantado; });
    (f.vars || []).forEach((v) => { const k = v.cultura + '|' + v.variedade, o = va[k] || (va[k] = { cultura: v.cultura, variedade: v.variedade, ha: 0, plantado: 0 }); o.ha += v.ha; o.plantado += v.plantado; });
    prev.push(...(f.prev || []));
  });
  D.total_ha = r1(D.total_ha); D.plantado_ha = r1(D.plantado_ha); D.fora_ha = r1(D.fora_ha);
  D.linha = Object.keys(lin).sort().map((d) => ({ d, ha: r1(lin[d]) }));
  D.culturas = Object.values(cu).map((c) => ({ cultura: c.cultura, ha: r1(c.ha), plantado: r1(c.plantado) }));
  D.vars = Object.values(va).map((v) => ({ cultura: v.cultura, variedade: v.variedade, ha: r1(v.ha), plantado: r1(v.plantado) }));
  D.prev = juntarPrevisao(prev);
  S.fazendas = minhas.concat([D]);
}

// junta o plantio de todas as contas: por safra, área plantada x área total, evolução por data,
// variedades e andamento de cada fazenda. Só entram fazendas com KML (precisa da área de cada talhão).
// uid: só as fazendas daquela conta (painel da conta comum). Também pode ser uma lista de contas (administrador geral: a dele e as liberadas com "visualizar dados")
// uid '*' + visiveis (administrador geral): soma todas as contas, mas as fazendas fora de "visiveis" vão juntas,
// sem nome, numa linha só ("Demais usuários") — só as áreas e datas, nunca o nome da fazenda ou do produtor
export async function plantioGeral(env, uid, visiveis, propriaLista) {
  await garantir(env);
  const todas = uid === '*';
  const propria = (typeof uid === 'string' && !todas) || !!propriaLista;   // propriaLista: lista das contas da equipe (painel da conta)
  const uids = todas ? [] : uid ? [].concat(uid) : [];
  const inq = uids.map(() => '?').join(',') || "''";
  const so = (campo) => (todas ? '' : ' AND ' + campo + ' IN (' + inq + ')');
  const [pl, fz, mu] = await Promise.all([
    env.DB.prepare('SELECT * FROM plantio WHERE 1=1' + so('usuario_id') + ' LIMIT 30000').bind(...uids).all(),
    comResumo(env, () => env.DB.prepare(`SELECT f.id, f.nome, f.resumo, length(f.talhoes) AS kml_len, f.usuario_id, u.nome AS conta_nome, u.email AS conta, u.admin AS adm, p.nome AS produtor
        FROM fazendas f LEFT JOIN usuarios u ON u.id = f.usuario_id LEFT JOIN produtores p ON p.id = f.produtor_id
       WHERE f.talhoes IS NOT NULL AND f.talhoes != ''` + so('f.usuario_id') + ' LIMIT 3000').bind(...uids).all()),
    env.DB.prepare('SELECT usuario_id FROM modulos_usuario WHERE plantio = 1').all()
  ]);
  const resumos = await resumosDe(env, (fz && fz.results) || []);   // nome e área dos talhões sem abrir o KML
  // para a previsão de colheita: ciclo dos materiais, regra do GMR e talhões já colhidos
  const ondeU = ' WHERE 1=1' + so('usuario_id'), argU = uids;
  const [cic, reg, colh] = await Promise.all([
    env.DB.prepare('SELECT usuario_id, variedade, dias, gmr FROM ciclos' + ondeU).bind(...argU).all().catch(() => ({ results: [] })),
    env.DB.prepare('SELECT usuario_id, gmr, dias, ponto FROM ciclo_regra' + ondeU).bind(...argU).all().catch(() => ({ results: [] })),
    env.DB.prepare('SELECT fazenda_id, safra, talhao FROM colheita WHERE sc_ha > 0' + so('usuario_id')).bind(...argU).all().catch(() => ({ results: [] }))
  ]);
  const linhasCic = {}, regras = {}, cicloConta = {}, colhidos = {};
  ((cic && cic.results) || []).forEach((c) => { (linhasCic[c.usuario_id] = linhasCic[c.usuario_id] || []).push(c); });
  ((reg && reg.results) || []).forEach((r) => { regras[r.usuario_id] = r; });
  const cicloDe = (conta) => cicloConta[conta] || (cicloConta[conta] = cicloDaConta(linhasCic[conta] || [], regraValida(regras[conta] || REGRA_PADRAO)));
  ((colh && colh.results) || []).forEach((c) => { colhidos[c.fazenda_id + '|' + safraPadrao(c.safra || '') + '|' + c.talhao] = 1; });
  const geral = await liberadoGeral(env);
  const comModulo = {};
  ((mu && mu.results) || []).forEach((m) => { if (geral) comModulo[m.usuario_id] = 1; });

  const faz = {};
  ((fz && fz.results) || []).forEach((f) => {
    const rs = resumos[f.id]; if (!rs) return;
    const areas = rs.areas || {}; let total = 0;
    Object.keys(areas).forEach((k) => { total += Number(areas[k]) || 0; });
    if (!total) return;
    faz[f.id] = { id: f.id, nome: f.nome || '', produtor: f.produtor || '', conta: f.conta_nome || f.conta || '', dono: f.usuario_id,
      areas, total, ativa: propria || Number(f.adm) === 1 || !!comModulo[f.usuario_id] };
  });

  // junta as grafias da mesma variedade (ex.: "Olimpo" e "BMX Olimpo IPRO"): vale o nome mais completo
  const chaveVar = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(bmx|ipro)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  const nomeVar = {};
  ((pl && pl.results) || []).forEach((r) => {
    const v = String(r.variedade || '').trim().replace(/\s+/g, ' ');
    r.variedade = v;
    if (!v) return;
    const k = (r.cultura || '') + '|' + (chaveVar(v) || v.toLowerCase());
    if (!nomeVar[k] || v.length > nomeVar[k].length) nomeVar[k] = v;
  });
  ((pl && pl.results) || []).forEach((r) => {
    if (r.variedade) r.variedade = nomeVar[(r.cultura || '') + '|' + (chaveVar(r.variedade) || r.variedade.toLowerCase())] || r.variedade;
  });
  const porSafra = {};
  ((pl && pl.results) || []).forEach((r) => {
    if (!faz[r.fazenda_id]) return;
    const k = String(r.safra || '').trim().replace(/^(\d{4})\s*[\/-]\s*(\d{2}|\d{4})$/, function (m, a, b) { return a + '/' + (b.length === 2 ? a.slice(0, 2) + b : b); }) || '(sem safra)';
    (porSafra[k] = porSafra[k] || []).push(r);
  });

  const r1 = (n) => Math.round(n * 10) / 10;
  const safras = Object.keys(porSafra).sort().reverse().map((safra) => {
    const rows = porSafra[safra];
    const porFaz = {};
    rows.forEach((r) => { (porFaz[r.fazenda_id] = porFaz[r.fazenda_id] || []).push(r); });

    let total = 0, plantado = 0, fora = 0;
    const cult = {}, vari = {}, linha = {}, fazendas = [];
    Object.keys(porFaz).forEach((fid) => {
      const F = faz[fid], rs = porFaz[fid];
      let naoPlanta = 0, plant = 0, primeira = '', ultima = '', comCultura = 0;
      const vs = {}, cultsFaz = {}, fl = {}, fc = {}, fv = {};   // por fazenda: o painel filtra as fazendas sem voltar ao servidor
      const prev = [];
      rs.forEach((r) => {
        const ha = F.areas[r.talhao] || 0;
        if (SEM_PLANTIO[r.cultura]) { naoPlanta += ha; return; }
        prev.push(...previsaoTalhao(r, ha, cicloDe(F.dono), colhidos[fid + '|' + safraPadrao(r.safra || '') + '|' + r.talhao]));
        const dias = plantioPorDia(r, ha), hp = dias.reduce((s, x) => s + x.ha, 0);
        if (r.cultura) {
          const c = cult[r.cultura] = cult[r.cultura] || { cultura: r.cultura, ha: 0, plantado: 0 };
          c.ha += ha; c.plantado += hp;
          const c2 = fc[r.cultura] = fc[r.cultura] || { cultura: r.cultura, ha: 0, plantado: 0 };
          c2.ha += ha; c2.plantado += hp;
          comCultura += ha; cultsFaz[r.cultura] = 1;
        }
        // cada variedade do talhão (talhão em partes: a área de cada parte)
        partesDe(r, ha).forEach((pt) => {
          if (!pt.variedade) return;
          const k = (r.cultura || '') + '|' + pt.variedade;
          const v = vari[k] = vari[k] || { cultura: r.cultura || '', variedade: pt.variedade, ha: 0, plantado: 0, fazs: {} };
          v.ha += pt.ha; v.plantado += ha ? hp * pt.ha / ha : 0; v.fazs[fid] = 1;
          const v2 = fv[k] = fv[k] || { cultura: r.cultura || '', variedade: pt.variedade, ha: 0, plantado: 0 };
          v2.ha += pt.ha; v2.plantado += ha ? hp * pt.ha / ha : 0;
          vs[pt.variedade] = 1;
        });
        dias.forEach((x) => {
          plant += x.ha;
          linha[x.d] = (linha[x.d] || 0) + x.ha;
          fl[x.d] = (fl[x.d] || 0) + x.ha;
          if (!primeira || x.d < primeira) primeira = x.d;
          if (!ultima || x.d > ultima) ultima = x.d;
        });
      });
      const tot = Math.max(0, F.total - naoPlanta);
      // fazenda com uma cultura só (ex.: soja): os talhões ainda sem cultura entram na área dela;
      // pastagem e pousio já ficaram fora de tot
      const unica = Object.keys(cultsFaz);
      if (unica.length === 1 && tot > comCultura) { cult[unica[0]].ha += tot - comCultura; fc[unica[0]].ha += tot - comCultura; }
      total += tot; plantado += plant; fora += naoPlanta;
      fazendas.push({ id: fid, nome: F.nome, produtor: F.produtor, conta: F.conta, total_ha: r1(tot), plantado_ha: r1(plant),
        primeira, ultima, variedades: Object.keys(vs).sort(), fora_ha: r1(naoPlanta),
        linha: Object.keys(fl).sort().map((d) => ({ d, ha: r1(fl[d]) })),
        culturas: Object.values(fc).map((c) => ({ cultura: c.cultura, ha: r1(c.ha), plantado: r1(c.plantado) })),
        vars: Object.values(fv).map((v) => ({ cultura: v.cultura, variedade: v.variedade, ha: r1(v.ha), plantado: r1(v.plantado) })),
        prev: juntarPrevisao(prev) });
    });
    fazendas.sort((a, b) => (b.plantado_ha / (b.total_ha || 1)) - (a.plantado_ha / (a.total_ha || 1)) || a.nome.localeCompare(b.nome));
    // fazendas de contas com o módulo que ainda não têm nada lançado nesta safra
    const sem = Object.keys(faz).filter((id) => faz[id].ativa && !porFaz[id]).map((id) => ({ id, nome: faz[id].nome, conta: faz[id].conta, total_ha: r1(faz[id].total) }));
    return {
      safra, total_ha: r1(total), plantado_ha: r1(plantado), fora_ha: r1(fora),
      culturas: Object.keys(cult).map((k) => ({ cultura: k, ha: r1(cult[k].ha), plantado: r1(cult[k].plantado) })).sort((a, b) => b.ha - a.ha),
      variedades: Object.keys(vari).map((k) => ({ cultura: vari[k].cultura, variedade: vari[k].variedade, ha: r1(vari[k].ha),
        plantado: r1(vari[k].plantado), fazendas: Object.keys(vari[k].fazs).length })).sort((a, b) => b.ha - a.ha),
      linha: Object.keys(linha).sort().map((d) => ({ d, ha: r1(linha[d]) })),
      fazendas, sem_lancamento: sem
    };
  });
  if (visiveis) safras.forEach((S) => ocultarDemais(S, faz, new Set(visiveis), r1));
  return { ok: true, safras };
}

/* ---------------- custo × produção (painel) ---------------- */

// dose por hectare → quantidade na unidade do estoque (L ou kg)
export function baseUnidade(u) {
  const x = String(u || '').split('/')[0].trim();
  if (x === 'mL') return ['L', 0.001];
  if (x === 'g') return ['kg', 0.001];
  if (x === 't') return ['kg', 1000];
  if (x === 'kg') return ['kg', 1];
  return ['L', 1];
}
const chaveProd = (n) => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();

// Por fazenda e talhão: quanto se gastou em produtos aplicados (custo médio das entradas do estoque
// daquela fazenda) e quanto se colheu. Conta comum vê só as suas; administrador vê todas.
export async function comparativo(env, me, adm, safraPedida) {
  await garantir(env);
  let safra = safraPadrao(safraPedida || '');
  // administrador geral: a conta dele e as liberadas com "visualizar dados"; conta comum: só a dela
  const ids = adm ? await contasDoAdmin(env, me) : await donosDe(env, me.id);   // conta comum: a dela e as fazendas da equipe
  const onde = ' WHERE usuario_id IN (' + ids.map(() => '?').join(',') + ')';
  const arg = ids;
  const [faz, recs, ent, col, pla, contas] = await Promise.all([
    comResumo(env, () => env.DB.prepare('SELECT f.id, f.nome, f.resumo, length(f.talhoes) AS kml_len, f.usuario_id, p.nome AS produtor FROM fazendas f LEFT JOIN produtores p ON p.id = f.produtor_id WHERE f.usuario_id IN (' + ids.map(() => '?').join(',') + ')').bind(...arg).all()),
    env.DB.prepare('SELECT fazenda_id, safra, operacao, dados FROM recomendacoes' + onde).bind(...arg).all(),
    env.DB.prepare('SELECT fazenda_id, produto, unidade, qtd, valor FROM estoque_agro' + onde).bind(...arg).all(),
    env.DB.prepare('SELECT fazenda_id, safra, talhao, sc_ha FROM colheita' + onde).bind(...arg).all(),
    env.DB.prepare('SELECT fazenda_id, safra, talhao, cultura FROM plantio' + onde).bind(...arg).all(),
    env.DB.prepare('SELECT id, email, nome FROM usuarios').all()
  ]);
  const nomeConta = {}; (contas.results || []).forEach((u) => { nomeConta[u.id] = u.nome || u.email; });
  // safras que têm dados; sem escolha, abre na mais recente que já tem colheita (ou a mais recente de todas)
  const lista = new Set(), comColheita = new Set();
  [recs, col, pla].forEach((q) => (q.results || []).forEach((x) => { if (x.safra) lista.add(safraPadrao(x.safra)); }));
  (col.results || []).forEach((x) => { if (x.safra) comColheita.add(safraPadrao(x.safra)); });
  const safras = [...lista].sort().reverse();
  if (!safra) safra = [...comColheita].sort().reverse()[0] || safras[0] || '';
  const daSafra = (x) => !safra || safraPadrao(x.safra) === safra;

  // custo médio de cada produto em cada fazenda (R$ por L ou kg); estoque compartilhado: o do grupo
  const G = await mapaGrupos(env), gid = (fid) => (G[fid] ? G[fid][0] : fid);
  const custo = {};
  (ent.results || []).forEach((e) => {
    const k = gid(e.fazenda_id) + '|' + chaveProd(e.produto) + '|' + (e.unidade || 'L');
    const c = custo[k] || (custo[k] = { q: 0, v: 0 });
    if (Number(e.qtd) > 0 && Number(e.valor) > 0) { c.q += Number(e.qtd); c.v += Number(e.valor); }
  });
  const preco = (fid, nome, un) => { const c = custo[gid(fid) + '|' + chaveProd(nome) + '|' + un]; return c && c.q ? c.v / c.q : 0; };

  const porFaz = {}, rsm = await resumosDe(env, faz.results || []);
  (faz.results || []).forEach((f) => {
    porFaz[f.id] = { id: f.id, nome: f.nome, produtor: f.produtor || '', conta: nomeConta[f.usuario_id] || '', area: (rsm[f.id] && rsm[f.id].areas) || {}, tal: {}, semPreco: {} };
  });
  const tal = (F, n) => F.tal[n] || (F.tal[n] = { nome: n, ha: F.area[n] || 0, cultura: '', custo: 0, sc_ha: 0, aplic: 0 });

  (recs.results || []).filter(daSafra).forEach((r) => {
    const F = porFaz[r.fazenda_id]; if (!F) return;
    const d = lerDados(r.dados), feito = d.feito || {}, parte = d.parte || {};
    (d.tal || []).forEach((n) => {
      const total = F.area[n] || 0, p = Number(parte[n]);
      const ha = haAplicada(d, n, p > 0 && p < total ? p : total);
      if (!ha) return;                                        // só o que foi aplicado (todo ou em parte) entra no gasto
      const T = tal(F, n); if (feito[n]) T.aplic++;
      (d.prods || []).forEach((pr) => {
        if (!pr || !pr[0]) return;
        const [un, fator] = baseUnidade(pr[2]);
        const q = Number(pr[1]) * ha * fator, pu = preco(r.fazenda_id, pr[0], un);
        if (pu) T.custo += q * pu; else F.semPreco[pr[0]] = 1;
      });
    });
  });
  (col.results || []).filter(daSafra).forEach((c) => { const F = porFaz[c.fazenda_id]; if (F) tal(F, c.talhao).sc_ha = Number(c.sc_ha) || 0; });
  // fazenda com algum dado na safra: mostra todos os talhões dela (área completa no total)
  Object.values(porFaz).forEach((F) => { if (Object.keys(F.tal).length) Object.keys(F.area).forEach((n) => tal(F, n)); });
  (pla.results || []).filter(daSafra).forEach((p) => { const F = porFaz[p.fazenda_id]; if (F && F.tal[p.talhao]) F.tal[p.talhao].cultura = p.cultura || ''; });

  const r2 = (x) => Math.round(x * 100) / 100;
  const fazendas = Object.values(porFaz).map((F) => {
    const lista = Object.values(F.tal).map((T) => ({
      nome: T.nome, ha: r2(T.ha), cultura: T.cultura, aplicacoes: T.aplic, custo: r2(T.custo),
      custo_ha: T.ha ? r2(T.custo / T.ha) : 0, sc_ha: T.sc_ha, producao_sc: r2(T.sc_ha * T.ha)
    })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
    return { id: F.id, nome: F.nome, produtor: F.produtor, conta: F.conta, talhoes: lista, sem_preco: Object.keys(F.semPreco) };
  }).filter((F) => F.talhoes.length).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  return { ok: true, safra, safras, fazendas };
}

/* ---------------- rotas /api/agro/* ---------------- */

export async function rotasAgro(env, req, me, rota, url) {
  await garantir(env);
  const mod = await modulosDe(env, me.id);
  if (!me.cf) mod.admin = false;   // visão de todas as contas só no painel que entrou com o código

  if (rota === '/api/modulos') return json({ ok: true, plantio: mod.plantio, recomendacoes: mod.recomendacoes, admin: mod.admin });
  // contas cujas fazendas esta conta usa (a própria e, na equipe, as do Adm / dos usuários comuns)
  const donos = await donosDe(env, me.id);
  const inD = marcasDe(donos);

  const precisaPlantio = rota.startsWith('/api/agro/plantio');
  const precisaRec = rota.startsWith('/api/agro/rec') || rota.startsWith('/api/agro/produto') || rota.startsWith('/api/agro/estoque');
  if ((rota.startsWith('/api/agro/colheita') || rota.startsWith('/api/agro/romaneio') || rota.startsWith('/api/agro/ciclos') || rota === '/api/agro/cultivares') && !mod.plantio) return json({ erro: 'módulo de plantio não liberado para esta conta' }, 403);
  if (precisaPlantio && !mod.plantio) return json({ erro: 'módulo de plantio não liberado para esta conta' }, 403);
  if (precisaRec && !mod.recomendacoes) return json({ erro: 'módulo de recomendações não liberado para esta conta' }, 403);

  /* ----- visão geral para o painel do administrador ----- */
  if (rota === '/api/agro/admin/plantio' && req.method === 'GET') {
    // administrador vê todas as contas; conta com o módulo de plantio vê a evolução das fazendas dela
    if (mod.admin) return json(await plantioGeral(env, '*', await contasDoAdmin(env, me)));   // totais de todas as contas; detalhe só das liberadas
    if (mod.plantio) return json(Object.assign(await plantioGeral(env, donos, null, true), { propria: true }));
    return json({ erro: 'módulo de plantio não liberado para esta conta' }, 403);
  }

  /* ----- chuva lançada por talhão pela fazenda (o consultor só vê) ----- */
  if (rota === '/api/agro/chuva' && req.method === 'GET') {
    const fid = txt(url.searchParams.get('fazenda_id'), 80);
    const fc = fid ? await fazendaDoUsuario(env, me.id, fid) : null;
    if (!fc) return json({ erro: 'fazenda não encontrada' }, 404);
    return json(Object.assign({ ok: true }, await listarChuva(env, fc.usuario_id, fid, safraPadrao(txt(url.searchParams.get('safra'), 40)))));
  }

  /* ----- plantio ----- */
  if (rota === '/api/agro/plantio' && req.method === 'GET') {
    const fid = txt(url.searchParams.get('fazenda_id'), 80);
    const { results } = fid
      ? await env.DB.prepare('SELECT * FROM plantio WHERE usuario_id IN (' + inD + ') AND fazenda_id = ?').bind(...donos, fid).all()
      : await env.DB.prepare('SELECT * FROM plantio WHERE usuario_id IN (' + inD + ')').bind(...donos).all();
    return json({ ok: true, plantio: results || [] });
  }

  // lápis ao lado do nome do talhão: troca o nome em tudo da fazenda (mapa, relatórios, plantio, colheita, chuva, recomendações)
  if (rota === '/api/agro/talhao/renomear' && req.method === 'POST') {
    const b = await req.json();
    const fid = txt(b.fazenda_id, 80);
    const fp = fid ? await fazendaDoUsuario(env, me.id, fid) : null;
    if (!fp) return json({ erro: 'fazenda não encontrada' }, 404);
    const r = await renomearTalhao(env, fid, txt(b.de, 80), txt(b.para, 80));
    return json(r, r.erro ? 400 : 200);
  }

  // talhão novo desenhado no mapa de satélite do painel (Mapas)
  if (rota === '/api/agro/talhao/novo' && req.method === 'POST') {
    const b = await req.json();
    const fid = txt(b.fazenda_id, 80);
    const fp = fid ? await fazendaDoUsuario(env, me.id, fid) : null;
    if (!fp) return json({ erro: 'fazenda não encontrada' }, 404);
    const r = await novoTalhao(env, fid, txt(b.nome, 80), b.pontos, 'mapa');
    return json(r, r.erro ? 400 : 200);
  }

  if (rota === '/api/agro/plantio' && req.method === 'POST') {
    const b = await req.json();
    const fid = txt(b.fazenda_id, 80);
    const fp = fid ? await fazendaDoUsuario(env, me.id, fid) : null;
    if (!fp) return json({ erro: 'fazenda não encontrada' }, 404);
    const dono = fp.usuario_id;   // fazenda da equipe: grava em nome do dono
    const safra = safraPadrao(txt(b.safra, 40)) || safraAtual();   // sem safra escolhida → a safra em andamento
    const lista = Array.isArray(b.talhoes) ? b.talhoes.slice(0, 400) : [];
    const cmds = [], inteiro = {};
    for (const t of lista) {
      const talhao = txt(t.talhao, 80);
      if (!talhao) continue;
      const vazio = !t.cultura && !t.variedade && !t.data_plantio && !t.data_emerg && !num(t.sem_m) && !num(t.sem_ha);
      if (!vazio && Array.isArray(t.partes)) inteiro[talhao] = !t.partes.some((x) => x && num(x.ha) > 0);   // app novo: sem partes = talhão inteiro
      if (vazio) {
        cmds.push(env.DB.prepare('DELETE FROM plantio WHERE fazenda_id = ? AND safra = ? AND talhao = ? AND usuario_id = ?')
          .bind(fid, safra, talhao, dono));
        continue;
      }
      // talhão em partes (mais de uma variedade): [{variedade, ha, data_plantio}]; sem a lista (app antigo) mantém o que estava
      let partes = null;
      if (Array.isArray(t.partes)) {
        const l = t.partes.slice(0, 20).map((x) => Object.assign({ variedade: variedadePadrao(txt(x && x.variedade, 80), txt(t.cultura, 20)), ha: Math.round(num(x && x.ha) * 100) / 100, data_plantio: dia(x && x.data_plantio) },
            num(x && x.sem_m) > 0 ? { sem_m: Math.round(num(x.sem_m) * 10) / 10 } : {}, num(x && x.sem_ha) > 0 ? { sem_ha: Math.round(num(x.sem_ha)) } : {}))   // população de cada variedade
          .filter((x) => x.ha > 0);
        partes = l.length ? JSON.stringify(l) : '';   // 1 parte = plantio parcial com uma variedade só (parte do talhão)
      }
      cmds.push(env.DB.prepare(`INSERT INTO plantio
          (fazenda_id, safra, talhao, usuario_id, cultura, variedade, data_plantio, data_emerg, espac_cm, sem_m, sem_ha, partes, atualizado_em)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))
          ON CONFLICT(fazenda_id, safra, talhao) DO UPDATE SET
            cultura = excluded.cultura, variedade = excluded.variedade, data_plantio = excluded.data_plantio,
            data_emerg = excluded.data_emerg, espac_cm = excluded.espac_cm, sem_m = excluded.sem_m,
            sem_ha = excluded.sem_ha, partes = COALESCE(excluded.partes, plantio.partes), atualizado_em = datetime('now')
          WHERE plantio.usuario_id = excluded.usuario_id`)
        .bind(fid, safra, talhao, dono, txt(t.cultura, 20), variedadePadrao(txt(t.variedade, 80), txt(t.cultura, 20)), dia(t.data_plantio),
              dia(t.data_emerg), num(t.espac_cm), num(t.sem_m), Math.round(num(t.sem_ha)), partes));
    }
    if (cmds.length) await env.DB.batch(cmds);
    try { await ajustarInteiro(env, fid, dono, safra, inteiro); } catch (e) { /* o plantio já está salvo */ }
    return json({ ok: true, salvos: cmds.length });
  }

  /* ----- ciclo dos materiais (previsão de colheita = plantio + ciclo) ----- */
  if (rota === '/api/agro/ciclos' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT variedade, cultura, dias, gmr, empresa FROM ciclos WHERE usuario_id = ?').bind(me.id).all();
    return json({ ok: true, ciclos: results || [], regra: await regraCiclo(env, me.id), versao_cat: VERSAO_CAT });
  }
  if (rota === '/api/agro/ciclos' && req.method === 'POST') {
    const b = await req.json();
    const cmds = [];
    for (const c of (Array.isArray(b.ciclos) ? b.ciclos.slice(0, 300) : [])) {
      const v = txt(c.variedade, 80);
      if (!v) continue;
      let dias = Math.round(num(c.dias)), gmr = Math.round(num(c.gmr) * 10) / 10;
      if (!(dias > 0 && dias < 400)) dias = 0;
      if (!(gmr >= 3 && gmr <= 10)) gmr = 0;
      const empresa = txt(c.empresa, 60);
      // dias = ciclo informado à mão; gmr/empresa = material cadastrado ou GMR corrigido (o ciclo sai da regra)
      cmds.push(dias || gmr || empresa
        ? env.DB.prepare(`INSERT INTO ciclos (usuario_id, variedade, cultura, dias, gmr, empresa, atualizado_em) VALUES (?,?,?,?,?,?,datetime('now'))
            ON CONFLICT(usuario_id, variedade) DO UPDATE SET cultura = excluded.cultura, dias = excluded.dias, gmr = excluded.gmr,
              empresa = excluded.empresa, atualizado_em = datetime('now')`)
            .bind(me.id, v, txt(c.cultura, 20), dias, gmr, empresa)
        : env.DB.prepare('DELETE FROM ciclos WHERE usuario_id = ? AND variedade = ?').bind(me.id, v));
    }
    if (b.regra) {
      const r = regraValida(b.regra);
      cmds.push(env.DB.prepare(`INSERT INTO ciclo_regra (usuario_id, gmr, dias, ponto, atualizado_em) VALUES (?,?,?,?,datetime('now'))
        ON CONFLICT(usuario_id) DO UPDATE SET gmr = excluded.gmr, dias = excluded.dias, ponto = excluded.ponto, atualizado_em = datetime('now')`)
        .bind(me.id, r.gmr, r.dias, r.ponto));
    }
    if (cmds.length) await env.DB.batch(cmds);
    // valor digitado à mão: deixa de ser o do romaneio (cargas novas não mudam mais este talhão)
    const man = (Array.isArray(b.talhoes) ? b.talhoes.slice(0, 400) : []).filter((t) => txt(t.talhao, 80) && Math.max(0, num(t.sc_ha)) > 0);
    if (man.length) {
      try {
        await garantirRom(env);
        await env.DB.batch(man.map((t) => env.DB.prepare("UPDATE colheita SET fonte = '' WHERE fazenda_id = ? AND safra = ? AND talhao = ? AND usuario_id = ?").bind(fid, safra, txt(t.talhao, 80), dono)));
      } catch (e) { /* coluna ainda não existe: nada a marcar */ }
    }
    return json({ ok: true, salvos: cmds.length });
  }

  /* ----- romaneio: cargas da colheita por talhão (o mesmo que o gerente lança no app da fazenda) ----- */
  if (rota.startsWith('/api/agro/romaneio')) {
    const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const fid = txt(req.method === 'POST' ? b.fazenda_id : url.searchParams.get('fazenda_id'), 80);
    const fr = fid ? await fazendaDoUsuario(env, me.id, fid) : null;
    if (!fr) return json({ erro: 'fazenda não encontrada' }, 404);
    const safra = safraPadrao(txt(req.method === 'POST' ? b.safra : url.searchParams.get('safra'), 40)) || safraAtual();
    if (rota === '/api/agro/romaneio' && req.method === 'GET') return json(Object.assign({ ok: true, safra }, await listarRomaneios(env, fr.usuario_id, fid, safra)));
    if (req.method !== 'POST') return json({ erro: 'rota não encontrada' }, 404);
    const f = await areasDaFazenda(env, fid, fr.usuario_id);
    if (!f) return json({ erro: 'fazenda não encontrada' }, 404);
    const o = { dono: fr.usuario_id, fid, areas: f.areas, safra, por: (me.nome || 'Consultor') + ' (painel)', porId: me.id };
    let r;
    if (rota === '/api/agro/romaneio') r = await lancarCarga(env, o, b);
    else if (rota === '/api/agro/romaneio/apagar') r = await apagarCarga(env, o, b.id);
    else if (rota === '/api/agro/romaneio/fechar') r = await fecharTalhao(env, o, b.talhao, b.fechar !== false);
    else return json({ erro: 'rota não encontrada' }, 404);
    return json(r, r.erro ? 400 : 200);
  }

  /* ----- catálogo de cultivares de soja (empresa → materiais com GMR) ----- */
  if (rota === '/api/agro/cultivares' && req.method === 'GET') {
    return new Response(JSON.stringify({ ok: true, versao: VERSAO_CAT, fontes: FONTES_CULT, faixa: GMR_FAIXA, padrao: REGRA_PADRAO, catalogo: CATALOGO }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, max-age=3600' }
    });
  }

  /* ----- colheita (produtividade por talhão) ----- */
  if (rota === '/api/agro/colheita' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT fazenda_id, safra, talhao, sc_ha, data FROM colheita WHERE usuario_id IN (' + inD + ')').bind(...donos).all();
    return json({ ok: true, colheita: results || [] });
  }
  if (rota === '/api/agro/colheita' && req.method === 'POST') {
    const b = await req.json();
    const fid = txt(b.fazenda_id, 80);
    const fcl = fid ? await fazendaDoUsuario(env, me.id, fid) : null;
    if (!fcl) return json({ erro: 'fazenda não encontrada' }, 404);
    const dono = fcl.usuario_id;
    const safra = safraPadrao(txt(b.safra, 40)) || safraAtual();   // sem safra escolhida → a safra em andamento
    const cmds = [];
    for (const t of (Array.isArray(b.talhoes) ? b.talhoes.slice(0, 400) : [])) {
      const talhao = txt(t.talhao, 80), sc = Math.max(0, num(t.sc_ha));
      if (!talhao) continue;
      cmds.push(sc
        ? env.DB.prepare(`INSERT INTO colheita (fazenda_id, safra, talhao, usuario_id, sc_ha, data, atualizado_em) VALUES (?,?,?,?,?,?,datetime('now'))
            ON CONFLICT(fazenda_id, safra, talhao) DO UPDATE SET sc_ha = excluded.sc_ha, data = excluded.data, atualizado_em = datetime('now')
            WHERE colheita.usuario_id = excluded.usuario_id`).bind(fid, safra, talhao, dono, sc, dia(t.data))
        : env.DB.prepare('DELETE FROM colheita WHERE fazenda_id = ? AND safra = ? AND talhao = ? AND usuario_id = ?').bind(fid, safra, talhao, dono));
    }
    if (cmds.length) await env.DB.batch(cmds);
    return json({ ok: true, salvos: cmds.length });
  }

  /* ----- comparativo custo × produção (painel) ----- */
  if (rota === '/api/agro/comparativo' && req.method === 'GET') {
    if (!mod.plantio && !mod.recomendacoes) return json({ erro: 'módulos não liberados para esta conta' }, 403);
    return json(await comparativo(env, me, mod.admin, url.searchParams.get('safra')));
  }

  /* ----- colheita prevista por dia (aba Calendário do painel): mesmo cálculo do quadro de evolução e do portal ----- */
  if (rota === '/api/agro/colheita-prevista' && req.method === 'GET') {
    if (!mod.plantio) return json({ ok: true, colheita: [] });
    const [pl, fz, cic, reg, colh] = await Promise.all([
      env.DB.prepare('SELECT * FROM plantio WHERE usuario_id IN (' + inD + ') LIMIT 20000').bind(...donos).all(),
      comResumo(env, () => env.DB.prepare("SELECT id, resumo, length(talhoes) AS kml_len FROM fazendas WHERE usuario_id IN (" + inD + ") AND talhoes IS NOT NULL AND talhoes != ''").bind(...donos).all()),
      env.DB.prepare('SELECT usuario_id, variedade, dias, gmr FROM ciclos WHERE usuario_id IN (' + inD + ')').bind(...donos).all().catch(() => ({ results: [] })),
      env.DB.prepare('SELECT usuario_id, gmr, dias, ponto FROM ciclo_regra WHERE usuario_id IN (' + inD + ')').bind(...donos).all().catch(() => ({ results: [] })),
      env.DB.prepare('SELECT fazenda_id, safra, talhao FROM colheita WHERE sc_ha > 0 AND usuario_id IN (' + inD + ')').bind(...donos).all().catch(() => ({ results: [] }))
    ]);
    const areas = {}, colhidos = {}, rsm = await resumosDe(env, (fz && fz.results) || []);
    Object.keys(rsm).forEach((id) => { areas[id] = rsm[id].areas || {}; });
    ((colh && colh.results) || []).forEach((c) => { colhidos[c.fazenda_id + '|' + safraPadrao(c.safra || '') + '|' + c.talhao] = 1; });
    // ciclo dos materiais de cada dono (a fazenda do Adm usa o ciclo cadastrado pelo Adm, igual ao portal)
    const cicPor = {}, regPor = {}, cicloPor = {};
    ((cic && cic.results) || []).forEach((c) => { (cicPor[c.usuario_id] = cicPor[c.usuario_id] || []).push(c); });
    ((reg && reg.results) || []).forEach((x) => { regPor[x.usuario_id] = x; });
    const cicloDeDono = (u) => cicloPor[u] || (cicloPor[u] = cicloDaConta(cicPor[u] || [], regraValida(regPor[u] || REGRA_PADRAO)));
    const g = {};
    ((pl && pl.results) || []).forEach((r) => {
      const a = areas[r.fazenda_id]; if (!a || SEM_PLANTIO[r.cultura]) return;
      if (colhidos[r.fazenda_id + '|' + safraPadrao(r.safra || '') + '|' + r.talhao]) return;   // já colhido: sai do calendário
      previsaoTalhao(r, a[r.talhao] || 0, cicloDeDono(r.usuario_id), false).forEach((x) => {
        const k = x.d + '|' + r.fazenda_id + '|' + (x.mat || x.cultura);
        const o = g[k] || (g[k] = { d: x.d, fazenda_id: r.fazenda_id, mat: x.mat || '', cultura: x.cultura, tal: [], ha: 0, est: false });
        if (o.tal.indexOf(r.talhao) < 0) o.tal.push(r.talhao);
        o.ha += x.ha; if (x.est) o.est = true;
      });
    });
    const colheita = Object.values(g).map((o) => Object.assign(o, { ha: Math.round(o.ha * 10) / 10 })).sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : 0));
    return json({ ok: true, colheita });
  }

  /* ----- visitas feitas (relatórios da conta) para o calendário do painel ----- */
  if (rota === '/api/agro/visitas-feitas' && req.method === 'GET') {
    const { results } = await env.DB.prepare(`SELECT r.id, r.fazenda_id, r.fazenda, r.servico, r.responsavel, r.data_inicio, r.status, r.criado_em, r.observacoes,
        SUM(CASE WHEN i.tipo = 'foto' THEN 1 ELSE 0 END) AS fotos, SUM(CASE WHEN i.tipo = 'video' THEN 1 ELSE 0 END) AS videos,
        SUM(CASE WHEN i.tipo = 'audio' THEN 1 ELSE 0 END) AS audios, SUM(CASE WHEN i.tipo = 'texto' THEN 1 ELSE 0 END) AS notas,
        GROUP_CONCAT(DISTINCT i.talhao) AS talhoes, MIN(i.capturado_em) AS ini
      FROM relatorios r LEFT JOIN itens i ON i.relatorio_id = r.id
      WHERE r.usuario_id = ? GROUP BY r.id ORDER BY r.data_inicio DESC LIMIT 1500`).bind(me.id).all();
    return json({ ok: true, visitas: results || [] });
  }

  /* ----- lembretes e visitas programadas (calendário) ----- */
  if (rota === '/api/agro/lembretes' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM lembretes_agro WHERE usuario_id = ? ORDER BY data, hora').bind(me.id).all();
    return json({ ok: true, lembretes: results || [] });
  }
  if (rota === '/api/agro/lembrete' && req.method === 'POST') {
    const b = await req.json();
    const data = dia(b.data);
    if (!data) return json({ erro: 'informe a data' }, 400);
    const fid = txt(b.fazenda_id, 80);
    if (fid && !(await fazendaDoUsuario(env, me.id, fid))) return json({ erro: 'fazenda não encontrada' }, 404);
    const id = b.id ? txt(b.id, 60) : novoId('lb');
    const hora = /^\d{2}:\d{2}$/.test(String(b.hora || '')) ? b.hora : '';
    // visitas frequentes. Versão antiga do app (sem o campo repetir) não mexe na repetição nem marca a série inteira como feita
    const temRep = Object.prototype.hasOwnProperty.call(b, 'repetir');
    const rep = Math.min(365, Math.max(0, Math.round(Number(b.repetir) || 0)));
    const dias = (v) => { let a = v; if (typeof a === 'string') { try { a = JSON.parse(a || '[]'); } catch (e) { a = []; } }
      return JSON.stringify([...new Set((Array.isArray(a) ? a : []).map(dia).filter(Boolean))].sort().slice(-400)); };
    const ate = rep ? dia(b.ate) : '';
    // baixas pela visita feita (app novo); versão antiga não manda o campo e não mexe nele
    const temBx = Object.prototype.hasOwnProperty.call(b, 'baixas'), bx = temBx ? baixasLimpa(b.baixas) : '';
    await env.DB.prepare(`INSERT INTO lembretes_agro (id, usuario_id, fazenda_id, tipo, titulo, data, hora, obs, feito, responsavel, repetir, ate, feitos, pular, baixas) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET fazenda_id = excluded.fazenda_id, tipo = excluded.tipo, titulo = excluded.titulo, data = excluded.data,
          hora = excluded.hora, obs = excluded.obs, responsavel = excluded.responsavel,
          feito = CASE WHEN ? = 0 AND lembretes_agro.repetir > 0 THEN lembretes_agro.feito ELSE excluded.feito END,
          repetir = CASE WHEN ? = 1 THEN excluded.repetir ELSE lembretes_agro.repetir END, ate = CASE WHEN ? = 1 THEN excluded.ate ELSE lembretes_agro.ate END,
          feitos = CASE WHEN ? = 1 THEN excluded.feitos ELSE lembretes_agro.feitos END, pular = CASE WHEN ? = 1 THEN excluded.pular ELSE lembretes_agro.pular END,
          baixas = CASE WHEN ? = 1 THEN excluded.baixas ELSE lembretes_agro.baixas END
        WHERE lembretes_agro.usuario_id = excluded.usuario_id`)
      .bind(id, me.id, fid, b.tipo === 'lembrete' ? 'lembrete' : 'visita', txt(b.titulo, 120), data, hora, txt(b.obs, 500), rep ? 0 : (b.feito ? 1 : 0), txt(b.responsavel, 80),
        rep, ate, rep ? dias(b.feitos) : '', rep ? dias(b.pular) : '', bx, temRep ? 1 : 0, temRep ? 1 : 0, temRep ? 1 : 0, temRep ? 1 : 0, temRep ? 1 : 0, temBx ? 1 : 0).run();
    return json({ ok: true, id });
  }
  /* visitas programadas dos colegas de equipe, nas fazendas que esta conta usa, para hoje ou atrasadas:
     quem vai na fazenda pode dizer que a visita dele é aquela (só aí a programada do colega dá baixa) */
  if (rota === '/api/agro/lembretes/equipe' && req.method === 'GET') {
    const eq = await equipeDe(env, me.id).catch(() => ({ ids: [me.id] }));
    const outros = (eq.ids || []).filter((x) => x !== me.id);
    if (!outros.length) return json({ ok: true, programadas: [] });
    const donos = await donosDe(env, me.id);
    const hojeL = dia(url.searchParams.get('hoje')) || new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
    const { results } = await env.DB.prepare(`SELECT l.*, u.nome AS dono FROM lembretes_agro l LEFT JOIN usuarios u ON u.id = l.usuario_id
        WHERE l.tipo = 'visita' AND l.usuario_id IN (${marcasDe(outros)}) AND l.data <= ?
          AND l.fazenda_id IN (SELECT id FROM fazendas WHERE usuario_id IN (${marcasDe(donos)}))
          AND (l.feito = 0 OR l.repetir > 0)`).bind(...outros, hojeL, ...donos).all().catch(() => ({ results: [] }));
    const programadas = [];
    for (const l of results || []) {
      const dOc = ocorrPendente(l, hojeL);
      if (!dOc) continue;
      programadas.push({ id: l.id, dia: dOc, hora: l.hora || '', titulo: l.titulo || '', responsavel: l.responsavel || '', fazenda_id: l.fazenda_id, dono: l.dono || 'colega' });
    }
    return json({ ok: true, programadas });
  }
  // a visita de hoje foi a visita programada de um colega: dá baixa naquela ocorrência (só colega da equipe e fazenda que esta conta usa)
  if (rota === '/api/agro/lembrete/baixa-equipe' && req.method === 'POST') {
    const b = await req.json();
    const l = await env.DB.prepare('SELECT * FROM lembretes_agro WHERE id = ?').bind(txt(b.id, 60)).first();
    if (!l || l.tipo !== 'visita') return json({ ok: true, ignorado: 'visita programada não encontrada' });
    const eq = await equipeDe(env, me.id).catch(() => ({ ids: [me.id] }));
    if (!(eq.ids || []).includes(l.usuario_id) || !l.fazenda_id || !(await fazendaDoUsuario(env, me.id, l.fazenda_id))) return json({ erro: 'sem acesso a esta visita' }, 403);
    const dOc = dia(b.dia), dVis = dia(b.d) || dOc;
    if (!dOc) return json({ erro: 'informe o dia' }, 400);
    const quem = await env.DB.prepare('SELECT nome FROM usuarios WHERE id = ?').bind(me.id).first().catch(() => null);
    const bxs = lerBaixas(l.baixas); bxs[dOc] = { rel: txt(b.rel, 60), d: dVis, por: txt((quem && quem.nome) || '', 80) };
    if (Number(l.repetir) > 0) {
      const fe = listaDiasJ(l.feitos); if (fe.indexOf(dOc) < 0) fe.push(dOc);
      await env.DB.prepare('UPDATE lembretes_agro SET feitos = ?, baixas = ? WHERE id = ?').bind(JSON.stringify(fe.sort().slice(-400)), baixasLimpa(bxs), l.id).run();
    } else if (l.data === dOc) {
      await env.DB.prepare('UPDATE lembretes_agro SET feito = 1, baixas = ? WHERE id = ?').bind(baixasLimpa(bxs), l.id).run();
    } else return json({ ok: true, ignorado: 'dia não confere' });
    return json({ ok: true });
  }
  if (rota === '/api/agro/lembrete/apagar' && req.method === 'POST') {
    const b = await req.json();
    await env.DB.prepare('DELETE FROM lembretes_agro WHERE id = ? AND usuario_id = ?').bind(txt(b.id, 60), me.id).run();
    return json({ ok: true });
  }

  /* ----- estoque de produtos por fazenda ----- */
  if (rota === '/api/agro/estoque' && req.method === 'GET') {
    const [{ results }, fz, G] = await Promise.all([
      env.DB.prepare('SELECT * FROM estoque_agro WHERE usuario_id IN (' + inD + ') ORDER BY data, criado_em').bind(...donos).all(),
      env.DB.prepare('SELECT id FROM fazendas WHERE usuario_id IN (' + inD + ')').bind(...donos).all(),
      mapaGrupos(env)
    ]);
    const minhas = new Set((fz.results || []).map((x) => x.id)), grupos = {};
    Object.keys(G).forEach((fid) => { if (minhas.has(fid)) grupos[fid] = G[fid].filter((x) => minhas.has(x)); });
    return json({ ok: true, estoque: results || [], grupos });
  }
  if (rota === '/api/agro/estoque' && req.method === 'POST') {
    const b = await req.json();
    const fid = txt(b.fazenda_id, 80), produto = txt(b.produto, 120);
    const fe = fid ? await fazendaDoUsuario(env, me.id, fid) : null;
    if (!fe) return json({ erro: 'fazenda não encontrada' }, 404);
    if (!produto) return json({ erro: 'informe o produto' }, 400);
    const id = b.id ? txt(b.id, 60) : novoId('es');
    // moeda: 'USD' = valor lançado em dólar (valor_moeda) convertido pelo dólar informado (cambio); sem moeda (app antigo) mantém o que estava
    let moeda = b.moeda === 'USD' ? 'USD' : b.moeda === 'BRL' ? 'BRL' : null, vm = null, cb = null, valor = Math.max(0, num(b.valor));
    if (moeda === 'USD') { vm = Math.max(0, num(b.valor_moeda)); cb = Math.max(0, num(b.cambio)); if (vm && cb) valor = Math.round(vm * cb * 100) / 100; }
    else if (moeda === 'BRL') { vm = valor; cb = 0; }
    await env.DB.prepare(`INSERT INTO estoque_agro (id, usuario_id, fazenda_id, produto, unidade, qtd, valor, data, obs, moeda, valor_moeda, cambio)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET produto = excluded.produto, unidade = excluded.unidade, qtd = excluded.qtd,
          valor = excluded.valor, data = excluded.data, obs = excluded.obs,
          moeda = COALESCE(excluded.moeda, estoque_agro.moeda), valor_moeda = COALESCE(excluded.valor_moeda, estoque_agro.valor_moeda),
          cambio = COALESCE(excluded.cambio, estoque_agro.cambio)
        WHERE estoque_agro.usuario_id = excluded.usuario_id`)
      .bind(id, fe.usuario_id, fid, produto, txt(b.unidade, 4) === 'kg' ? 'kg' : 'L', num(b.qtd), valor, dia(b.data), txt(b.obs, 200), moeda, vm, cb).run();
    return json({ ok: true, id: id });
  }
  // dólar de hoje (para a entrada do estoque em dólar)
  if (rota === '/api/agro/dolar') {
    const m = await mercadoGeral(env).catch(() => null);
    return json({ ok: true, preco: m && m.dolar ? m.dolar.preco : null, em: m && m.dolar ? m.dolar.em : null });
  }
  if (rota === '/api/agro/estoque/apagar' && req.method === 'POST') {
    const b = await req.json();
    await env.DB.prepare('DELETE FROM estoque_agro WHERE id = ? AND usuario_id IN (' + inD + ')').bind(txt(b.id, 60), ...donos).run();
    return json({ ok: true });
  }

  /* ----- produtos (catálogo) ----- */
  if (rota === '/api/agro/produtos' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM produtos_agro WHERE usuario_id IN (' + inD + ') ORDER BY tipo, nome')
      .bind(...donos).all();
    return json({ ok: true, produtos: results || [] });
  }
  if (rota === '/api/agro/produto' && req.method === 'POST') {
    const b = await req.json();
    const nome = txt(b.nome, 120);
    if (!nome) return json({ erro: 'informe o nome do produto' }, 400);
    const id = b.id ? txt(b.id, 60) : novoId('pr');
    await env.DB.prepare(`INSERT INTO produtos_agro (id, usuario_id, nome, tipo, ingrediente, dose, unidade, intervalo_dias)
        VALUES (?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET nome = excluded.nome, tipo = excluded.tipo, ingrediente = excluded.ingrediente,
          dose = excluded.dose, unidade = excluded.unidade, intervalo_dias = excluded.intervalo_dias
        WHERE produtos_agro.usuario_id = excluded.usuario_id`)
      .bind(id, me.id, nome, txt(b.tipo, 40), txt(b.ingrediente, 160), num(b.dose), txt(b.unidade, 12) || 'L/ha',
            Math.max(0, Math.round(num(b.intervalo_dias)))).run();
    return json({ ok: true, id: id });
  }
  if (rota === '/api/agro/produto/apagar' && req.method === 'POST') {
    const b = await req.json();
    await env.DB.prepare('DELETE FROM produtos_agro WHERE id = ? AND usuario_id = ?').bind(txt(b.id, 60), me.id).run();
    return json({ ok: true });
  }

  /* ----- recomendações ----- */
  if (rota === '/api/agro/recs' && req.method === 'GET') {
    const fid = txt(url.searchParams.get('fazenda_id'), 80);
    const { results } = fid
      ? await env.DB.prepare('SELECT * FROM recomendacoes WHERE usuario_id IN (' + inD + ') AND fazenda_id = ? ORDER BY data_prevista, criado_em').bind(...donos, fid).all()
      : await env.DB.prepare('SELECT * FROM recomendacoes WHERE usuario_id IN (' + inD + ') ORDER BY data_prevista, criado_em').bind(...donos).all();
    return json({ ok: true, recs: (results || []).map(linhaRec) });
  }
  if (rota === '/api/agro/rec' && req.method === 'POST') {
    const b = await req.json();
    const fid = txt(b.fazenda_id, 80);
    const fr = fid ? await fazendaDoUsuario(env, me.id, fid) : null;
    if (!fr) return json({ erro: 'fazenda não encontrada' }, 404);
    const dono = fr.usuario_id;   // fazenda da equipe: a recomendação fica em nome do dono (o portal da fazenda lê por ele)
    const id = b.id ? txt(b.id, 60) : novoId('rc');
    const novo = b.dados && typeof b.dados === 'object' ? b.dados : {};
    // aplicação marcada pelo operador no portal não se perde quando o consultor salva com dados antigos;
    // só sai se o consultor desfez de propósito (lista "desfeitos")
    if (b.id) {
      const ant = await env.DB.prepare('SELECT dados FROM recomendacoes WHERE id = ? AND usuario_id = ?').bind(id, dono).first();
      if (ant) mesclarOperador(lerDados(ant.dados), novo);
    }
    const dados = JSON.stringify(novo);
    if (dados.length > 60000) return json({ erro: 'recomendação grande demais' }, 400);
    await env.DB.prepare(`INSERT INTO recomendacoes (id, usuario_id, fazenda_id, safra, operacao, data_prevista, mostrar, dados, atualizado_em)
        VALUES (?,?,?,?,?,?,?,?,datetime('now'))
        ON CONFLICT(id) DO UPDATE SET fazenda_id = excluded.fazenda_id, safra = excluded.safra,
          operacao = excluded.operacao, data_prevista = excluded.data_prevista, mostrar = excluded.mostrar,
          dados = excluded.dados, atualizado_em = datetime('now')
        WHERE recomendacoes.usuario_id = excluded.usuario_id`)
      .bind(id, dono, fid, safraPadrao(txt(b.safra, 40)), txt(b.operacao, 80), dia(b.data_prevista), b.mostrar === false ? 0 : 1, dados).run();
    return json({ ok: true, id: id });
  }
  if (rota === '/api/agro/rec/apagar' && req.method === 'POST') {
    const b = await req.json();
    await env.DB.prepare('DELETE FROM recomendacoes WHERE id = ? AND usuario_id IN (' + inD + ')').bind(txt(b.id, 60), ...donos).run();
    return json({ ok: true });
  }

  return json({ erro: 'rota não encontrada' }, 404);
}
