/* ============================================================
   areapindaituba.js — área medida de dois talhões (uma vez só)
   Recanto do Pindaituba: TH122A = 39,203 ha e TH122B = 41,516 ha (medição do consultor, 08/12/2026).
   Muda só o número da área desses dois talhões (o desenho continua o mesmo): no mapa da fazenda, no mapa
   copiado em cada relatório da fazenda e na área total da fazenda. Plantio lançado como talhão inteiro
   (soma igual à área antiga) acompanha a área nova, na mesma proporção. Nada mais muda.
   Se não achar exatamente uma fazenda com os dois talhões (um desenho só para cada nome), não mexe em nada
   e registra o motivo. Antes de gravar guarda o que era (config); grava tudo de uma vez.
   ============================================================ */
import { mudouDados } from './quadros.js';

const CHAVE = 'area:pindaituba-122-0812';
const NOVA = { TH122A: 39.203, TH122B: 41.516 };

const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const nomeFt = (ft) => { const p = (ft && ft.properties) || {}; return String(p.nome || p.name || p.Name || p.NOME || '').trim(); };
const r4 = (x) => Math.round(x * 10000) / 10000;
const r2 = (x) => Math.round(x * 100) / 100;
const lerJSON = (t) => { try { return JSON.parse(t || 'null'); } catch (e) { return null; } };
const somaHa = (l) => (Array.isArray(l) ? l.reduce((s, x) => s + ((x && Number(x.ha)) || 0), 0) : 0);
const escala = (l, f) => l.map((x) => (x && typeof x === 'object' && Number(x.ha) > 0 ? Object.assign({}, x, { ha: r4(Number(x.ha) * f) }) : x));

// troca a área dos dois talhões num mapa; devolve quantos mudaram
function trocarAreas(gj) {
  let n = 0;
  ((gj && gj.features) || []).forEach((ft) => {
    const k = norm(nomeFt(ft));
    if (Object.prototype.hasOwnProperty.call(NOVA, k) && ft.properties) { ft.properties.area_ha = NOVA[k]; n++; }
  });
  return n;
}

export async function aplicarAreaPindaituba(env) {
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  const out = { em: new Date().toISOString(), nova: NOVA };
  const grava = (o) => env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE, JSON.stringify(o)).run();

  const { results } = await env.DB.prepare("SELECT id, nome, talhoes, area_ha FROM fazendas WHERE upper(nome) LIKE '%RECANTO%' AND upper(nome) LIKE '%PINDAITUBA%'").all();
  const achadas = [];
  for (const f of results || []) {
    const gj = lerJSON(f.talhoes);
    const feats = (gj && gj.features) || [];
    const cont = {}; feats.forEach((ft) => { const k = norm(nomeFt(ft)); if (NOVA[k]) cont[k] = (cont[k] || 0) + 1; });
    if (cont.TH122A || cont.TH122B) achadas.push({ f, gj, cont });
  }
  if (achadas.length !== 1) { out.pulada = achadas.length ? 'mais de uma fazenda com TH122A/TH122B: nada foi mudado' : 'fazenda com TH122A/TH122B não encontrada'; await grava(out); return out; }
  const { f, gj, cont } = achadas[0];
  if (cont.TH122A !== 1 || cont.TH122B !== 1) { out.pulada = 'cada talhão precisa ter um desenho só (TH122A: ' + (cont.TH122A || 0) + ', TH122B: ' + (cont.TH122B || 0) + '): nada foi mudado'; await grava(out); return out; }

  const feats = gj.features;
  const antes = {}, nomes = {};
  feats.forEach((ft) => { const k = norm(nomeFt(ft)); if (NOVA[k]) { antes[k] = Number(ft.properties.area_ha) || 0; nomes[k] = nomeFt(ft); } });
  trocarAreas(gj);
  const areaFaz = r2(feats.reduce((s, ft) => s + ((ft.properties && Number(ft.properties.area_ha)) || 0), 0));
  out.fazenda = { id: f.id, nome: f.nome, area_antes: f.area_ha, area_depois: areaFaz };
  out.talhoes = Object.keys(NOVA).map((k) => ({ nome: nomes[k], antes: antes[k], depois: NOVA[k] }));

  const bkp = { fazenda: { id: f.id, talhoes: f.talhoes, area_ha: f.area_ha }, relatorios: [], plantio: [] };
  const cmds = [env.DB.prepare("UPDATE fazendas SET talhoes = ?, area_ha = ?, resumo = NULL, atualizado_em = datetime('now') WHERE id = ?").bind(JSON.stringify(gj), areaFaz, f.id)];

  // mapa copiado em cada relatório da fazenda
  const rels = (await env.DB.prepare('SELECT id, talhoes FROM relatorios WHERE fazenda_id = ?').bind(f.id).all()).results || [];
  out.relatorios = 0;
  rels.forEach((x) => {
    const g = lerJSON(x.talhoes);
    if (g && trocarAreas(g)) { out.relatorios++; bkp.relatorios.push({ id: x.id, talhoes: x.talhoes }); cmds.push(env.DB.prepare('UPDATE relatorios SET talhoes = ? WHERE id = ?').bind(JSON.stringify(g), x.id)); }
  });

  // plantio lançado como talhão inteiro acompanha a área nova
  out.plantio = [];
  const nomesTal = Object.keys(nomes).map((k) => nomes[k]);
  const pla = (await env.DB.prepare('SELECT * FROM plantio WHERE fazenda_id = ? AND talhao IN (?, ?)').bind(f.id, nomesTal[0], nomesTal[1]).all().catch(() => ({ results: [] }))).results || [];
  pla.forEach((r) => {
    const k = norm(r.talhao), old = antes[k], fat = old > 0 ? NOVA[k] / old : 1;
    const lanc = lerJSON(r.lanc), partes = lerJSON(r.partes);
    const inteiro = (l) => Array.isArray(l) && l.length && Math.abs(somaHa(l) - old) <= 0.05;
    const set = [], args = [];
    if (inteiro(lanc)) { set.push('lanc = ?'); args.push(JSON.stringify(escala(lanc, fat))); }
    if (inteiro(partes)) { set.push('partes = ?'); args.push(JSON.stringify(escala(partes, fat))); }
    out.plantio.push({ talhao: r.talhao, safra: r.safra, ajustado: set.length > 0 });
    if (!set.length) return;
    bkp.plantio.push({ safra: r.safra, talhao: r.talhao, lanc: r.lanc, partes: r.partes });
    cmds.push(env.DB.prepare('UPDATE plantio SET ' + set.join(', ') + ' WHERE fazenda_id = ? AND safra = ? AND talhao = ?').bind(...args, f.id, r.safra, r.talhao));
  });

  out.ok = true;
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE + '-backup', JSON.stringify(bkp)));
  cmds.push(env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE, JSON.stringify(out)));
  await env.DB.batch(cmds);
  await mudouDados(env).catch(() => {});   // painel e portal remontam os quadros
  return out;
}

export async function statusAreaPindaituba(env) {
  const c = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  if (!c) return { pendente: true };
  const o = JSON.parse(c.valor);
  if (o.fazenda) o.fazenda = { area_antes: o.fazenda.area_antes, area_depois: o.fazenda.area_depois };   // sem id/nome na rota pública
  return o;
}
