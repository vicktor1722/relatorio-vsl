/* ============================================================
   vitrinecp.js — novo desenho do talhão VITRINE da fazenda CENTRO DE PESQUISA (produtor VSL PESQUISA)
   Pedido do consultor em 07/12/2026: trocar o polígono do VITRINE pelas 20 faixas do KML "VITRINE.kml".
   Roda uma vez só. Só muda a geometria (e a área) do VITRINE no mapa da fazenda: o nome continua o mesmo,
   então plantio, aplicações, registros, colheita e romaneio lançados no VITRINE continuam ligados a ele.
   Os outros talhões, as outras fazendas e as outras contas não mudam. Os relatórios já feitos guardam o
   mapa da época e não mudam. Confere antes: uma fazenda só com esse nome e esse produtor, um VITRINE só,
   e as faixas novas no mesmo lugar do VITRINE atual (menos de 300 m); senão não mexe e registra o motivo.
   ============================================================ */
import { mudouDados } from './quadros.js';
import { areaHa } from './kml.js';

const CHAVE = 'mapa:vitrine-cp-0712';
const FAZENDA = 'centro de pesquisa', PRODUTOR = 'vsl pesquisa', TALHAO = 'vitrine';
// as 20 faixas do KML (lon, lat)
const ANEIS = [
  [[-59.4037449997077,-15.1840776245558],[-59.4036692113528,-15.1846146226586],[-59.4038074863717,-15.1846327618324],[-59.4038832743687,-15.1840957637337],[-59.4037449997077,-15.1840776245558]],
  [[-59.4039109293022,-15.1840993915587],[-59.4038351413767,-15.1846363896565],[-59.4039734164086,-15.184654528724],[-59.4040492039761,-15.1841175306304],[-59.4039109293022,-15.1840993915587]],
  [[-59.4040768589121,-15.1841211584341],[-59.4040010714162,-15.1846581565269],[-59.404139346461,-15.1846762954882],[-59.4042151335989,-15.1841392973997],[-59.4040768589121,-15.1841211584341]],
  [[-59.4042427885376,-15.1841429251822],[-59.4041670014712,-15.1846799232698],[-59.4043052765288,-15.184698062125],[-59.4043810632373,-15.1841610640415],[-59.4042427885376,-15.1841429251822]],
  [[-59.4044087181786,-15.1841646918028],[-59.4043329315417,-15.1847016898854],[-59.4044712066122,-15.1847198286343],[-59.4045469928912,-15.1841828305559],[-59.4044087181786,-15.1841646918028]],
  [[-59.404574647835,-15.1841864582959],[-59.4044988616276,-15.1847234563735],[-59.4046371367111,-15.1847415950162],[-59.4047129225605,-15.1842045969429],[-59.404574647835,-15.1841864582959]],
  [[-59.4047405775069,-15.1842082246617],[-59.4046647917291,-15.1847452227341],[-59.4048030668255,-15.1847633612706],[-59.4048788522454,-15.1842263632024],[-59.4047405775069,-15.1842082246617]],
  [[-59.4049065071944,-15.1842299909],[-59.404830721846,-15.1847669889673],[-59.4049689969553,-15.1847851273976],[-59.4050447819458,-15.1842481293345],[-59.4049065071944,-15.1842299909]],
  [[-59.4050724368973,-15.1842517570108],[-59.4049966519785,-15.1847887550731],[-59.4051349271007,-15.1848068933972],[-59.4052107116616,-15.1842698953392],[-59.4050724368973,-15.1842517570108]],
  [[-59.4035790701287,-15.1840558574254],[-59.4035032813443,-15.1845928555334],[-59.4036415563503,-15.1846109948133],[-59.4037173447768,-15.1840739967096],[-59.4035790701287,-15.1840558574254]],
  [[-59.4022516340552,-15.1838817157952],[-59.4021758418349,-15.1844187139435],[-59.4023141167374,-15.184436854073],[-59.4023899085999,-15.1838998559289],[-59.4022516340552,-15.1838817157952]],
  [[-59.4024175635101,-15.183903483945],[-59.4023417717192,-15.1844404820882],[-59.4024800466348,-15.1844586221115],[-59.4025558380678,-15.1839216239724],[-59.4024175635101,-15.183903483945]],
  [[-59.4025834929806,-15.1839252519673],[-59.4025077016192,-15.1844622501056],[-59.4026459765476,-15.1844803900227],[-59.4027217675511,-15.1839433918886],[-59.4025834929806,-15.1839252519673]],
  [[-59.4027494224665,-15.1839470198623],[-59.4026736315346,-15.1844840179954],[-59.4028119064759,-15.1845021578063],[-59.4028876970499,-15.1839651596773],[-59.4027494224665,-15.1839470198623]],
  [[-59.4029153519679,-15.1839687876297],[-59.4028395614655,-15.1845057857579],[-59.4029778364198,-15.1845239254626],[-59.4030536265643,-15.1839869273386],[-59.4029153519679,-15.1839687876297]],
  [[-59.4030812814849,-15.1839905552698],[-59.403005491412,-15.1845275533929],[-59.4031437663792,-15.1845456929914],[-59.4032195560942,-15.1840086948725],[-59.4030812814849,-15.1839905552698]],
  [[-59.4032472110173,-15.1840123227824],[-59.4031714213739,-15.1845493209005],[-59.403309696354,-15.1845674603928],[-59.4033854856396,-15.184030462279],[-59.4032472110173,-15.1840123227824]],
  [[-59.4034131405653,-15.1840340901676],[-59.4033373513514,-15.1845710882807],[-59.4034756263444,-15.1845892276668],[-59.4035514152004,-15.184052229558],[-59.4034131405653,-15.1840340901676]],
  [[-59.4020857046159,-15.183859947518],[-59.402009911966,-15.1843969456713],[-59.4021481868556,-15.184415085907],[-59.4022239791476,-15.1838780877578],[-59.4020857046159,-15.183859947518]],
  [[-59.401919775192,-15.1838381791133],[-59.4018439821126,-15.1843751772717],[-59.4019822569893,-15.1843933176135],[-59.4020580497108,-15.1838563194594],[-59.401919775192,-15.1838381791133]]
];

