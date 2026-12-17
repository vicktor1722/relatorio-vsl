/* ============================================================
   diagmateus.js — consulta temporária (só leitura, protegida por chave): por que as recomendações
   de um consultor não aparecem nos relatórios dele. O e-mail não fica no código: só o SHA-256.
   ============================================================ */
import { dadosParaRelatorio, modulosDe } from './agro.js';
import { equipeDe } from './equipe.js';
const CHAVE_H = '2d3e356a91fdee1477c8ddc8b3683df6897dfc015dc931ea39cbe2d2e91e4251';
const CONTA_H = '98d802c94bdac755bfe860133d1234a80e694792c50e565e377ec6bae069e2a0';

async function sha(t) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))).map((b) => b.toString(16).padStart(2, '0')).join('');
}
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const lerJ = (s) => { if (s && typeof s === 'object') return s; try { return JSON.parse(s || '{}'); } catch (e) { return {}; } };

export async function consultaMateus(env, k) {
  if (!k || (await sha(k)) !== CHAVE_H) return null;
  const { results: us } = await env.DB.prepare('SELECT id, nome FROM usuarios').all();
  let me = null;
  for (const u of us || []) {
    const e = await env.DB.prepare('SELECT email FROM usuarios WHERE id = ?').bind(u.id).first();
    if ((await sha(String((e && e.email) || '').trim().toLowerCase())) === CONTA_H) { me = u; break; }
  }
  if (!me) return { erro: 'conta não encontrada' };
  const eq = await equipeDe(env, me.id).catch(() => null);
  const mod = await modulosDe(env, me.id);
  const { results: rels } = await env.DB.prepare('SELECT id, fazenda_id, fazenda, safra, status, data_inicio, criado_em FROM relatorios WHERE usuario_id = ? ORDER BY criado_em DESC LIMIT 12').bind(me.id).all();
  const { results: fazs } = await env.DB.prepare('SELECT id, nome, usuario_id FROM fazendas').all();
  const fz = {}; (fazs || []).forEach((f) => { fz[f.id] = f; });
  const out = { conta: me.nome, modulos: mod, equipe: eq ? { papel: eq.papel, membros: (eq.ids || []).length, todos: !!eq.todos } : null, relatorios: [] };
  for (const r of rels || []) {
    const f = fz[r.fazenda_id];
    const mesmas = (fazs || []).filter((x) => x.id !== r.fazenda_id && norm(x.nome) === norm(f ? f.nome : r.fazenda)).map((x) => x.id);
    const dono = f ? f.usuario_id : null;
    const { results: recs } = await env.DB.prepare('SELECT id, usuario_id, fazenda_id, safra, operacao, mostrar, dados, atualizado_em FROM recomendacoes WHERE fazenda_id = ?').bind(r.fazenda_id || '').all().catch(() => ({ results: [] }));
    let outras = [];
    if (mesmas.length) outras = (await env.DB.prepare('SELECT fazenda_id, safra, operacao, mostrar, atualizado_em FROM recomendacoes WHERE fazenda_id IN (' + mesmas.map(() => '?').join(',') + ')').bind(...mesmas).all().catch(() => ({ results: [] }))).results || [];
    const ag = await dadosParaRelatorio(env, Object.assign({ usuario_id: me.id }, r)).catch(() => null);
    out.relatorios.push({
      id: String(r.id).slice(0, 6), fazenda: r.fazenda, fazenda_existe: !!f, fazenda_do_proprio: dono === me.id, safra: r.safra, status: r.status, data: r.data_inicio, criado: r.criado_em,
      recs_na_fazenda: (recs || []).map((x) => { const d = lerJ(x.dados), tal = Array.isArray(d.tal) ? d.tal : [], fe = d.feito || {};
        return { op: x.operacao, safra: x.safra, mostrar: x.mostrar, em_nome_do_dono: x.usuario_id === dono, talhoes: tal.length, aplicados: tal.filter((t) => fe[t]).length, atualizado: x.atualizado_em }; }),
      recs_no_relatorio: ag ? (ag.recs || []).length : 0,
      fazendas_mesmo_nome: mesmas.length, recs_em_fazendas_mesmo_nome: outras.map((x) => ({ op: x.operacao, safra: x.safra, mostrar: x.mostrar, atualizado: x.atualizado_em }))
    });
  }
  const { results: recsDele } = await env.DB.prepare('SELECT fazenda_id, safra, operacao, mostrar, atualizado_em FROM recomendacoes WHERE usuario_id = ? ORDER BY atualizado_em DESC LIMIT 10').bind(me.id).all().catch(() => ({ results: [] }));
  out.recs_em_nome_dele = (recsDele || []).map((x) => ({ fazenda: fz[x.fazenda_id] ? fz[x.fazenda_id].nome : '(sem fazenda)', op: x.operacao, safra: x.safra, mostrar: x.mostrar, atualizado: x.atualizado_em }));
  return out;
}
