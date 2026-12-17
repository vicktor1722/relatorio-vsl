/* ============================================================
   diagsan.js — consulta temporária (só leitura, protegida por chave): fazenda que trocou o KML e
   ficou com plantio, aplicações e registros nos nomes antigos dos talhões. Mostra os nomes do mapa
   atual, os nomes antigos que ainda têm lançamentos e a ligação proposta pela posição no mapa
   (desenho antigo guardado nos relatórios). Não muda nada.
   ============================================================ */
import { areaHa } from './kml.js';
const CHAVE_H = 'a19faf182ac922b024f410657a80e377c5f0938481f4c57f177b67f87580948c';
async function sha(t) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))).map((b) => b.toString(16).padStart(2, '0')).join(''); }
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const PROPS = ['nome', 'name', 'Name', 'NOME'];
const nomeFt = (ft) => { const p = (ft && ft.properties) || {}; for (const k of PROPS) if (typeof p[k] === 'string' && p[k].trim()) return p[k].trim(); return ''; };
const polys = (g) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);
function centro(ps) { let sx = 0, sy = 0, n = 0; ps.forEach((pl) => (pl[0] || []).forEach((q) => { sx += q[0]; sy += q[1]; n++; })); return n ? [sx / n, sy / n] : [0, 0]; }
function metros(a, b) { const R = 6371000, r = Math.PI / 180, dx = (b[0] - a[0]) * r * Math.cos(((a[1] + b[1]) / 2) * r), dy = (b[1] - a[1]) * r; return Math.round(R * Math.hypot(dx, dy)); }
function dentroAnel(x, y, rg) { let d = false; for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) { const xi = rg[i][0], yi = rg[i][1], xj = rg[j][0], yj = rg[j][1]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; }
const dentro = (ps, x, y) => ps.some((pl) => pl.length && dentroAnel(x, y, pl[0]) && !pl.slice(1).some((h) => dentroAnel(x, y, h)));
// fração do talhão antigo que cai dentro do novo (amostra em grade)
function sobrepoe(pa, pb) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  pa.forEach((pl) => (pl[0] || []).forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }));
  let n = 0, k = 0; const N = 30;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = x0 + (x1 - x0) * (i + .5) / N, y = y0 + (y1 - y0) * (j + .5) / N; if (!dentro(pa, x, y)) continue; n++; if (dentro(pb, x, y)) k++; }
  return n ? Math.round(k / n * 100) : 0;
}
const feats = (s) => { try { const g = JSON.parse(s || 'null'); return (g && g.features) || []; } catch (e) { return []; } };
const resumoFt = (ft) => { const ps = polys(ft.geometry); return { nome: nomeFt(ft), ha: Math.round((areaHa ? areaHa(ps) : 0) * 100) / 100, ps }; };

export async function consultaSanIgnacio(env, k) {
  if (!k || (await sha(k)) !== CHAVE_H) return null;
  const { results: fz } = await env.DB.prepare("SELECT f.id, f.nome, f.usuario_id, f.produtor_id, f.talhoes, f.atualizado_em, u.nome AS conta, p.nome AS produtor FROM fazendas f LEFT JOIN usuarios u ON u.id = f.usuario_id LEFT JOIN produtores p ON p.id = f.produtor_id").all();
  const cand = (fz || []).filter((f) => /ignac/.test(norm(f.nome)));
  const out = { candidatas: cand.map((f) => ({ id: f.id, nome: f.nome, conta: f.conta, produtor: f.produtor, atualizado: f.atualizado_em, talhoes: feats(f.talhoes).length })) };
  const f = cand.filter((x) => /rede ?agro/.test(norm(x.conta)))[0] || (cand.length === 1 ? cand[0] : null);
  if (!f) return out;
  out.fazenda = f.id;
  const atual = feats(f.talhoes).map(resumoFt);
  const nomesAtual = new Set(atual.map((x) => x.nome));
  out.mapa_atual = atual.map((x) => x.nome + ' ' + x.ha);
  // nomes com lançamentos que não estão no mapa atual
  const orf = {};
  const conta = async (t, sql, b) => { const r = await env.DB.prepare(sql).bind(...b).all().catch(() => ({ results: [] })); (r.results || []).forEach((x) => { if (!nomesAtual.has(x.talhao)) { orf[x.talhao] = orf[x.talhao] || {}; orf[x.talhao][t] = x.n; } }); };
  await conta('plantio', 'SELECT talhao, COUNT(*) n FROM plantio WHERE fazenda_id = ? GROUP BY talhao', [f.id]);
  await conta('colheita', 'SELECT talhao, COUNT(*) n FROM colheita WHERE fazenda_id = ? GROUP BY talhao', [f.id]);
  await conta('chuva', 'SELECT talhao, COUNT(*) n FROM chuva_talhao WHERE fazenda_id = ? GROUP BY talhao', [f.id]);
  await conta('registros', 'SELECT talhao, COUNT(*) n FROM itens WHERE relatorio_id IN (SELECT id FROM relatorios WHERE fazenda_id = ?) AND talhao IS NOT NULL GROUP BY talhao', [f.id]);
  const recs = (await env.DB.prepare('SELECT dados FROM recomendacoes WHERE fazenda_id = ?').bind(f.id).all().catch(() => ({ results: [] }))).results || [];
  recs.forEach((r) => { let d = {}; try { d = JSON.parse(r.dados || '{}'); } catch (e) {} (Array.isArray(d.tal) ? d.tal : []).forEach((t) => { if (!nomesAtual.has(t)) { orf[t] = orf[t] || {}; orf[t].recs = (orf[t].recs || 0) + 1; } }); });
  out.nomes_antigos_com_dados = orf;
  // desenhos antigos guardados nos relatórios (o mais recente que tenha os nomes antigos)
  const rels = (await env.DB.prepare('SELECT id, data_inicio, criado_em, talhoes FROM relatorios WHERE fazenda_id = ? ORDER BY criado_em DESC').bind(f.id).all()).results || [];
  out.relatorios = rels.map((r) => ({ id: String(r.id).slice(0, 6), data: r.data_inicio, n: feats(r.talhoes).length, nomes_antigos: feats(r.talhoes).filter((ft) => orf[nomeFt(ft)]).length }));
  const velho = {};
  rels.slice().reverse().forEach((r) => feats(r.talhoes).forEach((ft) => { const x = resumoFt(ft); if (orf[x.nome]) velho[x.nome] = x; }));   // fica o desenho mais recente de cada nome
  out.ligacao = Object.keys(orf).sort().map((nome) => {
    const v = velho[nome];
    if (!v) return { antigo: nome, sem_desenho: true };
    const c = centro(v.ps);
    const l = atual.map((a) => ({ novo: a.nome, ha: a.ha, dentro_pct: sobrepoe(v.ps, a.ps), dist_m: metros(c, centro(a.ps)) })).filter((x) => x.dentro_pct > 0 || x.dist_m < 400).sort((a, b) => b.dentro_pct - a.dentro_pct || a.dist_m - b.dist_m).slice(0, 3);
    return { antigo: nome, ha: v.ha, opcoes: l };
  });
  return out;
}
