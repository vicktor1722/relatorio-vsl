/* ============================================================
   push.js — aviso no celular (tela de bloqueio) das próximas aplicações
   Web Push padrão: o app (instalado na tela de início) assina com a chave
   pública VAPID; todo dia de manhã o cron do Worker monta a lista de cada conta
   e manda uma notificação cifrada (aes128gcm, RFC 8291) para cada aparelho.
   As chaves VAPID são criadas sozinhas na primeira vez e ficam na tabela config.
   ============================================================ */

import { modulosDe } from './agro.js';
import { safraPadrao } from './safras.js';

const json = (o, status) => new Response(JSON.stringify(o), {
  status: status || 200,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});

/* ---------------- base64url e bytes ---------------- */
function b64u(buf) {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function deB64u(str) {
  const s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function juntar(...partes) {
  const tot = partes.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(tot);
  let pos = 0;
  partes.forEach((p) => { out.set(p, pos); pos += p.length; });
  return out;
}
const utf8 = (s) => new TextEncoder().encode(s);

/* ---------------- tabela ---------------- */
let pronta = null;
export function garantirPush(env) { return garantir(env); }
function garantir(env) {
  if (!pronta) {
    pronta = env.DB.prepare(`CREATE TABLE IF NOT EXISTS push_assinaturas (
        endpoint    TEXT PRIMARY KEY,
        usuario_id  TEXT NOT NULL,
        p256dh      TEXT NOT NULL,
        auth        TEXT NOT NULL,
        criado_em   TEXT DEFAULT (datetime('now')),
        ultimo_envio TEXT DEFAULT ''
      )`).run().catch((e) => { pronta = null; throw e; });
  }
  return pronta;
}

/* ---------------- chaves VAPID ---------------- */
async function cfg(env, chave) {
  const r = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(chave).first();
  return r ? r.valor : null;
}
let vapid = null;
async function chaves(env) {
  if (vapid) return vapid;
  let priv = await cfg(env, 'vapid_privada'), pub = await cfg(env, 'vapid_publica');
  if (!priv || !pub) {
    const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const jwk = JSON.stringify(await crypto.subtle.exportKey('jwk', par.privateKey));
    const raw = b64u(await crypto.subtle.exportKey('raw', par.publicKey));
    // dois pedidos ao mesmo tempo: fica o primeiro que gravou
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO config (chave, valor) VALUES ('vapid_privada', ?)").bind(jwk),
      env.DB.prepare("INSERT OR IGNORE INTO config (chave, valor) VALUES ('vapid_publica', ?)").bind(raw)
    ]);
    priv = await cfg(env, 'vapid_privada'); pub = await cfg(env, 'vapid_publica');
  }
  const chave = await crypto.subtle.importKey('jwk', JSON.parse(priv), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  vapid = { publica: pub, privada: chave };
  return vapid;
}

export async function chavePublica(env) { return (await chaves(env)).publica; }

async function cabecalhoVapid(env, endpoint) {
  const v = await chaves(env);
  const aud = new URL(endpoint).origin;
  const cab = b64u(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const corpo = b64u(utf8(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:contato@amvs.ia.br' })));
  const ass = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, v.privada, utf8(cab + '.' + corpo));
  return 'vapid t=' + cab + '.' + corpo + '.' + b64u(ass) + ', k=' + v.publica;
}

/* ---------------- cifra (RFC 8291, aes128gcm) ---------------- */
async function hkdf(sal, ikm, info, bytes) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, bytes * 8));
}
export async function cifrar(p256dh, auth, texto) {
  const uaPub = deB64u(p256dh), segredo = deB64u(auth);
  const efemera = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', efemera.publicKey));
  const uaChave = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaChave }, efemera.privateKey, 256));
  const ikm = await hkdf(segredo, ecdh, juntar(utf8('WebPush: info\0'), uaPub, asPub), 32);
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sal, ikm, utf8('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(sal, ikm, utf8('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, juntar(utf8(texto), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);   // 4096
  return juntar(sal, rs, new Uint8Array([asPub.length]), asPub, cifrado);
}

