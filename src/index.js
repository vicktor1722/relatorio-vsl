/* ============================================================
   Relatório VSL — Worker
   API (login, cadastro, relatórios) + página pública do relatório
   ============================================================ */
import { conferirCodigoAdmin, conferirSenha, criarToken, hashSenha, novoId, usuarioDaRequisicao } from './auth.js';
import { ADMIN_MANIFEST, ADMIN_SW } from './adminsw.js';
import { avisosDeAtraso, ehPainelAvisos } from './avisos.js';
import { listaRenomeios, renomearTalhoesPindaituba } from './renomeio.js';
import { renomearTalhoesRS, statusRenomeioRS } from './renomeiors.js';
import { trocarVitrineCP, statusVitrineCP } from './vitrinecp.js';
import { aplicarParcelasCP, statusParcelasCP } from './parcelascp.js';
import { aplicarAreaPindaituba, statusAreaPindaituba } from './areapindaituba.js';
import { testePushAdm, statusTestePush } from './testepush.js';
import { apagarObservacaoAntiga, calibrarPontes1311 } from './limpeza.js';
import { apagarComentario, apagarLeitor, comentar, compartilhou, contaTitular, contarNaoLidas, donosDe, criarComum, criarLeitor, editarComum, excluirComum, curtir, definirAdm, leitorDe, lerCorrecao, listarEquipe, listarLeitores, marcarLidas, notificacoes, salvarCorrecao, timeline, trocarSenhaLeitor, perfilDaEquipe } from './equipe.js';
import { alertaAltaSoja, statusAlta } from './altasoja.js';
import { mudaQuadros, mudouDados, quadroPronto } from './quadros.js';
import { preencherResumos } from './resumokml.js';
import { cfgSet, pastaRaiz, trocarCodigo, urlAutorizacao } from './google.js';
import { espaco, ler as lerMidia, salvar as salvarMidia } from './midia.js';
import { raioX } from './armazenamento.js';
import { MAPA_CHUVA_CSS, MAPA_CHUVA_JS } from './mapachuva.js';
import { EXPORTA_CHUVA_JS } from './exportachuva.js';
import { juntarRelatorios, paginaRelatorio, paginaSimples } from './pagina.js';
import { traduzirRelatorio } from './traducao.js';
import { blocosAgro, textosAgro } from './agrorel.js';
import { registrarAcesso } from './acessos.js';
import { juntarMesmoNome, kmlParaGeo } from './kml.js';
import { padronizarSafras, safraAtual, safraPadrao, safrasProntas } from './safras.js';

// onde fica a capa leve de uma foto: "rel/item.jpg" → "rel/item.capa.jpg" (no Google Drive não há)
const chaveCapa = (chave) => (!chave || String(chave).startsWith('drive:')) ? '' : String(chave).replace(/\.[a-z0-9]+$/i, '') + '.capa.jpg';
import { baixaPorRelatorio, baixasRetroativas, dadosParaRelatorio, garantir as garantirAgro, modulosAdmin, padronizarVariedades, rotasAgro, salvarModulos } from './agro.js';
import { cargaEstoqueSantaPaula, trocarGlifosatoSantaPaula, voltarLastingSantaPaula, trocarZappSantaPaula, tiposSantaPaula, cargaComprasGerais } from './cargaestoque.js';
import { NOVIDADE_CLIMA, avisarAplicacoes, avisarNovidade, avisarPertoDaHora, chavePublica, garantirPush, rotasPush } from './push.js';
import { TERMOS_HTML, TERMOS_VERSAO, paginaTermos, rotasTermos } from './termos.js';
import { rotasAcessos, rotasPortal } from './portal.js';
import { paginaPortal } from './portalpagina.js';
import { climaDe } from './mercado.js';
import { UFS_LINHAS } from './ufs.js';
import { atualizarChuva, mapaRapido } from './chuva.js';
import { rotasPainelFaz } from './painelfaz.js';
import { PORTAL_MANIFEST, PORTAL_SW } from './portalsw.js';
import { areasAdmin, resumoLeitor, cancelarCobranca, criarCobranca, criarConta, salvarDocumento, salvarDadosConta, definirPrazo, ehAdmin, excluirConta, listarPagamentos, pagamentoManual, paginaAdmin, promover, resumoAdmin, salvarAssinatura, salvarConfigPagto, trocarSenha, webhookPicPay } from './admin.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Item-Id,X-Rel-Id'
};

// cada conta pode cadastrar até 4 responsáveis (nomes que aparecem para escolher no relatório); a conta administradora, até 6
const MAX_RESPONSAVEIS = 4;
const MAX_RESPONSAVEIS_ADMIN = 6;
let respPronta = null;
function garantirResponsaveis(env) {
  if (!respPronta) {
    respPronta = env.DB.prepare(`CREATE TABLE IF NOT EXISTS responsaveis (
      id         TEXT PRIMARY KEY,
      usuario_id TEXT NOT NULL,
      nome       TEXT NOT NULL,
      criado_em  TEXT DEFAULT (datetime('now'))
    )`).run().catch((e) => { respPronta = null; throw e; });
  }
  return respPronta;
}

// telefone e e-mail de contato da empresa (aparecem abaixo do nome no relatório do cliente); tabela criada sozinha
let contatoPronto = null;
function garantirContatos(env) {
  if (!contatoPronto) {
    contatoPronto = env.DB.prepare(`CREATE TABLE IF NOT EXISTS contatos (
      usuario_id TEXT PRIMARY KEY,
      telefone   TEXT DEFAULT '',
      email      TEXT DEFAULT '',
      atualizado_em TEXT DEFAULT (datetime('now'))
    )`).run().catch((e) => { contatoPronto = null; throw e; });
  }
  return contatoPronto;
}
async function lerContato(env, uid) {
  try {
    await garantirContatos(env);
    const r = uid ? await env.DB.prepare('SELECT telefone, email FROM contatos WHERE usuario_id = ?').bind(uid).first() : null;
    return { telefone: (r && r.telefone) || '', email: (r && r.email) || '' };
  } catch (e) { return { telefone: '', email: '' }; }
}

const json = (dados, status = 200) => new Response(JSON.stringify(dados), {
  status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, CORS)
});
const html = (txt, status = 200) => new Response(txt, {
  status, headers: { 'Content-Type': 'text/html; charset=utf-8' }
});

// Áudio pedido por pedaços (Range): o iPhone só toca <audio> se o servidor responder 206.
// Áudio é pequeno (alguns MB), então lê inteiro e devolve só o trecho pedido.
async function comFaixa(req, resp) {
  const faixa = req.headers.get('Range');
  const mime = (resp.headers.get('Content-Type') || '').toLowerCase();
  if (!mime.startsWith('audio/')) return resp;
  const buf = await resp.arrayBuffer();
  const h = new Headers(resp.headers);
  h.set('Accept-Ranges', 'bytes');
  const m = faixa && /^bytes=(\d*)-(\d*)$/.exec(faixa.trim());
  if (!m || (!m[1] && !m[2])) { h.set('Content-Length', String(buf.byteLength)); return new Response(buf, { status: 200, headers: h }); }
  const tam = buf.byteLength;
  let ini = m[1] ? Number(m[1]) : Math.max(0, tam - Number(m[2]));
  let fim = m[1] && m[2] ? Math.min(Number(m[2]), tam - 1) : tam - 1;
  if (ini >= tam || ini > fim) {
    h.set('Content-Range', 'bytes */' + tam);
    return new Response(null, { status: 416, headers: h });
  }
  h.set('Content-Range', 'bytes ' + ini + '-' + fim + '/' + tam);
  h.set('Content-Length', String(fim - ini + 1));
  return new Response(buf.slice(ini, fim + 1), { status: 206, headers: h });
}

// devolve a mesma mídia como arquivo para baixar (Content-Disposition: attachment); o nome vem de ?n=
function comoDownload(resp, nome) {
  const mime = (resp.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic',
    'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm',
    'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3', 'audio/webm': 'webm', 'audio/ogg': 'ogg' }[mime] || 'bin';
  let base = String(nome || 'midia').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[._]+|[._]+$/g, '').slice(0, 60) || 'midia';
  if (!new RegExp('\\.' + ext + '$', 'i').test(base)) base += '.' + ext;
  const h = new Headers(resp.headers);
  h.set('Content-Disposition', 'attachment; filename="' + base + '"');
  h.set('Cache-Control', 'no-store');
  return new Response(resp.body, { status: resp.status, headers: h });
}

/* capa do app (apple-touch-icon): desenhada aqui mesmo, sem arquivo de imagem */
function desenharIcone(tipo, S) {
  var adm = tipo === 'adm', c1 = adm ? [58, 90, 120] : [42, 157, 92], c2 = adm ? [28, 47, 66] : [20, 92, 50];
  var K = 512 / S, buf = new Uint8Array(S * S * 3);
  function caixa(x, y, x0, y0, w, h, r) {
    var cx = Math.min(Math.max(x, x0 + r), x0 + w - r), cy = Math.min(Math.max(y, y0 + r), y0 + h - r);
    return (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r;
  }
  function elipse(x, y, cx, cy, a, b, ang) {
    var dx = x - cx, dy = y - cy, co = Math.cos(ang), si = Math.sin(ang), u = dx * co + dy * si, v = -dx * si + dy * co;
    return (u * u) / (a * a) + (v * v) / (b * b) <= 1;
  }
  function cor(x, y) {
    var t = (x + y) / 1024, c = [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t];
    var escuro = adm ? [28, 47, 66] : [20, 85, 46];
    if (caixa(x, y, 122, 92, 254, 340, 28) && x - y <= 208) {
      c = [255, 255, 255];
      if (x >= 300 && y <= 168) c = [207, 227, 214];
      if (caixa(x, y, 164, 196, 150, 16, 8)) c = escuro;
      if (caixa(x, y, 164, 236, 184, 12, 6) || caixa(x, y, 164, 268, 184, 12, 6) || caixa(x, y, 164, 300, 120, 12, 6)) c = [201, 216, 206];
    }
    var dx = x - 358, dy = y - 372;
    if (dx * dx + dy * dy <= 92 * 92) {
      c = [245, 181, 10];
      if (adm) {
        var r = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx), p = Math.PI / 4, d = Math.abs(((a % p) + p) % p - p / 2);
        if ((r <= 44 && r >= 18) || (r > 44 && r <= 62 && d > p / 2 - 0.2)) c = escuro;
      } else if (caixa(x, y, 352, 348, 12, 80, 6) || elipse(x, y, 329, 337, 38, 16, 0.64) || elipse(x, y, 389, 322, 40, 17, -0.66)) c = escuro;
    }
    return c;
  }
  var N = 3;
  for (var j = 0; j < S; j++) for (var i = 0; i < S; i++) {
    var R = 0, G = 0, B = 0;
    for (var m = 0; m < N; m++) for (var n = 0; n < N; n++) {
      var c = cor((i + (n + 0.5) / N) * K, (j + (m + 0.5) / N) * K); R += c[0]; G += c[1]; B += c[2];
    }
    var o = (j * S + i) * 3; buf[o] = R / (N * N); buf[o + 1] = G / (N * N); buf[o + 2] = B / (N * N);
  }
  return buf;
}
async function pngIcone(tipo, tam) {
  var S = tam || 180, raw = desenharIcone(tipo, S), lin = new Uint8Array((S * 3 + 1) * S);
  for (var y = 0; y < S; y++) lin.set(raw.subarray(y * S * 3, (y + 1) * S * 3), y * (S * 3 + 1) + 1);
  var cs = new Response(new Blob([lin]).stream().pipeThrough(new CompressionStream('deflate')));
  var z = new Uint8Array(await cs.arrayBuffer());
  var tab = []; for (var n = 0; n < 256; n++) { var k = n; for (var b = 0; b < 8; b++) k = k & 1 ? 0xEDB88320 ^ (k >>> 1) : k >>> 1; tab[n] = k >>> 0; }
  function crc(u) { var k = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) k = tab[(k ^ u[i]) & 255] ^ (k >>> 8); return (k ^ 0xFFFFFFFF) >>> 0; }
  function bloco(tp, dados) {
    var o = new Uint8Array(12 + dados.length), v = new DataView(o.buffer);
    v.setUint32(0, dados.length); for (var i = 0; i < 4; i++) o[4 + i] = tp.charCodeAt(i);
    o.set(dados, 8); v.setUint32(8 + dados.length, crc(o.subarray(4, 8 + dados.length))); return o;
  }
  var ih = new Uint8Array(13), vh = new DataView(ih.buffer); vh.setUint32(0, S); vh.setUint32(4, S); ih[8] = 8; ih[9] = 2;
  var partes = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', ih), bloco('IDAT', z), bloco('IEND', new Uint8Array(0))];
  var tot = 0; partes.forEach(function (p) { tot += p.length; });
  var out = new Uint8Array(tot), pos = 0; partes.forEach(function (p) { out.set(p, pos); pos += p.length; });
  return new Response(out, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' } });
}

