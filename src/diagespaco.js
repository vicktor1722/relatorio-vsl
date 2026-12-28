/* ============================================================
   diagespaco.js — CONSULTA TEMPORÁRIA (só leitura) do espaço ocupado. Pedido de 28/12/2026.
   Só números: quantidade e tamanho por tipo, faixas de tamanho das fotos, taxa dos vídeos,
   o que está no R2 (por pasta), arquivos sem registro, registros sem arquivo, prováveis
   duplicados e o espaço por ano. Nenhum nome, e-mail ou texto. Não grava nem apaga nada.
   Protegida por chave (só o SHA-256 dela fica no código). Sai do ar depois da análise.
   ============================================================ */
const CHAVE_SHA = '3b20a0e9131191a327b41ce0798af71290a8bf52022ff5b32d7e0264617c6e81';

async function sha256(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const mb = (b) => Math.round(Number(b || 0) / 1048576 * 10) / 10;

export async function diagEspaco(env, k) {
  if (!k || (await sha256(k)) !== CHAVE_SHA) return { erro: 'chave' };
  const DB = env.DB, out = { em: new Date().toISOString() };
  const q = async (sql, ...b) => ((await DB.prepare(sql).bind(...b).all()).results || []);

  out.por_tipo = (await q("SELECT tipo, COUNT(*) n, COALESCE(SUM(bytes),0) b, COALESCE(AVG(bytes),0) m FROM itens GROUP BY tipo"))
    .map((r) => ({ tipo: r.tipo, n: r.n, mb: mb(r.b), media_kb: Math.round(r.m / 1024) }));
  out.por_mime = (await q("SELECT COALESCE(mime,'') mime, COUNT(*) n, COALESCE(SUM(bytes),0) b FROM itens WHERE midia IS NOT NULL GROUP BY 1 ORDER BY 3 DESC"))
    .map((r) => ({ mime: r.mime, n: r.n, mb: mb(r.b) }));
  out.fotos_faixas = (await q(`SELECT CASE WHEN bytes < 307200 THEN 'a) até 300 KB' WHEN bytes < 716800 THEN 'b) 300–700 KB'
      WHEN bytes < 1572864 THEN 'c) 0,7–1,5 MB' WHEN bytes < 3145728 THEN 'd) 1,5–3 MB' ELSE 'e) mais de 3 MB' END f,
      COUNT(*) n, COALESCE(SUM(bytes),0) b FROM itens WHERE tipo = 'foto' GROUP BY 1 ORDER BY 1`)).map((r) => ({ faixa: r.f, n: r.n, mb: mb(r.b) }));
  out.videos_taxa = (await q(`SELECT CASE WHEN duracao_s IS NULL OR duracao_s <= 0 THEN 'sem duração'
      WHEN bytes * 8.0 / duracao_s <= 1600000 THEN 'a) até 1,6 Mbps (já em 720p)' WHEN bytes * 8.0 / duracao_s <= 4000000 THEN 'b) 1,6–4 Mbps'
      WHEN bytes * 8.0 / duracao_s <= 10000000 THEN 'c) 4–10 Mbps' ELSE 'd) mais de 10 Mbps' END f,
      COUNT(*) n, COALESCE(SUM(bytes),0) b, COALESCE(SUM(duracao_s),0) s FROM itens WHERE tipo = 'video' GROUP BY 1 ORDER BY 1`))
    .map((r) => ({ faixa: r.f, n: r.n, mb: mb(r.b), minutos: Math.round(r.s / 60) }));
  out.por_ano = (await q("SELECT substr(capturado_em,1,7) mes, COUNT(*) n, COALESCE(SUM(bytes),0) b FROM itens WHERE midia IS NOT NULL GROUP BY 1 ORDER BY 1"))
    .map((r) => ({ mes: r.mes, n: r.n, mb: mb(r.b) }));
  // registros sem relatório (relatório que não existe mais)
  const sr = await q("SELECT COUNT(*) n, COALESCE(SUM(bytes),0) b FROM itens WHERE relatorio_id NOT IN (SELECT id FROM relatorios)");
  out.registros_sem_relatorio = { n: sr[0].n, mb: mb(sr[0].b) };
  // prováveis duplicados: mesmo relatório, mesmo tipo e exatamente o mesmo tamanho (a cópia a mais)
  const dup = await q(`SELECT COALESCE(SUM(c - 1),0) n, COALESCE(SUM((c - 1) * bytes),0) b FROM
      (SELECT relatorio_id, tipo, bytes, COUNT(*) c FROM itens WHERE midia IS NOT NULL AND bytes > 50000 GROUP BY 1,2,3 HAVING COUNT(*) > 1)`);
  out.provaveis_duplicados = { copias_a_mais: dup[0].n, mb: mb(dup[0].b) };
  // relatórios por situação e espaço
  out.relatorios = (await q("SELECT r.status s, COUNT(DISTINCT r.id) n, COALESCE(SUM(i.bytes),0) b FROM relatorios r LEFT JOIN itens i ON i.relatorio_id = r.id GROUP BY 1"))
    .map((r) => ({ status: r.s, relatorios: r.n, mb: mb(r.b) }));
  // contas que mais ocupam (sem nomes: só a posição)
  out.contas_top = (await q("SELECT COALESCE(SUM(i.bytes),0) b, COUNT(i.id) n FROM itens i JOIN relatorios r ON r.id = i.relatorio_id GROUP BY r.usuario_id ORDER BY 1 DESC LIMIT 8"))
    .map((r, i) => ({ posicao: i + 1, registros: r.n, mb: mb(r.b) }));

  // o que está guardado de verdade no R2
  if (env.MIDIA) {
    const usadas = new Set((await q("SELECT midia FROM itens WHERE midia IS NOT NULL")).map((r) => r.midia));
    const pastas = {}, achadas = new Set();
    let total = 0, n = 0, orfN = 0, orfB = 0, cursor, voltas = 0;
    do {
      const l = await env.MIDIA.list({ cursor, limit: 1000 });
      for (const o of l.objects || []) {
        n++; total += o.size;
        const pre = o.key.startsWith('pdf/') ? 'pdf' : o.key.startsWith('ppt/') ? 'ppt' : o.key.indexOf('/') > 0 ? 'registros' : 'outros';
        pastas[pre] = pastas[pre] || { n: 0, b: 0 }; pastas[pre].n++; pastas[pre].b += o.size;
        if (pre === 'registros' || pre === 'outros') { if (usadas.has(o.key)) achadas.add(o.key); else { orfN++; orfB += o.size; } }
      }
      cursor = l.truncated ? l.cursor : null;
    } while (cursor && ++voltas < 60);
    out.r2 = { objetos: n, mb: mb(total), completo: !cursor,
      pastas: Object.keys(pastas).map((k) => ({ pasta: k, n: pastas[k].n, mb: mb(pastas[k].b) })),
      sem_registro: { n: orfN, mb: mb(orfB) },
      registros_sem_arquivo: [...usadas].filter((x) => !x.startsWith('drive:') && !achadas.has(x)).length };
  }
  return out;
}

/* Redução dos vídeos pesados já guardados (pedido de 28/12/2026, opção 3).
   O servidor do app não converte vídeo: a conversão para 720p é feita fora e devolvida aqui.
   Antes de trocar, o original é copiado para 'copia-video/<chave>' (fica até ser liberado com acao=limpar-copias).
   Só troca se o novo for menor que 80% do original. Tudo protegido pela mesma chave. */
export async function videosPesados(env, req, url) {
  const k = url.searchParams.get('k');
  if (!k || (await sha256(k)) !== CHAVE_SHA) return { status: 401, corpo: { erro: 'chave' } };
  if (!env.MIDIA) return { status: 400, corpo: { erro: 'sem R2' } };
  const acao = url.searchParams.get('acao');
  const id = url.searchParams.get('id') || '';
  if (acao === 'lista') {
    const { results } = await env.DB.prepare(`SELECT id, midia, mime, bytes, duracao_s FROM itens WHERE tipo = 'video' AND midia IS NOT NULL
        AND midia NOT LIKE 'drive:%' AND bytes > 3145728 AND (duracao_s IS NULL OR duracao_s <= 0 OR bytes * 8.0 / duracao_s > 2500000) ORDER BY bytes DESC`).all();
    return { corpo: { videos: (results || []).map((r) => ({ id: r.id, bytes: r.bytes, dur: r.duracao_s, mime: r.mime })) } };
  }
  const it = id ? await env.DB.prepare("SELECT id, midia, mime, bytes FROM itens WHERE id = ? AND tipo = 'video'").bind(id).first() : null;
  if (acao === 'baixar') {
    if (!it) return { status: 404, corpo: { erro: 'item' } };
    const o = await env.MIDIA.get(it.midia);
    if (!o) return { status: 404, corpo: { erro: 'arquivo' } };
    return { arquivo: o.body };
  }
  if (acao === 'trocar' && req.method === 'POST') {
    if (!it) return { status: 404, corpo: { erro: 'item' } };
    const dados = await req.arrayBuffer();
    const orig = await env.MIDIA.head(it.midia);
    if (!orig) return { status: 404, corpo: { erro: 'arquivo' } };
    if (dados.byteLength < 50000 || dados.byteLength > orig.size * 0.8) return { status: 400, corpo: { erro: 'não ficou menor', novo: dados.byteLength, orig: orig.size } };
    const b = new Uint8Array(dados.slice(4, 8));
    if (String.fromCharCode(...b) !== 'ftyp') return { status: 400, corpo: { erro: 'não é mp4' } };
    const copia = 'copia-video/' + it.midia;
    if (!(await env.MIDIA.head(copia))) {
      const o = await env.MIDIA.get(it.midia);
      await env.MIDIA.put(copia, o.body, { httpMetadata: orig.httpMetadata, customMetadata: { mime: it.mime || '', bytes: String(it.bytes || orig.size) } });
    }
    await env.MIDIA.put(it.midia, dados, { httpMetadata: { contentType: 'video/mp4' } });
    await env.DB.prepare("UPDATE itens SET bytes = ?, mime = 'video/mp4' WHERE id = ?").bind(dados.byteLength, it.id).run();
    return { corpo: { ok: true, antes: orig.size, depois: dados.byteLength } };
  }
  if (acao === 'copias') {
    let n = 0, b = 0, cursor;
    do { const l = await env.MIDIA.list({ prefix: 'copia-video/', cursor, limit: 1000 }); (l.objects || []).forEach((o) => { n++; b += o.size; }); cursor = l.truncated ? l.cursor : null; } while (cursor);
    return { corpo: { copias: n, mb: mb(b) } };
  }
  return { status: 400, corpo: { erro: 'acao' } };
}
