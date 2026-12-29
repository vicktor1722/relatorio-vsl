/* ============================================================
   altasoja.js — soja no celular do produtor e do consultor
   1) Alerta durante o dia (seg–sex, 7h às 18h de MT, conferido a cada 5 min com Chicago e o dólar de agora):
      quando o futuro 30/04 passa o maior valor dos últimos 30 dias, avisa UMA vez naquele dia
        📈 Soja futuro 30/04 em alta: R$ 125,10 — maior valor dos últimos 30 dias
      Em outro dia só avisa de novo se passar R$ 1,00 acima do último alerta.
   2) Resumo no fim do dia, uma notificação por dia útil, a partir das 18h de MT (Chicago e o dólar já fecharam):
     📊 Soja hoje · fechamento            (ou 📈 Soja em alta hoje, quando algum preço bateu a máxima de 30 dias)
     Disponível Pontes e Lacerda: R$ 128,00 (+R$ 1,00) 🔺 maior em 30 dias
     Futuro 30/04: R$ 123,55 (+0,6%)
     Dólar: R$ 5,64 (+0,2%)
   O disponível é o da região mais perto da fazenda: calibrada (até 400 km, último fechamento do porto) ou, desde
   24/12/2026, a praça do sindicato/cooperativa com preço do dia (até 150 km; ex.: Campo Novo do Parecis). A linha
   do futuro só vai para regiões até 400 km de uma calibrada (a base do futuro é a da cotação informada), igual ao card.
   Quem recebe: o gerente/dono da fazenda (login do portal, nunca o operador), o consultor no app de campo (as
   fazendas da conta e da equipe, igual ao que ele vê no app: o usuário comum recebe as do Adm) e todas as contas
   do painel (menos o acesso só à Timeline). O status guarda contagens (sem nomes) de quem foi tentado e recebeu.
   Dia sem pregão em Chicago (feriado) não manda. Histórico em config 'alta:soja'; resumo em /api/status/alta.
   ============================================================ */
import { calibracao, calibrado, futuroAgora, futuroRegiao, geocodificar, km, mercadoGeral, pontosRegiao, regiaoMaisPerto } from './mercado.js';
import { naBolivia } from './bolivia.js';
import { enviarParaConta } from './push.js';
import { guardarAviso } from './avisos.js';
import { donosDe } from './equipe.js';
import { resumosDe, lerResumo } from './resumokml.js';

const CHAVE = 'alta:soja', CHAVE_FILA = 'alta:fila';
const POR_VEZ = 25;              // celulares por execução do cron (o Worker tem limite de requisições por execução)
const DIAS = 30, MIN_HIST = 8;   // máxima de 30 dias; precisa de 8 fechamentos antes para comparar
const HORA = 18;                 // resumo a partir das 18h de MT; alerta do futuro das 7h às 18h
const PASSO = 1;                 // outro alerta do futuro (em outro dia) só R$ 1,00 acima do último
const hojeMT = () => new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
const somaDias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const r2 = (v) => Math.round(v * 100) / 100;
const brl = (v) => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (v, c) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const sinal = (v, c) => (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), c);
const dataBR = (iso) => String(iso || '').slice(8, 10) + '/' + String(iso || '').slice(5, 7);

async function ler(env) { try { const r = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE).first(); return r ? JSON.parse(r.valor) : {}; } catch (e) { return {}; } }
async function gravar(env, v) { await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE, JSON.stringify(v)).run(); }

/* guarda o valor do dia (fechamento) e diz se é a maior dos últimos 30 dias e quanto mudou desde o fechamento anterior */
export function conferir(est, chave, dia, preco, inicio) {
  est.hist = est.hist || {};
  const desde = somaDias(dia, -DIAS);
  let h = (est.hist[chave] || []).filter((x) => x.d >= desde && x.d < dia);
  // começo: completa com a série que o mercado já traz (fechamentos do porto ou de Chicago)
  (inicio || []).forEach((x) => { if (x.d >= desde && x.d < dia && !h.some((y) => y.d === x.d)) h.push(x); });
  h.sort((a, b) => (a.d < b.d ? -1 : 1));
  const max = h.length ? Math.max.apply(null, h.map((x) => x.p)) : null, ant = h.length ? h[h.length - 1].p : null;
  est.hist[chave] = h.concat([{ d: dia, p: r2(preco) }]).slice(-45);
  return { preco: r2(preco), max: max != null ? r2(max) : null, nova: h.length >= MIN_HIST && preco > max + 0.004,
    dif: ant != null ? r2(preco - ant) : null, pc: ant ? r2((preco - ant) / ant * 100) : null, n: h.length };
}