let cargaTentada = false, avisoTentado = false;

// coluna "pos" dos registros (ordem escolhida pelo consultor no relatório): criada uma vez por instância
let posOk = false;
async function garantirPos(env) {
  if (posOk) return;
  try { await env.DB.prepare('ALTER TABLE itens ADD COLUMN pos REAL').run(); } catch (e) { /* já existe */ }
  posOk = true;
}

// PDFs enviados por link vencem em 30 dias (cron da madrugada apaga)
async function limparPdfs(env) {
  if (!env.MIDIA) return;
  const limite = Date.now() - 30 * 864e5;
  let cursor, voltas = 0;
  do {
    const l = await env.MIDIA.list({ prefix: 'pdf/', cursor, limit: 500 });
    const velhos = (l.objects || []).filter((o) => new Date(o.uploaded).getTime() < limite).map((o) => o.key);
    if (velhos.length) await env.MIDIA.delete(velhos);
    cursor = l.truncated ? l.cursor : null;
  } while (cursor && ++voltas < 20);
}

// quadros pesados guardados prontos (segundos até vencer); ver quadros.js
const QUADROS = { '/api/painel/fazendas': 1800, '/api/painel/fazenda': 1800, '/api/agro/admin/plantio': 3600, '/api/agro/comparativo': 3600, '/api/agro/colheita-prevista': 3600 };

// logo e nome da empresa que saem no relatório (e no PowerPoint): os da conta; o usuário comum de uma equipe
// que não subiu os dele usa os do Adm (se o Adm trocar o logo, a equipe toda passa a usar o novo).
// Telefone e e-mail de contato continuam sendo os de cada conta (lerContato).
async function perfilDoRelatorio(env, uid) {
  if (!uid) return {};
  const ler = (id) => env.DB.prepare('SELECT empresa,cidade,logo FROM perfis WHERE usuario_id = ?').bind(id).first();
  const pe = await perfilDaEquipe(env, uid);   // equipe "tudo em comum": sempre o logo e a empresa do Adm
  if (pe) return { empresa: pe.empresa || '', cidade: pe.cidade || '', logo: pe.logo };
  const p = Object.assign({}, (await ler(uid)) || {});
  if (p.logo && String(p.empresa || '').trim()) return p;
  const titular = await contaTitular(env, uid).catch(() => uid);
  if (!titular || titular === uid) return p;
  const t = (await ler(titular).catch(() => null)) || {};
  if (!p.logo && t.logo) p.logo = t.logo;
  if (!String(p.empresa || '').trim() && t.empresa) { p.empresa = t.empresa; if (!String(p.cidade || '').trim()) p.cidade = t.cidade || ''; }
  return p;
}

// mapa da fazenda vindo do app: talhões com o mesmo nome viram um talhão só (MultiPolygon, área somada)
function kmlJunto(t) {
  try { const o = typeof t === 'string' ? JSON.parse(t) : t; return JSON.stringify(juntarMesmoNome(o).gj); }
  catch (e) { return typeof t === 'string' ? t : JSON.stringify(t); }
}

// relatório mostra o nome atual da fazenda e do produtor (o cadastro pode ter sido renomeado depois da visita);
// só na página: o que ficou gravado no relatório não muda
async function nomesAtuais(env, rels) {
  try {
    const fids = [...new Set(rels.map((r) => r.fazenda_id).filter(Boolean))], pids = [...new Set(rels.map((r) => r.produtor_id).filter(Boolean))];
    const nf = {}, np = {};
    if (fids.length) ((await env.DB.prepare('SELECT id, nome FROM fazendas WHERE id IN (' + fids.map(() => '?').join(',') + ')').bind(...fids).all()).results || []).forEach((x) => { if (String(x.nome || '').trim()) nf[x.id] = String(x.nome).trim(); });
    if (pids.length) ((await env.DB.prepare('SELECT id, nome FROM produtores WHERE id IN (' + pids.map(() => '?').join(',') + ')').bind(...pids).all()).results || []).forEach((x) => { if (String(x.nome || '').trim()) np[x.id] = String(x.nome).trim(); });
    rels.forEach((r) => { if (nf[r.fazenda_id]) r.fazenda = nf[r.fazenda_id]; if (np[r.produtor_id]) r.produtor = np[r.produtor_id]; });
  } catch (e) { /* fica o nome gravado */ }
}

