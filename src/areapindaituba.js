/* ============================================================
   areapindaituba.js — área medida de talhões da Recanto do Pindaituba (cada troca uma vez só)
   08/12/2026: TH122A = 39,203 ha e TH122B = 41,516 ha; depois TH124 = 73,947 ha (medições do consultor).
   Muda só o número da área desses dois talhões (o desenho continua o mesmo): no mapa da fazenda, no mapa
   copiado em cada relatório da fazenda e na área total da fazenda. Plantio lançado como talhão inteiro
   (soma igual à área antiga) acompanha a área nova, na mesma proporção. Nada mais muda.
   Só na fazenda do produtor Zigomar na conta do consultor (a fazenda existe em outras contas, que não mudam;
   a conta é a do administrador geral, ou a do resumo SHA-256 do e-mail, para o e-mail não ficar no código). Se não achar
   exatamente uma fazenda assim, com os dois talhões (um desenho só cada), não mexe em nada. Antes de gravar guarda o que era (config); grava tudo de uma vez.
   ============================================================ */
import { mudouDados } from './quadros.js';

const CONTA = '525c336ef8f48c8ee4a05e3224eee135d89446ad112b8f4b3e21511732c20068';   // SHA-256 do e-mail da conta do consultor
// cada troca roda uma vez (chave própria em config); a primeira já foi aplicada e só devolve o resultado guardado
const TROCAS = [
  { chave: 'area:pindaituba-122-v4-0812', nova: { TH122A: 39.203, TH122B: 41.516 } },
  { chave: 'area:pindaituba-124-v2-0812', nova: { TH124: 73.947 } }
];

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
  return out;
}