// devolve o status HTTP do serviço de push (201 = entregue; 404/410 = assinatura morta)
export async function enviarPush(env, sub, msg) {
  const corpo = await cifrar(sub.p256dh, sub.auth, JSON.stringify(msg));
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await cabecalhoVapid(env, sub.endpoint),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '86400',
      Urgency: 'high'
    },
    body: corpo
  });
  return r.status;
}

/* ---------------- próximas aplicações de uma conta ---------------- */
const FEM = /^(Dessecação|Adubação|Outra)/;
const ordTxt = (op, n) => (/^\s*\d+\s*[ºª°]/.test(op || '') ? op : n + (FEM.test(op) ? 'ª ' : 'º ') + op);   // operação que já traz o número fica como está
function hojeMT() { return new Date(Date.now() - 4 * 3600 * 1000).toISOString().slice(0, 10); }
function somaDias(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function difDias(a, b) { return Math.round((new Date(a + 'T12:00:00Z') - new Date(b + 'T12:00:00Z')) / 864e5); }
function lerDados(s) { try { const o = JSON.parse(s || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }

// Mesma regra do app: aplicação prevista ainda não feita e a próxima de uma sequência (aplicada + intervalo).
// Entra o que vence dentro do aviso da recomendação (padrão 3 dias) ou que atrasou até 7 dias.
// op.fazendas: só estas fazendas; op.operador: só o que já está recomendado e falta aplicar
// (hoje, amanhã e atrasadas até 7 dias) — a próxima de uma sequência ainda não existe para o operador.
export async function proximas(env, uid, hoje, op) {
  hoje = hoje || hojeMT();
  op = op || {};
  const [recs, pla, faz] = await Promise.all([
    env.DB.prepare('SELECT fazenda_id, safra, operacao, data_prevista, dados FROM recomendacoes WHERE usuario_id = ?').bind(uid).all(),
    env.DB.prepare('SELECT fazenda_id, safra, talhao, data_plantio, data_emerg FROM plantio WHERE usuario_id = ?').bind(uid).all(),
    env.DB.prepare('SELECT id, nome FROM fazendas WHERE usuario_id = ?').bind(uid).all()
  ]).catch(() => [{}, {}, {}]);
  const nomeFaz = {}; (faz.results || []).forEach((f) => { nomeFaz[f.id] = f.nome; });
  const plantio = {};
  (pla.results || []).forEach((p) => { plantio[p.fazenda_id + '|' + safraPadrao(p.safra) + '|' + p.talhao] = p; });
  const out = {};
  const anota = (r, data, t, txt, aviso) => {
    if (!data) return;
    if (op.operador) aviso = 1;
    const n = difDias(data, hoje);
    if (n > aviso || n < -7) return;
    const k = r.fazenda_id + '|' + txt + '|' + data;
    (out[k] = out[k] || { fid: r.fazenda_id, fazenda: nomeFaz[r.fazenda_id] || '', op: txt, data, dias: n, tal: [] }).tal.push(t);
  };
  (recs.results || []).forEach((r) => {
    if (op.fazendas && !op.fazendas.includes(r.fazenda_id)) return;
    const d = lerDados(r.dados), feito = d.feito || {}, prox = d.prox || {}, dae = Number(d.dae) || 0;
    const aviso = d.aviso == null ? 3 : Math.max(0, Number(d.aviso) || 0);
    const num = Number(d.num) || 1, rep = Number(d.rep) || 0, total = Number(d.total) || 1;
    (d.tal || []).forEach((t) => {
      if (!feito[t]) {
        let data = (d.datas && d.datas[t]) || r.data_prevista || '';
        if (dae > 0) {
          const p = plantio[r.fazenda_id + '|' + safraPadrao(r.safra) + '|' + t];
          const base = p ? (p.data_emerg || (p.data_plantio ? somaDias(p.data_plantio, 5) : '')) : '';
          if (base) data = somaDias(base, dae);
        }
        anota(r, data, t, rep > 0 ? ordTxt(r.operacao, num) : r.operacao, aviso);
      } else if (!op.operador && rep > 0 && num < total && !prox[t]) {
        anota(r, somaDias(feito[t], rep), t, ordTxt(r.operacao, num + 1), aviso);
      }
    });
  });
  return Object.values(out).sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : a.fazenda.localeCompare(b.fazenda)));
}

function quando(n) {
  if (n < 0) return 'Atrasada ' + (-n) + (n === -1 ? ' dia' : ' dias');
  if (n === 0) return 'Hoje';
  if (n === 1) return 'Amanhã';
  return 'Em ' + n + ' dias';
}
export function mensagem(lista, operador) {
  if (!lista.length) return null;
  if (operador) {
    const linhas = lista.slice(0, 4).map((x) => quando(x.dias) + ' · ' + x.fazenda + ': ' + x.op + ' (' + x.tal.join(', ') + ')');
    if (lista.length > 4) linhas.push('+ ' + (lista.length - 4) + ' outra(s)');
    return { title: '🚜 ' + (lista.length === 1 ? '1 aplicação para você' : lista.length + ' aplicações para você'), body: linhas.join('\n'), url: '/portal?aba=fazer', tag: 'aplicacoes-op' };
  }
  const linhas = lista.slice(0, 4).map((x) => quando(x.dias) + ' · ' + x.fazenda + ': ' + x.op + ' (' + x.tal.join(', ') + ')');
  if (lista.length > 4) linhas.push('+ ' + (lista.length - 4) + ' outra(s)');
  const hoje = lista.filter((x) => x.dias <= 0).length;
  return {
    title: lista.length === 1 ? '📋 Aplicação próxima' : '📋 ' + lista.length + ' aplicações próximas' + (hoje ? ' · ' + hoje + ' para hoje' : ''),
    body: linhas.join('\n'),
    // tocar abre as recomendações da fazenda (uma fazenda só) ou o calendário de todas as fazendas
    url: lista.every((x) => x.fid === lista[0].fid) ? '/?abrir=recs&faz=' + encodeURIComponent(lista[0].fid) : '/?abrir=cal',
    tag: 'aplicacoes'
  };
}

// falhas (opcional): conta o motivo de cada envio que não chegou (status do serviço ou o erro), sem nomes
export async function enviarParaConta(env, uid, msg, falhas) {
  const { results } = await env.DB.prepare('SELECT endpoint, p256dh, auth FROM push_assinaturas WHERE usuario_id = ?').bind(uid).all();
  let ok = 0;
  for (const s of results || []) {
    let st = 0, erro = '';
    try { st = await enviarPush(env, s, msg); } catch (e) { st = 0; erro = String((e && e.message) || e).slice(0, 80); }
    if (falhas && !(st >= 200 && st < 300)) { const k = erro || ('http ' + st); falhas[k] = (falhas[k] || 0) + 1; }
    if (st === 404 || st === 410) await env.DB.prepare('DELETE FROM push_assinaturas WHERE endpoint = ?').bind(s.endpoint).run();
    else if (st >= 200 && st < 300) {
      ok++;
      await env.DB.prepare('UPDATE push_assinaturas SET ultimo_envio = ? WHERE endpoint = ?').bind(new Date().toISOString(), s.endpoint).run();
    }
  }
  return ok;
}

// cron da manhã: uma notificação por conta, só se houver aplicação perto.
// quem = 'operador' (5h00): logins do portal; senão (5h40) as contas dos consultores.
export async function avisarAplicacoes(env, quem) {
  await garantir(env);
  const { results } = await env.DB.prepare('SELECT DISTINCT usuario_id FROM push_assinaturas').all();
  let contas = 0;
  for (const { usuario_id: uid } of results || []) {
    const ehPortal = String(uid).startsWith('portal:');
    if ((quem === 'operador') !== ehPortal) continue;
    try {
      if (ehPortal) {
        const a = await env.DB.prepare('SELECT * FROM acessos_fazenda WHERE id = ?').bind(uid.slice(7)).first();
        if (!a || Number(a.ativo) === 0 || a.papel !== 'operador') continue;
        const mod = await modulosDe(env, a.dono_id);
        if (!mod.recomendacoes) continue;
        let fz = []; try { fz = JSON.parse(a.fazendas || '[]'); } catch (e) {}
        const msg = mensagem(await proximas(env, a.dono_id, null, { fazendas: fz, operador: true }), true);
        if (msg && (await enviarParaConta(env, uid, msg))) contas++;
        continue;
      }
      // visitas e lembretes programados para hoje (calendário do app)
      const ml = await mensagemLembretes(env, uid);
      if (ml && (await enviarParaConta(env, uid, ml))) contas++;
      const mod = await modulosDe(env, uid);
      if (!mod.recomendacoes) continue;
      const msg = mensagem(await proximas(env, uid));
      if (msg && (await enviarParaConta(env, uid, msg))) contas++;
    } catch (e) { /* uma conta com problema não segura as outras */ }
  }
  return contas;
}

// visita frequente (repetir = a cada N dias desde data, até "ate"): cai no dia d? Fora da lista pular e da lista feitos.
// Lembrete de um dia só: cai no próprio dia.
function listaDias(v) { try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
export function caiNoDia(x, d) {
  const n = Number(x.repetir) || 0;
  if (!n) return x.data === d;
  if (!x.data || d < x.data || (x.ate && d > x.ate)) return false;
  const dif = Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(x.data + 'T12:00:00Z')) / 864e5);
  return dif % n === 0 && listaDias(x.pular).indexOf(d) < 0 && listaDias(x.feitos).indexOf(d) < 0;
}

