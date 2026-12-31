/* ============================================================
   fototh02.js — correção de 31/12/2026, uma vez só: na conta do administrador, fazenda Santa Paula,
   a foto das 14:51 em -14.00440, -60.10590 ("Plantando o talhão, saiu muita folha larga…") saiu
   no TH-01 e foi tirada no TH-02. Muda só esse registro (talhão e talhao_id do TH-02 do relatório).
   Só troca se achar exatamente um registro. O status guarda só contagens e sim/não.
   ============================================================ */
const CONTA = '525c336ef8f48c8ee4a05e3224eee135d89446ad112b8f4b3e21511732c20068';   // SHA-256 do e-mail da conta
const CHAVE = 'corrige:foto-th02-3112';

async function sha256(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const semAc = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function dentro(pt, anel) {
  let d = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i], [xj, yj] = anel[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) d = !d;
  }
  return d;
}
function noTalhao(ft, pt) {
  const g = ft && ft.geometry; if (!g) return false;
  const pols = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  return pols.some((p) => p[0] && dentro(pt, p[0]));
}
const nomeT = (n) => String(n || '').toUpperCase().replace(/\s+/g, '');

export async function corrigirFotoTh02(env) {
  const ja = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  if (ja) return JSON.parse(ja.valor);
  const out = { em: new Date().toISOString() };
  const { results: us } = await env.DB.prepare('SELECT id, email FROM usuarios').all();
  const contas = [];
  for (const u of us || []) if ((await sha256(String(u.email || '').trim().toLowerCase())) === CONTA) contas.push(u.id);
  out.contas = contas.length;
  const tentativa = () => env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE + ':tentativa', JSON.stringify(out)).run().catch(() => {});
  // contagens para conferir onde parou (sem nomes): registros naquele ponto, de qualquer conta e desta conta
  const caixa = "i.lat BETWEEN -14.0050 AND -14.0038 AND i.lon BETWEEN -60.1065 AND -60.1053";
  const t = await env.DB.prepare('SELECT COUNT(*) n FROM itens i WHERE ' + caixa).first().catch(() => null);
  out.no_ponto_todas = t ? t.n : null;
  if (contas.length !== 1) { await tentativa(); return out; }
  const { results: its } = await env.DB.prepare(`SELECT i.id, i.talhao, i.lat, i.lon, i.legenda, r.id AS rel, r.fazenda, r.talhoes FROM itens i JOIN relatorios r ON r.id = i.relatorio_id
      WHERE r.usuario_id = ? AND i.lat BETWEEN -14.0050 AND -14.0038 AND i.lon BETWEEN -60.1065 AND -60.1053`).bind(contas[0]).all();
  out.no_ponto_conta = (its || []).length;
  out.no_ponto_santa_paula = (its || []).filter((x) => semAc(x.fazenda).includes('santa paula')).length;
  out.com_legenda = (its || []).filter((x) => semAc(x.legenda).includes('folha larga')).length;
  const achados = (its || []).filter((x) => semAc(x.fazenda).includes('santa paula') && semAc(x.legenda).includes('saiu muita folha larga'));
  out.achados = achados.length;
  if (achados.length !== 1) { await tentativa(); return out; }
  const x = achados[0];
  let fc = null; try { fc = JSON.parse(x.talhoes || 'null'); } catch (e) { fc = null; }
  const fts = (fc && fc.features) || [];
  const th2 = fts.filter((f) => nomeT(f.properties && f.properties.nome) === 'TH-02');
  const pt = [x.lon, x.lat];
  out.antes = x.talhao || '';
  out.gps_no_th01 = fts.some((f) => nomeT(f.properties && f.properties.nome) === 'TH-01' && noTalhao(f, pt));
  out.gps_no_th02 = th2.some((f) => noTalhao(f, pt));
  out.th02_no_mapa = th2.length > 0;
  if (!th2.length) { await tentativa(); return out; }
  const tid = (th2.find((f) => noTalhao(f, pt)) || th2[0]).properties.id || null;
  await env.DB.prepare('UPDATE itens SET talhao = ?, talhao_id = ? WHERE id = ?').bind('TH-02', tid, x.id).run();
  out.feito = true;
  await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE, JSON.stringify(out)).run();
  return out;
}
export async function statusFotoTh02(env) {
  const r = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  if (r) return JSON.parse(r.valor);
  const t = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE + ':tentativa').first().catch(() => null);
  return t ? Object.assign({ pendente: true }, JSON.parse(t.valor)) : { pendente: true };
}
