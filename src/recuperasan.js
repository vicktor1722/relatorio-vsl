/* ============================================================
   recuperasan.js — FAZENDA SAN IGNACIO (conta do consultor Euder): o cliente subiu um KML novo com os
   talhões renomeados (G-1 → G01, B-3 → B03…) e o antigo G-15 dividido em G15 e G16 (o antigo G-16 virou
   G17). Plantio, variedades, aplicações e registros ficaram nos nomes antigos e sumiram do mapa.
   Pedido do consultor em 17/12/2026. Roda uma vez só.

   Liga cada nome antigo ao talhão novo no mesmo lugar (conferido pelo desenho guardado nos relatórios:
   mesmo desenho e mesma área). Troca o nome nos lançamentos (plantio, colheita, chuva e qualquer tabela
   com fazenda_id + talhão), nos registros (fotos) e no mapa copiado em cada relatório, e nas
   recomendações; o G-15 das recomendações vira G15 + G16. O mapa (KML novo) não muda. Se o talhão novo já
   tiver lançamento próprio, o dele fica e o antigo não é trocado (fica registrado). Guarda cópia antes.
   Outras fazendas e contas não mudam. O app de campo troca as cópias do aparelho na próxima sincronização.
   ============================================================ */
import { mudouDados } from './quadros.js';
import { CHAVE_LISTA } from './renomeio.js';

const CHAVE = 'recupera:san-ignacio-1712';
const FAZ = 'fmwm38ze2kaoqnr';
export const MAPA_SAN = {
  'B-1': 'B01', 'B-3': 'B03',
  'D-12': 'D12', 'D-14': 'D14', 'D-16': 'D16', 'D-20': 'D20', 'D-22': 'D22', 'D-24': 'D24',
  'G-1': 'G01', 'G-2': 'G02', 'G-3': 'G03', 'G-4': 'G04', 'G-5': 'G05', 'G-6': 'G06', 'G-7': 'G07', 'G-8': 'G08',
  'G-11': 'G11', 'G-12': 'G12', 'G-13': 'G13', 'G-14': 'G14', 'G-16': 'G17',
  'P-1': 'P01', 'P-2': 'P2', 'P-3': 'P3'
};
export const DIVIDIDOS_SAN = { 'G-15': ['G15', 'G16'] };

const PROPS = ['nome', 'name', 'Name', 'NOME'];
const nomeFt = (ft) => { const p = (ft && ft.properties) || {}; for (const k of PROPS) if (typeof p[k] === 'string' && p[k].trim()) return p[k].trim(); return ''; };
const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// recomendação: listas de talhões, chaves iguais ao nome (feito, datas, parte…) e campos "talhao"/"t"
export function trocarRecSan(v, M, D, chave) {
  const tr = (s) => (tem(M, s) ? M[s] : s);
  if (Array.isArray(v)) {
    const lista = chave === 'tal' || chave === 'talhoes' || chave === 'sel';
    if (!lista) return v.map((x) => trocarRecSan(x, M, D, ''));
    const out = [];
    v.forEach((x) => { const l = typeof x === 'string' && tem(D, x) ? D[x] : [typeof x === 'string' ? tr(x) : trocarRecSan(x, M, D, '')]; l.forEach((y) => { if (out.indexOf(y) < 0) out.push(y); }); });
    return out;
  }
  if (v && typeof v === 'object') {
    const o = {};
    Object.keys(v).forEach((k) => {
      const x = v[k];
      const val = (k === 'talhao' || k === 't') && typeof x === 'string' ? (tem(D, x) ? D[x][0] : tr(x)) : trocarRecSan(x, M, D, k);
      if (tem(D, k)) { if (chave !== 'parte') D[k].forEach((n) => { o[n] = val; }); }   // dividido: vale para as duas partes (a área parcial não)
      else o[tr(k)] = val;
    });
    return o;
  }
  return v;
}
function trocarGeo(gj, M) {
  let n = 0;
  ((gj && gj.features) || []).forEach((ft) => {
    const p = ft && ft.properties, velho = nomeFt(ft); if (!p || !tem(M, velho)) return;
    PROPS.forEach((k) => { if (typeof p[k] === 'string' && p[k].trim() === velho) p[k] = M[velho]; });
    n++;
  });
  return n;
}
async function tabelasTalhao(env) {
  const { results } = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
  const out = [];
  for (const t of results || []) {
    if (/^(sqlite_|_cf_|d1_)/.test(t.name) || t.name === 'itens') continue;
    const { results: cs } = await env.DB.prepare('PRAGMA table_info(' + t.name + ')').all().catch(() => ({ results: [] }));
    const nomes = (cs || []).map((c) => c.name);
    if (nomes.indexOf('fazenda_id') >= 0 && nomes.indexOf('talhao') >= 0) out.push(t.name);
  }
  return out;
}

