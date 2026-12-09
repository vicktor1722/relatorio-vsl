/* ============================================================
   areapindaituba.js — área medida de talhões da Recanto do Pindaituba (cada troca uma vez só)
   08/12/2026: TH122A = 39,203 ha e TH122B = 41,516 ha (medições do consultor). TH124: no mapa estava dividido
   em TH-124A e TH-124B (a estrada passa no meio); a pedido do consultor vira um talhão só, TH-124, com os dois
   lados e 73,947 ha no total (juntarTalhoes, mais abaixo). 09/12: a pedido volta a ser TH-124A e TH-124B, com a área nova de
   cada parte (separarTalhoes, no fim). Depois, no mesmo dia: um talhão só, TH-124, com UM desenho (os dois lados
   num MultiPolygon) e uma área só, 73,947 ha (juntarTalhoes com umDesenho).
   Muda só o número da área desses dois talhões (o desenho continua o mesmo): no mapa da fazenda, no mapa
   copiado em cada relatório da fazenda e na área total da fazenda. Plantio lançado como talhão inteiro
   (soma igual à área antiga) acompanha a área nova, na mesma proporção. Nada mais muda.
   Só na fazenda do produtor Zigomar na conta do consultor (a fazenda existe em outras contas, que não mudam;
   a conta é a do administrador geral, ou a do resumo SHA-256 do e-mail, para o e-mail não ficar no código). Se não achar
   exatamente uma fazenda assim, com os dois talhões (um desenho só cada), não mexe em nada. Antes de gravar guarda o que era (config); grava tudo de uma vez.
   ============================================================ */
import { mudouDados } from './quadros.js';
import { CHAVE_LISTA, trocarRec } from './renomeio.js';

const CONTA = '525c336ef8f48c8ee4a05e3224eee135d89446ad112b8f4b3e21511732c20068';   // SHA-256 do e-mail da conta do consultor
// cada troca roda uma vez (chave própria em config); a primeira já foi aplicada e só devolve o resultado guardado
const TROCAS = [
  { chave: 'area:pindaituba-122-v4-0812', nova: { TH122A: 39.203, TH122B: 41.516 } },
  { chave: 'area:pindaituba-124-v2-0812', nova: { TH124: 73.947 } }   // não achou o nome (estava dividido): nada mudou
];
const JUNTAR = { chave: 'area:pindaituba-124-junta-v2-0812', de: ['TH-124A', 'TH-124B'], para: 'TH-124', area: 73.947 };
// 09/12: a pedido, volta a ser TH-124A e TH-124B (cada lado com o nome de antes), mantendo a área nova de cada parte
const SEPARAR = { chave: 'area:pindaituba-124-separa-0912' };
// 09/12, depois: a pedido, um talhão só TH-124 com UM desenho (os dois lados num MultiPolygon) e uma área só, 73,947 ha
const UNIR = { chave: 'area:pindaituba-124-une-0912', de: ['TH-124A', 'TH-124B'], para: 'TH-124', area: 73.947, umDesenho: true };

