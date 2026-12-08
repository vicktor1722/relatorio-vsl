/* ============================================================
   renomeio.js — troca de nome de talhões de uma fazenda (uma vez só)
   Recanto do Pindaituba: TH-128 → TH-127 e TH-129 → TH-128 (pedido do consultor, 10/11/2026).
   Muda em todo lugar onde o nome do talhão fica guardado: mapa (KML) da fazenda, mapa copiado em cada
   relatório, registros (fotos) dos relatórios, plantio, colheita e recomendações (talhões, aplicados,
   datas, partes, parciais e registros do operador). Troca simultânea (com nome provisório), para o
   TH-129 não virar TH-127. Se a fazenda já tiver um TH-127, não mexe em nada e registra o motivo.
   O app recebe a lista de trocas no /api/cadastro e ajusta as cópias guardadas no aparelho.
   ============================================================ */
import { mudouDados } from './quadros.js';
import { areaHa } from './kml.js';

const CHAVE = 'renomeio:pindaituba-127';
export const CHAVE_LISTA = 'renomeios:talhoes';
const MAPA = { 'TH-128': 'TH-127', 'TH-129': 'TH-128' };
const TMP = '__renomeio_TH-127__';

const troca = (s) => (Object.prototype.hasOwnProperty.call(MAPA, s) ? MAPA[s] : s);

// troca nomes de talhão em qualquer JSON: valores iguais ao nome e chaves de objeto iguais ao nome
function trocarFundo(v) {
  if (typeof v === 'string') return troca(v);
  if (Array.isArray(v)) return v.map(trocarFundo);
  if (v && typeof v === 'object') {
    const o = {};
    Object.keys(v).forEach((k) => { o[troca(k)] = trocarFundo(v[k]); });
    return o;
  }
  return v;
}
function trocarGeo(gj) {
  let n = 0;
  ((gj && gj.features) || []).forEach((ft) => {
    const p = ft && ft.properties; if (!p) return;
    ['nome', 'name', 'Name', 'NOME'].forEach((k) => { if (typeof p[k] === 'string' && MAPA[p[k]]) { p[k] = MAPA[p[k]]; n++; } });
  });
  return n;
}
const nomesDe = (gj) => ((gj && gj.features) || []).map((ft) => String((ft && ft.properties && ft.properties.nome) || ''));

// troca numa coluna de texto (talhão) em duas etapas, sem bater na chave única (fazenda, safra, talhão)
function trocaColuna(env, tabela, onde, args) {
  return [
    env.DB.prepare(`UPDATE ${tabela} SET talhao = ? WHERE talhao = 'TH-128' AND ${onde}`).bind(TMP, ...args),
    env.DB.prepare(`UPDATE ${tabela} SET talhao = 'TH-128' WHERE talhao = 'TH-129' AND ${onde}`).bind(...args),
    env.DB.prepare(`UPDATE ${tabela} SET talhao = 'TH-127' WHERE talhao = ? AND ${onde}`).bind(TMP, ...args)
  ];
}