export default {
  async fetch(req, env, ctx) {
    const res = await this.responder(req, env, ctx);
    // lançamento que muda os quadros: sobe a versão (os quadros prontos antigos deixam de valer)
    try {
      const rota = new URL(req.url).pathname;
      if (res && res.status < 400 && mudaQuadros(rota, req.method)) await mudouDados(env).catch(() => {});   // antes de responder: a próxima tela já vem atualizada
    } catch (e) { /* não atrapalha a resposta */ }
    return res;
  },

  async responder(req, env, ctx) {
    const url = new URL(req.url);
    const rota = url.pathname;
    const origem = url.origin;

    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    // carga única do estoque da Santa Paula (safra 26/27): tenta uma vez por instância até ficar feita
    // aviso único às contas do app: mapa da chuva na previsão do tempo (sai uma vez só, ver avisarNovidade)
    if (!avisoTentado) { avisoTentado = true; ctx.waitUntil(avisarNovidade(env, 'aviso:novidade_clima', NOVIDADE_CLIMA).catch((e) => console.log('aviso novidade:', e.message))); }
    if (!cargaTentada) { cargaTentada = true; ctx.waitUntil(garantirAgro(env).then(() => cargaEstoqueSantaPaula(env)).then(() => trocarGlifosatoSantaPaula(env)).then(() => voltarLastingSantaPaula(env)).then(() => trocarZappSantaPaula(env)).then(() => tiposSantaPaula(env)).then(() => cargaComprasGerais(env)).catch((e) => console.log('carga do estoque:', e.message)));
      ctx.waitUntil(garantirAgro(env).then(() => renomearTalhoesPindaituba(env)).catch((e) => console.log('renomeio de talhões:', e.message)));
      ctx.waitUntil(garantirAgro(env).then(() => renomearTalhoesRS(env)).catch((e) => console.log('renomeio RS:', e.message)));
      ctx.waitUntil(trocarVitrineCP(env).catch((e) => console.log('vitrine CP:', e.message)));   // novo desenho do VITRINE (CENTRO DE PESQUISA), uma vez só
      ctx.waitUntil(trocarVitrineCP(env).then(() => aplicarParcelasCP(env)).catch((e) => console.log('parcelas CP:', e.message)));   // divisões (parcelas) dos blocos do CENTRO DE PESQUISA, uma vez só
      ctx.waitUntil(aplicarAreaPindaituba(env).catch((e) => console.log('área Pindaituba:', e.message)));   // área medida do TH122A e TH122B (Recanto do Pindaituba), uma vez só
      ctx.waitUntil(testePushAdm(env).catch((e) => console.log('teste de push:', e.message)));   // notificação de teste para a conta do administrador, uma vez só
      ctx.waitUntil(import('./contavinicius.js').then((m) => m.migrarVinicius(env).then(() => m.marcarVieiraTodos(env))).catch((e) => console.log('conta Vinicius:', e.message)));   // relatórios, fazendas e clientes da conta antiga do Vinicius para a conta dele na equipe Vieira Junior, uma vez só
      ctx.waitUntil(apagarObservacaoAntiga(env).catch((e) => console.log('limpeza da observação:', e.message)));
      ctx.waitUntil(calibrarPontes1311(env).catch((e) => console.log('calibração Pontes e Lacerda:', e.message)));
      ctx.waitUntil(baixasRetroativas(env).catch((e) => console.log('baixa das visitas:', e.message)));
      ctx.waitUntil(import('./logoconta.js').then((m) => m.aplicarLogoFrancisco(env).then(() => m.aplicarLogoGislaine(env)).then(() => m.aplicarLogoWenio(env))).catch((e) => console.log('logo das contas:', e.message)));   // logo CSI AGRO (Francisco Antero), AGRO AMAZÔNIA (Gislaine) e MENTORA (Wenio), uma vez só cada
      ctx.waitUntil(garantirAgro(env).then(() => import('./recuperasan.js')).then((m) => m.recuperarSanIgnacio(env)).catch((e) => console.log('San Ignacio:', e.message))); }   // nomes antigos dos talhões → KML novo, uma vez só   // relatórios dos últimos 14 dias dão baixa nas visitas programadas, uma vez só

    try {
      /* ================= público ================= */

      // site institucional: www.amvs.ia.br mostra o site; amvs.ia.br e o app
      if (url.hostname.startsWith('www.')) {
        const mapaSite = { '/': '/amvs/', '/planos': '/amvs/planos', '/contato': '/amvs/contato' };
        if (mapaSite[rota] && env.ASSETS) {
          const u2 = new URL(req.url); u2.pathname = mapaSite[rota];
          return env.ASSETS.fetch(new Request(u2.toString(), req));
        }
      } else if (rota === '/amvs' || rota.startsWith('/amvs/')) {
        return Response.redirect('https://www.' + url.hostname + '/', 302);
      }

      // endereço próprio do painel (painel.amvs.ia.br): a página inicial é o painel
      if (url.hostname.startsWith('painel.') && (rota === '/' || rota === '/index.html')) return Response.redirect(origem + '/admin', 302);

      // capa do app na tela inicial do iPhone (apple-touch-icon)
      if (rota === '/api/icone/app.png') return pngIcone('app');
      if (rota === '/api/icone/adm.png') return pngIcone('adm');
      if (rota === '/api/icone/adm-192.png') return pngIcone('adm', 192);   // ícones do app do painel no tamanho que o manifesto diz
      if (rota === '/api/icone/adm-512.png') return pngIcone('adm', 512);

      // aviso de pagamento da PicPay (a chave vai no cabeçalho authorization; sem login de usuário)
      if (rota === '/api/pagamentos/picpay' && req.method === 'POST') {
        const w = await webhookPicPay(env, req);
        return json(w.corpo, w.status);
      }

      // limpeza do app no aparelho: apaga o cache antigo e recarrega a versão nova (não mexe nos relatórios guardados)
      if (rota === '/api/limpar') {
        const pagina = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Atualizando</title>' +
          '<style>body{font-family:-apple-system,sans-serif;background:#f3f6f4;color:#14532d;text-align:center;padding:64px 24px}</style></head><body>' +
          '<h2>Atualizando o app…</h2><p id="m">Limpando a versão antiga.</p><script>' +
          '(async function(){try{var r=await navigator.serviceWorker.getRegistrations();for(var i=0;i<r.length;i++)await r[i].unregister();}catch(e){}' +
          'try{var k=await caches.keys();for(var j=0;j<k.length;j++)await caches.delete(k[j]);}catch(e){}' +
          'document.getElementById("m").textContent="Pronto! Abrindo a versão nova…";setTimeout(function(){location.replace("/?v="+Date.now());},700);})();' +
          '</script></body></html>';
        return new Response(pagina, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      }

      // Termos de Uso e Privacidade: página pública; ?fragmento=1 devolve só o texto (a tela de aceite do app usa)
      if (rota === '/termos' || rota === '/termos/') {
        if (url.searchParams.get('fragmento') === '1') {
          return new Response(TERMOS_HTML, { headers: Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'X-Termos-Versao': TERMOS_VERSAO, 'Cache-Control': 'no-store' }, CORS) });
        }
        return html(paginaTermos());
      }

      // acesso da fazenda e do operador: página e API próprias (login separado do consultor)
      // divisas dos estados para o mapa da chuva (arquivo fixo, cache longo)
      if (rota === '/portal/ufs.json') return new Response(UFS_LINHAS, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=2592000' } });
      if (rota === '/portal' || rota === '/portal/') return html(paginaPortal());
      if (rota === '/admin-sw.js') return new Response(ADMIN_SW, { headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache' } });
      if (rota === '/admin.webmanifest') return new Response(ADMIN_MANIFEST, { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600' } });
      if (rota === '/portal-sw.js') return new Response(PORTAL_SW, { headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache' } });
      if (rota === '/portal.webmanifest') return new Response(PORTAL_MANIFEST, { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600' } });
      if (rota.startsWith('/api/portal/')) return await rotasPortal(env, req, rota, url, ctx);

      // mapa da chuva para o app de campo (o mesmo do portal e do painel); o app carrega quando abre a previsão
      if (rota === '/api/mapachuva.js') {
        const js = '(function(){var s=document.createElement("style");s.textContent=' + JSON.stringify(MAPA_CHUVA_CSS) + ';document.head.appendChild(s);})();\n' +
          MAPA_CHUVA_JS + '\nwindow.MapaChuva = MapaChuva;\n' + EXPORTA_CHUVA_JS + '\nwindow.ExportaChuva = ExportaChuva;';
        return new Response(js, { headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*' } });
      }

      // grade do mapa da chuva (previsão pública do modelo europeu) para o app de campo: sem login, resposta rápida
      if (rota === '/api/mapachuva.json') {
        const r = await mapaRapido(env, ctx);
        return new Response(JSON.stringify(Object.assign({ ok: !!(r.mapa && r.mapa.v) }, r)), {
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=600', 'Access-Control-Allow-Origin': '*' } });
      }

      // raio-X do armazenamento: só totais (quantidade e tamanho por tipo), sem nomes nem arquivos
      if (rota === '/api/status/armazenamento') return json(await raioX(env, url.searchParams.get('novo') === '1'));
      // preenche os resumos dos mapas que faltam (lotes pequenos; o cron também faz)
      if (rota === '/api/status/resumos') return json(await preencherResumos(env, 600000));
      if (rota === '/api/status/alta') { if (env.ADMIN_KEY && url.searchParams.get('key') === env.ADMIN_KEY && url.searchParams.get('forcar')) return json(await alertaAltaSoja(env, true, url.searchParams.get('modo') || '')); return json(await statusAlta(env)); }
      // situação da mudança da conta do Vinicius para a equipe Vieira Junior (só contagens)
      if (rota === '/api/status/migra-v') { const { statusMigraVinicius } = await import('./contavinicius.js'); return json(await statusMigraVinicius(env)); }
      if (rota === '/api/status/espaco-video') {   // redução dos vídeos pesados (temporária, com chave)
        const { videosPesados } = await import('./diagespaco.js');
        const r = await videosPesados(env, req, url);
        if (r.arquivo) return new Response(r.arquivo, { headers: { 'Content-Type': 'application/octet-stream' } });
        return json(r.corpo, r.status || 200);
      }
      if (rota === '/api/status/espaco') { const { diagEspaco } = await import('./diagespaco.js'); return json(await diagEspaco(env, url.searchParams.get('k'))); }   // consulta temporária (só leitura, com chave)
      if (rota === '/api/status/logo-conta') { const { statusLogoFrancisco } = await import('./logoconta.js'); return json(await statusLogoFrancisco(env)); }
      if (rota === '/api/status/recupera-san') { const { statusRecuperaSan } = await import('./recuperasan.js'); return json(await statusRecuperaSan(env)); }
      if (rota === '/api/status/baixa-visitas') { const v = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'baixa:visitas-1612'").first().catch(() => null); return json(v ? JSON.parse(v.valor) : { pendente: true }); }
      if (rota === '/api/status/calib') { const { results: cs } = await env.DB.prepare("SELECT chave, valor FROM config WHERE chave IN ('calib:pontes-1311','calib:comodoro-1311','calib:futuro-1412')").all().catch(() => ({ results: [] })); const o = {}; (cs || []).forEach((c) => { o[c.chave] = JSON.parse(c.valor); }); return json(Object.keys(o).length ? o : { pendente: true }); }
      if (rota === '/api/status/limpeza') { const c = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'limpeza:protocolos-1211'").first().catch(() => null); return json(c ? JSON.parse(c.valor) : { pendente: true }); }
      // consulta temporária (protegida por chave), só leitura: plantio da La Gloria (conferir a % plantada)
      if (rota === '/api/status/renomeio-rs') return json(await statusRenomeioRS(env));
      if (rota === '/api/status/vitrine-cp') return json(await statusVitrineCP(env));
      if (rota === '/api/status/parcelas-cp') return json(await statusParcelasCP(env));
      if (rota === '/api/status/area-pindaituba') return json(await statusAreaPindaituba(env));
      if (rota === '/api/status/teste-push') return json(await statusTestePush(env));
      if (rota === '/api/status/renomeio') { const c = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'renomeio:pindaituba-127'").first().catch(() => null); return json(c ? JSON.parse(c.valor) : { feito: false }); }
      // diagnóstico só de tamanhos (sem nomes nem conteúdo): ajuda a achar dado grande que estoura o processamento
      if (rota === '/api/status/tamanhos') {
        const q = async (sql) => { try { return (await env.DB.prepare(sql).all()).results || []; } catch (e) { return [{ erro: String(e.message || e).slice(0, 120) }]; } };
        return json({
          fazendas: await q("SELECT substr(id,1,6) id, length(talhoes) kml_bytes, (SELECT COUNT(*) FROM plantio p WHERE p.fazenda_id = f.id) plantio, (SELECT COUNT(*) FROM recomendacoes r WHERE r.fazenda_id = f.id) recs FROM fazendas f ORDER BY length(talhoes) DESC LIMIT 12"),
          totais: await q("SELECT (SELECT COUNT(*) FROM fazendas) fazendas, (SELECT COALESCE(SUM(length(talhoes)),0) FROM fazendas) kml_total, (SELECT COUNT(*) FROM plantio) plantio, (SELECT MAX(length(lanc)) FROM plantio) maior_lanc, (SELECT MAX(length(partes)) FROM plantio) maior_partes, (SELECT COUNT(*) FROM recomendacoes) recs, (SELECT MAX(length(dados)) FROM recomendacoes) maior_rec, (SELECT COALESCE(SUM(length(dados)),0) FROM recomendacoes) recs_total"),
          estoque: await q("SELECT COUNT(*) n FROM estoque_agro"),
          maiores_recs: await q("SELECT substr(id,1,6) id, substr(fazenda_id,1,6) faz, length(dados) bytes FROM recomendacoes ORDER BY length(dados) DESC LIMIT 6")
        });
      }

      if (rota === '/api/status') {
        const e = await espaco(env).catch(function () { return {}; });
        const cg = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'carga:estoque_sp2627'").first().catch(function () { return null; });
        const tg = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'carga:sp_roundup'").first().catch(function () { return null; });
        const tz = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'carga:sp_zapp'").first().catch(function () { return null; });
        const av = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'aviso:novidade_clima'").first().catch(function () { return null; });
        const tt = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'carga:sp_tipos'").first().catch(function () { return null; });
        const cc = await env.DB.prepare("SELECT chave, valor FROM config WHERE chave IN ('carga:compra_catarinense', 'carga:compra_pindaituba', 'carga:compra_pantaneira')").all().catch(function () { return { results: [] }; });
        const compras = {}; (cc.results || []).forEach(function (r) { const v = JSON.parse(r.valor); compras[r.chave.slice(13)] = { itens: v.itens, fazendas: v.fazendas_grupo, sem_preco: v.sem_preco, total: v.total }; });
        const tk = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'carga:sp_lasting'").first().catch(function () { return null; });
        return json({ ok: true, midia: e.modo || null, usado: e.usado || 0, limite: e.limite || 0, carga_estoque: cg ? JSON.parse(cg.valor).itens : 0, troca_glifosato: tg ? JSON.parse(tg.valor).linhas : null, volta_lasting: tk ? { linhas: JSON.parse(tk.valor).linhas, karate: JSON.parse(tk.valor).karate_restante } : null, troca_zapp: tz ? JSON.parse(tz.valor).linhas : null, tipos: tt ? JSON.parse(tt.valor) : null, compras, aviso_clima: av ? JSON.parse(av.valor) : null });
      }

      // PDF enviado pelo link (celular que não compartilha arquivo): /p/<id>/<nome>.pdf, guardado 30 dias
      if (rota.startsWith('/p/')) {
        const id = (rota.split('/')[2] || '').replace(/[^a-z0-9]/gi, '');
        const obj = id && env.MIDIA ? await env.MIDIA.get('pdf/' + id + '.pdf') : null;
        if (!obj) return html(paginaSimples('PDF não encontrado', 'O link venceu (fica 30 dias) ou está errado. Peça um novo ao consultor.'), 404);
        const nome = decodeURIComponent((rota.split('/')[3] || 'planejamento.pdf')).replace(/[^\w.\-]/g, '_');
        return new Response(obj.body, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="' + nome + '"', 'Cache-Control': 'private, max-age=3600' } });
      }

      if (rota.startsWith('/img/')) {
        let chave = decodeURIComponent(rota.slice(5));
        const cache = caches.default;
        // ?capa=1: a versão leve da foto (a prévia do WhatsApp não carrega foto de vários MB);
        // se ainda não foi gerada, cai na original e não guarda no cache (a leve pode chegar depois)
        if (url.searchParams.get('capa') === '1') {
          const kc = chaveCapa(chave);
          const leve = kc ? await lerMidia(env, kc) : null;
          if (leve) {
            const chaveC = new Request(origem + '/img/' + encodeURIComponent(kc));
            const g = await cache.match(chaveC);
            if (g) return g;
            const rc = new Response(leve.corpo, { headers: { 'Content-Type': leve.mime, 'Cache-Control': 'public, max-age=86400', 'Access-Control-Allow-Origin': '*' } });
            ctx.waitUntil(cache.put(chaveC, rc.clone()));
            return rc;
          }
        }
        const chaveCache = new Request(origem + '/img/' + encodeURIComponent(chave));
        const baixar = url.searchParams.get('baixar') === '1';
        const guardado = await cache.match(chaveCache);
        if (guardado) return baixar ? comoDownload(guardado, url.searchParams.get('n')) : comFaixa(req, guardado);

        const m = await lerMidia(env, chave);
        if (!m) return new Response('não encontrado', { status: 404 });
        const resp = new Response(m.corpo, {
          headers: {
            'Content-Type': m.mime,
            'Cache-Control': 'public, max-age=31536000, immutable',
            'Access-Control-Allow-Origin': '*'
          }
        });
        ctx.waitUntil(cache.put(chaveCache, resp.clone()));
        return baixar ? comoDownload(resp, url.searchParams.get('n')) : comFaixa(req, resp);
      }

      // a página do painel é aberta; quem valida é o /api/admin/* com o token
      if (rota === '/admin' || rota === '/admin/') {
        // sem cache: o navegador sempre pega o painel atual (ex.: campo do código de confirmação)
        return new Response(paginaAdmin('AMVS'), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      }

      // PowerPoint gerado na página do relatório: o navegador envia o arquivo e recebe um link de download de verdade
      // (iPhone, app na tela inicial e navegador do WhatsApp não salvam o arquivo gerado na própria página).
      // Só para relatórios publicados; guarda um arquivo por relatório (o anterior é apagado).
      if (rota.startsWith('/ppt/')) {
        const partes = rota.slice(5).split('/');
        const chaveRel = String(partes[0] || '').replace(/[^A-Za-z0-9_+-]/g, '').slice(0, 400);
        if (!chaveRel) return json({ erro: 'relatório inválido' }, 400);
        if (req.method === 'POST') {
          const ids = [...new Set(chaveRel.split('+').filter(Boolean))].slice(0, 20);
          const { results: pub } = await env.DB.prepare(`SELECT id FROM relatorios WHERE status = 'publicado' AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
          if (!pub || pub.length !== ids.length) return json({ erro: 'relatório não encontrado' }, 404);
          const dados = await req.arrayBuffer();
          const b = new Uint8Array(dados.slice(0, 2));
          if (dados.byteLength < 100 || dados.byteLength > 80 * 1024 * 1024 || b[0] !== 0x50 || b[1] !== 0x4b) return json({ erro: 'arquivo inválido' }, 400);
          const antigos = await env.MIDIA.list({ prefix: 'ppt/' + chaveRel + '/' }).catch(() => ({ objects: [] }));
          if (antigos.objects && antigos.objects.length) await env.MIDIA.delete(antigos.objects.map((o) => o.key)).catch(() => {});
          const rnd = novoId('p');
          const nomeArq = (String(url.searchParams.get('n') || 'relatorio.pptx').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 120) || 'relatorio.pptx').replace(/(\.pptx)?$/i, '.pptx');
          await env.MIDIA.put('ppt/' + chaveRel + '/' + rnd + '.pptx', dados, { httpMetadata: { contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' } });
          return json({ ok: true, url: '/ppt/' + chaveRel + '/' + rnd + '/' + nomeArq });
        }
        const rnd = String(partes[1] || '').replace(/[^A-Za-z0-9]/g, '');
        const nomeArq = String(partes[2] || 'relatorio.pptx').replace(/[^A-Za-z0-9._-]/g, '') || 'relatorio.pptx';
        const obj = rnd ? await env.MIDIA.get('ppt/' + chaveRel + '/' + rnd + '.pptx') : null;
        if (!obj) return new Response('Arquivo expirado: gere o PowerPoint de novo na página do relatório.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        return new Response(obj.body, { headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'Content-Disposition': 'attachment; filename="' + nomeArq + '"', 'Cache-Control': 'private, no-store' } });
      }

      if (rota.startsWith('/r/')) {
        await padronizarSafras(env);   // relatório aberto antes de alguém usar o app já sai com a safra no padrão
        await padronizarVariedades(env);   // e com as variedades no nome do catálogo ("Olimpo" → "BMX Olimpo IPRO")
        let bruto = rota.slice(3).replace(/\/$/, '');
        try { bruto = decodeURIComponent(bruto); } catch (e) {}
        // /r/<id>/traduzir?lang=en devolve as legendas e textos do relatório traduzidos (pt → en/es)
        const querTraduzir = /\/traduzir$/.test(bruto);
        if (querTraduzir) bruto = bruto.replace(/\/traduzir$/, '');
        const ids = [...new Set(bruto.split(/[+,\s]+/).filter(Boolean))].slice(0, 20);

        // link único com várias visitas: /r/<id1>+<id2>+...
        if (ids.length > 1) {
          const marcas = ids.map(() => '?').join(',');
          const { results: rels } = await env.DB.prepare(
            `SELECT * FROM relatorios WHERE status = 'publicado' AND id IN (${marcas})`).bind(...ids).all();
          const donos = new Set((rels || []).map((r) => r.usuario_id || ''));
          if (!rels || rels.length !== ids.length || donos.size !== 1) {
            return html(paginaSimples('Relatório não disponível',
              'Este link não existe ou alguma das visitas ainda não foi finalizada pelo técnico.'), 404);
          }
          await nomesAtuais(env, rels);   // nome da fazenda e do produtor como estão hoje no cadastro
          const { results: todos0 } = await env.DB.prepare(
            `SELECT * FROM itens WHERE relatorio_id IN (${marcas}) ORDER BY capturado_em ASC`).bind(...ids).all();
          const todos = (todos0 || []).filter((i) => !Number(i.oculto));   // foto/vídeo ocultado na correção não vai para o cliente
          if (querTraduzir) {
            const agT = await dadosParaRelatorio(env, rels[0]).catch(() => null);
            return json(await traduzirRelatorio(env, [juntarRelatorios(rels), ...rels], todos || [], url.searchParams.get('lang'), textosAgro(agT ? blocosAgro(agT, { semAplicadas: true }) : null)));
          }
          const perfilJ = Object.assign({}, await perfilDoRelatorio(env, rels[0].usuario_id), await lerContato(env, rels[0].usuario_id));
          if (req.method === 'GET' && url.searchParams.get('sc') !== '1') {
            ids.forEach((i) => ctx.waitUntil(registrarAcesso(env, req, i)));
          }
          const agroJ = await dadosParaRelatorio(env, rels[0]);
          return html(paginaRelatorio(juntarRelatorios(rels), todos || [], env, origem, perfilJ, agroJ));
        }

        const id = ids[0] || '';
        const rel = await env.DB.prepare('SELECT * FROM relatorios WHERE id = ? AND status = ?')
          .bind(id, 'publicado').first();
        if (!rel) return html(paginaSimples('Relatório não disponível',
          'Este link não existe ou o relatório ainda não foi finalizado pelo técnico.'), 404);
        await nomesAtuais(env, [rel]);   // nome da fazenda e do produtor como estão hoje no cadastro
        const { results: results0 } = await env.DB.prepare(
          'SELECT * FROM itens WHERE relatorio_id = ? ORDER BY capturado_em ASC').bind(id).all();
        const results = (results0 || []).filter((i) => !Number(i.oculto));   // foto/vídeo ocultado na correção não vai para o cliente
        if (querTraduzir) {
          const agT = await dadosParaRelatorio(env, rel).catch(() => null);
          return json(await traduzirRelatorio(env, [rel], results || [], url.searchParams.get('lang'), textosAgro(agT ? blocosAgro(agT, { semAplicadas: true }) : null)));
        }
        const perfil = Object.assign({}, await perfilDoRelatorio(env, rel.usuario_id), await lerContato(env, rel.usuario_id));
        // conta a visualização (o admin abre com ?sc=1 para não se contar)
        if (req.method === 'GET' && url.searchParams.get('sc') !== '1') ctx.waitUntil(registrarAcesso(env, req, id));
        const agro = await dadosParaRelatorio(env, rel);
        return html(paginaRelatorio(rel, results || [], env, origem, perfil, agro));
      }

      /* ================= conta ================= */

      // cadastro aberto desligado: conta nova só pelo painel do administrador.
      // (a primeira conta do sistema ainda pode ser criada aqui, para não travar quem começa do zero)
      if (rota === '/api/registrar' && req.method === 'POST') {
        const quantos = await env.DB.prepare('SELECT COUNT(*) AS n FROM usuarios').first();
        if (Number(quantos && quantos.n || 0) > 0) {
          return json({ erro: 'as contas são criadas pelo administrador. Fale com o responsável pela AMVS.' }, 403);
        }
        const b = await req.json();
        const email = String(b.email || '').trim().toLowerCase();
        const senha = String(b.senha || '');
        if (!email.includes('@') || senha.length < 6) {
          return json({ erro: 'informe um e-mail válido e senha de pelo menos 6 caracteres' }, 400);
        }
        if (env.CONVITE && b.convite !== env.CONVITE) {
          return json({ erro: 'código de convite inválido' }, 403);
        }
        const existe = await env.DB.prepare('SELECT id FROM usuarios WHERE email = ?').bind(email).first();
        if (existe) return json({ erro: 'já existe uma conta com esse e-mail' }, 409);

        // a primeira conta do sistema já nasce administradora
        const u = { id: novoId('u'), email: email, nome: String(b.nome || '').trim() };
        await env.DB.prepare('INSERT INTO usuarios (id,email,senha_hash,nome,admin) VALUES (?,?,?,?,1)')
          .bind(u.id, u.email, await hashSenha(senha), u.nome).run();
        return json({ ok: true, token: await criarToken(env, u, null, { cf: 1 }), nome: u.nome, email: u.email });
      }

      if (rota === '/api/entrar' && req.method === 'POST') {
        const b = await req.json();
        const email = String(b.email || '').trim().toLowerCase();
        const u = await env.DB.prepare('SELECT * FROM usuarios WHERE email = ?').bind(email).first();
        if (!u || !(await conferirSenha(String(b.senha || ''), u.senha_hash))) {
          return json({ erro: 'e-mail ou senha incorretos' }, 401);
        }
        // painel de administração (/admin) com conta administradora: além da senha, pede o código de confirmação.
        // No app de campo a conta entra só com a senha, como conta normal (sem os poderes de administrador).
        if (Number(u.admin) === 1 && b.painel) {
          const trava = await travaCodigo(env, u.id);
          if (trava.bloqueado) return json({ erro: 'muitas tentativas com o código: tente de novo em ' + trava.min + ' min', precisaCodigo: true }, 429);
          if (!String(b.codigo || '').trim()) return json({ erro: 'Conta administradora: informe o código de confirmação', precisaCodigo: true }, 401);
          if (!(await conferirCodigoAdmin(env, b.codigo))) {
            await travaCodigo(env, u.id, 'erro');
            return json({ erro: 'código de confirmação incorreto', precisaCodigo: true }, 401);
          }
          await travaCodigo(env, u.id, 'ok');
          admSemCodigo.delete(u.id);
          return json({ ok: true, token: await criarToken(env, u, null, { cf: 1 }), nome: u.nome, email: u.email });
        }
        // acesso só à Timeline: entra só no painel (/admin), nunca no app de campo
        if (u.leitor_de) {
          if (!b.painel) return json({ erro: 'Este acesso é só para ver a Timeline: entre pelo painel, em amvs.ia.br/admin' }, 403);
          return json({ ok: true, token: await criarToken(env, u, null, { lt: 1 }), nome: u.nome, email: u.email });
        }
        return json({ ok: true, token: await criarToken(env, u), nome: u.nome, email: u.email });
      }

      /* ================= daqui para baixo, só logado ================= */

      const me = await usuarioDaRequisicao(req, env);
      if (rota.startsWith('/api/')) {
        if (!me) return json({ erro: 'sessão expirada, entre de novo' }, 401);
        await padronizarSafras(env);   // dados antigos "2026/27" → "2026/2027" (uma vez por instância)
        await padronizarVariedades(env);
      }

      // acesso só à Timeline: só as rotas da Timeline (e o sininho); o resto é recusado
      if (me && me.lt && rota.startsWith('/api/')) {
        const dono = await leitorDe(env, me.id).catch(() => null);
        if (!dono) return json({ erro: 'este acesso foi removido' }, 401);
        if (rota === '/api/admin/resumo') return json(await resumoLeitor(env, me, dono));
        if (rota === '/api/admin/logo') { const pf = await perfilDoRelatorio(env, dono).catch(() => ({})); return json({ ok: true, logo: pf.logo || '', empresa: pf.empresa || '' }); }
        const livres = ['/api/eu', '/api/admin/timeline', '/api/admin/curtir', '/api/admin/comentar', '/api/admin/comentario/apagar',
          '/api/admin/compartilhou', '/api/admin/notificacoes', '/api/admin/notificacoes/lidas'];
        if (livres.indexOf(rota) < 0) return json({ erro: 'este acesso é só para ver a Timeline' }, 403);
      }

      if (rota === '/api/eu') return json({ ok: true, id: me.id, nome: me.nome, email: me.email });

      // previsão do tempo no lugar onde o consultor está (app de campo)
      if (rota === '/api/clima') {
        const lat = Number(url.searchParams.get('lat')), lon = Number(url.searchParams.get('lon'));
        if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180) || (!lat && !lon)) return json({ erro: 'local inválido' }, 400);
        try { return json({ ok: true, clima: await climaDe(Math.round(lat * 20) / 20, Math.round(lon * 20) / 20) }); }
        catch (e) { return json({ erro: 'previsão do tempo indisponível agora' }, 502); }
      }

      // logins da fazenda / operador criados pelo consultor
      if (rota.startsWith('/api/acessos')) return await rotasAcessos(env, req, me, rota);

      // aceite dos Termos de Uso (uma vez por versão)
      if (rota === '/api/termos' || rota === '/api/termos/aceitar') return await rotasTermos(env, req, me, rota);

      // aviso no celular das próximas aplicações
      if (rota.startsWith('/api/push/')) return await rotasPush(env, req, me, rota);

      // plantio dos talhões e recomendações (módulos novos; liberados por conta)
      if (req.method === 'GET' && QUADROS[rota]) {
        const chave = rota + '|' + me.id + '|' + (me.cf ? 1 : 0) + '|p4|' + url.search;   // p4: fazendas da equipe compartilhadas
        return await quadroPronto(env, ctx, req, chave, QUADROS[rota], async () => {
          const r = rota.startsWith('/api/painel/') ? await rotasPainelFaz(env, req, me, rota, url) : await rotasAgro(env, req, me, rota, url);
          return r.status === 200 ? await r.json() : r;
        });
      }
      if (rota.startsWith('/api/painel/')) return await rotasPainelFaz(env, req, me, rota, url);   // aba Fazendas do painel
      if (rota === '/api/modulos' || rota.startsWith('/api/agro/')) return await rotasAgro(env, req, me, rota, url);

      /* ---------- administração ---------- */
      if (rota.startsWith('/api/admin/')) {
        const adm = await ehAdmin(env, me);
        // administrador sem o código (sessão do app ou anterior ao código): o painel pede para entrar com o código
        if (!adm && await ehAdminSemCodigo(env, me.id)) return json({ erro: 'Conta administradora: entre com o código de confirmação', precisaCodigo: true }, 401);
        // qualquer conta vê o próprio painel; admin vê o de todos
        if (rota === '/api/admin/resumo') return json(await resumoAdmin(env, me, adm));
        // logo da empresa de quem entrou (usuário comum sem logo usa o do Adm da equipe), para o cabeçalho do painel
        if (rota === '/api/admin/logo') { const pf = await perfilDoRelatorio(env, me.id).catch(() => ({})); return json({ ok: true, logo: pf.logo || '', empresa: pf.empresa || '' }); }
        // mapa das fazendas da Visão geral (desenho de todos os KMLs): quadro pronto; muda quando um KML muda (versão dos dados)
        if (rota === '/api/admin/areas') return await quadroPronto(env, ctx, req, 'areas2|' + me.id + '|' + (adm ? 1 : 0), 21600, () => areasAdmin(env, me, adm));
        // equipe (Adm e usuários comuns), timeline e correção de textos: qualquer conta, cada uma com o que pode
        try {
          if (rota === '/api/admin/leitores' && req.method === 'GET') return json(await listarLeitores(env, me, adm));
          if (rota === '/api/admin/leitores' && req.method === 'POST') return json(await criarLeitor(env, me, adm, await req.json()));
          if (rota === '/api/admin/leitores/apagar' && req.method === 'POST') return json(await apagarLeitor(env, me, (await req.json()).id));
          if (rota === '/api/admin/leitores/senha' && req.method === 'POST') { const b = await req.json(); return json(await trocarSenhaLeitor(env, me, b.id, b.senha)); }
          // avisos no celular (app do painel): todas as contas (menos o acesso só à Timeline)
          if (rota === '/api/admin/push/chave') return json({ ok: true, chave: await chavePublica(env) });
          if (rota === '/api/admin/push/assinar' && req.method === 'POST') {
            if (!(await ehPainelAvisos(env, me.id))) return json({ erro: 'este acesso não recebe avisos no celular' }, 403);
            await garantirPush(env);
            const b = await req.json().catch(() => ({}));
            const s = b.assinatura || {}, k = s.keys || {}, endpoint = String(s.endpoint || '');
            if (!/^https:\/\//.test(endpoint) || !k.p256dh || !k.auth) return json({ erro: 'assinatura inválida' }, 400);
            await env.DB.prepare(`INSERT INTO push_assinaturas (endpoint, usuario_id, p256dh, auth) VALUES (?,?,?,?)
                ON CONFLICT(endpoint) DO UPDATE SET usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth`)
              .bind(endpoint.slice(0, 1000), 'painel:' + me.id, String(k.p256dh).slice(0, 200), String(k.auth).slice(0, 100)).run();
            return json({ ok: true });
          }
          if (rota === '/api/admin/equipe' && req.method === 'GET') return json(await listarEquipe(env, me));
          if (rota === '/api/admin/equipe/usuario' && req.method === 'POST') return json(await criarComum(env, me, await req.json()));
          if (rota === '/api/admin/equipe/usuario/editar' && req.method === 'POST') return json(await editarComum(env, me, await req.json()));
          if (rota === '/api/admin/equipe/usuario/excluir' && req.method === 'POST') return json(await excluirComum(env, me, await req.json()));
          if (rota === '/api/admin/timeline') return json(await timeline(env, me, adm, url.searchParams.get('antes')));
          if (rota === '/api/admin/curtir' && req.method === 'POST') return json(await curtir(env, me, adm, (await req.json()).id));
          if (rota === '/api/admin/comentar' && req.method === 'POST') { const b = await req.json(); return json(await comentar(env, me, adm, b.id, b.texto)); }
          if (rota === '/api/admin/comentario/apagar' && req.method === 'POST') return json(await apagarComentario(env, me, adm, (await req.json()).id));
          if (rota === '/api/admin/compartilhou' && req.method === 'POST') return json(await compartilhou(env, me, adm, (await req.json()).id));
          if (rota === '/api/admin/notificacoes' && req.method === 'GET') return json(url.searchParams.get('so') === 'n' ? await contarNaoLidas(env, me) : await notificacoes(env, me));
          if (rota === '/api/admin/notificacoes/lidas' && req.method === 'POST') return json(await marcarLidas(env, me));
          if (rota === '/api/admin/corrigir' && req.method === 'GET') return json(await lerCorrecao(env, me, adm, url.searchParams.get('id') || ''));
          if (rota === '/api/admin/corrigir' && req.method === 'POST') { const r = await salvarCorrecao(env, me, adm, await req.json()); await mudouDados(env).catch(() => {}); return json(r); }
        } catch (e) { return json({ erro: e.message }, 400); }
        if (!adm) return json({ erro: 'esta conta não tem acesso de administrador' }, 403);
        if (rota === '/api/admin/adm' && req.method === 'POST') {
          const b = await req.json();
          try { return json(await definirAdm(env, String(b.id || ''), !!b.adm, b.cota)); } catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/conta-dados' && req.method === 'POST') {
          const b = await req.json();
          try { const r = await salvarDadosConta(env, b.id, b); await mudouDados(env).catch(() => {}); return json(r); } catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/documento' && req.method === 'POST') {
          const b = await req.json();
          try { return json(await salvarDocumento(env, b.id, b.documento)); } catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/usuario' && req.method === 'POST') {
          try { const r = await criarConta(env, await req.json()); await mudouDados(env).catch(() => {}); return json(r); }
          catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/promover' && req.method === 'POST') {
          const b = await req.json();
          if (b.id === me.id && !b.admin) return json({ erro: 'não dá para tirar o seu próprio acesso' }, 400);
          admSemCodigo.delete(b.id);
          return json(await promover(env, b.id, b.admin));
        }
        if (rota === '/api/admin/excluir' && req.method === 'POST') {
          const b = await req.json();
          try { return json(await excluirConta(env, me, b.id, b.email)); }
          catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/prazo' && req.method === 'POST') {
          const b = await req.json();
          try { return json(await definirPrazo(env, b.id, b.dias)); }
          catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/assinatura' && req.method === 'POST') {
          try { return json(await salvarAssinatura(env, await req.json())); }
          catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/pagamentos' && req.method === 'GET') return json(await listarPagamentos(env, origem));
        if (rota === '/api/admin/pagamentos/config' && req.method === 'POST') {
          try { return json(await salvarConfigPagto(env, await req.json())); }
          catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/cobranca' && req.method === 'POST') {
          try { return json(await criarCobranca(env, origem, await req.json())); }
          catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/cobranca/cancelar' && req.method === 'POST') {
          const b = await req.json();
          try { return json(await cancelarCobranca(env, b.id)); }
          catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/pagamento-manual' && req.method === 'POST') {
          try { return json(await pagamentoManual(env, await req.json())); }
          catch (e) { return json({ erro: e.message }, 400); }
        }
        if (rota === '/api/admin/senha' && req.method === 'POST') {
          const b = await req.json();
          try { return json(await trocarSenha(env, b.id, b.senha)); }
          catch (e) { return json({ erro: e.message }, 400); }
        }
        // mapa (KML) na fazenda de qualquer conta: lista as fazendas e importa o arquivo
        if (rota === '/api/admin/fazendas' && req.method === 'GET') {
          const uid = String(url.searchParams.get('uid') || '');
          const [pr, fz] = await Promise.all([
            env.DB.prepare('SELECT id, nome FROM produtores WHERE usuario_id = ? ORDER BY nome').bind(uid).all(),
            env.DB.prepare('SELECT f.id, f.nome, f.n_talhoes, f.area_ha, p.nome AS produtor FROM fazendas f LEFT JOIN produtores p ON p.id = f.produtor_id WHERE f.usuario_id = ? ORDER BY f.nome').bind(uid).all()
          ]);
          return json({ ok: true, produtores: pr.results || [], fazendas: fz.results || [] });
        }
        if (rota === '/api/admin/fazenda-kml' && req.method === 'POST') {
          const b = await req.json();
          const uid = String(b.uid || '');
          const dono = await env.DB.prepare('SELECT id FROM usuarios WHERE id = ?').bind(uid).first();
          if (!dono) return json({ erro: 'conta não encontrada' }, 404);
          const gj = kmlParaGeo(String(b.kml || '').slice(0, 15000000));
          if (!gj.features.length) return json({ erro: 'nenhum talhão (polígono) encontrado no arquivo' }, 400);
          const n = gj.features.length, area = Math.round(gj.features.reduce((s, x) => s + x.properties.area_ha, 0) * 100) / 100;
          if (b.previa) return json({ ok: true, n_talhoes: n, area_ha: area, talhoes: gj.features.map((x) => ({ nome: x.properties.nome, ha: x.properties.area_ha })) });
          let fid = String(b.fazenda_id || '');
          if (fid) {
            const f = await env.DB.prepare('SELECT id FROM fazendas WHERE id = ? AND usuario_id = ?').bind(fid, uid).first();
            if (!f) return json({ erro: 'fazenda não encontrada nesta conta' }, 404);
            await env.DB.prepare("UPDATE fazendas SET talhoes = ?, n_talhoes = ?, area_ha = ?, atualizado_em = datetime('now') WHERE id = ? AND usuario_id = ?")
              .bind(JSON.stringify(gj), n, area, fid, uid).run();
          } else {
            const nome = String(b.nome || '').trim();
            if (!nome) return json({ erro: 'informe o nome da fazenda nova' }, 400);
            fid = novoId('f');
            const pid = String(b.produtor_id || '') || null;
            await env.DB.prepare(`INSERT INTO fazendas (id,usuario_id,produtor_id,nome,municipio,uf,area_ha,talhoes,n_talhoes,atualizado_em)
              VALUES (?,?,?,?,?,?,?,?,?,datetime('now'))`).bind(fid, uid, pid, nome, '', '', area, JSON.stringify(gj), n).run();
          }
          return json({ ok: true, fazenda_id: fid, n_talhoes: n, area_ha: area });
        }
        if (rota === '/api/admin/modulos') {
          if (req.method === 'POST') return json(await salvarModulos(env, await req.json()));
          return json(await modulosAdmin(env));
        }
        return json({ erro: 'rota não encontrada' }, 404);
      }

      /* ---------- identidade da empresa ---------- */

      if (rota === '/api/perfil' && req.method === 'GET') {
        const r = await env.DB.prepare('SELECT empresa,cidade,logo FROM perfis WHERE usuario_id = ?').bind(me.id).first();
        const pe = await perfilDaEquipe(env, me.id);   // equipe "tudo em comum": o logo e a empresa do Adm
        const eqP = pe ? { empresa: pe.empresa || '', cidade: pe.cidade || '', logo: pe.logo, logo_equipe: String(pe.atualizado_em || '1') } : {};
        return json({ ok: true, perfil: Object.assign({ empresa: '', cidade: '', logo: '' }, r || {}, eqP, await lerContato(env, me.id)) });
      }

      if (rota === '/api/perfil' && req.method === 'POST') {
        const b = await req.json();
        const logo = typeof b.logo === 'string' ? b.logo : '';
        if (logo && logo.length > 400000) return json({ erro: 'imagem muito grande (máx. ~300 KB)' }, 400);
        await env.DB.prepare(`
          INSERT INTO perfis (usuario_id, empresa, cidade, logo, atualizado_em)
          VALUES (?,?,?,?,datetime('now'))
          ON CONFLICT(usuario_id) DO UPDATE SET
            empresa=excluded.empresa, cidade=excluded.cidade, logo=excluded.logo,
            atualizado_em=datetime('now')
        `).bind(me.id, String(b.empresa || ''), String(b.cidade || ''), logo).run();
        if (b.telefone !== undefined || b.email !== undefined) {
          try {
            await garantirContatos(env);
            await env.DB.prepare(`
              INSERT INTO contatos (usuario_id, telefone, email, atualizado_em) VALUES (?,?,?,datetime('now'))
              ON CONFLICT(usuario_id) DO UPDATE SET telefone=excluded.telefone, email=excluded.email, atualizado_em=datetime('now')
            `).bind(me.id, String(b.telefone || '').trim().slice(0, 40), String(b.email || '').trim().slice(0, 120)).run();
          } catch (e) { /* o resto do perfil já foi salvo */ }
        }
        return json({ ok: true });
      }

      /* ---------- cadastro ---------- */

      if (rota === '/api/cadastro' && req.method === 'GET') {
        // fazendas e produtores da conta e, na equipe, os do Adm (usuário comum) ou dos usuários comuns (Adm)
        const donos = await donosDe(env, me.id), inD = donos.map(() => '?').join(',');
        const prod = await env.DB.prepare(
          'SELECT * FROM produtores WHERE usuario_id IN (' + inD + ') ORDER BY nome').bind(...donos).all();
        // app novo manda kml_tenho=id~atualizado_em dos mapas que já guarda: só vai o KML das fazendas que mudaram.
        // Sem o parâmetro (app antigo, painel), vai tudo como antes.
        const tenho = url.searchParams.get('kml_tenho');
        let faz;
        if (tenho === null) faz = await env.DB.prepare('SELECT * FROM fazendas WHERE usuario_id IN (' + inD + ') ORDER BY nome').bind(...donos).all();
        else {
          const conhecidos = {};
          String(tenho).split(',').forEach((x) => { const i = x.lastIndexOf('~'); if (i > 0) conhecidos[x.slice(0, i)] = x.slice(i + 1); });
          faz = await env.DB.prepare(`SELECT id, usuario_id, produtor_id, nome, municipio, uf, area_ha, n_talhoes, criado_em, atualizado_em,
              (talhoes IS NOT NULL AND talhoes != '') AS tem_kml FROM fazendas WHERE usuario_id IN (${inD}) ORDER BY nome`).bind(...donos).all();
          const lista = faz.results || [], precisa = lista.filter((f) => Number(f.tem_kml) && conhecidos[f.id] !== String(f.atualizado_em || '')).map((f) => f.id);
          const kml = {};
          for (let i = 0; i < precisa.length; i += 50) {
            const parte = precisa.slice(i, i + 50);
            const r = await env.DB.prepare('SELECT id, talhoes FROM fazendas WHERE id IN (' + parte.map(() => '?').join(',') + ')').bind(...parte).all();
            (r.results || []).forEach((x) => { kml[x.id] = x.talhoes || ''; });
          }
          lista.forEach((f) => {
            if (Number(f.tem_kml) && !(f.id in kml)) f.kml_igual = 1;   // o aparelho já tem este mapa
            else f.talhoes = kml[f.id] || '';
            delete f.tem_kml;
          });
        }
        // cadastro de outra conta da equipe: o app mostra "da equipe" e não deixa editar nem apagar
        if (donos.length > 1) {
          const nomes = {};
          (await env.DB.prepare('SELECT id, nome, email FROM usuarios WHERE id IN (' + inD + ')').bind(...donos).all()).results.forEach((u) => { nomes[u.id] = u.nome || u.email; });
          [prod.results || [], faz.results || []].forEach((l) => l.forEach((x) => { if (x.usuario_id && x.usuario_id !== me.id) { x.equipe = 1; x.dono_nome = nomes[x.usuario_id] || ''; } }));
        }
        const saf = await env.DB.prepare(
          'SELECT * FROM safras WHERE usuario_id = ? ORDER BY nome DESC').bind(me.id).all();
        let resp = { results: [] };
        try {
          await garantirResponsaveis(env);
          resp = await env.DB.prepare('SELECT * FROM responsaveis WHERE usuario_id = ? ORDER BY criado_em, nome').bind(me.id).all();
        } catch (e) { /* sem responsáveis por enquanto */ }
        const limiteResp = (await ehAdmin(env, me, true)) ? MAX_RESPONSAVEIS_ADMIN : MAX_RESPONSAVEIS;
        // safras: a lista pronta para escolher + alguma outra que a conta já tinha cadastrado
        const nomesSaf = safrasProntas();
        const extras = (saf.results || []).filter((s) => nomesSaf.indexOf(s.nome) < 0);
        return json({
          ok: true,
          produtores: prod.results || [],
          fazendas: faz.results || [],
          safras: nomesSaf.map((n) => ({ id: 'pronta:' + n, nome: n, pronta: true })).concat(extras),
          safra_atual: safraAtual(),
          responsaveis: resp.results || [],
          max_responsaveis: limiteResp,
          // equipe "tudo em comum": quando o logo do Adm mudou (o app baixa o perfil de novo se for diferente)
          // (ou o logo da própria conta trocado pelo administrador: 'adm-…')
          logo_equipe: await perfilDaEquipe(env, me.id).then((pe) => (pe ? String(pe.atualizado_em || '1') : ''))
            .then((m) => m || import('./logoconta.js').then((x) => x.marcaLogoAdm(env, me.id))).catch(() => ''),
          // trocas de nome de talhão já feitas no servidor: o app ajusta as cópias guardadas no aparelho
          renomeios: (await listaRenomeios(env)).filter((x) => (faz.results || []).some((f) => f.id === x.fazenda_id))
        });
      }

      if (rota === '/api/responsavel' && req.method === 'POST') {
        const b = await req.json();
        const nome = String(b.nome || '').trim().replace(/\s+/g, ' ').slice(0, 60);
        if (!nome) return json({ erro: 'informe o nome do responsável' }, 400);
        await garantirResponsaveis(env);
        const { results } = await env.DB.prepare('SELECT id, nome FROM responsaveis WHERE usuario_id = ?').bind(me.id).all();
        const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
        const ja = (results || []).find((x) => norm(x.nome) === norm(nome));
        if (ja) return json({ ok: true, id: ja.id, repetido: true });
        const id = novoId('o');
        const limiteResp = (await ehAdmin(env, me, true)) ? MAX_RESPONSAVEIS_ADMIN : MAX_RESPONSAVEIS;
        // o limite é conferido dentro do próprio INSERT, então dois aparelhos ao mesmo tempo não passam do limite
        const r = await env.DB.prepare(`INSERT INTO responsaveis (id, usuario_id, nome)
          SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM responsaveis WHERE usuario_id = ?) < ?`)
          .bind(id, me.id, nome, me.id, limiteResp).run();
        if (!r.meta || !r.meta.changes) {
          return json({ erro: 'limite de ' + limiteResp + ' responsáveis por conta. Remova um para cadastrar outro.' }, 400);
        }
        return json({ ok: true, id: id });
      }

      if (rota === '/api/safra' && req.method === 'POST') {
        const b = await req.json();
        const nome = safraPadrao(b.nome);
        if (!nome) return json({ erro: 'informe o nome da safra' }, 400);
        const ja = await env.DB.prepare('SELECT id FROM safras WHERE usuario_id = ? AND nome = ?')
          .bind(me.id, nome).first();
        if (ja) return json({ ok: true, id: ja.id, repetido: true });
        const id = b.id || novoId('s');
        await env.DB.prepare('INSERT INTO safras (id,usuario_id,nome) VALUES (?,?,?)')
          .bind(id, me.id, nome).run();
        return json({ ok: true, id: id });
      }

      if (rota === '/api/produtor' && req.method === 'POST') {
        const p = await req.json();
        // sem id (ou novo: feito sem internet, com id do aparelho) = cadastro novo: se a conta já tem um produtor com esse nome, devolve o existente
        if (!p.id || p.novo) {
          // (comparação em JS: o lower() do SQLite não entende acentos, ex.: JOÃO x João)
          const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
          const donosP = await donosDe(env, me.id);
          const { results: todos } = await env.DB.prepare('SELECT id, nome FROM produtores WHERE usuario_id IN (' + donosP.map(() => '?').join(',') + ')').bind(...donosP).all();
          const ja = (todos || []).find((x) => norm(x.nome) === norm(p.nome));
          if (ja) return json({ ok: true, id: ja.id, repetido: true });
        } else {
          // produtor de outra conta da equipe: só o dono altera (não dá erro para o app não travar a fila)
          const de = await env.DB.prepare('SELECT usuario_id FROM produtores WHERE id = ?').bind(String(p.id)).first();
          if (de && de.usuario_id !== me.id) return json({ ok: true, id: p.id, ignorado: 'cadastro da equipe: só quem cadastrou altera' });
        }
        const id = p.id || novoId('p');
        await env.DB.prepare(`
          INSERT INTO produtores (id,usuario_id,nome,documento,telefone,observacoes,atualizado_em)
          VALUES (?,?,?,?,?,?,datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            nome=excluded.nome, documento=excluded.documento, telefone=excluded.telefone,
            observacoes=excluded.observacoes, atualizado_em=datetime('now')
          WHERE produtores.usuario_id = excluded.usuario_id
        `).bind(id, me.id, String(p.nome || '').trim(), p.documento || '', p.telefone || '', p.observacoes || '').run();
        return json({ ok: true, id: id });
      }

      if (rota === '/api/fazenda' && req.method === 'POST') {
        const f = await req.json();
        // sem id (ou novo: feito sem internet) = cadastro novo: mesma fazenda (nome + produtor) já cadastrada? devolve a existente
        if (!f.id || f.novo) {
          const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
          const donosF = await donosDe(env, me.id);
          const { results: todas } = await env.DB.prepare('SELECT id, nome, produtor_id, talhoes, usuario_id FROM fazendas WHERE usuario_id IN (' + donosF.map(() => '?').join(',') + ')').bind(...donosF).all();
          const ja = (todas || []).find((x) => norm(x.nome) === norm(f.nome) && (x.produtor_id || '') === (f.produtor_id || ''));
          if (ja && ja.usuario_id !== me.id) return json({ ok: true, id: ja.id, repetido: true });   // fazenda da equipe: usa a que já existe
          if (ja) {
            // se a existente está sem talhões e esta veio com KML, aproveita o KML
            const novo = f.talhoes ? kmlJunto(f.talhoes) : '';
            if (novo && !ja.talhoes) {
              let n2 = 0, a2 = 0;
              try { const o2 = JSON.parse(novo); n2 = (o2.features || []).length;
                a2 = (o2.features || []).reduce((s, x) => s + ((x.properties && x.properties.area_ha) || 0), 0); } catch (e) {}
              await env.DB.prepare("UPDATE fazendas SET talhoes = ?, n_talhoes = ?, area_ha = ?, atualizado_em = datetime('now') WHERE id = ? AND usuario_id = ?")
                .bind(novo, n2, a2, ja.id, me.id).run();
            }
            return json({ ok: true, id: ja.id, repetido: true });
          }
        }
        if (f.id && !f.novo) {
          // fazenda de outra conta da equipe: só o dono altera (KML, nome); não dá erro para o app não travar a fila
          const de = await env.DB.prepare('SELECT usuario_id FROM fazendas WHERE id = ?').bind(String(f.id)).first();
          if (de && de.usuario_id !== me.id) return json({ ok: true, id: f.id, ignorado: 'fazenda da equipe: só quem cadastrou altera' });
        }
        const id = f.id || novoId('f');
        const gj = f.talhoes ? kmlJunto(f.talhoes) : '';   // talhões de mesmo nome viram um só (partes)
        let n = 0, area = 0;
        try {
          const o = gj ? JSON.parse(gj) : null;
          if (o && o.features) {
            n = o.features.length;
            area = o.features.reduce((s, x) => s + ((x.properties && x.properties.area_ha) || 0), 0);
          }
        } catch (e) { /* ignora */ }
        await env.DB.prepare(`
          INSERT INTO fazendas (id,usuario_id,produtor_id,nome,municipio,uf,area_ha,talhoes,n_talhoes,atualizado_em)
          VALUES (?,?,?,?,?,?,?,?,?,datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            produtor_id=excluded.produtor_id, nome=excluded.nome, municipio=excluded.municipio,
            uf=excluded.uf, area_ha=excluded.area_ha, talhoes=excluded.talhoes,
            n_talhoes=excluded.n_talhoes, atualizado_em=datetime('now')
          WHERE fazendas.usuario_id = excluded.usuario_id
        `).bind(id, me.id, f.produtor_id || null, String(f.nome || '').trim(),
                f.municipio || '', f.uf || '', area, gj, n).run();
        return json({ ok: true, id: id, n_talhoes: n, area_ha: area });
      }

      if (rota === '/api/apagar' && req.method === 'POST') {
        const b = await req.json();
        if (b.tipo === 'produtor') {
          await env.DB.prepare('DELETE FROM produtores WHERE id = ? AND usuario_id = ?').bind(b.id, me.id).run();
        } else if (b.tipo === 'fazenda') {
          await env.DB.prepare('DELETE FROM fazendas WHERE id = ? AND usuario_id = ?').bind(b.id, me.id).run();
        } else if (b.tipo === 'responsavel') {
          await garantirResponsaveis(env);
          await env.DB.prepare('DELETE FROM responsaveis WHERE id = ? AND usuario_id = ?').bind(b.id, me.id).run();
        } else if (b.tipo === 'safra') {
          await env.DB.prepare('DELETE FROM safras WHERE id = ? AND usuario_id = ?').bind(b.id, me.id).run();
        } else return json({ erro: 'tipo inválido' }, 400);
        return json({ ok: true });
      }

      /* ---------- relatórios ---------- */

      // tudo o que a conta já mandou para a nuvem — o app usa para recuperar o que sumiu do aparelho
      if (rota === '/api/restaurar' && req.method === 'GET') {
        const rels = await env.DB.prepare('SELECT * FROM relatorios WHERE usuario_id = ? ORDER BY criado_em DESC LIMIT 300')
          .bind(me.id).all();
        const itens = await env.DB.prepare(`
          SELECT i.id, i.relatorio_id, i.tipo, i.legenda, i.midia, i.mime, i.duracao_s, i.bytes, i.lat, i.lon,
                 i.precisao_m, i.altitude_m, i.talhao, i.talhao_id, i.capturado_em, i.ordem
            FROM itens i JOIN relatorios r ON r.id = i.relatorio_id
           WHERE r.usuario_id = ? ORDER BY i.capturado_em LIMIT 5000`).bind(me.id).all();
        return json({ ok: true, relatorios: rels.results || [], itens: itens.results || [] });
      }

      if (rota === '/api/relatorios' && req.method === 'GET') {
        const r = await env.DB.prepare(
          'SELECT id,fazenda,produtor,safra,status,publicado_em,criado_em FROM relatorios WHERE usuario_id = ? ORDER BY criado_em DESC LIMIT 200')
          .bind(me.id).all();
        return json({ ok: true, relatorios: r.results || [] });
      }

      if (rota === '/api/relatorio' && req.method === 'POST') {
        const r = await req.json();
        await env.DB.prepare(`
          INSERT INTO relatorios (id,usuario_id,produtor_id,fazenda_id,produtor,fazenda,safra,servico,responsavel,
                                  data_inicio,data_fim,observacoes,talhoes,status,publicado_em,atualizado_em)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            produtor_id=excluded.produtor_id, fazenda_id=excluded.fazenda_id,
            produtor=excluded.produtor, fazenda=excluded.fazenda, safra=excluded.safra,
            servico=excluded.servico, responsavel=excluded.responsavel,
            data_inicio=excluded.data_inicio, data_fim=excluded.data_fim,
            observacoes=excluded.observacoes, talhoes=excluded.talhoes,
            status=excluded.status, publicado_em=excluded.publicado_em, atualizado_em=datetime('now')
          WHERE relatorios.usuario_id = excluded.usuario_id
        `).bind(r.id, me.id, r.produtor_id || null, r.fazenda_id || null,
                r.produtor || '', r.fazenda || '', safraPadrao(r.safra), r.servico || '', r.responsavel || '',
                r.data_inicio || null, r.data_fim || null, r.observacoes || '',
                r.talhoes ? JSON.stringify(r.talhoes) : '', r.status || 'rascunho', r.publicado_em || null).run();
        // visita feita na fazenda: dá baixa na visita programada desta conta (a do dia ou a atrasada)
        const hojeV = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10), dV = String(r.data_inicio || '').slice(0, 10);
        if (r.fazenda_id && dV && dV <= hojeV) await baixaPorRelatorio(env, me.id, r.fazenda_id, dV, r.id).catch(() => 0);
        return json({ ok: true, id: r.id });
      }

      // capa leve do relatório (primeira foto reduzida), gerada no app
      if (rota === '/api/capa' && req.method === 'POST') {
        const itemId = req.headers.get('X-Item-Id'), relId = req.headers.get('X-Rel-Id');
        if (!itemId || !relId) return json({ erro: 'faltam X-Item-Id / X-Rel-Id' }, 400);
        const it = await env.DB.prepare(
          'SELECT i.midia, r.usuario_id FROM itens i JOIN relatorios r ON r.id = i.relatorio_id WHERE i.id = ? AND i.relatorio_id = ?')
          .bind(itemId, relId).first();
        if (!it || !it.midia) return json({ erro: 'foto ainda não está na nuvem' }, 404);
        if (it.usuario_id && it.usuario_id !== me.id) return json({ erro: 'relatório de outro usuário' }, 403);
        const kc = chaveCapa(it.midia);
        if (!kc) return json({ ok: false, motivo: 'armazenamento sem capa' });
        const dados = await req.arrayBuffer();
        if (dados.byteLength > 600 * 1024) return json({ erro: 'capa grande demais' }, 400);
        await salvarMidia(env, { chave: kc, mime: 'image/jpeg', dados });
        return json({ ok: true });
      }

      if (rota === '/api/pdf' && req.method === 'POST') {
        if (!env.MIDIA) return json({ erro: 'armazenamento indisponível' }, 503);
        const dados = await req.arrayBuffer();
        if (!dados.byteLength || dados.byteLength > 15 * 1024 * 1024) return json({ erro: 'PDF vazio ou grande demais' }, 400);
        if (new TextDecoder().decode(new Uint8Array(dados.slice(0, 5))) !== '%PDF-') return json({ erro: 'arquivo não é PDF' }, 400);
        const id = novoId('p') + Math.random().toString(36).slice(2, 10);
        let nome = 'documento.pdf';
        try { nome = decodeURIComponent(req.headers.get('X-Nome') || nome); } catch (e) { /* nome padrão */ }
        nome = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\-]/g, '-').slice(0, 80) || 'documento.pdf';
        if (!/\.pdf$/i.test(nome)) nome += '.pdf';
        await env.MIDIA.put('pdf/' + id + '.pdf', dados, { httpMetadata: { contentType: 'application/pdf' }, customMetadata: { usuario: me.id, em: new Date().toISOString() } });
        return json({ ok: true, url: origem + '/p/' + id + '/' + encodeURIComponent(nome) });
      }

      if (rota === '/api/upload' && req.method === 'POST') {
        const itemId = req.headers.get('X-Item-Id');
        const relId = req.headers.get('X-Rel-Id');
        const mime = req.headers.get('Content-Type') || 'application/octet-stream';
        if (!itemId || !relId) return json({ erro: 'faltam X-Item-Id / X-Rel-Id' }, 400);

        const dono = await env.DB.prepare('SELECT usuario_id FROM relatorios WHERE id = ?').bind(relId).first();
        if (dono && dono.usuario_id && dono.usuario_id !== me.id) return json({ erro: 'relatório de outro usuário' }, 403);

        const existente = await env.DB.prepare('SELECT midia FROM itens WHERE id = ?').bind(itemId).first();
        if (existente && existente.midia) return json({ ok: true, midia: existente.midia, repetido: true });

        const dados = await req.arrayBuffer();
        const ext = mime.startsWith('audio/')
          ? (mime.includes('webm') ? 'webm' : mime.includes('ogg') ? 'ogg' : mime.includes('mpeg') ? 'mp3' : 'm4a')
          : mime.includes('mp4') ? 'mp4' : mime.includes('quicktime') ? 'mov' : mime.includes('webm') ? 'webm' : mime.includes('png') ? 'png' : 'jpg';
        const r = await salvarMidia(env, { chave: relId + '/' + itemId + '.' + ext, mime, dados });
        return json({ ok: true, midia: r.chave, bytes: r.bytes });
      }

      if (rota === '/api/item' && req.method === 'POST') {
        const i = await req.json();
        await garantirPos(env);   // posição escolhida no "Organizar fotos" (ordem no relatório)
        const pos = Number.isFinite(Number(i.pos)) && i.pos !== null && i.pos !== '' ? Number(i.pos) : null;
        await env.DB.prepare(`
          INSERT INTO itens (id,relatorio_id,tipo,legenda,midia,mime,duracao_s,bytes,lat,lon,precisao_m,altitude_m,talhao,talhao_id,capturado_em,ordem,pos)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT(id) DO UPDATE SET
            legenda=excluded.legenda, midia=COALESCE(excluded.midia, itens.midia),
            talhao=excluded.talhao, talhao_id=excluded.talhao_id, pos=COALESCE(excluded.pos, itens.pos)
        `).bind(i.id, i.relatorio_id, i.tipo, i.legenda || '', i.midia || null, i.mime || null,
                i.duracao_s || null, i.bytes || null, i.lat ?? null, i.lon ?? null,
                i.precisao_m || null, i.altitude_m || null, i.talhao || null, i.talhao_id || null,
                i.capturado_em, i.ordem || 0, pos).run();
        return json({ ok: true, id: i.id });
      }

      if (rota === '/api/publicar' && req.method === 'POST') {
        const { id } = await req.json();
        const rel = await env.DB.prepare('SELECT usuario_id FROM relatorios WHERE id = ?').bind(id).first();
        if (!rel) return json({ erro: 'relatório não encontrado no servidor' }, 404);
        if (rel.usuario_id && rel.usuario_id !== me.id) return json({ erro: 'relatório de outro usuário' }, 403);
        await env.DB.prepare("UPDATE relatorios SET status='publicado', publicado_em=datetime('now'), atualizado_em=datetime('now') WHERE id = ?")
          .bind(id).run();
        return json({ ok: true, link: origem + '/r/' + id });
      }

      /* ---------- Google Drive (opcional) ---------- */

      if (rota === '/oauth/start') {
        if (url.searchParams.get('key') !== env.ADMIN_KEY) return html(paginaSimples('Acesso negado', 'Chave inválida.'), 403);
        return Response.redirect(urlAutorizacao(env, origem + '/oauth/callback', 'vsl'), 302);
      }
      if (rota === '/oauth/callback') {
        const code = url.searchParams.get('code');
        if (!code) return html(paginaSimples('Autorização cancelada', 'Nenhum código recebido.'), 400);
        const tok = await trocarCodigo(env, code, origem + '/oauth/callback');
        if (!tok.refresh_token) return html(paginaSimples('Falta o refresh token',
          'Remova o acesso do app em myaccount.google.com/permissions e autorize de novo.'), 400);
        await cfgSet(env, 'google_refresh_token', tok.refresh_token);
        await pastaRaiz(env);
        return html(paginaSimples('Conta conectada ✔️', 'Pode fechar esta página.'));
      }

      /* ---------- arquivos do app, quando servidos daqui ---------- */
      if (env.ASSETS) return env.ASSETS.fetch(req);
      return html(paginaSimples('AMVS Relatório', 'Servidor no ar. O app fica em outro endereço.'));

    } catch (e) {
      if (rota.startsWith('/api/')) return json({ erro: e.message }, 500);
      return html(paginaSimples('Erro', e.message), 500);
    }
  },

  // crons (wrangler.toml): 5h00 de MT o aviso do operador; 5h40 o do consultor; 4h30 a chuva dos próximos 15 dias; a cada 15 min o aviso 2 h antes das visitas
  async scheduled(evento, env, ctx) {
    if (evento.cron === '30 8 * * *') { ctx.waitUntil(atualizarChuva(env).then(() => limparPdfs(env)).catch(() => {})); return; }
    // a cada 5 min: nos minutos :00/:15/:30/:45 as visitas e lembretes; nos outros, só a soja (execução própria:
    // o envio para os celulares não divide o limite de requisições com as outras tarefas)
    if (evento.cron === '*/5 * * * *' || evento.cron === '*/15 * * * *') {
      const min = new Date(evento.scheduledTime || Date.now()).getUTCMinutes();
      if (evento.cron === '*/5 * * * *' && min % 15 !== 0) { ctx.waitUntil(alertaAltaSoja(env).catch((e) => console.log('alerta de alta:', e.message))); return; }
      ctx.waitUntil(avisarPertoDaHora(env).then(() => preencherResumos(env, 400000)).catch(() => {})); ctx.waitUntil(calibrarPontes1311(env).catch(() => {})); return;
    }   // visitas e lembretes: aviso 2 h antes da hora marcada   // todo dia 4h30 de MT: chuva dos próximos 15 dias
    ctx.waitUntil(avisarAplicacoes(env, evento.cron === '0 9 * * *' ? 'operador' : 'consultor'));
    if (evento.cron === '0 9 * * *') ctx.waitUntil(avisosDeAtraso(env));   // 5h00 MT: atrasadas no sininho do dono/gerente
  }
};

/* ---------- código de confirmação do administrador ---------- */
// quem já se sabe que não é admin não consulta o banco de novo (cache da instância)
const admSemCodigo = new Map();
async function ehAdminSemCodigo(env, id) {
  if (admSemCodigo.has(id)) return admSemCodigo.get(id);
  let adm = false;
  try { const u = await env.DB.prepare('SELECT admin FROM usuarios WHERE id = ?').bind(id).first(); adm = !!(u && Number(u.admin) === 1); } catch (e) { adm = false; }
  admSemCodigo.set(id, adm);
  return adm;
}
// 5 códigos errados seguidos travam por 15 minutos; acerto zera
async function travaCodigo(env, id, evento) {
  const chave = 'cod_admin:' + id, agora = Date.now();
  let t = { n: 0, ate: 0 };
  try { const r = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(chave).first(); if (r) t = JSON.parse(r.valor) || t; } catch (e) {}
  if (!evento) return { bloqueado: t.ate > agora, min: Math.max(1, Math.ceil((t.ate - agora) / 60000)) };
  if (evento === 'ok') t = { n: 0, ate: 0 };
  else { t.n = (t.ate && t.ate <= agora ? 0 : t.n) + 1; t.ate = t.n >= 5 ? agora + 15 * 60000 : 0; if (t.n >= 5) t.n = 0; }
  try { await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(chave, JSON.stringify(t)).run(); } catch (e) {}
  return t;
}