const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const nomeFt = (ft) => { const p = (ft && ft.properties) || {}; return String(p.nome || p.name || p.Name || p.NOME || '').trim(); };
const r4 = (x) => Math.round(x * 10000) / 10000;
const r2 = (x) => Math.round(x * 100) / 100;
async function sha256(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const lerJSON = (t) => { try { return JSON.parse(t || 'null'); } catch (e) { return null; } };
const somaHa = (l) => (Array.isArray(l) ? l.reduce((s, x) => s + ((x && Number(x.ha)) || 0), 0) : 0);
const escala = (l, f) => l.map((x) => (x && typeof x === 'object' && Number(x.ha) > 0 ? Object.assign({}, x, { ha: r4(Number(x.ha) * f) }) : x));

// troca a área dos talhões da troca num mapa; devolve quantos mudaram
function trocarAreas(gj, NOVA) {
  let n = 0;
  ((gj && gj.features) || []).forEach((ft) => {
    const k = norm(nomeFt(ft));
    if (Object.prototype.hasOwnProperty.call(NOVA, k) && ft.properties) { ft.properties.area_ha = NOVA[k]; n++; }
  });
  return n;
}

export async function aplicarAreaPindaituba(env) {
  const out = [];
  for (const t of TROCAS) out.push(await aplicarTroca(env, t.chave, t.nova));   // uma depois da outra
  out.push(await juntarTalhoes(env, JUNTAR));
  out.push(await separarTalhoes(env, JUNTAR, SEPARAR));   // depois da junção (09/12): volta a A e B com a área nova
  out.push(await juntarTalhoes(env, UNIR));                // depois (09/12): um talhão só, um desenho só
  return out;
}

async function aplicarTroca(env, CHAVE, NOVA) {
  const nomesNova = Object.keys(NOVA), lst = nomesNova.join('/');
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  const out = { em: new Date().toISOString(), nova: NOVA, fazendas: [] };
  const bkp = [];
  const cmds = [];
  const { results } = await env.DB.prepare("SELECT f.id, f.nome, f.talhoes, f.area_ha, u.email, COALESCE(u.admin, 0) AS adm, p.nome AS produtor FROM fazendas f LEFT JOIN usuarios u ON u.id = f.usuario_id LEFT JOIN produtores p ON p.id = f.produtor_id WHERE upper(f.nome) LIKE '%RECANTO%' AND upper(f.nome) LIKE '%PINDAITUBA%'").all();
  const alvo = [];
  for (const f of results || []) {
    const gj = lerJSON(f.talhoes);
    const feats = (gj && gj.features) || [];
    const cont = {}; feats.forEach((ft) => { const k = norm(nomeFt(ft)); if (NOVA[k]) cont[k] = (cont[k] || 0) + 1; });
    const r = { id: f.id };
    out.fazendas.push(r);
    const minha = Number(f.adm) === 1 || (await sha256(String(f.email || '').trim().toLowerCase())) === CONTA;   // conta do administrador geral (o consultor)
    if (!minha) { r.pulada = 'outra conta: não muda'; continue; }
    if (!/ZIGOMAR/.test(String(f.produtor || '').toUpperCase())) { r.pulada = 'outro produtor: não muda'; continue; }
    if (!nomesNova.some((k) => cont[k])) {
      r.pulada = 'mapa sem ' + lst;
      // talhões de nome parecido (ex.: TH124 dividido em TH-124A e TH-124B), com a área de cada desenho, para conferir
      const num = nomesNova.map((k) => k.replace(/[^0-9]/g, '')).filter(Boolean);
      r.parecidos = feats.filter((ft) => num.some((n) => norm(nomeFt(ft)).indexOf(n) >= 0)).map((ft) => ({ nome: nomeFt(ft), area_ha: Number(ft.properties && ft.properties.area_ha) || 0 }));
      continue;
    }
    if (nomesNova.some((k) => cont[k] !== 1)) { r.pulada = 'cada talhão precisa ter um desenho só (' + nomesNova.map((k) => k + ': ' + (cont[k] || 0)).join(', ') + ')'; continue; }
    alvo.push({ f, gj, feats, r });
  }
  if (alvo.length !== 1) {
    out.pulada = alvo.length ? 'mais de uma fazenda do Zigomar com ' + lst + ' na conta: nada foi mudado' : 'fazenda do Zigomar com ' + lst + ' não encontrada na conta: nada foi mudado';
    alvo.forEach((a) => { a.r.pulada = 'nada foi mudado (ver motivo geral)'; });
  }
  for (const { f, gj, feats, r } of alvo.length === 1 ? alvo : []) {

    const antes = {}, nomes = {};
    feats.forEach((ft) => { const k = norm(nomeFt(ft)); if (NOVA[k]) { antes[k] = Number(ft.properties.area_ha) || 0; nomes[k] = nomeFt(ft); } });
    trocarAreas(gj, NOVA);
    const areaFaz = r2(feats.reduce((s, ft) => s + ((ft.properties && Number(ft.properties.area_ha)) || 0), 0));
    r.area_antes = f.area_ha; r.area_depois = areaFaz;
    r.talhoes = Object.keys(NOVA).map((k) => ({ nome: nomes[k], antes: antes[k], depois: NOVA[k] }));
    const b = { fazenda: { id: f.id, talhoes: f.talhoes, area_ha: f.area_ha }, relatorios: [], plantio: [] };
    bkp.push(b);
    cmds.push(env.DB.prepare("UPDATE fazendas SET talhoes = ?, area_ha = ?, resumo = NULL, atualizado_em = datetime('now') WHERE id = ?").bind(JSON.stringify(gj), areaFaz, f.id));

    // mapa copiado em cada relatório da fazenda
    const rels = (await env.DB.prepare('SELECT id, talhoes FROM relatorios WHERE fazenda_id = ?').bind(f.id).all()).results || [];
    r.relatorios = 0;
    rels.forEach((x) => {
      const g = lerJSON(x.talhoes);
      if (g && trocarAreas(g, NOVA)) { r.relatorios++; b.relatorios.push({ id: x.id, talhoes: x.talhoes }); cmds.push(env.DB.prepare('UPDATE relatorios SET talhoes = ? WHERE id = ?').bind(JSON.stringify(g), x.id)); }
    });

    // plantio lançado como talhão inteiro acompanha a área nova
    r.plantio = [];
    const pla = (await env.DB.prepare('SELECT * FROM plantio WHERE fazenda_id = ? AND talhao IN (' + nomesNova.map(() => '?').join(',') + ')').bind(f.id, ...nomesNova.map((k) => nomes[k])).all().catch(() => ({ results: [] }))).results || [];
    pla.forEach((p) => {
      const k = norm(p.talhao), old = antes[k], fat = old > 0 ? NOVA[k] / old : 1;
      const lanc = lerJSON(p.lanc), partes = lerJSON(p.partes);
      const inteiro = (l) => Array.isArray(l) && l.length && Math.abs(somaHa(l) - old) <= 0.05;
      const set = [], args = [];
      if (inteiro(lanc)) { set.push('lanc = ?'); args.push(JSON.stringify(escala(lanc, fat))); }
      if (inteiro(partes)) { set.push('partes = ?'); args.push(JSON.stringify(escala(partes, fat))); }
      r.plantio.push({ talhao: p.talhao, safra: p.safra, ajustado: set.length > 0 });
      if (!set.length) return;
      b.plantio.push({ safra: p.safra, talhao: p.talhao, lanc: p.lanc, partes: p.partes });
      cmds.push(env.DB.prepare('UPDATE plantio SET ' + set.join(', ') + ' WHERE fazenda_id = ? AND safra = ? AND talhao = ?').bind(...args, f.id, p.safra, p.talhao));
    });
  }
  out.mudadas = bkp.length;
  if (bkp.length) cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE + '-backup', JSON.stringify(bkp)));
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE, JSON.stringify(out)));
  await env.DB.batch(cmds);
  if (bkp.length) await mudouDados(env).catch(() => {});   // painel e portal remontam os quadros
  return out;
}