export async function renomearTalhoesPindaituba(env) {
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  const out = { em: new Date().toISOString(), mapa: MAPA, fazendas: [] };
  const { results } = await env.DB.prepare("SELECT id, nome, usuario_id, talhoes FROM fazendas WHERE upper(nome) LIKE '%PINDAITUBA%'").all();
  const lista = [];
  for (const f of results || []) {
    let gj = null; try { gj = JSON.parse(f.talhoes || 'null'); } catch (e) { gj = null; }
    const nomes = nomesDe(gj), r = { id: f.id, nome: f.nome };
    if (!nomes.includes('TH-128') && !nomes.includes('TH-129')) { r.pulada = 'mapa sem TH-128/TH-129'; out.fazendas.push(r); continue; }
    if (nomes.includes('TH-127')) { r.pulada = 'o mapa já tem um TH-127: nada foi trocado'; out.fazendas.push(r); continue; }
    const cmds = [];
    r.mapa = trocarGeo(gj);
    cmds.push(env.DB.prepare("UPDATE fazendas SET talhoes = ?, resumo = NULL, atualizado_em = datetime('now') WHERE id = ?").bind(JSON.stringify(gj), f.id));
    // relatórios da fazenda: mapa copiado e talhão de cada registro
    const rels = (await env.DB.prepare('SELECT id, talhoes FROM relatorios WHERE fazenda_id = ?').bind(f.id).all()).results || [];
    r.relatorios = 0;
    rels.forEach((x) => {
      let g = null; try { g = JSON.parse(x.talhoes || 'null'); } catch (e) { g = null; }
      if (g && trocarGeo(g)) { r.relatorios++; cmds.push(env.DB.prepare('UPDATE relatorios SET talhoes = ? WHERE id = ?').bind(JSON.stringify(g), x.id)); }
    });
    const reg = await env.DB.prepare("SELECT COUNT(*) n FROM itens WHERE talhao IN ('TH-128','TH-129') AND relatorio_id IN (SELECT id FROM relatorios WHERE fazenda_id = ?)").bind(f.id).first();
    r.registros = reg ? reg.n : 0;
    cmds.push(...trocaColuna(env, 'itens', 'relatorio_id IN (SELECT id FROM relatorios WHERE fazenda_id = ?)', [f.id]));
    // plantio e colheita (chave fazenda + safra + talhão)
    const pl = await env.DB.prepare("SELECT COUNT(*) n FROM plantio WHERE fazenda_id = ? AND talhao IN ('TH-128','TH-129')").bind(f.id).first().catch(() => null);
    const co = await env.DB.prepare("SELECT COUNT(*) n FROM colheita WHERE fazenda_id = ? AND talhao IN ('TH-128','TH-129')").bind(f.id).first().catch(() => null);
    r.plantio = pl ? pl.n : 0; r.colheita = co ? co.n : 0;
    cmds.push(...trocaColuna(env, 'plantio', 'fazenda_id = ?', [f.id]), ...trocaColuna(env, 'colheita', 'fazenda_id = ?', [f.id]));
    // recomendações: talhões, aplicados, datas, partes, parciais e registros do operador
    const recs = (await env.DB.prepare('SELECT id, dados FROM recomendacoes WHERE fazenda_id = ?').bind(f.id).all()).results || [];
    r.recomendacoes = 0;
    recs.forEach((x) => {
      const antes = x.dados || '{}';
      let d; try { d = JSON.parse(antes); } catch (e) { return; }
      const novo = JSON.stringify(trocarFundo(d));
      if (novo !== JSON.stringify(d)) { r.recomendacoes++; cmds.push(env.DB.prepare("UPDATE recomendacoes SET dados = ?, atualizado_em = datetime('now') WHERE id = ?").bind(novo, x.id)); }
    });
    await env.DB.batch(cmds);
    lista.push({ fazenda_id: f.id, mapa: MAPA, chave: CHAVE });
    out.fazendas.push(r);
  }
  // o app ajusta as cópias guardadas no aparelho (mapa dos relatórios e talhão dos registros)
  if (lista.length) {
    let ant = [];
    try { const a = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_LISTA).first(); ant = a ? JSON.parse(a.valor) : []; } catch (e) { ant = []; }
    await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE_LISTA, JSON.stringify(ant.concat(lista))).run();
    await mudouDados(env).catch(() => {});   // painel e portal remontam os quadros
  }
  await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE, JSON.stringify(out)).run();
  return out;
}

export async function listaRenomeios(env) {
  try { const a = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_LISTA).first(); return a ? JSON.parse(a.valor) : []; } catch (e) { return []; }
}

/* ---------------- troca de nome pelo painel (lápis ao lado do nome do talhão) ----------------
   Um talhão de uma fazenda: de → para. Muda no mapa (todas as partes com esse nome), nos relatórios
   (mapa copiado e registros), plantio, colheita, chuva por talhão e recomendações. Não troca se o nome
   novo já existir na fazenda (no mapa ou em algum lançamento). */