// visitas e lembretes do dia (horário de MT) de uma conta, numa notificação só
export async function mensagemLembretes(env, uid) {
  const hoje = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
  let l = [];
  try {
    l = (await env.DB.prepare(`SELECT l.tipo, l.titulo, l.data, l.hora, l.obs, l.responsavel, l.repetir, l.ate, l.feitos, l.pular, f.nome AS fazenda FROM lembretes_agro l LEFT JOIN fazendas f ON f.id = l.fazenda_id
        WHERE l.usuario_id = ? AND l.feito = 0 AND (l.data = ? OR (l.repetir > 0 AND l.data <= ? AND (l.ate = '' OR l.ate IS NULL OR l.ate >= ?))) ORDER BY l.hora`).bind(uid, hoje, hoje, hoje).all()).results || [];
    l = l.filter((x) => caiNoDia(x, hoje));
  } catch (e) {
    // colunas das visitas frequentes ainda não criadas: só as de um dia
    try {
      l = (await env.DB.prepare(`SELECT l.tipo, l.titulo, l.hora, l.obs, l.responsavel, f.nome AS fazenda FROM lembretes_agro l LEFT JOIN fazendas f ON f.id = l.fazenda_id
          WHERE l.usuario_id = ? AND l.data = ? AND l.feito = 0 ORDER BY l.hora`).bind(uid, hoje).all()).results || [];
    } catch (e2) { return null; }   // tabela ainda não existe
  }
  if (!l.length) return null;
  const linha = (x) => (x.hora ? x.hora + ' · ' : '') + (x.tipo === 'visita' ? 'Visita' + (x.fazenda ? ' à ' + x.fazenda : '') : (x.titulo || 'Lembrete') + (x.fazenda ? ' · ' + x.fazenda : '')) +
    (x.tipo === 'visita' && x.titulo ? ' — ' + x.titulo : '') + (x.responsavel ? ' (' + x.responsavel + ')' : '');
  const visitas = l.filter((x) => x.tipo === 'visita').length;
  return {
    title: l.length === 1 ? (visitas ? '🚙 Hoje: visita' + (l[0].fazenda ? ' à ' + l[0].fazenda : '') : '🔔 Lembrete de hoje') : '📅 Hoje: ' + l.length + (visitas === l.length ? ' visitas' : ' compromissos'),
    body: l.slice(0, 5).map(linha).join('\n') + (l.length > 5 ? '\n+ ' + (l.length - 5) + ' outro(s)' : ''),
    url: '/?abrir=cal', tag: 'lembretes'
  };
}

