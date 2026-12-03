/* ============================================================
   renomeiors.js — nomes dos talhões da FAZENDA SÃO FRANCISCO DO GUAPORÉ (conta RS AGROPECUARIA)
   iguais ao "Planejamento de Culturas 2026/2027" (mapeamento de agosto/2026, Eng. Agr. Antônio Vinicius).
   Pedido do consultor em 03/12/2026. Roda uma vez só.

   Cada polígono do mapa é trocado pelo id dele (T1, T2…), conferido pelo nome atual: se algum não bater,
   nada é trocado e o motivo fica registrado. Talhões que estavam com o mesmo nome em partes (ST-13, S-09,
   S-03, GP-23, GP-27, CA2-40) passam a ter um nome por parte (A, B, C). Muda no mapa da fazenda, no mapa
   copiado em cada relatório, nos registros (fotos) — nas partes, pelo ponto do GPS —, no plantio, colheita,
   chuva por talhão e recomendações. O app de campo refaz as cópias do aparelho quando baixa o mapa novo.
   ============================================================ */
import { mudouDados } from './quadros.js';
import { CHAVE_LISTA } from './renomeio.js';

const CHAVE = 'renomeio:rs-guapore-0312';
const FAZ = 'fmv07eyxjo5hkq7';
// id do polígono → [nome atual, nome novo]
const POR_ID = {
  T32: ['S-01a', 'S-01A'],
  T29: ['S-03', 'S-03A'], T36: ['S-03', 'S-03B'],
  T39: ['S-08', 'S-08A'], T42: ['S08B', 'S-08B'],
  T38: ['S-09', 'S-09A'], T37: ['S-09', 'S-09B'], T44: ['S-09B', 'S-09C'],
  T25: ['ST-13', 'ST-13A'], T24: ['ST-13', 'ST-13B'],
  T49: ['GP-23', 'GP-23A'], T2: ['GP-23', 'GP-23B'],
  T6: ['GP-27', 'GP-27A'], T5: ['GP-27', 'GP-27B'], T4: ['GP-27', 'GP-27C'],
  T20: ['CA2-40', 'CA2-40A'], T19: ['CA2-40', 'CA2-40B'],
  T46: ['CA3-44', 'CA2-44']
};
// troca de um nome por outro (talhão inteiro); a ordem importa: S-09B vira S-09C antes de existir o S-09B novo
const UM_PARA_UM = [['S-09B', 'S-09C'], ['S-01a', 'S-01A'], ['S-08', 'S-08A'], ['S08B', 'S-08B'], ['CA3-44', 'CA2-44']];
// nomes antigos que viraram partes com nome próprio: o registro vai para a parte onde está o ponto
const PARTES = ['S-03', 'S-09', 'ST-13', 'GP-23', 'GP-27', 'CA2-40'];

const PROPS = ['nome', 'name', 'Name', 'NOME'];
const nomeFt = (ft) => { const p = (ft && ft.properties) || {}; for (const k of PROPS) if (typeof p[k] === 'string' && p[k].trim()) return p[k].trim(); return ''; };
function trocarFt(ft, novo) {
  const p = ft.properties, velho = nomeFt(ft);
  PROPS.forEach((k) => { if (typeof p[k] === 'string' && p[k].trim() === velho) p[k] = novo; });
  if (typeof p['TALHÃO'] === 'string') p['TALHÃO'] = novo;
}
// troca pelo id (só se o nome atual for o esperado); devolve quantos trocou
function trocarGeo(gj) {
  let n = 0;
  ((gj && gj.features) || []).forEach((ft) => {
    const id = ft && ft.properties && ft.properties.id, t = id && POR_ID[id];
    if (t && nomeFt(ft) === t[0]) { trocarFt(ft, t[1]); n++; }
  });
  return n;
}