export async function alertaAltaSoja(env, forcar, modo) {
  // celulares que ficaram na fila: manda o próximo lote antes de qualquer outra coisa
  if (!forcar) { const d = await drenarFila(env); if (d) return d; }
  const mt = new Date(Date.now() - 4 * 3600e3), hMT = mt.getUTCHours(), dsem = mt.getUTCDay();
  if (!forcar && (dsem === 0 || dsem === 6)) return { fim_de_semana: true };
  if (modo === 'alerta' || (!modo && hMT >= 7 && hMT < HORA)) return alertaFuturo(env, forcar);
  if (modo === 'resumo' || (!modo && hMT >= HORA && hMT < 22)) return resumoDoDia(env, forcar);
  return { fora_do_horario: true };
}

// 1) alerta durante o dia: futuro 30/04 passou a máxima dos últimos 30 dias (uma vez por dia)
async function alertaFuturo(env, forcar) {
  const agora = new Date(), hoje = hojeMT(), est = await ler(env);
  if (!forcar && est.alerta_fut && est.alerta_fut.d === hoje) return { alerta_de_hoje_ja_enviado: est.alerta_fut };
  const fut = await futuroAgora(env).catch(() => null);
  if (!fut || !fut.preco) return { sem_futuro: true };
  if (fut.em !== hoje && !forcar) return { sem_pregao: true, futuro_em: fut.em };
  const desde = somaDias(hoje, -DIAS);
  const h = ((est.hist && est.hist.futuro) || []).filter((x) => x.d >= desde && x.d < hoje);
  fut.dias.forEach((x) => { if (x.d >= desde && x.d < hoje && !h.some((y) => y.d === x.d)) h.push(x); });
  const max = h.length ? Math.max.apply(null, h.map((x) => x.p)) : null, u = est.alerta_fut;
  const r = { em: agora.toISOString(), preco: r2(fut.preco), max: max != null ? r2(max) : null, n: h.length, cbot: fut.cbot, dolar: fut.dolar };
  r.nova = h.length >= MIN_HIST && fut.preco > max + 0.004;
  r.avisa = r.nova && (!u || u.d < desde || fut.preco >= u.p + PASSO);
  est.alerta_status = r;
  if (r.avisa) {
    const preco = fut.moeda === 'R$' ? brl(fut.preco) : 'US$ ' + num(fut.preco, 2);
    const msg = { title: '📈 Soja futuro ' + dataBR(fut.venc) + ' em alta: ' + preco,
      body: 'Maior valor dos últimos 30 dias (antes: ' + (fut.moeda === 'R$' ? brl(max) : 'US$ ' + num(max, 2)) + ')' +
        '\nChicago ' + num(fut.cbot, 2) + (fut.dolar ? ' · dólar ' + brl(fut.dolar) : ''), tag: 'alta-soja' };
    r.enviados = { portal: 0, consultor: 0, painel: 0 };
    const pontos = ((await calibracao(env)).pontos || []).map((p) => ({ municipio: p.municipio, lat: p.lat, lon: p.lon }));
    const fila = await enviar(env, pontos, () => msg, r, forcar);
    est.alerta_fut = { d: hoje, p: r2(fut.preco), em: r.em, enviados: r.enviados };
    await guardarFila(env, 'alerta', fila);
  }
  est.alerta_status = Object.assign({}, r, { previa: undefined });
  await gravar(env, est);
  return r;
}