export async function statusAreaPindaituba(env) {
  const out = [];
  for (const t of TROCAS) {
    const c = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(t.chave).first().catch(() => null);
    out.push(c ? JSON.parse(c.valor) : { nova: t.nova, pendente: true });
  }
  const j = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(JUNTAR.chave).first().catch(() => null);
  out.push(j ? JSON.parse(j.valor) : { juntar: JUNTAR.de, para: JUNTAR.para, pendente: true });
  const sp = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(SEPARAR.chave).first().catch(() => null);
  out.push(sp ? JSON.parse(sp.valor) : { separar: JUNTAR.para, em: JUNTAR.de, pendente: true });
  const un = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(UNIR.chave).first().catch(() => null);
  out.push(un ? JSON.parse(un.valor) : { juntar: UNIR.de, para: UNIR.para, um_desenho: true, pendente: true });
  return out;
}

/* ---------------- juntar talhões num só (mesmo nome = um talhão com partes) ----------------
   Os desenhos de J.de passam a se chamar J.para (cada um continua um desenho, como as partes de um talhão);
   a área de cada parte fica proporcional à de hoje, somando J.area. Plantio, colheita, chuva por talhão,
   recomendações, fotos dos relatórios e o mapa copiado nos relatórios passam para J.para. Recomendação com
   os dois lados: aplicado nos dois = aplicado (data mais recente); aplicado só num = aplicação parcial com a
   área daquele lado; a área planejada continua a mesma (parte). Se plantio, colheita ou chuva tiver
   lançamento nos dois na mesma safra/dia, não mexe em nada e registra o motivo. Mesma trava de fazenda e conta. */