// recomendação: chaves iguais ao nome (feito, datas, parcial…), listas de talhões e campos "talhao"
export function trocarRec(v, de, para, chave) {
  if (Array.isArray(v)) {
    const lista = chave === 'tal' || chave === 'talhoes' || chave === 'sel';
    return v.map((x) => (lista && x === de ? para : trocarRec(x, de, para, '')));
  }
  if (v && typeof v === 'object') {
    const o = {};
    Object.keys(v).forEach((k) => {
      const x = v[k];
      o[k === de ? para : k] = (k === 'talhao' || k === 't') && x === de ? para : trocarRec(x, de, para, k);
    });
    return o;
  }
  return v;
}
const PROPS_NOME = ['nome', 'name', 'Name', 'NOME'];
const nomeFt = (ft) => { const p = (ft && ft.properties) || {}; for (const k of PROPS_NOME) if (typeof p[k] === 'string' && p[k].trim()) return p[k].trim(); return ''; };
function trocarGeoNome(gj, de, para) {
  let n = 0;
  ((gj && gj.features) || []).forEach((ft) => {
    const p = ft && ft.properties; if (!p || nomeFt(ft) !== de) return;
    PROPS_NOME.forEach((k) => { if (typeof p[k] === 'string' && p[k].trim() === de) { p[k] = para; n++; } });
  });
  return n;
}

