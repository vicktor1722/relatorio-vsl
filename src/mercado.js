/* Tempo na fazenda (Open-Meteo) e mercado: dólar e soja/milho em Chicago (Yahoo Finance) e
   soja/milho no físico da praça mais próxima da fazenda (tabela pública do Notícias Agrícolas).
   As respostas ficam no cache da Cloudflare; o mercado também fica guardado no banco para quando a fonte cair. */

import { naBolivia } from './bolivia.js';

const UA = 'Mozilla/5.0 (compatible; AMVS-Relatorio/1.0)';

async function buscar(url, ttl, texto) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: texto ? 'text/html' : 'application/json' }, cf: { cacheTtl: ttl, cacheEverything: true } });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' em ' + new URL(url).host);
  return texto ? r.text() : r.json();
}
const r2 = (v) => Math.round(v * 100) / 100;

/* ---------------- local da fazenda ---------------- */
// centro do mapa (KML); sem mapa, o município cadastrado
export async function localDaFazenda(f) {
  if (f && f.centro && typeof f.centro.lat === 'number') return { lat: f.centro.lat, lon: f.centro.lon, fonte: 'mapa' };   // centro já calculado (resumo do mapa)
  if (f && f.talhoes === undefined && !f.municipio) return null;
  try {
    const gj = typeof f.talhoes === 'string' ? JSON.parse(f.talhoes || 'null') : f.talhoes;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const passa = (c) => { if (typeof c[0] === 'number') { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); } else c.forEach(passa); };
    ((gj && gj.features) || []).forEach((ft) => { if (ft && ft.geometry && ft.geometry.coordinates) passa(ft.geometry.coordinates); });
    if (x0 < Infinity && Math.abs(y0) <= 90) return { lat: Math.round((y0 + y1) / 2 * 1000) / 1000, lon: Math.round((x0 + x1) / 2 * 1000) / 1000, fonte: 'mapa' };
  } catch (e) { /* sem mapa */ }
  if (f.municipio) {
    const g = await geocodificar(f.municipio, f.uf).catch(() => null);
    if (g) return Object.assign(g, { fonte: 'municipio' });
  }
  return null;
}

const UF_NOME = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Federal District', ES: 'Espírito Santo', GO: 'Goiás',
  MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí',
  RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const MEM_GEO = new Map();   // município → coordenada (não muda): uma busca por instância
export async function geocodificar(cidade, uf) {
  const kg = String(cidade || '') + '|' + String(uf || '');
  if (MEM_GEO.has(kg)) return MEM_GEO.get(kg);
  const g = await geocodificar0(cidade, uf);
  if (g) MEM_GEO.set(kg, g);
  return g;
}
async function geocodificar0(cidade, uf) {
  // "Vila Bela da Santissima Trindade/MT", "Cáceres - MT": separa a UF do nome
  let nome = String(cidade || '').trim(), u = String(uf || '').trim().toUpperCase();
  const m = nome.match(/^(.*?)\s*[\/\-–,]\s*([A-Za-z]{2})$/);
  if (m && UF_NOME[m[2].toUpperCase()]) { nome = m[1].trim(); if (!u) u = m[2].toUpperCase(); }
  nome = nome.replace(/\bS\.\s*/gi, 'Santíssima ').replace(/\bSta\.?\s+/gi, 'Santa ').replace(/\bSto\.?\s+/gi, 'Santo ').replace(/\s+/g, ' ').trim();
  const est = semAcento(UF_NOME[u] || '');
  const tenta = async (q) => {
    const j = await buscar('https://geocoding-api.open-meteo.com/v1/search?count=20&language=pt&countryCode=BR&name=' + encodeURIComponent(q), 7 * 86400);
    const br = (j.results || []).filter((x) => x.country_code === 'BR');   // só Brasil (antes caía em Cáceres da Espanha)
    const l = est ? br.filter((x) => semAcento(x.admin1) === est || semAcento(x.admin1).startsWith(est)) : br;
    return l[0] || null;
  };
  // nome inteiro; se não achar, as primeiras palavras ("Vila Bela da Santíssima Trindade" → "Vila Bela")
  let x = await tenta(nome);
  if (!x && /\bd[oa]s?\s+[AEIOUÁÉÍÓÚ]/i.test(nome)) x = await tenta(nome.replace(/\bd[oa]s?\s+(?=[AEIOUÁÉÍÓÚ])/i, "D'"));   // Conquista do Oeste → Conquista D'Oeste
  const pal = nome.split(' ');
  for (let n = Math.min(pal.length - 1, 3); !x && n >= 2; n--) x = await tenta(pal.slice(0, n).join(' '));
  if (!x) return null;
  const ufAchada = Object.keys(UF_NOME).filter((k) => semAcento(UF_NOME[k]) === semAcento(x.admin1))[0] || u || '';
  return { lat: x.latitude, lon: x.longitude, uf: ufAchada };   // ex.: Cáceres → Cáceres/MT (Brasil)
}

/* ---------------- tempo ---------------- */
const TEMPO = {
  0: ['☀️', 'Céu limpo'], 1: ['🌤️', 'Poucas nuvens'], 2: ['⛅', 'Parcialmente nublado'], 3: ['☁️', 'Nublado'], 45: ['🌫️', 'Neblina'], 48: ['🌫️', 'Neblina'],
  51: ['🌦️', 'Garoa fraca'], 53: ['🌦️', 'Garoa'], 55: ['🌦️', 'Garoa forte'], 56: ['🌦️', 'Garoa'], 57: ['🌦️', 'Garoa'],
  61: ['🌧️', 'Chuva fraca'], 63: ['🌧️', 'Chuva'], 65: ['🌧️', 'Chuva forte'], 66: ['🌧️', 'Chuva'], 67: ['🌧️', 'Chuva forte'],
  80: ['🌦️', 'Pancadas de chuva'], 81: ['🌧️', 'Pancadas de chuva'], 82: ['⛈️', 'Pancadas fortes'], 95: ['⛈️', 'Trovoadas'], 96: ['⛈️', 'Trovoadas'], 99: ['⛈️', 'Trovoadas']
};
const tempo = (c) => TEMPO[c] || ['⛅', ''];

