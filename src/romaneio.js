/* ============================================================
   romaneio.js — cargas da colheita (romaneio do caminhão) por talhão
   O gerente (portal) ou o consultor (painel) lança cada carga: peso bruto,
   umidade, impureza, placa, nº do romaneio e destino. O líquido sai da regra
   padrão (umidade até 14%, impureza até 1%) ou é o líquido informado pelo
   armazém. Ao terminar o talhão, a soma do líquido vira a produtividade
   (sc/ha) na tabela colheita — a mesma usada no Custo × produção e no relatório.
   Nada aqui muda as outras tabelas além da linha de colheita do próprio talhão.
   ============================================================ */

import { novoId } from './auth.js';

let pronta = null;

// tabela própria criada na primeira chamada; a coluna colheita.fonte marca o que veio do romaneio
export function garantirRom(env) {
  if (!pronta) {
    pronta = env.DB.batch([
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS romaneios (
        id          TEXT PRIMARY KEY,
        fazenda_id  TEXT NOT NULL,
        safra       TEXT NOT NULL DEFAULT '',
        talhao      TEXT NOT NULL,
        usuario_id  TEXT NOT NULL,
        data        TEXT DEFAULT '',
        placa       TEXT DEFAULT '',
        numero      TEXT DEFAULT '',
        destino     TEXT DEFAULT '',
        bruto_kg    REAL DEFAULT 0,
        umidade     REAL DEFAULT 0,
        impureza    REAL DEFAULT 0,
        modo        TEXT DEFAULT 'padrao',
        liquido_kg  REAL DEFAULT 0,
        por         TEXT DEFAULT '',
        por_id      TEXT DEFAULT '',
        criado_em   TEXT DEFAULT (datetime('now'))
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS romaneios_faz ON romaneios (usuario_id, fazenda_id, safra)')
    ]).then(async () => {
      try { await env.DB.prepare("ALTER TABLE colheita ADD COLUMN fonte TEXT DEFAULT ''").run(); } catch (e) { /* já existe */ }
    }).catch((e) => { pronta = null; throw e; });
  }
  return pronta;
}

const txt = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 200);
const num = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const dia = (v) => { const s = String(v || '').trim(); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; };
const hojeMT = () => new Date(Date.now() - 4 * 3600 * 1000).toISOString().slice(0, 10);
const amanha = () => { const d = new Date(hojeMT() + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const r1 = (x) => Math.round(x * 10) / 10;

// regra padrão: umidade acima de 14% desconta pela tabela (bruto × (100 − U) / 86); impureza acima de 1% desconta o excedente
export function liquidoPadrao(bruto, umidade, impureza) {
  let kg = Number(bruto) || 0;
  const u = Number(umidade) || 0, i = Number(impureza) || 0;
  if (u > 14) kg = kg * (100 - u) / 86;
  if (i > 1) kg = kg * (1 - (i - 1) / 100);
  return Math.max(0, kg);
}

export async function listarRomaneios(env, dono, fid, safra) {
  await garantirRom(env);
  const [r, c] = await Promise.all([
    env.DB.prepare('SELECT * FROM romaneios WHERE usuario_id = ? AND fazenda_id = ? AND safra = ? ORDER BY data, criado_em').bind(dono, fid, safra).all(),
    env.DB.prepare('SELECT talhao, sc_ha, data, fonte FROM colheita WHERE usuario_id = ? AND fazenda_id = ? AND safra = ?').bind(dono, fid, safra).all().catch(() => ({ results: [] }))
  ]);
  return { romaneios: (r.results || []).map(linha), colheita: c.results || [], destinos: await destinosDe(env, dono) };
}

function linha(x) {
  return { id: x.id, talhao: x.talhao, data: x.data || '', placa: x.placa || '', numero: x.numero || '', destino: x.destino || '',
    bruto: Number(x.bruto_kg) || 0, umidade: Number(x.umidade) || 0, impureza: Number(x.impureza) || 0, modo: x.modo || 'padrao',
    liquido: Number(x.liquido_kg) || 0, padrao: Math.round(liquidoPadrao(x.bruto_kg, x.umidade, x.impureza)), por: x.por || '' };
}

// destinos já usados pela conta (sugestões no campo)
export async function destinosDe(env, dono) {
  try {
    const { results } = await env.DB.prepare("SELECT destino, COUNT(*) AS n FROM romaneios WHERE usuario_id = ? AND destino <> '' GROUP BY destino ORDER BY n DESC LIMIT 30").bind(dono).all();
    return (results || []).map((x) => x.destino);
  } catch (e) { return []; }
}

// lança uma carga. o = { dono, fid, areas, safra, por, porId }; b = o que veio do formulário
export async function lancarCarga(env, o, b) {
  await garantirRom(env);
  const talhao = txt(b.talhao, 80);
  if (!(talhao in o.areas)) return { erro: 'talhão não encontrado no mapa da fazenda' };
  const regId = txt(b.reg_id, 40);
  if (regId) {
    const ja = await env.DB.prepare('SELECT id FROM romaneios WHERE id = ? AND usuario_id = ?').bind(regId, o.dono).first();
    if (ja) return { ok: true, id: regId, repetido: true };   // o mesmo envio de novo (toque duplo, rede): não duplica
  }
  const d = dia(b.data), data = d && d <= amanha() ? d : hojeMT();
  const bruto = Math.round(num(b.bruto));
  if (!(bruto >= 100 && bruto <= 100000)) return { erro: 'o peso bruto deve ficar entre 100 e 100.000 kg' };
  const umidade = r1(num(b.umidade)), impureza = r1(num(b.impureza));
  if (!(umidade >= 0 && umidade <= 40)) return { erro: 'umidade deve ficar entre 0 e 40%' };
  if (!(impureza >= 0 && impureza <= 30)) return { erro: 'impureza deve ficar entre 0 e 30%' };
  const modo = b.modo === 'armazem' ? 'armazem' : 'padrao';
  let liq = Math.round(liquidoPadrao(bruto, umidade, impureza));
  if (modo === 'armazem') {
    liq = Math.round(num(b.liquido));
    if (!(liq > 0 && liq <= bruto)) return { erro: 'o líquido do armazém deve ser maior que zero e até o peso bruto' };
  }
  const id = regId || novoId('rm');
  await env.DB.prepare(`INSERT INTO romaneios (id, fazenda_id, safra, talhao, usuario_id, data, placa, numero, destino, bruto_kg, umidade, impureza, modo, liquido_kg, por, por_id)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(id, o.fid, o.safra, talhao, o.dono, data, txt(b.placa, 12).toUpperCase(), txt(b.numero, 30), txt(b.destino, 60),
      bruto, umidade, impureza, modo, liq, txt(o.por, 80), txt(o.porId, 60)).run();
  await recalcular(env, o, talhao);
  return { ok: true, id, liquido: liq, data };
}

export async function apagarCarga(env, o, id) {
  await garantirRom(env);
  const r = await env.DB.prepare('SELECT talhao, safra FROM romaneios WHERE id = ? AND usuario_id = ? AND fazenda_id = ?').bind(txt(id, 60), o.dono, o.fid).first();
  if (!r) return { ok: true, apagado: false };
  await env.DB.prepare('DELETE FROM romaneios WHERE id = ? AND usuario_id = ?').bind(txt(id, 60), o.dono).run();
  await recalcular(env, Object.assign({}, o, { safra: r.safra }), r.talhao);
  return { ok: true, apagado: true };
}

// terminou de colher o talhão: a soma do líquido das cargas vira sc/ha na colheita. fechar=false reabre (tira o que veio do romaneio)
export async function fecharTalhao(env, o, talhao, fechar) {
  await garantirRom(env);
  talhao = txt(talhao, 80);
  if (!(talhao in o.areas)) return { erro: 'talhão não encontrado no mapa da fazenda' };
  if (!fechar) {
    await env.DB.prepare("DELETE FROM colheita WHERE fazenda_id = ? AND safra = ? AND talhao = ? AND usuario_id = ? AND fonte = 'romaneio'").bind(o.fid, o.safra, talhao, o.dono).run();
    return { ok: true, fechado: false };
  }
  const t = await totalTalhao(env, o, talhao);
  const area = Number(o.areas[talhao]) || 0;
  if (!t.kg) return { erro: 'lance pelo menos uma carga deste talhão antes de terminar' };
  if (!(area > 0)) return { erro: 'talhão sem área no mapa' };
  const sc = r1(t.kg / 60 / area);
  await env.DB.prepare(`INSERT INTO colheita (fazenda_id, safra, talhao, usuario_id, sc_ha, data, fonte, atualizado_em) VALUES (?,?,?,?,?,?,'romaneio',datetime('now'))
      ON CONFLICT(fazenda_id, safra, talhao) DO UPDATE SET sc_ha = excluded.sc_ha, data = excluded.data, fonte = 'romaneio', atualizado_em = datetime('now')
      WHERE colheita.usuario_id = excluded.usuario_id`).bind(o.fid, o.safra, talhao, o.dono, sc, t.ult).run();
  return { ok: true, fechado: true, sc_ha: sc };
}

async function totalTalhao(env, o, talhao) {
  const r = await env.DB.prepare('SELECT SUM(liquido_kg) AS kg, MAX(data) AS ult FROM romaneios WHERE usuario_id = ? AND fazenda_id = ? AND safra = ? AND talhao = ?')
    .bind(o.dono, o.fid, o.safra, talhao).first();
  return { kg: (r && Number(r.kg)) || 0, ult: (r && r.ult) || '' };
}

// carga lançada ou apagada num talhão já terminado pelo romaneio: atualiza o sc/ha (o valor digitado à mão pelo consultor não muda)
async function recalcular(env, o, talhao) {
  const c = await env.DB.prepare('SELECT fonte FROM colheita WHERE fazenda_id = ? AND safra = ? AND talhao = ? AND usuario_id = ?').bind(o.fid, o.safra, talhao, o.dono).first().catch(() => null);
  if (!c || c.fonte !== 'romaneio') return;
  const t = await totalTalhao(env, o, talhao), area = Number(o.areas[talhao]) || 0;
  if (!t.kg || !(area > 0)) {
    await env.DB.prepare("DELETE FROM colheita WHERE fazenda_id = ? AND safra = ? AND talhao = ? AND usuario_id = ? AND fonte = 'romaneio'").bind(o.fid, o.safra, talhao, o.dono).run();
    return;
  }
  await env.DB.prepare("UPDATE colheita SET sc_ha = ?, data = ?, atualizado_em = datetime('now') WHERE fazenda_id = ? AND safra = ? AND talhao = ? AND usuario_id = ? AND fonte = 'romaneio'")
    .bind(r1(t.kg / 60 / area), t.ult, o.fid, o.safra, talhao, o.dono).run();
}