export async function renomearTalhao(env, fid, de, para) {
  de = String(de || '').trim(); para = String(para || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (!de || !para) return { erro: 'Informe o nome novo do talhão' };
  if (de === para) return { ok: true, igual: true };
  const f = await env.DB.prepare('SELECT id, talhoes FROM fazendas WHERE id = ?').bind(fid).first();
  if (!f) return { erro: 'fazenda não encontrada' };
  let gj = null; try { gj = JSON.parse(f.talhoes || 'null'); } catch (e) { gj = null; }
  const feats = (gj && gj.features) || [];
  if (!feats.some((ft) => nomeFt(ft) === de)) return { erro: 'Talhão "' + de + '" não encontrado no mapa da fazenda' };
  const ja = 'Já existe um talhão "' + para + '" nesta fazenda: escolha outro nome';
  if (feats.some((ft) => nomeFt(ft).toLowerCase() === para.toLowerCase())) return { erro: ja };
  for (const t of ['plantio', 'colheita', 'chuva_talhao']) {
    const r = await env.DB.prepare('SELECT 1 AS x FROM ' + t + ' WHERE fazenda_id = ? AND talhao = ? LIMIT 1').bind(fid, para).first().catch(() => null);
    if (r) return { erro: ja + ' (há lançamentos com esse nome)' };
  }
  trocarGeoNome(gj, de, para);
  const cmds = [env.DB.prepare("UPDATE fazendas SET talhoes = ?, resumo = NULL, atualizado_em = datetime('now') WHERE id = ?").bind(JSON.stringify(gj), fid)];
  const rels = (await env.DB.prepare('SELECT id, talhoes FROM relatorios WHERE fazenda_id = ?').bind(fid).all()).results || [];
  rels.forEach((x) => {
    let g = null; try { g = JSON.parse(x.talhoes || 'null'); } catch (e) { g = null; }
    if (g && trocarGeoNome(g, de, para)) cmds.push(env.DB.prepare('UPDATE relatorios SET talhoes = ? WHERE id = ?').bind(JSON.stringify(g), x.id));
  });
  cmds.push(env.DB.prepare('UPDATE itens SET talhao = ? WHERE talhao = ? AND relatorio_id IN (SELECT id FROM relatorios WHERE fazenda_id = ?)').bind(para, de, fid));
  for (const t of ['plantio', 'colheita', 'chuva_talhao']) {
    const existe = await env.DB.prepare('SELECT 1 AS x FROM ' + t + ' LIMIT 1').first().then(() => true).catch(() => false);
    if (existe) cmds.push(env.DB.prepare('UPDATE ' + t + ' SET talhao = ? WHERE fazenda_id = ? AND talhao = ?').bind(para, fid, de));
  }
  const recs = (await env.DB.prepare('SELECT id, dados FROM recomendacoes WHERE fazenda_id = ?').bind(fid).all().catch(() => ({ results: [] }))).results || [];
  let nRec = 0;
  recs.forEach((x) => {
    let d; try { d = JSON.parse(x.dados || '{}'); } catch (e) { return; }
    const novo = JSON.stringify(trocarRec(d, de, para, ''));
    if (novo !== JSON.stringify(d)) { nRec++; cmds.push(env.DB.prepare("UPDATE recomendacoes SET dados = ?, atualizado_em = datetime('now') WHERE id = ?").bind(novo, x.id)); }
  });
  await env.DB.batch(cmds);
  // o app ajusta as cópias guardadas no aparelho (mapa dos relatórios e talhão dos registros)
  try {
    const a = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_LISTA).first();
    const ant = a ? JSON.parse(a.valor) : [];
    ant.push({ fazenda_id: fid, mapa: { [de]: para }, chave: 'ren:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
    await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE_LISTA, JSON.stringify(ant)).run();
  } catch (e) { /* o servidor já trocou; só as cópias antigas do aparelho ficam com o nome velho */ }
  await mudouDados(env).catch(() => {});
  return { ok: true, de, para, relatorios: rels.length, recomendacoes: nRec };
}

/* ---------------- talhão novo desenhado no mapa de satélite do painel (Mapas) ----------------
   Entra no mapa (KML) da fazenda como mais um polígono, com id próprio e a área calculada aqui.
   Não aceita nome que já exista na fazenda (no mapa ou em algum lançamento). */
export async function novoTalhao(env, fid, nome, pontos, modo) {
  nome = String(nome || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (!nome) return { erro: 'Informe o nome do talhão' };
  const pts = (Array.isArray(pontos) ? pontos : []).map((p) => [Number(p && p[0]), Number(p && p[1])])
    .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90).slice(0, 5000);
  if (pts.length < 3) return { erro: 'O contorno precisa de pelo menos 3 pontos' };
  const a = pts[0], z = pts[pts.length - 1];
  if (a[0] !== z[0] || a[1] !== z[1]) pts.push([a[0], a[1]]);
  const area = areaHa([[pts]]);
  if (!(area > 0.01)) return { erro: 'O contorno ficou sem área: confira os pontos' };
  if (area > 100000) return { erro: 'Área grande demais: confira os pontos' };
  const f = await env.DB.prepare('SELECT id, talhoes FROM fazendas WHERE id = ?').bind(fid).first();
  if (!f) return { erro: 'fazenda não encontrada' };
  let gj = null; try { gj = JSON.parse(f.talhoes || 'null'); } catch (e) { gj = null; }
  if (!gj || !Array.isArray(gj.features)) gj = { type: 'FeatureCollection', features: [] };
  const ja = 'Já existe um talhão "' + nome + '" nesta fazenda: escolha outro nome';
  if (gj.features.some((ft) => nomeFt(ft).toLowerCase() === nome.toLowerCase())) return { erro: ja };
  for (const t of ['plantio', 'colheita', 'chuva_talhao']) {
    const r = await env.DB.prepare('SELECT 1 AS x FROM ' + t + ' WHERE fazenda_id = ? AND lower(talhao) = lower(?) LIMIT 1').bind(fid, nome).first().catch(() => null);
    if (r) return { erro: ja + ' (há lançamentos com esse nome)' };
  }
  let maior = 0;
  gj.features.forEach((ft) => {
    const p = (ft && ft.properties) || {}, m = /^[A-Za-z]*(\d+)$/.exec(String(p.id || ''));
    if (m) maior = Math.max(maior, Number(m[1]));
    if (Number(p._ordem) > maior) maior = Number(p._ordem);
  });
  let n = maior + 1;
  const ids = new Set(gj.features.map((x) => String((x && x.properties && x.properties.id) || '')));
  while (ids.has('T' + n)) n++;
  const ft = { type: 'Feature', properties: { nome, id: 'T' + n, _ordem: n, area_ha: area, desenho: 'mapa', criado_em: new Date().toISOString() },
    geometry: { type: 'Polygon', coordinates: [pts] } };
  gj.features.push(ft);
  const total = Math.round(gj.features.reduce((s, x) => s + ((x.properties && Number(x.properties.area_ha)) || 0), 0) * 100) / 100;
  try { await env.DB.prepare('ALTER TABLE fazendas ADD COLUMN resumo TEXT').run(); } catch (e) { /* já existe */ }
  await env.DB.prepare("UPDATE fazendas SET talhoes = ?, n_talhoes = ?, area_ha = ?, resumo = NULL, atualizado_em = datetime('now') WHERE id = ?")
    .bind(JSON.stringify(gj), gj.features.length, total, fid).run();
  await mudouDados(env).catch(() => {});
  return { ok: true, talhao: ft, n_talhoes: gj.features.length, area_ha: total };
}
