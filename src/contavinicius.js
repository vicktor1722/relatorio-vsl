/* ============================================================
   contavinicius.js — mudança (uma vez só) da conta antiga do consultor para a conta dele na equipe
   Vieira Junior, e a marca de equipe "tudo em comum".
   Os e-mails não ficam no código: só o SHA-256 deles.
   ============================================================ */
const VELHA_H = '886d266b7bee8331e2a2890f30fabd2d2c6d7f693ffd1df2ba1a34d154bfc628';
const NOVA_H = 'c441a417bfd175c7194d123b526f54984f3e96f29b8bd747ecea788652481768';

async function sha(t) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function acharContas(env) {
  const { results } = await env.DB.prepare('SELECT * FROM usuarios').all();
  let velha = null, nova = null;
  for (const u of results || []) {
    const h = await sha(String(u.email || '').trim().toLowerCase());
    if (h === VELHA_H) velha = u; else if (h === NOVA_H) nova = u;
  }
  return { velha, nova };
}

async function tabelasCom(env, col) {
  const { results } = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
  const out = [];
  for (const t of results || []) {
    if (/^(sqlite_|_cf_|d1_)/.test(t.name)) continue;
    const { results: cs } = await env.DB.prepare('PRAGMA table_info(' + t.name + ')').all().catch(() => ({ results: [] }));
    if ((cs || []).some((c) => c.name === col)) out.push(t.name);
  }
  return out;
}

/* ---------- mudança, uma vez só: tudo da conta antiga do Vinicius vai para a conta dele na equipe da Vieira Junior ----------
   Muda só o dono (usuario_id) das linhas: relatórios (com fotos, áudios e vídeos), fazendas, clientes (produtores),
   plantio, visitas programadas, ciclos, responsáveis e contato. Não mexe no logo/empresa (a conta da equipe usa os do Adm),
   no prazo, nos módulos, nos termos nem nos avisos do celular. Antes, guarda a lista do que mudou (cópia para desfazer). */
const CHAVE_MIGRA = 'migra:vinicius-vieira-1112';
const MOVER = ['produtores', 'fazendas', 'relatorios', 'plantio', 'lembretes_agro', 'ciclos', 'ciclo_regra', 'responsaveis', 'safras',
  'produtos_agro', 'recomendacoes', 'estoque_agro', 'colheita', 'romaneios', 'tl_curtida', 'tl_comentario'];

export async function migrarVinicius(env) {
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_MIGRA).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  const { velha, nova } = await acharContas(env);
  const fim = async (o) => { await env.DB.prepare('INSERT OR REPLACE INTO config (chave, valor) VALUES (?, ?)').bind(CHAVE_MIGRA, JSON.stringify(o)).run(); return o; };
  if (!velha || !nova) return fim({ feito: false, motivo: 'conta não encontrada', velha: !!velha, nova: !!nova });
  // segurança: a conta nova tem de ser usuário comum da equipe cujo Adm é a Vieira Junior
  const adm = nova.equipe_id ? await env.DB.prepare('SELECT id FROM usuarios WHERE id = ? AND papel = ?').bind(nova.equipe_id, 'adm').first() : null;
  const pAdm = adm ? await env.DB.prepare('SELECT empresa FROM perfis WHERE usuario_id = ?').bind(adm.id).first().catch(() => null) : null;
  if (!adm || !/vieira/i.test(String((pAdm && pAdm.empresa) || ''))) return fim({ feito: false, motivo: 'conta nova fora da equipe Vieira Junior' });
  if (velha.equipe_id || velha.papel === 'adm') return fim({ feito: false, motivo: 'conta antiga está em equipe' });

  const tabsU = await tabelasCom(env, 'usuario_id');
  const tabs = MOVER.filter((t) => tabsU.includes(t));
  const copia = { velha_id: velha.id, nova_id: nova.id, em: new Date().toISOString(), linhas: {} };
  const ups = [];
  for (const t of tabs) {
    const { results: cs } = await env.DB.prepare('PRAGMA table_info(' + t + ')').all();
    const cols = (cs || []).map((c) => c.name);
    const chave = cols.includes('id') ? ['id'] : t === 'plantio' ? ['fazenda_id', 'safra', 'talhao'] : t === 'ciclos' ? ['variedade'] : (cs || []).filter((c) => c.pk).map((c) => c.name);
    const { results } = await env.DB.prepare('SELECT ' + (chave.length ? chave.join(',') : 'rowid') + ' FROM ' + t + ' WHERE usuario_id = ?').bind(velha.id).all();
    if (!(results || []).length) continue;
    copia.linhas[t] = results;
    ups.push(env.DB.prepare('UPDATE ' + t + ' SET usuario_id = ? WHERE usuario_id = ?').bind(nova.id, velha.id));
  }
  // contato (telefone/e-mail do cabeçalho): só se a conta nova ainda não tem o dela
  const ctN = await env.DB.prepare('SELECT 1 AS x FROM contatos WHERE usuario_id = ?').bind(nova.id).first().catch(() => null);
  const ctV = await env.DB.prepare('SELECT 1 AS x FROM contatos WHERE usuario_id = ?').bind(velha.id).first().catch(() => null);
  if (ctV && !ctN) { copia.linhas.contatos = [{ usuario_id: velha.id }]; ups.push(env.DB.prepare('UPDATE contatos SET usuario_id = ? WHERE usuario_id = ?').bind(nova.id, velha.id)); }
  // a cópia é gravada antes; a mudança vai numa transação só (tudo ou nada)
  await env.DB.prepare('INSERT OR REPLACE INTO config (chave, valor) VALUES (?, ?)').bind(CHAVE_MIGRA + ':copia', JSON.stringify(copia)).run();
  if (ups.length) await env.DB.batch(ups);
  const contagem = {};
  for (const t of Object.keys(copia.linhas)) contagem[t] = copia.linhas[t].length;
  const resta = {};
  for (const t of tabs) { const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM ' + t + ' WHERE usuario_id = ?').bind(velha.id).first(); if (r.n) resta[t] = r.n; }
  return fim({ feito: true, em: copia.em, movido: contagem, ficou_na_antiga: resta });
}