// 2) resumo no fim do dia: disponível da região, futuro 30/04 e dólar
async function resumoDoDia(env, forcar) {
  const agora = new Date(), hoje = hojeMT();
  const est = await ler(env);
  if (!forcar && est.dia === hoje) return est.resultado || { feito: true };   // um resumo por dia
  const cal = await calibracao(env);
  const fut = await futuroAgora(env).catch(() => null);
  if (!fut || !fut.preco) return { sem_futuro: true };                          // tenta no próximo ciclo
  const res = { em: agora.toISOString(), dia: hoje, enviados: { portal: 0, consultor: 0, painel: 0 } };
  if (fut.em !== hoje && !forcar) {                                            // feriado em Chicago: sem resumo
    est.dia = hoje; est.resultado = Object.assign(res, { sem_pregao: true, futuro_em: fut.em }); await gravar(env, est); return res;
  }
  // futuro 30/04 e dólar
  const rFut = Object.assign(conferir(est, 'futuro', hoje, fut.preco, fut.dias.filter((x) => x.d < hoje)), { venc: fut.venc, moeda: fut.moeda, cbot: fut.cbot });
  res.futuro = rFut; res.dolar = fut.dolar ? { preco: Math.round(fut.dolar * 10000) / 10000, var: fut.dolar_var } : null;
  // futuro de regiões com cotação própria (ex.: ADM em Campo Novo do Parecis): o principal + a diferença informada
  const futReg = {};
  if (fut.moeda === 'R$') (cal.futuros_reg || []).forEach((g) => {
    futReg[g.municipio] = Object.assign(conferir(est, 'futuro:' + g.municipio, hoje, r2(fut.preco + g.dif), fut.dias.filter((x) => x.d < hoje).map((x) => ({ d: x.d, p: r2(x.p + g.dif) }))),
      { venc: rFut.venc, moeda: 'R$', municipio: g.municipio, comprador: g.comprador });
  });
  if (Object.keys(futReg).length) res.futuros_reg = Object.values(futReg);
  // disponível de cada região: último fechamento do porto (só entra no histórico quando o fechamento é novo)
  const m = await mercadoGeral(env);
  const ps = m.portos && m.portos.soja && m.portos.soja['Paranaguá'];
  const ultPorto = ps && ps.length ? ps[ps.length - 1].d : '';
  res.porto = ultPorto;
  const portoNovo = ultPorto !== est.porto;   // a fonte do porto às vezes não publica no dia: aí o disponível não conta como alta de novo
  est.praca_em = est.praca_em || {};
  const pontos = pontosRegiao(m, cal).map((p) => {
    const x = { municipio: p.municipio, lat: p.lat, lon: p.lon, auto: !!p.auto, r: null,
      fut: (function () { const fr = futuroRegiao(cal, { lat: p.lat, lon: p.lon }); return fr ? (fr.reg && futReg[fr.reg.municipio] ? fr.reg.municipio : '') : false; })() };
    if (p.auto) {   // praça: o preço do dia publicado (a série da própria praça é o histórico)
      const s = m.pracas.soja[p.praca], u = s[s.length - 1];
      x.r = Object.assign(conferir(est, 'disp:' + p.municipio, u.d, u.p, s.slice(0, -1)), { em: u.d, praca: true });
      if (est.praca_em[p.municipio] === u.d) x.r.nova = false;   // a praça não publicou preço novo: não conta como alta de novo
      est.praca_em[p.municipio] = u.d;
      return x;
    }
    const c = calibrado(m, cal, { lat: p.lat, lon: p.lon });
    if (c && c.disp) {
      const inicio = ps.slice(0, -1).map((y) => ({ d: y.d, p: r2(y.p + c.disp.dif) }));
      x.r = Object.assign(conferir(est, 'disp:' + p.municipio, ultPorto, c.disp.preco, inicio), { em: ultPorto });
      if (!portoNovo) x.r.nova = false;
    }
    return x;
  });
  res.regioes = pontos.filter((x) => x.r).map((x) => Object.assign({ municipio: x.municipio }, x.r));
  if (est.alerta_fut && est.alerta_fut.d === hoje) rFut.nova = true;   // já deu alerta hoje: o resumo também marca
  Object.values(futReg).forEach((g) => { if (est.alerta_fut && est.alerta_fut.d === hoje) g.nova = true; });
  const fila = await enviar(env, pontos.filter((x) => x.r), mensagemResumo(rFut, res.dolar, res.dia, futReg), res, forcar);
  await guardarFila(env, 'resumo', fila);
  est.dia = hoje; est.porto = ultPorto; est.resultado = Object.assign({}, res, { previa: undefined });   // a prévia (com nomes) não fica no status público
  await gravar(env, est);
  return res;
}

