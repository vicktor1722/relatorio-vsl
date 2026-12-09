/* ============================================================
   testepush.js — notificação de teste, uma vez só, para os aparelhos da conta do administrador
   (app de campo e painel). 09/12/2026: o consultor não viu o resumo da soja no celular; o teste mostra se o
   aparelho está cadastrado, se o serviço de push aceitou e, antes do teste, quando ele recebeu pela última vez.
   O status público só tem contagens, datas e códigos de erro (sem nomes, e-mails ou endereços dos aparelhos).
   ============================================================ */
import { enviarParaConta } from './push.js';

const CHAVE = 'push:teste-adm-0912';

export async function testePushAdm(env) {
  // pega a vez antes de enviar: com várias instâncias, sai um teste só
  const vez = await env.DB.prepare("INSERT INTO config (chave, valor) VALUES (?, '{\"enviando\":true}') ON CONFLICT(chave) DO NOTHING").bind(CHAVE).run().catch(() => null);
  if (!vez || !vez.meta || !vez.meta.changes) return null;
  const out = { em: new Date().toISOString(), alvos: [] };
  const msg = { title: '🔔 Teste de notificação AMVS', body: 'Se você está vendo esta mensagem, os avisos chegam neste celular (resumo da soja às 18h, aplicações de manhã).', url: '/', tag: 'teste' };
  try {
    const { results } = await env.DB.prepare('SELECT id FROM usuarios WHERE COALESCE(admin, 0) = 1').all();
    out.contas = (results || []).length;
    for (const { id } of results || []) {
      for (const para of [id, 'painel:' + id]) {
        const a = await env.DB.prepare('SELECT COUNT(*) AS n, MAX(ultimo_envio) AS ult, MAX(criado_em) AS cad FROM push_assinaturas WHERE usuario_id = ?').bind(para).first();
        const r = { tipo: para.indexOf('painel:') === 0 ? 'painel' : 'app', aparelhos: Number((a && a.n) || 0), recebeu_antes: (a && a.ult) || '', cadastrado: (a && a.cad) || '' };
        if (r.aparelhos) { const falhas = {}; r.entregues = await enviarParaConta(env, para, msg, falhas); r.falhas = falhas; }
        out.alvos.push(r);
      }
    }
  } catch (e) { out.erro = String((e && e.message) || e).slice(0, 120); }
  await env.DB.prepare('UPDATE config SET valor = ? WHERE chave = ?').bind(JSON.stringify(out), CHAVE).run();
  return out;
}

export async function statusTestePush(env) {
  const r = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first().catch(() => null);
  return r ? JSON.parse(r.valor) : { pendente: true };
}