// ponto dentro do polígono (lon/lat)
function dentroAnel(x, y, rg) {
  let d = false;
  for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) {
    const xi = rg[i][0], yi = rg[i][1], xj = rg[j][0], yj = rg[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}
function poligonos(g) { return !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []; }
function dentro(ft, x, y) { return poligonos(ft.geometry).some((pl) => pl.length && dentroAnel(x, y, pl[0]) && !pl.slice(1).some((b) => dentroAnel(x, y, b))); }
function centro(ft) { let sx = 0, sy = 0, n = 0; poligonos(ft.geometry).forEach((pl) => (pl[0] || []).forEach((q) => { sx += q[0]; sy += q[1]; n++; })); return n ? [sx / n, sy / n] : [0, 0]; }

// recomendação: chaves iguais ao nome (feito, datas, parcial…), listas de talhões e campos "talhao"
function trocarRec(v, M, chave) {
  const tr = (s) => (Object.prototype.hasOwnProperty.call(M, s) ? M[s] : s);
  if (Array.isArray(v)) {
    const lista = chave === 'tal' || chave === 'talhoes' || chave === 'sel';
    return v.map((x) => (lista && typeof x === 'string' ? tr(x) : trocarRec(x, M, '')));
  }
  if (v && typeof v === 'object') {
    const o = {};
    Object.keys(v).forEach((k) => { const x = v[k]; o[tr(k)] = (k === 'talhao' || k === 't') && typeof x === 'string' ? tr(x) : trocarRec(x, M, k); });
    return o;
  }
  return v;
}

export async function renomearTalhoesRS(env) {
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  const out = { em: new Date().toISOString(), fazenda: FAZ };
  const grava = async () => { await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE, JSON.stringify(out)).run(); return out; };
  try { await env.DB.prepare('ALTER TABLE fazendas ADD COLUMN resumo TEXT').run(); } catch (e) { /* já existe */ }
  const f = await env.DB.prepare('SELECT id, nome, talhoes FROM fazendas WHERE id = ?').bind(FAZ).first();
  if (!f) { out.pulada = 'fazenda não encontrada'; return grava(); }
  let gj = null; try { gj = JSON.parse(f.talhoes || 'null'); } catch (e) { gj = null; }
  const feats = (gj && gj.features) || [];
  // confere tudo antes de mexer
  const erros = [];
  Object.keys(POR_ID).forEach((id) => {
    const ft = feats.filter((x) => x.properties && x.properties.id === id)[0];
    if (!ft) erros.push(id + ' não está no mapa');
    else if (nomeFt(ft) !== POR_ID[id][0]) erros.push(id + ' está como "' + nomeFt(ft) + '" (esperado "' + POR_ID[id][0] + '")');
  });
  const novos = Object.keys(POR_ID).map((id) => POR_ID[id][1]);
  feats.forEach((ft) => { const id = ft.properties && ft.properties.id; if (!POR_ID[id] && novos.indexOf(nomeFt(ft)) >= 0) erros.push('já existe outro polígono "' + nomeFt(ft) + '"'); });
  if (erros.length) { out.pulada = erros; return grava(); }

  const antes = feats.map((ft) => nomeFt(ft));
  trocarGeo(gj);
  out.trocas = feats.map((ft, i) => (antes[i] !== nomeFt(ft) ? antes[i] + ' → ' + nomeFt(ft) : null)).filter(Boolean);
  const cmds = [env.DB.prepare("UPDATE fazendas SET talhoes = ?, resumo = NULL, atualizado_em = datetime('now') WHERE id = ?").bind(JSON.stringify(gj), FAZ)];

  // relatórios da fazenda: o mapa copiado
  const rels = (await env.DB.prepare('SELECT id, talhoes FROM relatorios WHERE fazenda_id = ?').bind(FAZ).all()).results || [];
  out.relatorios = 0;
  rels.forEach((x) => {
    let g = null; try { g = JSON.parse(x.talhoes || 'null'); } catch (e) { g = null; }
    if (g && trocarGeo(g)) { out.relatorios++; cmds.push(env.DB.prepare('UPDATE relatorios SET talhoes = ? WHERE id = ?').bind(JSON.stringify(g), x.id)); }
  });
  const doRel = 'relatorio_id IN (SELECT id FROM relatorios WHERE fazenda_id = ?)';

  // registros: troca direta e, nas partes, pelo ponto do GPS
  out.registros = {};
  for (const [de, para] of UM_PARA_UM) {
    const c = await env.DB.prepare('SELECT COUNT(*) n FROM itens WHERE talhao = ? AND ' + doRel).bind(de, FAZ).first();
    if (c && c.n) out.registros[de + ' → ' + para] = c.n;
    cmds.push(env.DB.prepare('UPDATE itens SET talhao = ? WHERE talhao = ? AND ' + doRel).bind(para, de, FAZ));
  }
  const ph = PARTES.map(() => '?').join(',');
  const its = (await env.DB.prepare('SELECT id, talhao, lat, lon FROM itens WHERE talhao IN (' + ph + ') AND ' + doRel).bind(...PARTES, FAZ).all()).results || [];
  out.sem_gps = 0;
  its.forEach((it) => {
    const partes = feats.filter((ft) => { const t = POR_ID[ft.properties && ft.properties.id]; return t && t[0] === it.talhao; });
    if (!partes.length) return;
    let alvo = null;
    if (it.lat != null && it.lon != null) {
      alvo = partes.filter((ft) => dentro(ft, it.lon, it.lat))[0] || null;
      if (!alvo) { let md = Infinity; partes.forEach((ft) => { const c = centro(ft), d = (c[0] - it.lon) ** 2 + (c[1] - it.lat) ** 2; if (d < md) { md = d; alvo = ft; } }); }
    }
    if (!alvo) { out.sem_gps++; return; }
    const k = it.talhao + ' → ' + nomeFt(alvo); out.registros[k] = (out.registros[k] || 0) + 1;
    cmds.push(env.DB.prepare('UPDATE itens SET talhao = ?, talhao_id = ? WHERE id = ?').bind(nomeFt(alvo), alvo.properties.id, it.id));
  });

  // plantio, colheita e chuva por talhão (troca direta, na ordem)
  out.lancamentos = {};
  for (const t of ['plantio', 'colheita', 'chuva_talhao']) {
    const existe = await env.DB.prepare('SELECT 1 AS x FROM ' + t + ' LIMIT 1').first().then(() => true).catch(() => false);
    if (!existe) continue;
    for (const [de, para] of UM_PARA_UM) {
      const c = await env.DB.prepare('SELECT COUNT(*) n FROM ' + t + ' WHERE fazenda_id = ? AND talhao = ?').bind(FAZ, de).first().catch(() => null);
      if (c && c.n) out.lancamentos[t + ' ' + de + ' → ' + para] = c.n;
      cmds.push(env.DB.prepare('UPDATE ' + t + ' SET talhao = ? WHERE fazenda_id = ? AND talhao = ?').bind(para, FAZ, de));
    }
  }
  // recomendações
  const M = {}; UM_PARA_UM.forEach(([de, para]) => { M[de] = para; });
  const recs = (await env.DB.prepare('SELECT id, dados FROM recomendacoes WHERE fazenda_id = ?').bind(FAZ).all().catch(() => ({ results: [] }))).results || [];
  out.recomendacoes = 0;
  recs.forEach((x) => {
    let d; try { d = JSON.parse(x.dados || '{}'); } catch (e) { return; }
    const novo = JSON.stringify(trocarRec(d, M, ''));
    if (novo !== JSON.stringify(d)) { out.recomendacoes++; cmds.push(env.DB.prepare("UPDATE recomendacoes SET dados = ?, atualizado_em = datetime('now') WHERE id = ?").bind(novo, x.id)); }
  });
  await env.DB.batch(cmds);

  // o app ajusta as cópias guardadas no aparelho (as partes ele refaz pelo GPS quando baixa o mapa novo)
  try {
    const a = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_LISTA).first();
    const ant = a ? JSON.parse(a.valor) : [];
    ant.push({ fazenda_id: FAZ, mapa: M, chave: CHAVE });
    await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE_LISTA, JSON.stringify(ant)).run();
  } catch (e) { /* o servidor já trocou */ }
  await mudouDados(env).catch(() => {});
  return grava();
}

export async function statusRenomeioRS(env) {
  const c = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  return c ? JSON.parse(c.valor) : { feito: false };
}