function mensagemResumo(rFut, dolar, dia, futReg) {
  const alta = ' 🔺 maior em 30 dias', res = { dia };
  const linhaReg = (x) => 'Disponível ' + x.municipio + ': ' + brl(x.r.preco) + (x.r.dif ? ' (' + sinal(x.r.dif, 2).replace(/^([+−])/, '$1R$ ') + ')' : '') +
    (x.r.em && x.r.em !== res.dia ? (x.r.praca ? ' · praça de ' : ' · porto de ') + dataBR(x.r.em) : '') + (x.r.nova ? alta : '');
  const linhaF = (f, nome) => 'Futuro ' + dataBR(f.venc) + (nome ? ' ' + nome : '') + ': ' + (f.moeda === 'R$' ? brl(f.preco) : 'US$ ' + num(f.preco, 2)) +
    (f.pc != null ? ' (' + sinal(f.pc, 1) + '%)' : '') + (f.nova ? alta : '');
  const linhaFut = linhaF(rFut, '');
  const linhaUsd = dolar ? 'Dólar: ' + brl(dolar.preco) + (dolar.var != null ? ' (' + sinal(dolar.var, 1) + '%)' : '') : '';
  return (regs, porReg) => {
    // futuro: só perto de uma região calibrada (até 400 km); região com futuro próprio ('Campo Novo do Parecis'…) tem a linha dela
    const comFut = regs.some((g) => g.fut === '');
    const regF = [...new Set(regs.map((g) => g.fut).filter((k) => k && futReg && futReg[k]))];
    const varios = (comFut ? 1 : 0) + regF.length > 1;
    const linhasFut = (comFut ? [varios ? linhaF(rFut, '(demais regiões)') : linhaFut] : [])
      .concat(regF.map((k) => linhaF(futReg[k], k + (futReg[k].comprador ? ' (' + futReg[k].comprador + ')' : ''))));
    const emAlta = (comFut && rFut.nova) || regF.some((k) => futReg[k].nova) || regs.some((g) => g.r.nova);
    const extra = porReg && regs.length > 1 ? (g) => ' · ' + porReg.get(g).length + (porReg.get(g).length === 1 ? ' fazenda' : ' fazendas') : null;
    return { title: emAlta ? '📈 Soja em alta hoje' : '📊 Soja hoje · fechamento',
      body: regs.map((g) => linhaReg(g) + (extra ? extra(g) : '')).concat(linhasFut, linhaUsd ? [linhaUsd] : []).join('\n'), tag: 'resumo-soja' };
  };
}

/* Fila dos celulares: o envio de uma vez estourava o limite de requisições do Worker numa execução só
   ("Too many subrequests", 07/12 e 08/12: nenhum celular recebeu). O histórico (sininho) é gravado na hora;
   os celulares vão para config 'alta:fila' e saem em lotes de POR_VEZ aparelhos, um lote por execução do cron
   (a cada 5 min, numa execução só da soja). As contagens de enviados e falhas entram no status conforme saem. */
async function guardarFila(env, tipo, itens, antes) {
  const v = { tipo, criado: antes ? antes.criado : new Date().toISOString(), total: antes ? antes.total : itens.length, itens };
  await env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').bind(CHAVE_FILA, JSON.stringify(v)).run();
}
async function drenarFila(env) {
  let f = null;
  try { const r = await env.DB.prepare('SELECT valor FROM config WHERE chave = ?').bind(CHAVE_FILA).first(); f = r ? JSON.parse(r.valor) : null; } catch (e) { f = null; }
  if (!f || !f.itens || !f.itens.length) return null;
  const apagar = () => env.DB.prepare('DELETE FROM config WHERE chave = ?').bind(CHAVE_FILA).run();
  if (Date.now() - Date.parse(f.criado) > 6 * 3600e3) { await apagar(); return { fila_vencida: f.itens.length }; }   // aviso velho não sai mais
  const enviados = {}, falhas = {};
  let gastos = 0, feitos = 0;
  while (f.itens.length) {
    const it = f.itens[0];
    const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM push_assinaturas WHERE usuario_id = ?').bind(it.para).first().catch(() => null);
    const n = Number((c && c.n) || 0);
    if (gastos && gastos + n > POR_VEZ) break;   // o próximo fica para a próxima execução
    f.itens.shift(); feitos++; gastos += n;
    if (!n) continue;
    try { if (await enviarParaConta(env, it.para, it.msg, falhas)) enviados[it.k] = (enviados[it.k] || 0) + 1; }
    catch (e) { const k = 'erro: ' + String((e && e.message) || e).slice(0, 80); falhas[k] = (falhas[k] || 0) + 1; }
  }
  // soma no status (sem nomes)
  const est = await ler(env);
  const soma = (alvo) => {
    if (!alvo) return;
    alvo.enviados = alvo.enviados || {};
    Object.keys(enviados).forEach((k) => { alvo.enviados[k] = (alvo.enviados[k] || 0) + enviados[k]; });
    if (alvo.diag) { alvo.diag.falhas = alvo.diag.falhas || {}; Object.keys(falhas).forEach((k) => { alvo.diag.falhas[k] = (alvo.diag.falhas[k] || 0) + falhas[k]; }); }
    alvo.fila = { total: f.total, restam: f.itens.length, em: new Date().toISOString() };
  };
  if (f.tipo === 'resumo') soma(est.resultado);
  else { soma(est.alerta_status); if (est.alerta_fut) { est.alerta_fut.enviados = est.alerta_fut.enviados || {}; Object.keys(enviados).forEach((k) => { est.alerta_fut.enviados[k] = (est.alerta_fut.enviados[k] || 0) + enviados[k]; }); } }
  await gravar(env, est);
  if (f.itens.length) await guardarFila(env, f.tipo, f.itens, f); else await apagar();
  return { fila: f.tipo, lote: feitos, aparelhos: gastos, restam: f.itens.length, enviados, falhas };
}