const r2j = (x) => Math.round(x * 100) / 100;
function juntarRec(d0, de, para, haNovo, fat, cheio) {
  const o = JSON.parse(JSON.stringify(d0)), tal = Array.isArray(o.tal) ? o.tal : [];
  const em = de.filter((x) => tal.indexOf(x) >= 0);
  const mapa = (k) => (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? o[k] : null);
  if (em.length) {
    o.tal = tal.map((x) => (de.indexOf(x) >= 0 ? para : x)).filter((x, i, l) => l.indexOf(x) === i);
    const pt = mapa('parte') || {};
    const plan = (x) => (pt[x] != null && Number(pt[x]) > 0 ? Number(pt[x]) * fat : haNovo[x]);
    const tot = em.reduce((s, x) => s + plan(x), 0);
    de.forEach((x) => { delete pt[x]; });
    if (Math.abs(tot - cheio) > 0.05) pt[para] = r2j(tot);
    if (Object.keys(pt).length) o.parte = pt; else delete o.parte;
    const fe = mapa('feito') || {}, fp = mapa('feitoPor') || {}, fi = mapa('feitoPorId') || {};
    const feitos = em.filter((x) => fe[x]);
    if (feitos.length && feitos.length === em.length) {
      const ult = feitos.reduce((a, b) => (String(fe[b]) > String(fe[a]) ? b : a));
      fe[para] = fe[ult]; if (fp[ult]) fp[para] = fp[ult]; if (fi[ult]) fi[para] = fi[ult];
    } else if (feitos.length) {   // aplicado só de um lado: vira aplicação parcial com a área daquele lado
      const pc = mapa('parcial') || {};
      pc[para] = (Array.isArray(pc[para]) ? pc[para] : []).concat(feitos.map((x) => ({ d: fe[x], ha: r2j(plan(x)), por: fp[x] || '' })));
      o.parcial = pc;
    }
    de.forEach((x) => { delete fe[x]; delete fp[x]; delete fi[x]; });
    if (o.feito) o.feito = fe; if (o.feitoPor) o.feitoPor = fp; if (o.feitoPorId) o.feitoPorId = fi;
  }
  // parciais lançados pelo operador: juntam na lista do talhão novo
  const pc = mapa('parcial');
  if (pc && de.some((x) => pc[x])) { pc[para] = (Array.isArray(pc[para]) ? pc[para] : []).concat(...de.map((x) => (Array.isArray(pc[x]) ? pc[x] : []))); de.forEach((x) => { delete pc[x]; }); }
  // datas previstas: a mais cedo; próxima programada e desfeitos: a primeira que houver
  const dt = mapa('datas');
  if (dt && de.some((x) => dt[x])) { const l = de.map((x) => dt[x]).filter(Boolean).sort(); dt[para] = l[0]; de.forEach((x) => { delete dt[x]; }); }
  ['prox', 'desfeitos'].forEach((k) => { const m = mapa(k); if (m && de.some((x) => m[x] != null)) { const v = de.map((x) => m[x]).filter((x) => x != null)[0]; m[para] = v; de.forEach((x) => { delete m[x]; }); } });
  // o que sobrar com o nome antigo (listas, registros do operador…): só troca o nome
  let n = o; de.forEach((x) => { n = trocarRec(n, x, para, ''); });
  return semRepetir(n, '');
}
function semRepetir(v, chave) {
  if (Array.isArray(v)) { const l = v.map((x) => semRepetir(x, '')); return (chave === 'tal' || chave === 'talhoes' || chave === 'sel') ? l.filter((x, i) => typeof x !== 'string' || l.indexOf(x) === i) : l; }
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach((k) => { o[k] = semRepetir(v[k], k); }); return o; }
  return v;
}
function renomearGeo(gj, de, para, fat) {
  let n = 0;
  ((gj && gj.features) || []).forEach((ft) => {
    const p = ft && ft.properties; if (!p || de.indexOf(nomeFt(ft)) < 0) return;
    ['nome', 'name', 'Name', 'NOME'].forEach((k) => { if (typeof p[k] === 'string' && de.indexOf(p[k].trim()) >= 0) p[k] = para; });
    if (fat) p.area_ha = r4((Number(p.area_ha) || 0) * fat);
    n++;
  });
  return n;
}
// os desenhos com o nome "para" viram um desenho só (MultiPolygon, partes na ordem do mapa), no lugar do primeiro;
// área = "area" (ou a soma das partes). Devolve quantos desenhos juntou.
function umDesenho(gj, para, area) {
  const fs = (gj && gj.features) || [];
  const l = fs.filter((ft) => nomeFt(ft) === para && ft.geometry && (ft.geometry.type === 'Polygon' || ft.geometry.type === 'MultiPolygon'));
  if (l.length < 2) return 0;
  let polys = [], ha = 0;
  l.forEach((ft) => { polys = polys.concat(ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates); ha += Number(ft.properties.area_ha) || 0; });
  l[0].geometry = { type: 'MultiPolygon', coordinates: polys };
  l[0].properties.area_ha = r4(area != null ? area : ha);
  delete l[0].properties.n_partes;
  gj.features = fs.filter((ft) => l.indexOf(ft) <= 0);
  return l.length;
}
async function juntarTalhoes(env, J) {
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(J.chave).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  const out = { em: new Date().toISOString(), juntar: J.de, para: J.para, area: J.area, fazendas: [] };
  const grava = async () => { await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(J.chave, JSON.stringify(out)).run(); return out; };
  const { results } = await env.DB.prepare("SELECT f.id, f.talhoes, f.area_ha, u.email, COALESCE(u.admin, 0) AS adm, p.nome AS produtor FROM fazendas f LEFT JOIN usuarios u ON u.id = f.usuario_id LEFT JOIN produtores p ON p.id = f.produtor_id WHERE upper(f.nome) LIKE '%RECANTO%' AND upper(f.nome) LIKE '%PINDAITUBA%'").all();
  const alvo = [];
  for (const f of results || []) {
    const r = { id: f.id }; out.fazendas.push(r);
    const minha = Number(f.adm) === 1 || (await sha256(String(f.email || '').trim().toLowerCase())) === CONTA;
    if (!minha) { r.pulada = 'outra conta: não muda'; continue; }
    if (!/ZIGOMAR/.test(String(f.produtor || '').toUpperCase())) { r.pulada = 'outro produtor: não muda'; continue; }
    const gj = lerJSON(f.talhoes), feats = (gj && gj.features) || [];
    const nomes = feats.map(nomeFt);
    if (J.de.some((n) => nomes.indexOf(n) < 0)) { r.pulada = 'mapa sem ' + J.de.join(' e '); continue; }
    if (nomes.some((n) => n.toUpperCase() === J.para.toUpperCase())) { r.pulada = 'o mapa já tem ' + J.para; continue; }
    alvo.push({ f, gj, feats, r });
  }
  if (alvo.length !== 1) { out.pulada = (alvo.length ? 'mais de uma fazenda' : 'fazenda não encontrada') + ': nada foi mudado'; return grava(); }
  const { f, gj, feats, r } = alvo[0], fid = f.id, ph = J.de.map(() => '?').join(',');
  // conflitos: os dois com lançamento na mesma safra/dia, ou o nome novo já usado em lançamentos
  const linhas = async (sql, ...b) => ((await env.DB.prepare(sql).bind(...b).all().catch(() => ({ results: [] }))).results || []);
  const conflito = [];
  for (const [t, c] of [['plantio', 'safra'], ['colheita', 'safra'], ['chuva_talhao', 'data']]) {
    const l = await linhas('SELECT ' + c + ' AS k, talhao FROM ' + t + ' WHERE fazenda_id = ? AND talhao IN (' + ph + ', ?)', fid, ...J.de, J.para);
    const por = {}; l.forEach((x) => { (por[x.k] = por[x.k] || []).push(x.talhao); });
    Object.keys(por).forEach((k) => { if (por[k].length > 1) conflito.push(t + ' ' + k); });
    r[t] = l.length;
  }
  const recs = await linhas('SELECT id, dados FROM recomendacoes WHERE fazenda_id = ?', fid);
  const recsMud = [];
  const hojeP = {}; feats.forEach((ft) => { const nm = nomeFt(ft); if (J.de.indexOf(nm) >= 0) hojeP[nm] = (hojeP[nm] || 0) + (Number(ft.properties.area_ha) || 0); });
  const somaHoje = J.de.reduce((s, x) => s + (hojeP[x] || 0), 0), fatR = somaHoje > 0 ? J.area / somaHoje : 1;
  const haNovo = {}; J.de.forEach((x) => { haNovo[x] = (hojeP[x] || 0) * fatR; });
  recs.forEach((x) => {
    let d; try { d = JSON.parse(x.dados || '{}'); } catch (e) { return; }
    const n = juntarRec(d, J.de, J.para, haNovo, fatR, J.area);
    if (JSON.stringify(n) !== JSON.stringify(d)) recsMud.push({ id: x.id, antes: x.dados, dados: JSON.stringify(n) });
  });
  if (conflito.length) { r.pulada = 'conflito: ' + conflito.slice(0, 10).join('; '); out.pulada = 'nada foi mudado (conflito nos lançamentos)'; return grava(); }

  // área: cada parte proporcional à de hoje, somando J.area
  const hoje = feats.filter((ft) => J.de.indexOf(nomeFt(ft)) >= 0).reduce((s, ft) => s + (Number(ft.properties.area_ha) || 0), 0);
  const fat = hoje > 0 ? J.area / hoje : 0;
  r.partes_antes = feats.filter((ft) => J.de.indexOf(nomeFt(ft)) >= 0).map((ft) => ({ nome: nomeFt(ft), area_ha: Number(ft.properties.area_ha) || 0 }));
  renomearGeo(gj, J.de, J.para, fat);
  const areaFaz = r2(feats.reduce((s, ft) => s + ((ft.properties && Number(ft.properties.area_ha)) || 0), 0));
  r.partes_depois = feats.filter((ft) => nomeFt(ft) === J.para).map((ft) => Number(ft.properties.area_ha) || 0);
  r.area_talhao = r4(r.partes_depois.reduce((s, x) => s + x, 0)); r.area_antes = f.area_ha; r.area_depois = areaFaz;
  if (J.umDesenho) { r.desenhos_juntados = umDesenho(gj, J.para, J.area); r.desenhos_depois = gj.features.filter((ft) => nomeFt(ft) === J.para).length; }
  const bkp = { fazenda: { id: fid, talhoes: f.talhoes, area_ha: f.area_ha }, relatorios: [], recomendacoes: recsMud.map((x) => ({ id: x.id, dados: x.antes })) };
  const cmds = [env.DB.prepare("UPDATE fazendas SET talhoes = ?, area_ha = ?, resumo = NULL, atualizado_em = datetime('now') WHERE id = ?").bind(JSON.stringify(gj), areaFaz, fid)];
  const rels = await linhas('SELECT id, talhoes FROM relatorios WHERE fazenda_id = ?', fid);
  r.relatorios = 0;
  rels.forEach((x) => {
    const g = lerJSON(x.talhoes);
    if (g && renomearGeo(g, J.de, J.para, fat)) { if (J.umDesenho) umDesenho(g, J.para); r.relatorios++; bkp.relatorios.push({ id: x.id, talhoes: x.talhoes }); cmds.push(env.DB.prepare('UPDATE relatorios SET talhoes = ? WHERE id = ?').bind(JSON.stringify(g), x.id)); }
  });
  const reg = await env.DB.prepare('SELECT COUNT(*) AS n FROM itens WHERE talhao IN (' + ph + ') AND relatorio_id IN (SELECT id FROM relatorios WHERE fazenda_id = ?)').bind(...J.de, fid).first().catch(() => null);
  r.registros = reg ? reg.n : 0;
  cmds.push(env.DB.prepare('UPDATE itens SET talhao = ? WHERE talhao IN (' + ph + ') AND relatorio_id IN (SELECT id FROM relatorios WHERE fazenda_id = ?)').bind(J.para, ...J.de, fid));
  for (const t of ['plantio', 'colheita', 'chuva_talhao']) if (r[t]) cmds.push(env.DB.prepare('UPDATE ' + t + ' SET talhao = ? WHERE fazenda_id = ? AND talhao IN (' + ph + ')').bind(J.para, fid, ...J.de));
  recsMud.forEach((x) => cmds.push(env.DB.prepare("UPDATE recomendacoes SET dados = ?, atualizado_em = datetime('now') WHERE id = ?").bind(x.dados, x.id)));
  r.recomendacoes = recsMud.length;
  // o app ajusta as cópias do aparelho (mapa dos relatórios e talhão dos registros)
  let lista = []; try { const a = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_LISTA).first(); lista = a ? JSON.parse(a.valor) : []; } catch (e) { lista = []; }
  const mapa = {}; J.de.forEach((de) => { mapa[de] = J.para; });
  if (J.umDesenho) lista = lista.filter((x) => !x.separar);   // a ordem de separar (A e B) não vale mais
  lista.push(J.umDesenho ? { fazenda_id: fid, mapa, unir: J.para, chave: J.chave } : { fazenda_id: fid, mapa, chave: J.chave });
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE_LISTA, JSON.stringify(lista)));
  out.ok = true; out.mudadas = 1;
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(J.chave + '-backup', JSON.stringify(bkp)));
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(J.chave, JSON.stringify(out)));
  await env.DB.batch(cmds);
  await mudouDados(env).catch(() => {});
  return out;
}