// a cada 15 min: visitas e lembretes com hora marcada recebem um aviso 2 horas antes (horário de MT).
// Marcado ou criado em cima da hora (menos de 2 h antes), avisa na próxima volta com o tempo que falta.
// aviso2h guarda "data hora" já avisada: se a hora for trocada, o aviso volta a valer.
export async function avisarPertoDaHora(env) {
  const agora = Date.now() - 4 * 3600e3, hoje = new Date(agora).toISOString().slice(0, 10), amanha = new Date(agora + 864e5).toISOString().slice(0, 10);
  try { await env.DB.prepare('SELECT aviso2h FROM lembretes_agro LIMIT 0').all(); }
  catch (e) {
    try { await env.DB.prepare("ALTER TABLE lembretes_agro ADD COLUMN aviso2h TEXT DEFAULT ''").run(); } catch (e2) { return 0; }   // tabela ainda não existe
  }
  let lista = [];
  try {
    const { results } = await env.DB.prepare(`SELECT l.id, l.usuario_id, l.tipo, l.titulo, l.data, l.hora, l.obs, l.responsavel, l.aviso2h, l.repetir, l.ate, l.feitos, l.pular, f.nome AS fazenda
        FROM lembretes_agro l LEFT JOIN fazendas f ON f.id = l.fazenda_id
        WHERE l.feito = 0 AND l.hora != '' AND (l.data IN (?, ?) OR (l.repetir > 0 AND l.data <= ? AND (l.ate = '' OR l.ate IS NULL OR l.ate >= ?)))`).bind(hoje, amanha, amanha, hoje).all();
    // visita frequente: cada ocorrência de hoje ou amanhã vira um item com a data do dia
    for (const x of results || []) for (const d of [hoje, amanha]) if (caiNoDia(x, d)) lista.push(Object.assign({}, x, { data: d }));
  } catch (e) {
    const { results } = await env.DB.prepare(`SELECT l.id, l.usuario_id, l.tipo, l.titulo, l.data, l.hora, l.obs, l.responsavel, l.aviso2h, f.nome AS fazenda
        FROM lembretes_agro l LEFT JOIN fazendas f ON f.id = l.fazenda_id
        WHERE l.feito = 0 AND l.hora != '' AND l.data IN (?, ?)`).bind(hoje, amanha).all();
    lista = results || [];
  }
  let n = 0;
  for (const x of lista) {
    const quando = Date.parse(x.data + 'T' + x.hora + ':00Z'), falta = Math.round((quando - agora) / 60000), chave = x.data + ' ' + x.hora;
    if (!(falta > 0 && falta <= 120) || x.aviso2h === chave) continue;
    // reserva antes de mandar: duas voltas do cron ao mesmo tempo não mandam duas vezes
    const r = await env.DB.prepare('UPDATE lembretes_agro SET aviso2h = ? WHERE id = ? AND aviso2h IS NOT ?').bind(chave, x.id, chave).run();
    if (!r.meta || r.meta.changes !== 1) continue;
    const em = falta >= 105 ? '2 horas' : falta >= 55 && falta <= 65 ? '1 hora' : falta + ' min';
    const vis = x.tipo === 'visita';
    try {
      if (await enviarParaConta(env, x.usuario_id, {
        title: (vis ? '🚙 Daqui a ' + em + ': visita' + (x.fazenda ? ' à ' + x.fazenda : '') : '🔔 Daqui a ' + em + ': ' + (x.titulo || 'lembrete')),
        body: [x.hora + (x.data !== hoje ? ' (amanhã)' : ''), vis ? x.titulo : x.fazenda, x.obs, x.responsavel ? 'Responsável: ' + x.responsavel : ''].filter(Boolean).join(' · '),
        url: '/?abrir=cal', tag: 'lemb-' + x.id
      })) n++;
    } catch (e) { /* segue com os outros */ }
  }
  return n;
}