export async function statusMigraVinicius(env) {
  const c = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_MIGRA).first().catch(() => null);
  const t = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind('equipe:vieira-todos-1112').first().catch(() => null);
  return Object.assign(c ? JSON.parse(c.valor) : { pendente: true }, { equipe_todos: t ? JSON.parse(t.valor) : { pendente: true } });
}

/* ---------- equipe Vieira Junior "tudo em comum", uma vez só: todos os acessos veem os clientes e fazendas da equipe
   e o relatório de todos sai com o logo da Vieira (o do Adm). Só marca o Adm desta equipe; as outras equipes continuam iguais. */
const CHAVE_TODOS = 'equipe:vieira-todos-1112';
export async function marcarVieiraTodos(env) {
  const feito = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_TODOS).first().catch(() => null);
  if (feito) return JSON.parse(feito.valor);
  const { garantirEquipe } = await import('./equipe.js');
  await garantirEquipe(env);
  const { nova } = await acharContas(env);
  const fim = async (o) => { await env.DB.prepare('INSERT OR REPLACE INTO config (chave, valor) VALUES (?, ?)').bind(CHAVE_TODOS, JSON.stringify(o)).run(); return o; };
  const adm = nova && nova.equipe_id ? await env.DB.prepare('SELECT id FROM usuarios WHERE id = ? AND papel = ?').bind(nova.equipe_id, 'adm').first() : null;
  const pAdm = adm ? await env.DB.prepare('SELECT empresa, logo FROM perfis WHERE usuario_id = ?').bind(adm.id).first().catch(() => null) : null;
  if (!adm || !/vieira/i.test(String((pAdm && pAdm.empresa) || ''))) return fim({ feito: false, motivo: 'equipe Vieira Junior não encontrada' });
  await env.DB.prepare('UPDATE usuarios SET equipe_todos = 1 WHERE id = ?').bind(adm.id).run();
  const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM usuarios WHERE equipe_id = ?').bind(adm.id).first()).n;
  const f = (await env.DB.prepare('SELECT COUNT(*) AS n FROM fazendas WHERE usuario_id IN (SELECT id FROM usuarios WHERE id = ? OR equipe_id = ?)').bind(adm.id, adm.id).first()).n;
  const p = (await env.DB.prepare('SELECT COUNT(*) AS n FROM produtores WHERE usuario_id IN (SELECT id FROM usuarios WHERE id = ? OR equipe_id = ?)').bind(adm.id, adm.id).first()).n;
  return fim({ feito: true, em: new Date().toISOString(), usuarios_na_equipe: n, fazendas_da_equipe: f, clientes_da_equipe: p, adm_tem_logo: !!(pAdm && pAdm.logo) });
}