const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
const PROPS = ['nome', 'name', 'Name', 'NOME'];
const nomeFt = (ft) => { const p = (ft && ft.properties) || {}; for (const k of PROPS) if (typeof p[k] === 'string' && p[k].trim()) return p[k].trim(); return ''; };
const poligonos = (g) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);
function centro(polys) { let sx = 0, sy = 0, n = 0; polys.forEach((pl) => (pl[0] || []).forEach((q) => { sx += q[0]; sy += q[1]; n++; })); return n ? [sx / n, sy / n] : [0, 0]; }
function metros(a, b) { const R = 6371000, r = Math.PI / 180, dx = (b[0] - a[0]) * r * Math.cos(((a[1] + b[1]) / 2) * r), dy = (b[1] - a[1]) * r; return Math.round(R * Math.hypot(dx, dy)); }

export async function trocarVitrineCP(env) {
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  const out = { em: new Date().toISOString() };
  const grava = async () => { await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE, JSON.stringify(out)).run(); return out; };
  try { await env.DB.prepare('ALTER TABLE fazendas ADD COLUMN resumo TEXT').run(); } catch (e) { /* já existe */ }
  const { results } = await env.DB.prepare(`SELECT f.id, f.nome, f.area_ha, f.talhoes, p.nome AS produtor FROM fazendas f LEFT JOIN produtores p ON p.id = f.produtor_id
      WHERE lower(trim(f.nome)) = ?`).bind(FAZENDA).all();
  const cands = (results || []).filter((f) => norm(f.produtor) === PRODUTOR);
  if (cands.length !== 1) { out.pulada = cands.length + ' fazenda(s) CENTRO DE PESQUISA do produtor VSL PESQUISA (esperado 1)'; return grava(); }
  const f = cands[0];
  out.fazenda = f.id;
  let gj = null; try { gj = JSON.parse(f.talhoes || 'null'); } catch (e) { gj = null; }
  const feats = (gj && gj.features) || [];
  const vs = feats.filter((ft) => norm(nomeFt(ft)) === TALHAO);
  if (vs.length !== 1) { out.pulada = vs.length + ' talhão(ões) VITRINE no mapa (esperado 1)'; return grava(); }
  const ft = vs[0], velhos = poligonos(ft.geometry), novos = ANEIS.map((a) => [a]);
  const dist = metros(centro(velhos), centro(novos));
  out.antes = { partes: velhos.length, area_ha: Number(ft.properties.area_ha) || areaHa(velhos) };
  if (!velhos.length || dist > 300) { out.pulada = 'as faixas novas estão a ' + dist + ' m do VITRINE atual'; return grava(); }
  const area = areaHa(novos);
  ft.geometry = { type: 'MultiPolygon', coordinates: novos };
  ft.properties.area_ha = area;
  ft.properties.n_partes = novos.length;
  out.depois = { partes: novos.length, area_ha: area, distancia_m: dist };
  // área da fazenda: tira a do VITRINE antigo e põe a do novo
  const aF = Number(f.area_ha) || 0, novaF = aF > 0 ? Math.round((aF - out.antes.area_ha + area) * 100) / 100 : aF;
  await env.DB.prepare("UPDATE fazendas SET talhoes = ?, area_ha = ?, resumo = NULL, atualizado_em = datetime('now') WHERE id = ?").bind(JSON.stringify(gj), novaF, f.id).run();
  out.area_fazenda = { antes: aF, depois: novaF };
  await mudouDados(env).catch(() => {});
  return grava();
}

export async function statusVitrineCP(env) {
  const c = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  return c ? JSON.parse(c.valor) : { feito: false };
}
