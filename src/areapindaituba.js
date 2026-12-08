/* ============================================================
   areapindaituba.js — área medida de talhões da Recanto do Pindaituba (cada troca uma vez só)
   08/12/2026: TH122A = 39,203 ha e TH122B = 41,516 ha (medições do consultor). TH124: no mapa estava dividido
   em TH-124A e TH-124B (a estrada passa no meio); a pedido do consultor vira um talhão só, TH-124, com os dois
   lados e 73,947 ha no total (juntarTalhoes, mais abaixo).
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
const JUNTAR = { chave: 'area:pindaituba-124-junta-0812', de: ['TH-124A', 'TH-124B'], para: 'TH-124', area: 73.947 };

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
  return out;
}

/* ---------------- juntar talhões num só (mesmo nome = um talhão com partes) ----------------
   Os desenhos de J.de passam a se chamar J.para (cada um continua um desenho, como as partes de um talhão);
   a área de cada parte fica proporcional à de hoje, somando J.area. Plantio, colheita, chuva por talhão,
   recomendações, fotos dos relatórios e o mapa copiado nos relatórios passam para J.para. Se houver
   conflito (os dois com lançamento na mesma safra ou no mesmo dia, ou a mesma recomendação marcando os dois
   de jeitos diferentes), não mexe em nada e registra o motivo. Mesma trava de fazenda e conta das trocas acima. */
function temAmbas(v, a, b) {
  if (Array.isArray(v)) return v.some((x) => temAmbas(x, a, b));
  if (v && typeof v === 'object') return (Object.prototype.hasOwnProperty.call(v, a) && Object.prototype.hasOwnProperty.call(v, b)) || Object.keys(v).some((k) => temAmbas(v[k], a, b));
  return false;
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
  recs.forEach((x) => {
    let d; try { d = JSON.parse(x.dados || '{}'); } catch (e) { return; }
    if (temAmbas(d, J.de[0], J.de[1])) { conflito.push('recomendação ' + x.id); return; }
    let n = d; J.de.forEach((de) => { n = trocarRec(n, de, J.para, ''); }); n = semRepetir(n, '');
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
  const bkp = { fazenda: { id: fid, talhoes: f.talhoes, area_ha: f.area_ha }, relatorios: [], recomendacoes: recsMud.map((x) => ({ id: x.id, dados: x.antes })) };
  const cmds = [env.DB.prepare("UPDATE fazendas SET talhoes = ?, area_ha = ?, resumo = NULL, atualizado_em = datetime('now') WHERE id = ?").bind(JSON.stringify(gj), areaFaz, fid)];
  const rels = await linhas('SELECT id, talhoes FROM relatorios WHERE fazenda_id = ?', fid);
  r.relatorios = 0;
  rels.forEach((x) => {
    const g = lerJSON(x.talhoes);
    if (g && renomearGeo(g, J.de, J.para, fat)) { r.relatorios++; bkp.relatorios.push({ id: x.id, talhoes: x.talhoes }); cmds.push(env.DB.prepare('UPDATE relatorios SET talhoes = ? WHERE id = ?').bind(JSON.stringify(g), x.id)); }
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
  lista.push({ fazenda_id: fid, mapa, chave: J.chave });
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE_LISTA, JSON.stringify(lista)));
  out.ok = true; out.mudadas = 1;
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(J.chave + '-backup', JSON.stringify(bkp)));
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(J.chave, JSON.stringify(out)));
  await env.DB.batch(cmds);
  await mudouDados(env).catch(() => {});
  return out;
}