/* ---------------- desfazer a junção (09/12), mantendo a área nova ----------------
   Usa a cópia de segurança da junção: cada desenho TH-124 volta ao nome que tinha (TH-124A ou TH-124B, pela posição
   no mapa, que a junção não mudou), no mapa da fazenda e no mapa copiado em cada relatório; a área de cada parte
   continua a de agora (73,947 ha no total). As recomendações voltam ao que eram, mas só as que ninguém mexeu depois
   da junção (confere refazendo a junção sobre a cópia). Plantio, colheita, chuva ou recomendação lançados no TH-124
   depois da junção não teriam para onde ir: aí não muda nada e o status diz o motivo. O app do celular recebe a
   ordem de separar (pelo desenho mais perto) e deixa de receber a de juntar. */
async function separarTalhoes(env, J, S) {
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(S.chave).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  const out = { em: new Date().toISOString(), separar: J.para, em_partes: J.de };
  const grava = async () => { await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(S.chave, JSON.stringify(out)).run(); return out; };
  const ler = async (k) => { const r = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(k).first().catch(() => null); return r ? lerJSON(r.valor) : null; };
  const jr = await ler(J.chave), bkp = await ler(J.chave + '-backup');
  if (!jr || !jr.ok || !bkp || !bkp.fazenda) { out.pulada = 'junção não feita ou sem cópia: nada foi mudado'; return grava(); }
  const fid = bkp.fazenda.id;
  const f = await env.DB.prepare('SELECT id, talhoes, area_ha FROM fazendas WHERE id = ?').bind(fid).first().catch(() => null);
  if (!f) { out.pulada = 'fazenda não encontrada: nada foi mudado'; return grava(); }
  // nome de antes de cada desenho, pela posição
  const nomesPos = (g0, g1) => {
    const a = (g0 && g0.features) || [], b = (g1 && g1.features) || [];
    if (a.length !== b.length) return null;
    const m = [];
    for (let i = 0; i < b.length; i++) { if (nomeFt(b[i]) !== J.para) continue; const n = nomeFt(a[i]); if (J.de.indexOf(n) < 0) return null; m.push([i, n]); }
    return m;
  };
  const renomear = (g, m) => { m.forEach(([i, n]) => { const p = g.features[i].properties; ['nome', 'name', 'Name', 'NOME'].forEach((k) => { if (typeof p[k] === 'string' && p[k].trim() === J.para) p[k] = n; }); }); };
  const gj = lerJSON(f.talhoes), mf = nomesPos(lerJSON(bkp.fazenda.talhoes), gj);
  if (!mf || !mf.length || J.de.some((n) => !mf.some((x) => x[1] === n))) { out.pulada = 'o mapa mudou depois da junção: nada foi mudado'; return grava(); }
  // lançamentos no TH-124 feitos depois da junção
  const linhas = async (sql, ...b) => ((await env.DB.prepare(sql).bind(...b).all().catch(() => ({ results: [] }))).results || []);
  const travas = [];
  for (const t of ['plantio', 'colheita', 'chuva_talhao']) { const l = await linhas('SELECT COUNT(*) AS n FROM ' + t + ' WHERE fazenda_id = ? AND talhao = ?', fid, J.para); if (l[0] && l[0].n) travas.push(t + ' (' + l[0].n + ')'); }
  const it = await linhas('SELECT COUNT(*) AS n FROM itens WHERE talhao = ? AND relatorio_id IN (SELECT id FROM relatorios WHERE fazenda_id = ?)', J.para, fid);
  if (it[0] && it[0].n) travas.push('registros de relatório (' + it[0].n + ')');
  // recomendações: volta a cópia só se está igual ao que a junção gravou
  const pa = {}; ((jr.fazendas || []).find((x) => x.id === fid) || { partes_antes: [] }).partes_antes.forEach((x) => { pa[x.nome] = (pa[x.nome] || 0) + x.area_ha; });
  const soma = J.de.reduce((t, x) => t + (pa[x] || 0), 0), fatR = soma > 0 ? J.area / soma : 1;
  const haNovo = {}; J.de.forEach((x) => { haNovo[x] = (pa[x] || 0) * fatR; });
  const cmds = [], volta = [], copia = { fazenda: { id: fid, talhoes: f.talhoes }, relatorios: [], recomendacoes: [] };
  const naCopia = {};
  for (const b of bkp.recomendacoes || []) {
    naCopia[b.id] = 1;
    const cur = await env.DB.prepare('SELECT dados FROM recomendacoes WHERE id = ?').bind(b.id).first().catch(() => null);
    if (!cur) continue;
    let d0; try { d0 = JSON.parse(b.dados || '{}'); } catch (e) { continue; }
    const esperado = JSON.stringify(juntarRec(d0, J.de, J.para, haNovo, fatR, J.area));
    if (JSON.stringify(lerJSON(cur.dados)) !== esperado) { travas.push('recomendação ' + b.id + ' mudou depois da junção'); continue; }
    volta.push(b.id); copia.recomendacoes.push({ id: b.id, dados: cur.dados });
    cmds.push(env.DB.prepare("UPDATE recomendacoes SET dados = ?, atualizado_em = datetime('now') WHERE id = ?").bind(b.dados, b.id));
  }
  (await linhas('SELECT id, dados FROM recomendacoes WHERE fazenda_id = ?', fid)).forEach((x) => {
    if (!naCopia[x.id] && String(x.dados || '').indexOf('"' + J.para + '"') >= 0) travas.push('recomendação ' + x.id + ' nova com ' + J.para);
  });
  if (travas.length) { out.pulada = 'nada foi mudado: ' + travas.slice(0, 10).join('; '); return grava(); }
  // mapa da fazenda (área de agora em cada parte)
  renomear(gj, mf);
  out.partes = mf.map(([i, n]) => ({ nome: n, area_ha: Number(gj.features[i].properties.area_ha) || 0 }));
  cmds.push(env.DB.prepare("UPDATE fazendas SET talhoes = ?, resumo = NULL, atualizado_em = datetime('now') WHERE id = ?").bind(JSON.stringify(gj), fid));
  // mapa copiado nos relatórios
  out.relatorios = 0; out.relatorios_sem_posicao = 0;
  for (const b of bkp.relatorios || []) {
    const cur = await env.DB.prepare('SELECT talhoes FROM relatorios WHERE id = ?').bind(b.id).first().catch(() => null);
    if (!cur) continue;
    const g = lerJSON(cur.talhoes), m = nomesPos(lerJSON(b.talhoes), g);
    if (!m) { out.relatorios_sem_posicao++; continue; }
    if (!m.length) continue;
    renomear(g, m); out.relatorios++; copia.relatorios.push({ id: b.id, talhoes: cur.talhoes });
    cmds.push(env.DB.prepare('UPDATE relatorios SET talhoes = ? WHERE id = ?').bind(JSON.stringify(g), b.id));
  }
  out.recomendacoes = volta.length;
  // celular: sai a ordem de juntar, entra a de separar (o app novo procura o desenho mais perto)
  let lista = []; try { const a = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_LISTA).first(); lista = a ? JSON.parse(a.valor) : []; } catch (e) { lista = []; }
  lista = lista.filter((x) => x.chave !== J.chave);
  lista.push({ fazenda_id: fid, mapa: {}, separar: { de: J.para, para: J.de }, chave: S.chave });
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE_LISTA, JSON.stringify(lista)));
  out.ok = true;
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(S.chave + '-backup', JSON.stringify(copia)));
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(S.chave, JSON.stringify(out)));
  await env.DB.batch(cmds);
  await mudouDados(env).catch(() => {});
  return out;
}