/* ---------------- rotas /api/push/* ---------------- */
export async function rotasPush(env, req, me, rota) {
  await garantir(env);
  if (rota === '/api/push/chave') return json({ ok: true, chave: (await chaves(env)).publica });

  if (rota === '/api/push/assinar' && req.method === 'POST') {
    const b = await req.json();
    const s = b.assinatura || {};
    const endpoint = String(s.endpoint || ''), k = s.keys || {};
    if (!/^https:\/\//.test(endpoint) || !k.p256dh || !k.auth) return json({ erro: 'assinatura inválida' }, 400);
    await env.DB.prepare(`INSERT INTO push_assinaturas (endpoint, usuario_id, p256dh, auth) VALUES (?,?,?,?)
        ON CONFLICT(endpoint) DO UPDATE SET usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth`)
      .bind(endpoint.slice(0, 1000), me.id, String(k.p256dh).slice(0, 200), String(k.auth).slice(0, 100)).run();
    return json({ ok: true });
  }

  if (rota === '/api/push/sair' && req.method === 'POST') {
    const b = await req.json();
    await env.DB.prepare('DELETE FROM push_assinaturas WHERE endpoint = ? AND usuario_id = ?').bind(String(b.endpoint || ''), me.id).run();
    return json({ ok: true });
  }

  // logo depois de ligar: confirma que chega e já mostra o que está perto
  if (rota === '/api/push/teste' && req.method === 'POST') {
    const lista = await proximas(env, me.id);
    const msg = mensagem(lista) || { title: '🔔 Avisos de aplicação ligados', body: 'Nenhuma aplicação perto agora. Todo dia de manhã você recebe aqui as aplicações dos próximos dias.', url: '/?abrir=recs', tag: 'aplicacoes' };
    const ok = await enviarParaConta(env, me.id, msg);
    return json({ ok: true, enviados: ok, proximas: lista.length });
  }

  return json({ erro: 'rota não encontrada' }, 404);
}

/* ---------------- aviso de novidade (uma vez) para as contas do app ---------------- */
// Pega a "vez" no banco antes de enviar (INSERT que só passa uma vez): mesmo com várias instâncias, sai um aviso só.
export async function avisarNovidade(env, chave, msg) {
  await garantir(env);
  const pegou = await env.DB.prepare("INSERT INTO config (chave, valor) VALUES (?, '{\"enviando\":true}') ON CONFLICT(chave) DO NOTHING").bind(chave).run();
  if (!pegou.meta || !pegou.meta.changes) return null;   // já foi (ou está indo) por outra instância
  const { results } = await env.DB.prepare("SELECT DISTINCT usuario_id FROM push_assinaturas WHERE usuario_id NOT LIKE 'portal:%'").all();
  let contas = 0, aparelhos = 0;
  for (const { usuario_id: uid } of results || []) {
    try { const n = await enviarParaConta(env, uid, msg); if (n) { contas++; aparelhos += n; } } catch (e) { /* segue para as outras */ }
  }
  const res = { contas, aparelhos, de: (results || []).length, em: new Date().toISOString() };
  await env.DB.prepare('UPDATE config SET valor = ? WHERE chave = ?').bind(JSON.stringify(res), chave).run();
  return res;
}

export const NOVIDADE_CLIMA = {
  title: '🌧️ Novidade: mapa da chuva no app',
  body: 'Toque no ícone da temperatura, no topo da lista de conversas, e veja a chuva dos próximos 15 dias (dia a dia, 7 e 15 dias), em tela cheia se quiser.',
  url: '/?abrir=clima',
  tag: 'novidade-clima'
};