// gerente/dono (portal), consultor (app) e painel; montar(regiões, fazendasPorRegião) devolve a mensagem.
// O histórico (sininho) é gravado aqui; os celulares voltam numa lista para a fila.
async function enviar(env, pontos, montar, res, forcar) {
  // fazendas e a região calibrada mais perto de cada uma (até 400 km, igual ao card de mercado)
  const { results: fzs } = await env.DB.prepare('SELECT id, nome, usuario_id, resumo, length(talhoes) AS kml_len, municipio, uf FROM fazendas').all();
  const rs = await resumosDe(env, fzs || []);
  const regiaoDe = {};
  for (const f of fzs || []) {
    let c = (rs[f.id] && rs[f.id].centro) || (lerResumo(f.resumo, f.kml_len) || {}).centro;
    if ((!c || typeof c.lat !== 'number') && f.municipio) c = await geocodificar(f.municipio, f.uf || 'MT').catch(() => null);   // sem mapa: município
    if (!c || typeof c.lat !== 'number') continue;
    if (naBolivia(c)) continue;   // fazenda na Bolívia: preço em US$/t (San Ignacio), não entra no aviso em R$/sc
    const rg = regiaoMaisPerto(pontos, c);   // calibrada até 400 km, praça até 150 km
    if (rg) regiaoDe[f.id] = rg.pt;
  }
  const { results: subs } = await env.DB.prepare('SELECT DISTINCT usuario_id FROM push_assinaturas').all();
  const temCelular = new Set((subs || []).map((x) => x.usuario_id));
  const fila = [];
  // contagens para conferir quem ficou de fora (sem nomes)
  const dg = res.diag = { fazendas: (fzs || []).length, fazendas_com_regiao: Object.keys(regiaoDe).length, regioes: pontos.length,
    portal: { acessos: 0, com_regiao: 0, com_celular: 0 }, app: { contas: 0, com_regiao: 0 }, painel: { contas: 0, com_regiao: 0, com_celular: 0 }, falhas: {} };
  // regiões das fazendas de umas contas, com os nomes das fazendas de cada região
  const regioesDe = (donos) => {
    const porReg = new Map();
    (fzs || []).filter((f) => donos.includes(f.usuario_id) && regiaoDe[f.id]).forEach((f) => { const g = regiaoDe[f.id]; if (!porReg.has(g)) porReg.set(g, []); porReg.get(g).push(f.nome); });
    return porReg;
  };
  // 1) gerente/dono da fazenda (portal; operador não recebe): sempre no histórico (sininho); no celular se ligou o aviso
  const { results: acs } = await env.DB.prepare("SELECT * FROM acessos_fazenda WHERE COALESCE(ativo, 1) != 0 AND papel != 'operador'").all().catch(() => ({ results: [] }));
  for (const a of acs || []) {
    dg.portal.acessos++;
    try {
      let ids = []; try { ids = JSON.parse(a.fazendas || '[]'); } catch (e) { ids = []; }
      const regs = []; ids.forEach((id) => { const g = regiaoDe[id]; if (g && regs.indexOf(g) < 0) regs.push(g); });
      if (!regs.length) continue;
      dg.portal.com_regiao++; if (temCelular.has('portal:' + a.id)) dg.portal.com_celular++;
      const para = 'portal:' + a.id, msg = Object.assign({}, montar(regs, null), { url: '/portal?avisos=1' });
      if (forcar) (res.previa = res.previa || []).push(Object.assign({ para: 'portal' }, msg));
      await guardarAviso(env, para, 'soja', msg);
      if (temCelular.has(para)) fila.push({ para, k: 'portal', msg });
    } catch (e) { const k = 'erro: ' + String((e && e.message) || e).slice(0, 80); dg.falhas[k] = (dg.falhas[k] || 0) + 1; }
  }
  // 2) consultor (app de campo, com o aviso ligado): as regiões das fazendas da conta e da equipe
  //    (as mesmas que ele vê no app: o usuário comum trabalha com as fazendas do Adm)
  for (const { usuario_id: uid } of subs || []) {
    if (String(uid).indexOf(':') >= 0) continue;
    dg.app.contas++;
    try {
      const porReg = regioesDe(await donosDe(env, uid));
      if (!porReg.size) continue;
      dg.app.com_regiao++;
      const msg = Object.assign({}, montar([...porReg.keys()], porReg), { url: '/' });
      if (forcar) (res.previa = res.previa || []).push(Object.assign({ para: 'consultor' }, msg));
      fila.push({ para: uid, k: 'consultor', msg });
    } catch (e) { const k = 'erro: ' + String((e && e.message) || e).slice(0, 80); dg.falhas[k] = (dg.falhas[k] || 0) + 1; }
  }
  // 3) painel (todas as contas: administrador, Adm de equipe e usuário comum; não o acesso só à Timeline):
  //    regiões das fazendas da conta e da equipe; histórico + celular (app do painel)
  const { results: adms } = await env.DB.prepare('SELECT id FROM usuarios WHERE leitor_de IS NULL').all()
    .catch(() => env.DB.prepare('SELECT id FROM usuarios').all()).catch(() => ({ results: [] }));
  for (const { id: uid } of adms || []) {
    dg.painel.contas++;
    try {
      const porReg = regioesDe(await donosDe(env, uid));
      if (!porReg.size) continue;
      dg.painel.com_regiao++; if (temCelular.has('painel:' + uid)) dg.painel.com_celular++;
      const para = 'painel:' + uid, msg = Object.assign({}, montar([...porReg.keys()], porReg), { url: '/admin?avisos=1' });
      if (forcar) (res.previa = res.previa || []).push(Object.assign({ para: 'painel' }, msg));
      await guardarAviso(env, para, 'soja', msg);
      if (temCelular.has(para)) fila.push({ para, k: 'painel', msg });
    } catch (e) { const k = 'erro: ' + String((e && e.message) || e).slice(0, 80); dg.falhas[k] = (dg.falhas[k] || 0) + 1; }
  }
  // fazendas por região (só contagens), para conferir quem caiu em cada uma
  dg.por_regiao = {};
  Object.values(regiaoDe).forEach((g) => { dg.por_regiao[g.municipio] = (dg.por_regiao[g.municipio] || 0) + 1; });
  res.fila = { total: fila.length, restam: fila.length };
  return fila;
}