// boas práticas de pulverização: vento 3–10 km/h, temperatura até 30 °C, umidade 55% ou mais, sem chuva
export const LIM_PULV = { ventoMin: 3, vento: 10, temp: 30, umid: 55 };
function situacaoHora(v, t, u, prob, mm) {
  if (prob >= 60 || mm >= 0.5 || v > 15 || t > 33 || u < 40) return 'ruim';
  if (prob >= 30 || v > LIM_PULV.vento || v < LIM_PULV.ventoMin || t > LIM_PULV.temp || u < LIM_PULV.umid) return 'md';
  return 'ok';
}

const CLIMA_Q = '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code' +
  '&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation_probability,precipitation' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max' +
  '&timezone=auto&forecast_days=7&wind_speed_unit=kmh';
export async function climaDe(lat, lon) {
  try { return montarClima(await buscar('https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(2) + '&longitude=' + lon.toFixed(2) + CLIMA_Q, 1200)); }
  catch (e) { return climaMetno(lat, lon); }   // reserva quando o Open-Meteo recusa (limite diário)
}

/* ---- reserva: met.no (Instituto Meteorológico da Noruega), grátis, mundo todo ---- */
const METNO_IC = [['thunder', 95], ['sleet', 66], ['snow', 71], ['heavyrain', 65], ['rainshowers', 80], ['lightrain', 61], ['rain', 63], ['drizzle', 53], ['fog', 45], ['cloudy', 3], ['partlycloudy', 2], ['fair', 1], ['clearsky', 0]];
const codMetno = (sim) => { const s2 = String(sim || ''); for (const [k, c] of METNO_IC) if (s2.indexOf(k) >= 0) return c; return 2; };
async function climaMetno(lat, lon) {
  const r = await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=' + lat.toFixed(2) + '&lon=' + lon.toFixed(2),
    { headers: { 'User-Agent': 'AMVS-Relatorio/1.0 (+https://amvs.ia.br)', Accept: 'application/json' }, cf: { cacheTtl: 1800, cacheEverything: true } });
  if (!r.ok) throw new Error('met.no HTTP ' + r.status);
  const ts = ((await r.json()).properties || {}).timeseries || [];
  if (!ts.length) throw new Error('met.no sem dados');
  const fuso = Math.max(-5, Math.min(-2, Math.round(lon / 15)));   // hora local aproximada pela longitude
  const loc = (t) => new Date(new Date(t).getTime() + fuso * 3600e3).toISOString();
  const dias = {}, horas = {};
  ts.forEach((x) => {
    const L = loc(x.time), d = L.slice(0, 10), hr = Number(L.slice(11, 13)), det = x.data.instant.details;
    const n1 = x.data.next_1_hours, n6 = x.data.next_6_hours, mm = n1 ? n1.details.precipitation_amount || 0 : n6 ? n6.details.precipitation_amount || 0 : 0;
    const D = dias[d] || (dias[d] = { max: -99, min: 99, mm: 0, cods: [] });
    D.max = Math.max(D.max, det.air_temperature); D.min = Math.min(D.min, det.air_temperature); D.mm += mm;
    const sim = (n1 || n6 || x.data.next_12_hours || { summary: {} }).summary.symbol_code; if (hr >= 9 && hr <= 18) D.cods.push(codMetno(sim));
    if (n1) horas[d + 'T' + ('0' + hr).slice(-2)] = { v: det.wind_speed * 3.6, t: det.air_temperature, u: det.relative_humidity, mm: n1.details.precipitation_amount || 0 };
  });
  const a = ts[0], ad = a.data.instant.details, aSim = ((a.data.next_1_hours || a.data.next_6_hours || {}).summary || {}).symbol_code;
  const hojeL = loc(a.time).slice(0, 10), horaL = Number(loc(a.time).slice(11, 13));
  const lista = Object.keys(dias).sort().slice(0, 7);
  const diaJ = horaL < 10 ? hojeL : lista[1] || hojeL;
  const hs = [];
  for (let h = 5; h <= 18; h++) { const x = horas[diaJ + 'T' + ('0' + h).slice(-2)]; if (x) hs.push({ h, st: situacaoHora(x.v, x.t, x.u, 0, x.mm), vento: Math.round(x.v), temp: Math.round(x.t), umid: Math.round(x.u), prob: null }); }
  let melhor = null, ini = -1;
  hs.concat({ st: 'fim' }).forEach((x, i) => { if (x.st === 'ok') { if (ini < 0) ini = i; return; } if (ini >= 0 && (!melhor || i - ini > melhor[1] - melhor[0])) melhor = [ini, i]; ini = -1; });
  const pior = (l) => (l.length ? l.sort((p, q) => q - p)[Math.floor(l.length / 3)] : 2);   // o tempo que mais aparece no dia, puxando para o pior
  return {
    agora: { temp: Math.round(ad.air_temperature), umid: Math.round(ad.relative_humidity), vento: Math.round(ad.wind_speed * 3.6), cod: codMetno(aSim),
      ic: tempo(codMetno(aSim))[0], txt: tempo(codMetno(aSim))[1], prob: null, hora: loc(a.time).slice(11, 16) },
    dias: lista.map((d) => { const D = dias[d]; let c = pior(D.cods); if (D.mm >= 5 && c < 61) c = 63; else if (D.mm >= 1 && c < 51) c = 80; return { d, cod: c, ic: tempo(c)[0], txt: tempo(c)[1], max: Math.round(D.max), min: Math.round(D.min), mm: Math.round(D.mm * 10) / 10, prob: D.mm >= 1 ? 60 : 0 }; }),
    janela: { dia: diaJ, hoje: diaJ === hojeL, horas: hs, melhor: melhor ? { de: hs[melhor[0]].h, ate: hs[melhor[1] - 1].h + 1 } : null },
    limites: LIM_PULV, fonte: 'met.no'
  };
}
// várias fazendas numa consulta só (painel do consultor): devolve na mesma ordem; null onde não deu
export async function climaVarios(locais) {
  const ok = locais.map((l, i) => (l ? i : -1)).filter((i) => i >= 0), out = locais.map(() => null);
  for (let k = 0; k < ok.length; k += 50) {
    const parte = ok.slice(k, k + 50);
    try {
      let j = await buscar('https://api.open-meteo.com/v1/forecast?latitude=' + parte.map((i) => locais[i].lat.toFixed(2)).join(',') +
        '&longitude=' + parte.map((i) => locais[i].lon.toFixed(2)).join(',') + CLIMA_Q, 1200);
      if (!Array.isArray(j)) j = [j];
      parte.forEach((i, n) => { try { out[i] = montarClima(j[n]); } catch (e) { out[i] = null; } });
    } catch (e) {
      // Open-Meteo recusou: busca na reserva (met.no), de 5 em 5
      for (let q = 0; q < parte.length; q += 5) {
        await Promise.all(parte.slice(q, q + 5).map(async (i) => { try { out[i] = await climaMetno(locais[i].lat, locais[i].lon); } catch (e2) { out[i] = null; } }));
      }
    }
  }
  return out;
}
function montarClima(j) {
  const c = j.current || {}, h = j.hourly || {}, d = j.daily || {};
  const agoraIso = String(c.time || '').slice(0, 13);   // "2026-11-05T23"
  const iH = (h.time || []).findIndex((t) => t.slice(0, 13) === agoraIso);
  const hojeL = String(c.time || '').slice(0, 10), horaL = Number(String(c.time || '').slice(11, 13)) || 0;
  // janela de pulverização: hoje até as 10h; depois disso, amanhã (05h às 18h)
  const diaJ = horaL < 10 ? hojeL : (d.time || [])[1] || hojeL;
  const horas = [];
  (h.time || []).forEach((t, i) => {
    if (t.slice(0, 10) !== diaJ) return;
    const hr = Number(t.slice(11, 13));
    if (hr < 5 || hr > 18) return;
    const v = h.wind_speed_10m[i], te = h.temperature_2m[i], u = h.relative_humidity_2m[i], p = h.precipitation_probability[i] || 0, mm = h.precipitation[i] || 0;
    horas.push({ h: hr, st: situacaoHora(v, te, u, p, mm), vento: Math.round(v), temp: Math.round(te), umid: Math.round(u), prob: p });
  });
  // maior trecho seguido de horas boas
  let melhor = null, ini = -1;
  horas.concat({ st: 'fim' }).forEach((x, i) => {
    if (x.st === 'ok') { if (ini < 0) ini = i; return; }
    if (ini >= 0 && (!melhor || i - ini > melhor[1] - melhor[0])) melhor = [ini, i];
    ini = -1;
  });
  return {
    agora: { temp: Math.round(c.temperature_2m), umid: Math.round(c.relative_humidity_2m), vento: Math.round(c.wind_speed_10m), cod: c.weather_code,
      ic: tempo(c.weather_code)[0], txt: tempo(c.weather_code)[1], prob: iH >= 0 ? h.precipitation_probability[iH] || 0 : null, hora: String(c.time || '').slice(11, 16) },
    dias: (d.time || []).map((t, i) => ({ d: t, cod: d.weather_code[i], ic: tempo(d.weather_code[i])[0], txt: tempo(d.weather_code[i])[1],
      max: Math.round(d.temperature_2m_max[i]), min: Math.round(d.temperature_2m_min[i]), mm: Math.round((d.precipitation_sum[i] || 0) * 10) / 10, prob: d.precipitation_probability_max[i] || 0 })),
    janela: { dia: diaJ, hoje: diaJ === hojeL, horas, melhor: melhor ? { de: horas[melhor[0]].h, ate: horas[melhor[1] - 1].h + 1 } : null },
    limites: LIM_PULV
  };
}

/* ---------------- mercado ---------------- */
// coordenadas das praças da tabela (as que aparecerem novas são procuradas pelo nome)
const PRACAS = {
  'Não-Me-Toque/RS': [-28.46, -52.82], 'Nonoai/RS': [-27.36, -52.77], 'Ubiratã/PR': [-24.54, -52.99], 'Castro/PR': [-24.79, -50.01],
  'Marechal Cândido Rondon/PR': [-24.56, -54.06], 'Pato Branco/PR': [-26.23, -52.67], 'Palma Sola/SC': [-26.35, -53.28], 'Rio do Sul/SC': [-27.21, -49.64],
  'Rondonópolis/MT': [-16.47, -54.64], 'Primavera do Leste/MT': [-15.56, -54.30], 'Alto Garças/MT': [-16.94, -53.53], 'Itiquira/MT': [-17.21, -54.15],
  'Tangará da Serra/MT': [-14.62, -57.49], 'Campo Novo do Parecis/MT': [-13.67, -57.89], 'Sorriso/MT': [-12.55, -55.71],
  'São Gabriel do Oeste/MS': [-19.39, -54.57], 'Maracaju/MS': [-21.61, -55.17], 'Campo Grande/MS': [-20.47, -54.62], 'Eldorado/MS': [-23.79, -54.28],
  'Jataí/GO': [-17.88, -51.72], 'Rio Verde/GO': [-17.80, -50.93], 'Brasília/DF': [-15.79, -47.88], 'Oeste da Bahia/BA': [-12.15, -45.00],
  'Luís Eduardo Magalhães/BA': [-12.09, -45.80], 'Machado/MG': [-21.67, -45.92], 'Cândido Mota/SP': [-22.75, -50.39],
  'Itapetininga/SP': [-23.59, -48.05], 'Campinas/SP': [-22.91, -47.06]
};
const NA = {
  soja: 'https://www.noticiasagricolas.com.br/cotacoes/soja/soja-mercado-fisico-sindicatos-e-cooperativas',
  milho: 'https://www.noticiasagricolas.com.br/cotacoes/milho/milho-mercado-fisico-sindicatos-e-cooperativas'
};
const num = (s) => { const n = Number(String(s || '').replace(/\./g, '').replace(',', '.').replace(/[^\d.+-]/g, '')); return Number.isFinite(n) ? n : null; };

// tabela "Praça | Preço (R$/sc 60 kg) | Variação" de cada fechamento → { "Sorriso/MT": [{d, p}, ...] } (mais antigo primeiro)
export function lerPracas(html) {
  const out = {};
  String(html).split('<div class="fechamento">').slice(1, 16).forEach((bl) => {
    const m = bl.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (!m) return;
    const d = m[3] + '-' + m[2] + '-' + m[1];
    const tab = bl.split('</table>')[0];
    const re = /<tr>\s*<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>/g;
    let x;
    while ((x = re.exec(tab))) {
      const nome = x[1].replace(/<[^>]+>/g, '').replace(/\s*\(.*$/, '').replace(/\s+/g, ' ').trim();
      const p = num(x[2]);
      if (!nome || /^porto/i.test(nome) || !/\/[A-Z]{2}$/.test(nome) || !p) continue;
      (out[nome] = out[nome] || []);
      if (!out[nome].some((y) => y.d === d)) out[nome].push({ d, p });
    }
  });
  Object.keys(out).forEach((k) => out[k].sort((a, b) => (a.d < b.d ? -1 : 1)));
  return out;
}

// preço no porto (exportação), linhas "Porto Paranaguá (disponível)" da mesma tabela: { 'Paranaguá': [{d, p}] }
const PORTOS = { 'Paranaguá': [-25.52, -48.51], 'Rio Grande': [-32.03, -52.10], 'Santos': [-23.96, -46.33] };
export function lerPortos(html) {
  const out = {};
  String(html).split('<div class="fechamento">').slice(1, 16).forEach((bl) => {
    const m = bl.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (!m) return;
    const d = m[3] + '-' + m[2] + '-' + m[1];
    const re = /<tr>\s*<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>/g;
    let x;
    const tab = bl.split('</table>')[0];
    while ((x = re.exec(tab))) {
      const txt = x[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (!/^porto/i.test(txt) || !/dispon/i.test(txt)) continue;   // só o disponível (entrega imediata)
      const nome = Object.keys(PORTOS).filter((k) => semAcento(txt).indexOf(semAcento(k)) >= 0)[0];
      const p = num(x[2]);
      if (!nome || !p) continue;
      (out[nome] = out[nome] || []);
      if (!out[nome].some((y) => y.d === d)) out[nome].push({ d, p });
    }
  });
  Object.keys(out).forEach((k) => out[k].sort((a, b) => (a.d < b.d ? -1 : 1)));
  return out;
}

async function yahoo(simbolo, div, ttl) {
  const j = await buscar('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(simbolo) + '?range=1mo&interval=1d', ttl || 1200);
  const r = j.chart && j.chart.result && j.chart.result[0];
  if (!r) throw new Error('sem dados ' + simbolo);
  const ts = r.timestamp || [], cl = (r.indicators && r.indicators.quote && r.indicators.quote[0] && r.indicators.quote[0].close) || [];
  const serie = [];
  const off = (r.meta && r.meta.gmtoffset) || 0;
  ts.forEach((t, i) => { if (cl[i] != null) serie.push({ d: new Date((t + off) * 1000).toISOString().slice(0, 10), p: cl[i] / div }); });
  const atual = (r.meta && r.meta.regularMarketPrice) ? r.meta.regularMarketPrice / div : (serie.length ? serie[serie.length - 1].p : null);
  if (atual == null) throw new Error('sem preço ' + simbolo);
  const hoje = new Date(((r.meta.regularMarketTime || Date.now() / 1000) + off) * 1000).toISOString().slice(0, 10);
  if (serie.length && serie[serie.length - 1].d === hoje) serie[serie.length - 1].p = atual; else serie.push({ d: hoje, p: atual });
  const ant = serie.length > 1 ? serie[serie.length - 2].p : null;
  return { preco: r2(atual * 10000) / 10000, var: ant ? r2((atual - ant) / ant * 100) : null, serie: serie.slice(-15).map((x) => r2(x.p * 100) / 100), em: hoje,
    dias: serie.slice(-25).map((x) => [x.d, Math.round(x.p * 10000) / 10000]) };
}
async function dolar() {
  try { return await yahoo('BRL=X', 1); } catch (e) {
    const j = await buscar('https://economia.awesomeapi.com.br/json/daily/USD-BRL/15', 1200);
    const l = (Array.isArray(j) ? j : []).slice().reverse();
    if (!l.length) throw e;
    const u = l[l.length - 1];
    return { preco: Number(u.bid), var: Number(u.pctChange), serie: l.map((x) => Number(x.bid)), em: new Date(Number(u.timestamp) * 1000).toISOString().slice(0, 10),
      dias: l.map((x) => [new Date((Number(x.timestamp) - 3 * 3600) * 1000).toISOString().slice(0, 10), Number(x.bid)]) };
  }
}

// prêmio no porto (US$/bu) em cada fechamento: porto ÷ (dólar × 2,2046) − Chicago do mesmo dia (ou o último antes)
function premioPorto(m, nome) {
  const ps = m.portos && m.portos.soja && m.portos.soja[nome];
  const cb = m.cbot_soja && m.cbot_soja.dias, fx = m.dolar && m.dolar.dias;
  if (!ps || !ps.length || !cb || !fx) return null;
  const ate = (l, d) => { let v = null; l.forEach((x) => { if (x[0] <= d) v = x[1]; }); return v; };
  const l = ps.map((x) => { const c = ate(cb, x.d), f = ate(fx, x.d); return c && f ? { d: x.d, v: Math.round((x.p / (f * 2.20462) - c) * 100) / 100, porto: x.p } : null; }).filter(Boolean);
  if (!l.length) return null;
  const u = l[l.length - 1], a = l.length > 1 ? l[l.length - 2] : null;
  return { porto: nome, valor: u.v, em: u.d, preco_porto: u.porto, dif: a ? Math.round((u.v - a.v) * 100) / 100 : null, serie: l.slice(-15).map((x) => x.v) };
}

let MEM = null;   // cache do isolate: { em, dados }
export async function mercadoGeral(env) {
  if (MEM && Date.now() - MEM.em < 20 * 60 * 1000) return MEM.dados;
  const pega = (p) => p.then((v) => v, () => null);
  const cal = await calibracao(env);
  const [usd, zs, zc, hs, hm, zf] = await Promise.all([pega(dolar()), pega(yahoo('ZS=F', 100)), pega(yahoo('ZC=F', 100)),
    pega(buscar(NA.soja, 1800, true)), pega(buscar(NA.milho, 1800, true)), cal.futuro ? pega(yahoo(cal.futuro.contrato, 100)) : null]);
  let dados = { dolar: usd, cbot_soja: zs, cbot_milho: zc, cbot_fut: zf ? Object.assign({ contrato: cal.futuro.contrato }, zf) : null,
    pracas: { soja: hs ? lerPracas(hs) : null, milho: hm ? lerPracas(hm) : null },
    portos: { soja: hs ? lerPortos(hs) : null, milho: hm ? lerPortos(hm) : null }, em: new Date().toISOString() };
  // o que não veio agora sai do último guardado
  let guardado = null;
  try { const r = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'mercado_ultimo'").first(); guardado = r ? JSON.parse(r.valor) : null; } catch (e) { guardado = null; }
  if (guardado) {
    ['dolar', 'cbot_soja', 'cbot_milho', 'cbot_fut'].forEach((k) => { if (!dados[k] && guardado[k]) dados[k] = Object.assign({}, guardado[k], { antigo: true }); });
    ['soja', 'milho'].forEach((k) => { if ((!dados.pracas[k] || !Object.keys(dados.pracas[k]).length) && guardado.pracas && guardado.pracas[k]) dados.pracas[k] = guardado.pracas[k]; });
    ['soja', 'milho'].forEach((k) => { if ((!dados.portos[k] || !Object.keys(dados.portos[k]).length) && guardado.portos && guardado.portos[k]) dados.portos[k] = guardado.portos[k]; });
  }
  dados.premio = premioPorto(dados, 'Paranaguá') || (guardado && guardado.premio) || null;
  const completo = dados.dolar && !dados.dolar.antigo && dados.pracas.soja && Object.keys(dados.pracas.soja).length;
  if (completo) {
    try {
      await env.DB.prepare("INSERT INTO config (chave, valor) VALUES ('mercado_ultimo', ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor").bind(JSON.stringify(dados)).run();
    } catch (e) { /* tabela config ausente: segue sem guardar */ }
  }
  MEM = { em: completo ? Date.now() : Date.now() - 15 * 60 * 1000, dados };   // incompleto: tenta de novo em 5 min
  return dados;
}

/* ---------------- calibração com cotações reais da região ----------------
   O consultor informa o preço disponível de um município (e o futuro). Guarda a diferença daquele dia
   para o porto (R$/sc) e, no futuro, a base sobre o contrato de Chicago e o prêmio do dólar a termo.
   Daí em diante o preço da região acompanha o porto/Chicago/dólar mantendo essa diferença. */
const REF_0511 = { porto: 'Paranaguá', porto_preco: 159, cbot: 12.045, dolar: 5.4667 };   // mercado em 05/11/2026 (cotações passadas pelo consultor)
const CALIB_PADRAO = {
  pontos: [
    { municipio: 'Pontes e Lacerda', uf: 'MT', lat: -15.226, lon: -59.335, disp: 125, data: '2026-11-05', ref: REF_0511 },
    { municipio: 'Comodoro', uf: 'MT', lat: -13.66, lon: -59.79, disp: 126, data: '2026-11-05', ref: REF_0511 }
  ],
  futuro: { venc: '2027-04-30', contrato: 'ZSK27.CBT', usd_sc: 20.6, brl_sc: 117, data: '2026-11-05', ref: { cbot: 12.215, dolar: 5.4667 } }
};
let MEM_CAL = null;
export async function calibracao(env) {
  if (MEM_CAL && Date.now() - MEM_CAL.em < 5 * 60 * 1000) return MEM_CAL.v;
  let v = null;
  try { const r = await env.DB.prepare("SELECT valor FROM config WHERE chave = 'calib:soja'").first(); v = r ? JSON.parse(r.valor) : null; } catch (e) { v = null; }
  v = v || CALIB_PADRAO;
  MEM_CAL = { em: Date.now(), v };
  return v;
}
// contrato de Chicago que vence logo depois da data de entrega (soja: jan, mar, mai, jul, ago, set, nov)
export function contratoSoja(venc) {
  const ms = [[1, 'F'], [3, 'H'], [5, 'K'], [7, 'N'], [8, 'Q'], [9, 'U'], [11, 'X']];
  let a = Number(venc.slice(0, 4)), mes = Number(venc.slice(5, 7)) + 1;
  if (mes > 12) { mes = 1; a++; }
  let c = ms.filter((x) => x[0] >= mes)[0];
  if (!c) { c = ms[0]; a++; }
  return 'ZS' + c[1] + String(a).slice(2) + '.CBT';
}
// salva (painel do consultor): guarda junto o mercado do dia como referência
export async function salvarCalibracao(env, b) {
  const atual = JSON.parse(JSON.stringify(await calibracao(env)));
  const m = await mercadoGeral(env);
  const par = m.portos && m.portos.soja && m.portos.soja['Paranaguá'];
  const ref = { porto: 'Paranaguá', porto_preco: par ? par[par.length - 1].p : null, cbot: m.cbot_soja && m.cbot_soja.preco, dolar: m.dolar && m.dolar.preco };
  const hoje = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
  const nb = (x) => Math.round(Number(String(x == null ? '' : x).replace(',', '.')) * 100) / 100;
  if (b.apagar) atual.pontos = atual.pontos.filter((p) => p.municipio.toLowerCase() !== String(b.apagar).toLowerCase());
  if (b.municipio) {
    const disp = nb(b.disp);
    if (!(disp > 30 && disp < 400)) throw new Error('preço disponível inválido (R$/sc)');
    if (!ref.porto_preco) throw new Error('sem o preço do porto hoje; tente mais tarde');
    const g = await geocodificar(String(b.municipio).trim(), b.uf || 'MT');
    if (!g) throw new Error('município não encontrado');
    atual.pontos = atual.pontos.filter((p) => p.municipio.toLowerCase() !== String(b.municipio).trim().toLowerCase());
    atual.pontos.push({ municipio: String(b.municipio).trim(), uf: (b.uf || 'MT').toUpperCase(), lat: g.lat, lon: g.lon, disp, data: hoje, ref });
  }
  if (b.bolivia) {   // Bolívia (San Ignacio): soja disponível em US$ por tonelada
    const usdT = nb(b.bolivia.usd_t), dia = /^\d{4}-\d{2}-\d{2}$/.test(String(b.bolivia.data || '')) && b.bolivia.data <= hoje ? b.bolivia.data : hoje;
    if (!(usdT > 150 && usdT < 1000)) throw new Error('preço da Bolívia inválido (US$ por tonelada)');
    const cb = m.cbot_soja;
    if (!cb || !cb.preco) throw new Error('sem a cotação de Chicago agora; tente mais tarde');
    let ref = cb.preco;   // Chicago do dia informado (fechamento daquele dia ou o último antes dele)
    if (dia < hoje && cb.dias) { const ant = cb.dias.filter((x) => x[0] <= dia).pop(); if (ant) ref = ant[1]; }
    atual.bolivia = { regiao: 'San Ignacio', usd_t: usdT, data: dia, ref: { cbot: ref } };
  }
  if (b.apagar_bolivia) delete atual.bolivia;
  if (b.futuro) {
    const f = b.futuro, usd = nb(f.usd_sc), brl = nb(f.brl_sc), venc = String(f.venc || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(venc) || !(usd > 3 && usd < 80)) throw new Error('futuro: informe a data de entrega e o preço em US$/sc');
    if (brl > 0 && !(ref.dolar > 0)) throw new Error('sem a cotação do dólar agora; tente mais tarde');
    const contrato = contratoSoja(venc);
    const q = await yahoo(contrato, 100).catch(() => null);
    if (!q) throw new Error('não achei o contrato ' + contrato + ' de Chicago');
    atual.futuro = { venc, contrato, usd_sc: usd, brl_sc: brl > 0 ? brl : null, data: hoje, ref: { cbot: q.preco, dolar: ref.dolar } };
  }
  if (b.futuro_reg) {   // futuro de outra região (ex.: ADM em Campo Novo do Parecis): guarda a diferença em R$ para o futuro principal
    const f = b.futuro_reg, brl = nb(f.brl_sc), mun = String(f.municipio || '').trim();
    if (!mun || !(brl > 30 && brl < 400)) throw new Error('futuro da região: informe o município e o preço em R$/sc');
    const g = typeof f.lat === 'number' && typeof f.lon === 'number' ? { lat: f.lat, lon: f.lon } : await geocodificar(mun, f.uf || 'MT');
    if (!g) throw new Error('município não encontrado');
    const fa = await futuroAgora(env);
    if (!fa || fa.moeda !== 'R$' || !(fa.preco > 0)) throw new Error('sem o futuro principal em R$ agora; tente mais tarde');
    atual.futuros_reg = (atual.futuros_reg || []).filter((x) => x.municipio.toLowerCase() !== mun.toLowerCase());
    atual.futuros_reg.push({ municipio: mun, uf: (f.uf || 'MT').toUpperCase(), lat: g.lat, lon: g.lon, comprador: String(f.comprador || '').slice(0, 40),
      venc: atual.futuro ? atual.futuro.venc : String(f.venc || ''), brl_ref: brl, principal_ref: r2(fa.preco), dif: r2(brl - fa.preco), data: hoje });
  }
  if (b.apagar_futuro_reg) atual.futuros_reg = (atual.futuros_reg || []).filter((x) => x.municipio.toLowerCase() !== String(b.apagar_futuro_reg).toLowerCase());
  await env.DB.prepare("INSERT INTO config (chave, valor) VALUES ('calib:soja', ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor").bind(JSON.stringify(atual)).run();
  MEM_CAL = null; MEM = null;
  return atual;
}
/* Regiões de preço da soja disponível (pedido de 24/12/2026: cada usuário recebe o preço da região que atende).
   1) Calibradas: cotação real informada (Pontes e Lacerda, Comodoro…), valem até 400 km e acompanham o porto.
   2) Praças: o preço do dia publicado pelo sindicato/cooperativa de cada praça da tabela do Notícias Agrícolas
      (Campo Novo do Parecis, Tangará da Serra, Sorriso…; o IMEA não tem preço por município). Valem até 150 km
      da praça e só enquanto ela tem preço recente (até 7 dias antes do fechamento mais novo da tabela).
   Cada fazenda fica com a região mais perto dela entre as que valem. Município calibrado à mão: vale a calibração. */
const RAIO_CAL = 400, RAIO_PRACA = 150;
const semUf = (n) => String(n || '').replace(/\/[A-Z]{2}$/, '');
function pracasRecentes(m) {
  const tab = m && m.pracas && m.pracas.soja;
  if (!tab) return [];
  const nomes = Object.keys(tab);
  if (!nomes.length) return [];
  const ult = nomes.map((n) => tab[n][tab[n].length - 1].d).sort().pop();
  const limite = new Date(new Date(ult + 'T12:00:00Z').getTime() - 7 * 864e5).toISOString().slice(0, 10);
  return nomes.filter((n) => PRACAS[n] && tab[n][tab[n].length - 1].d >= limite);
}
// regiões de preço: as calibradas + as praças com preço recente
export function pontosRegiao(m, cal) {
  const pts = ((cal && cal.pontos) || []).slice();
  pracasRecentes(m).forEach((n) => {
    if (pts.some((p) => p.municipio === semUf(n))) return;
    pts.push({ auto: true, praca: n, municipio: semUf(n), uf: n.slice(-2), lat: PRACAS[n][0], lon: PRACAS[n][1] });
  });
  return pts;
}
// região de um local: a mais perto entre as que valem (calibrada até 400 km, praça até 150 km); null se nenhuma
export function regiaoMaisPerto(pontos, local) {
  let pt = null, dmin = Infinity;
  (pontos || []).forEach((p) => {
    const d = km([local.lat, local.lon], [p.lat, p.lon]);
    if (d <= (p.auto ? RAIO_PRACA : RAIO_CAL) && d < dmin) { dmin = d; pt = p; }
  });
  return pt ? { pt, km: dmin } : null;
}

// preço calibrado para um local: região mais perto (ver acima) e futuro (até 400 km de alguma região)
export function calibrado(m, cal, local) {
  if (!cal || !local) return null;
  const rg = regiaoMaisPerto(pontosRegiao(m, cal), local);
  const pt = rg ? rg.pt : null, dmin = rg ? rg.km : Infinity;
  const out = {};
  if (pt && pt.auto) {   // região da praça: o preço do dia publicado pelo sindicato/cooperativa
    const s = m.pracas.soja[pt.praca], u = s[s.length - 1], a = s.length > 1 ? s[s.length - 2] : null;
    const ps = m.portos && m.portos.soja && m.portos.soja['Paranaguá'], porto = ps ? ps[ps.length - 1] : null;
    out.disp = { auto: true, praca: pt.praca, municipio: pt.municipio, uf: pt.uf, km: Math.round(dmin), preco_ref: u.p, data: u.d,
      porto: 'Paranaguá', porto_hoje: porto ? porto.p : null, porto_em: porto ? porto.d : null, porto_ref: porto ? porto.p : null,
      dif: porto ? r2(u.p - porto.p) : null, preco: u.p, ajuste_frete: 0,
      var: a ? r2((u.p - a.p) / a.p * 100) : null, serie: s.slice(-15).map((x) => x.p) };
  } else if (pt) {
    const ps = m.portos && m.portos.soja && m.portos.soja[pt.ref.porto];
    const porto = ps ? ps[ps.length - 1] : null;
    if (porto) {
      let dif = pt.disp - pt.ref.porto_preco;   // diferença da região para o porto (frete, custos, margem, logística)
      // passou de 150 km do município calibrado: soma a diferença de frete até o porto (mais perto do porto = paga mais)
      let ajuste = 0;
      if (dmin > 150) {
        const fp = freteEstimado({ lat: pt.lat, lon: pt.lon }, pt.ref.porto), ff = freteEstimado(local, pt.ref.porto);
        ajuste = r2((fp.rt - ff.rt) / SC_T * 0.5); dif += ajuste;   // metade: na região o frete muda menos que a tarifa média por km
      }
      const ant = ps.length > 1 ? ps[ps.length - 2].p + dif : null, hoje = porto.p + dif;
      out.disp = { municipio: pt.municipio, uf: pt.uf, km: Math.round(dmin), preco_ref: pt.disp, data: pt.data, porto: pt.ref.porto,
        porto_ref: pt.ref.porto_preco, porto_hoje: porto.p, porto_em: porto.d, dif: r2(dif), preco: r2(hoje), ajuste_frete: ajuste,
        var: ant ? r2((hoje - ant) / ant * 100) : null, serie: ps.slice(-15).map((x) => r2(x.p + dif)) };
    }
  }
  const f = cal.futuro;
  // futuro: só perto de uma região calibrada (a base e o dólar a termo são da cotação informada).
  // Região com futuro próprio (ex.: ADM em Campo Novo do Parecis) mais perto que as calibradas: soma a diferença dela.
  const fr = futuroRegiao(cal, local);
  if (f && m.cbot_fut && fr) {
    const base = f.usd_sc / BU_SC - f.ref.cbot;   // base da região sobre o contrato de Chicago (US$/bu)
    const usd = (m.cbot_fut.preco + base) * BU_SC;
    const prem = f.brl_sc ? f.brl_sc / (f.usd_sc * f.ref.dolar) - 1 : 0;   // dólar a termo implícito no preço em reais
    const se = (m.cbot_fut.serie || []).map((c) => r2((c + base) * BU_SC));
    out.futuro = { venc: f.venc, contrato: f.contrato, data: f.data, usd_ref: f.usd_sc, brl_ref: f.brl_sc, base: r2(base), serie: se,
      var: se.length > 1 ? r2((se[se.length - 1] - se[se.length - 2]) / se[se.length - 2] * 100) : null,
      cbot_ref: f.ref.cbot, cbot_hoje: m.cbot_fut.preco, usd: r2(usd), brl: f.brl_sc && m.dolar ? r2(usd * m.dolar.preco * (1 + prem)) : null, prem: r2(prem * 100) };
    if (fr.reg && out.futuro.brl) {   // futuro da região: o principal + a diferença informada (acompanha Chicago e o dólar igual)
      const fat = out.futuro.brl / out.futuro.usd, d = fr.reg.dif;
      out.futuro.regiao = { municipio: fr.reg.municipio, comprador: fr.reg.comprador, km: Math.round(fr.km), brl_ref: fr.reg.brl_ref, data: fr.reg.data, dif: d };
      out.futuro.brl = r2(out.futuro.brl + d); out.futuro.usd = r2(out.futuro.brl / fat); out.futuro.brl_ref = fr.reg.brl_ref; out.futuro.usd_ref = r2(fr.reg.brl_ref / fat); out.futuro.data = fr.reg.data;
      out.futuro.serie = se.map((x) => r2(x + d / fat));
    }
  }
  return out.disp || out.futuro ? out : null;
}

// de qual futuro um local fica: o principal (perto de uma região calibrada) ou o de uma região com futuro próprio,
// o que estiver mais perto, até 400 km. { reg: null | futuro da região, km } ou null (longe de todos: sem futuro)
export function futuroRegiao(cal, local) {
  let best = null;
  (cal.pontos || []).forEach((p) => { const d = km([local.lat, local.lon], [p.lat, p.lon]); if (d <= RAIO_CAL && (!best || d < best.km)) best = { reg: null, km: d }; });
  (cal.futuros_reg || []).forEach((p) => { const d = km([local.lat, local.lon], [p.lat, p.lon]); if (d <= RAIO_CAL && (!best || d < best.km)) best = { reg: p, km: d }; });
  return best;
}

// futuro calibrado AGORA (para o alerta em tempo real): contrato de Chicago e dólar com no máximo 4 minutos
// de cache, no mesmo cálculo do card de mercado (base da região sobre Chicago e prêmio do dólar a termo)
export async function futuroAgora(env) {
  const cal = await calibracao(env), f = cal && cal.futuro;
  if (!f) return null;
  const [zf, usd] = await Promise.all([yahoo(f.contrato, 100, 240), yahoo('BRL=X', 1, 240).catch(() => null)]);
  const base = f.usd_sc / BU_SC - f.ref.cbot;
  const prem = f.brl_sc ? f.brl_sc / (f.usd_sc * f.ref.dolar) - 1 : 0;
  const fator = f.brl_sc && usd ? usd.preco * (1 + prem) : null;           // R$ por US$ (dólar a termo de agora)
  const conv = (c) => r2((c + base) * BU_SC * (fator || 1));
  return { venc: f.venc, contrato: f.contrato, moeda: fator ? 'R$' : 'US$', preco: conv(zf.preco), cbot: zf.preco, em: zf.em,
    dolar: usd ? usd.preco : null, dolar_var: usd ? usd.var : null, dias: (zf.dias || []).map((x) => ({ d: x[0], p: conv(x[1]) })) };
}

export function km(a, b) {
  const R = 6371, rad = Math.PI / 180, dLa = (b[0] - a[0]) * rad, dLo = (b[1] - a[1]) * rad;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// praça com preço recente mais perto da fazenda (a do próprio município fica a 0–20 km)
async function pracaPerto(tab, local) {
  if (!tab || !local) return null;
  const nomes = Object.keys(tab);
  if (!nomes.length) return null;
  const ult = nomes.map((n) => tab[n][tab[n].length - 1].d).sort().pop();
  const limite = new Date(new Date(ult + 'T12:00:00Z').getTime() - 7 * 864e5).toISOString().slice(0, 10);
  let best = null, novos = 0;
  for (const n of nomes) {
    const s = tab[n];
    if (s[s.length - 1].d < limite) continue;
    let c = PRACAS[n];
    if (!c && novos < 4) {   // praça nova na tabela: procura a cidade (fica no cache)
      novos++;
      const [cid, uf] = n.split('/');
      const g = await geocodificar(cid, uf).catch(() => null);
      if (g) c = PRACAS[n] = [g.lat, g.lon];
    }
    if (!c) continue;
    const dist = km([local.lat, local.lon], c);
    if (!best || dist < best.km) best = { praca: n, km: Math.round(dist), serie: s };
  }
  if (!best) return null;
  const s = best.serie, u = s[s.length - 1], a = s.length > 1 ? s[s.length - 2] : null;
  return { praca: best.praca, km: best.km, preco: u.p, em: u.d, var: a ? r2((u.p - a.p) / a.p * 100) : null, serie: s.map((x) => x.p) };
}

/* Formação do preço da soja na fazenda (paridade de exportação):
   porto (R$/sc) = (Chicago + prêmio) × 2,2046 bu/sc × dólar  → o prêmio sai do preço do porto do dia
   fazenda (R$/sc) = porto − frete (R$/t ÷ 16,667 sc/t)
   base local (US$/bu) = preço da praça ÷ (dólar × 2,2046) − Chicago */
const BU_SC = 2.20462, SC_T = 1000 / 60;
export function freteEstimado(local, porto) {
  const kmRod = Math.round(km([local.lat, local.lon], PORTOS[porto]) * 1.3);   // estrada ≈ 30% mais que a linha reta
  return { km: kmRod, rt: Math.round(kmRod * 0.16) };                       // ~R$ 0,16 por tonelada·km (granel, longa distância)
}
function formacao(m, local, praca, frete, cal) {
  const cbot = m.cbot_soja, usd = m.dolar, portos = (m.portos && m.portos.soja) || {};
  if (!cbot || !usd || !local) return null;
  const nomes = Object.keys(portos);
  if (!nomes.length) return null;
  let porto = frete && frete.porto && portos[frete.porto] ? frete.porto : null;
  if (!porto) porto = nomes.sort((a, b) => km([local.lat, local.lon], PORTOS[a]) - km([local.lat, local.lon], PORTOS[b]))[0];
  const s = portos[porto], u = s[s.length - 1];
  const conv = usd.preco * BU_SC, premio = u.p / conv - cbot.preco;
  const est = freteEstimado(local, porto);
  const rt = frete && frete.rt > 0 ? frete.rt : est.rt, freteSc = rt / SC_T, naFaz = u.p - freteSc;
  // custos e margem da região (porto, impostos como o Fethab, armazém, trade): paridade na praça − preço que a praça paga.
  // O frete da praça usa a mesma tarifa por km do frete da fazenda (se o real foi informado, a praça segue a mesma proporção).
  let custos = null;
  const cp = praca && PRACAS[praca.praca];
  if (cp) {
    const fp = freteEstimado({ lat: cp[0], lon: cp[1] }, porto), escala = est.rt ? rt / est.rt : 1;
    const parPraca = u.p - fp.rt * escala / SC_T;
    custos = { sc: r2(Math.max(0, parPraca - praca.preco)), paridade_praca: r2(parPraca), frete_praca_rt: Math.round(fp.rt * escala) };
  }
  let venda = custos ? naFaz - custos.sc : null;
  const calib = calibrado(m, cal, local);
  if (calib && calib.disp) venda = calib.disp.preco;   // cotação real da região manda
  return {
    calib,
    cbot: cbot.preco, dolar: usd.preco, porto: { nome: porto, preco: u.p, em: u.d }, premio: r2(premio),
    frete: { rt, estimado: !(frete && frete.rt > 0), km: est.km, rt_estimado: est.rt, sc: r2(freteSc), em: frete && frete.em, por: frete && frete.por },
    fazenda: r2(naFaz), custos, venda: venda != null ? r2(venda) : null,
    praca: praca ? { nome: praca.praca, preco: praca.preco, km: praca.km, base: r2(praca.preco / conv - cbot.preco), dif: r2(praca.preco - (venda != null ? venda : naFaz)) } : null,
    portos: nomes
  };
}

// Bolívia: preço informado (US$/t) acompanha Chicago mantendo a base da região
const BU_T = 36.7437;   // bushels de soja por tonelada
export function precoBolivia(m, cal) {
  const b = cal && cal.bolivia, cb = m && m.cbot_soja;
  if (!cb || !cb.preco) return null;
  if (!b) {   // sem cotação informada: soja disponível na Bolívia = Chicago em tonelada
    const t = r2(cb.preco * BU_T);
    return { auto: true, regiao: 'Bolívia', preco: t, sc: r2(t / SC_T), em: cb.em, var: cb.var, serie: (cb.serie || []).map((c) => r2(c * BU_T)), cbot_hoje: cb.preco, cbot_t: t };
  }
  const base = b.usd_t / BU_T - b.ref.cbot, conv = (c) => r2((c + base) * BU_T);
  const serie = (cb.serie || []).map(conv), hoje = conv(cb.preco);
  return { regiao: b.regiao || 'San Ignacio', preco: hoje, sc: r2(hoje / SC_T), em: cb.em, var: cb.var, serie,
    ref_preco: b.usd_t, ref_data: b.data, ref_cbot: b.ref.cbot, ref_cbot_t: r2(b.ref.cbot * BU_T), cbot_hoje: cb.preco, cbot_t: r2(cb.preco * BU_T), base_t: r2(base * BU_T) };
}

export async function mercadoDaFazenda(env, local, frete) {
  const m = await mercadoGeral(env);
  if (naBolivia(local)) {   // fazenda na Bolívia: soja em US$/t (San Ignacio); sem praça, porto e real do Brasil
    const bob = await yahoo('BOB=X', 1).catch(() => null);   // dólar → boliviano
    const bo = precoBolivia(m, await calibracao(env));
    return { pais: 'BO', cbot_soja: m.cbot_soja, cbot_milho: m.cbot_milho, bolivia: bo,
      dolar_bob: bob ? { preco: r2(bob.preco), var: bob.var, serie: bob.serie, em: bob.em } : null,
      fonte: (bo && !bo.auto ? 'Soja disponível: cotação de San Ignacio (Bolívia) em dólar por tonelada' : 'Soja disponível: Chicago em dólar por tonelada') + ' · Dólar em bolivianos e Chicago: Yahoo Finance' };
  }
  const soja = await pracaPerto(m.pracas.soja, local);
  return {
    dolar: m.dolar, cbot_soja: m.cbot_soja, cbot_milho: m.cbot_milho, premio: m.premio,
    soja, milho: await pracaPerto(m.pracas.milho, local),
    formacao: formacao(m, local, soja, frete, await calibracao(env)),
    fonte: 'Dólar e Chicago: Yahoo Finance · Físico: Notícias Agrícolas (sindicatos e cooperativas)'
  };
}