// fid/M/D: para teste; sem eles usa a San Ignacio
export async function recuperarSanIgnacio(env, fid, M, D, chave) {
  fid = fid || FAZ; M = M || MAPA_SAN; D = D || DIVIDIDOS_SAN; chave = chave || CHAVE;
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(chave).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  const out = { em: new Date().toISOString() };
  const grava = async () => { await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(chave, JSON.stringify(out)).run(); return out; };
  const f = await env.DB.prepare('SELECT id, talhoes FROM fazendas WHERE id = ?').bind(fid).first();
  if (!f) { out.pulada = 'fazenda não encontrada'; return grava(); }
  let gj = null; try { gj = JSON.parse(f.talhoes || 'null'); } catch (e) { gj = null; }
  const noMapa = new Set(((gj && gj.features) || []).map(nomeFt));
  const alvos = Object.values(M).concat(...Object.values(D));
  const faltam = alvos.filter((n) => !noMapa.has(n));
  if (faltam.length) { out.pulada = 'talhões que não estão no mapa atual: ' + faltam.join(', '); return grava(); }

  const bkp = { plantio: [], tabelas: {}, itens: [], recs: [], relatorios: [] };
  const cmds = [];
  // lançamentos por talhão (plantio, colheita, chuva…): troca se o talhão novo ainda não tiver o mesmo lançamento
  out.lancamentos = {}; out.mantidos = {};
  for (const t of await tabelasTalhao(env)) {
    const rows = (await env.DB.prepare('SELECT rowid AS _r, * FROM ' + t + ' WHERE fazenda_id = ?').bind(fid).all().catch(() => ({ results: [] }))).results || [];
    const velhos = rows.filter((r) => tem(M, r.talhao));
    if (!velhos.length) continue;
    bkp.tabelas[t] = velhos;
    const { results: pk } = await env.DB.prepare('PRAGMA table_info(' + t + ')').all();
    const chaves = (pk || []).filter((c) => c.pk > 0).map((c) => c.name).filter((c) => c !== 'talhao');
    velhos.forEach((r) => {
      const para = M[r.talhao];
      const igual = chaves.length && rows.some((x) => x.talhao === para && chaves.every((c) => x[c] === r[c]));
      if (igual) { out.mantidos[t + ' ' + r.talhao] = (out.mantidos[t + ' ' + r.talhao] || 0) + 1; return; }
      out.lancamentos[t] = (out.lancamentos[t] || 0) + 1;
      cmds.push(env.DB.prepare('UPDATE ' + t + ' SET talhao = ? WHERE rowid = ?').bind(para, r._r));
    });
  }
  // relatórios da fazenda: mapa copiado e registros (fotos)
  const rels = (await env.DB.prepare('SELECT id, talhoes FROM relatorios WHERE fazenda_id = ?').bind(fid).all()).results || [];
  out.relatorios = 0;
  rels.forEach((x) => {
    let g = null; try { g = JSON.parse(x.talhoes || 'null'); } catch (e) { g = null; }
    if (g && trocarGeo(g, M)) { out.relatorios++; bkp.relatorios.push(x.id); cmds.push(env.DB.prepare('UPDATE relatorios SET talhoes = ? WHERE id = ?').bind(JSON.stringify(g), x.id)); }
  });
  const its = (await env.DB.prepare('SELECT id, talhao FROM itens WHERE relatorio_id IN (SELECT id FROM relatorios WHERE fazenda_id = ?) AND talhao IS NOT NULL').bind(fid).all()).results || [];
  out.registros = 0;
  its.forEach((it) => { if (!tem(M, it.talhao)) return; bkp.itens.push([it.id, it.talhao]); out.registros++; cmds.push(env.DB.prepare('UPDATE itens SET talhao = ? WHERE id = ?').bind(M[it.talhao], it.id)); });
  // recomendações
  const recs = (await env.DB.prepare('SELECT id, dados FROM recomendacoes WHERE fazenda_id = ?').bind(fid).all().catch(() => ({ results: [] }))).results || [];
  out.recomendacoes = 0;
  recs.forEach((x) => {
    let d; try { d = JSON.parse(x.dados || '{}'); } catch (e) { return; }
    const novo = JSON.stringify(trocarRecSan(d, M, D, ''));
    if (novo !== JSON.stringify(d)) { out.recomendacoes++; bkp.recs.push({ id: x.id, dados: x.dados }); cmds.push(env.DB.prepare("UPDATE recomendacoes SET dados = ?, atualizado_em = datetime('now') WHERE id = ?").bind(novo, x.id)); }
  });
  try { await env.DB.prepare('ALTER TABLE fazendas ADD COLUMN resumo TEXT').run(); } catch (e) { /* já existe */ }
  cmds.push(env.DB.prepare('UPDATE fazendas SET resumo = NULL WHERE id = ?').bind(fid));
  // cópia de segurança antes de mudar
  await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind('copia:' + chave, JSON.stringify(bkp)).run();
  await env.DB.batch(cmds);
  // o app de campo troca as cópias guardadas no aparelho
  try {
    const a = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_LISTA).first();
    const ant = a ? JSON.parse(a.valor) : [];
    ant.push({ fazenda_id: fid, mapa: M, chave });
    await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE_LISTA, JSON.stringify(ant)).run();
  } catch (e) { /* o servidor já trocou */ }
  await mudouDados(env).catch(() => {});
  return grava();
}

export async function statusRecuperaSan(env) {
  const c = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  return c ? JSON.parse(c.valor) : { feito: false };
}