export async function statusAlta(env) {
  const e = await ler(env);
  // aparelhos com aviso ligado, por tipo, e quando receberam pela última vez (só contagens e datas)
  let push = null;
  try {
    const { results } = await env.DB.prepare("SELECT CASE WHEN usuario_id LIKE 'portal:%' THEN 'portal' WHEN usuario_id LIKE 'painel:%' THEN 'painel' ELSE 'app' END AS tipo, COUNT(*) AS aparelhos, MAX(ultimo_envio) AS ultimo_envio, SUM(CASE WHEN ultimo_envio >= ? THEN 1 ELSE 0 END) AS receberam_48h, MAX(criado_em) AS ultimo_cadastro FROM push_assinaturas GROUP BY tipo")
      .bind(new Date(Date.now() - 48 * 3600e3).toISOString()).all();
    push = results || [];
  } catch (x) { push = { erro: String(x.message || x).slice(0, 80) }; }
  // fazendas e contas por estado (só contagens; UF cadastrada na fazenda)
  let estados = null;
  try {
    const { results } = await env.DB.prepare("SELECT UPPER(TRIM(COALESCE(uf, ''))) AS uf, COUNT(*) AS fazendas, COUNT(DISTINCT usuario_id) AS contas FROM fazendas GROUP BY 1 ORDER BY 2 DESC").all();
    estados = results || [];
  } catch (x) { estados = { erro: String(x.message || x).slice(0, 80) }; }
  return { resumo: e.resultado || { pendente: true }, alerta_futuro: e.alerta_status || { pendente: true }, ultimo_alerta: e.alerta_fut || null, push, estados };
}
