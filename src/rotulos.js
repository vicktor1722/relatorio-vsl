/* ============================================================
   rotulos.js — nomes dos talhões nos mapas do relatório (mapa geral e mapa por variedade)
   Cada nome fica dentro do seu talhão, com a letra do tamanho que cabe nele:
   talhão grande = letra maior, talhão pequeno = letra menor. Nome que encostaria em outro
   não é empurrado para longe (ficava fora do lugar): fica de fora do desenho (o toque no talhão mostra).
   ============================================================ */

// talhão dividido em parcelas (3 ou mais partes juntas, que cobrem pelo menos 30% da caixa em volta delas):
// o nome vai no meio do conjunto. Partes espalhadas (mesmo nome em lugares diferentes) seguem na maior parte.
export function grupoParcelas(g) {
  const polys = !g || g.type !== 'MultiPolygon' ? [] : (g.coordinates || []);
  if (polys.length < 3) return null;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, soma = 0;
  polys.forEach((rings) => {
    const r = rings && rings[0];
    if (!r || r.length < 3) return;
    let a = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
      if (r[i][0] < x0) x0 = r[i][0]; if (r[i][0] > x1) x1 = r[i][0]; if (r[i][1] < y0) y0 = r[i][1]; if (r[i][1] > y1) y1 = r[i][1];
    }
    soma += Math.abs(a / 2);
  });
  const caixa = (x1 - x0) * (y1 - y0);
  if (!(caixa > 0) || soma < caixa * 0.3) return null;
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, a: soma, anel: [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]] };
}

// maior parte do talhão (anel externo) e o centro dela pela área
export function parteMaior(g) {
  const gp = grupoParcelas(g);
  if (gp) return gp;
  const polys = !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? (g.coordinates || []) : [];
  let melhor = null;
  polys.forEach((rings) => {
    const r = rings && rings[0];
    if (!r || r.length < 3) return;
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const f = r[j][0] * r[i][1] - r[i][0] * r[j][1];
      a += f; cx += (r[j][0] + r[i][0]) * f; cy += (r[j][1] + r[i][1]) * f;
    }
    let x, y;
    if (Math.abs(a) < 1e-14) { x = 0; y = 0; r.forEach((p) => { x += p[0]; y += p[1]; }); x /= r.length; y /= r.length; }
    else { x = cx / (3 * a); y = cy / (3 * a); }
    const ar = Math.abs(a / 2);
    if (!melhor || ar > melhor.a) melhor = { x, y, a: ar, anel: r };
  });
  return melhor;
}

// medidas do talhão no desenho (px): centro, largura e altura da caixa e área
export function medidaPx(g, px, py) {
  const m = parteMaior(g);
  if (!m) return null;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, a = 0;
  const q = m.anel.map((p) => [px(p[0]), py(p[1])]);
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const p = q[i];
    if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
    a += q[j][0] * p[1] - p[0] * q[j][1];
  }
  return { x: px(m.x), y: py(m.y), bw: x1 - x0, bh: y1 - y0, a: Math.abs(a / 2) };
}

// talhão que é parcela de um bloco dividido (VITRINE-01, B4-12…): no desenho vai só o número, quando couber,
// e o nome do bloco uma vez no meio do conjunto. grp junta a caixa de cada bloco.
export function parcelaDe(f) { const p = f && f.properties; return p && p.parcela_de && p.parcela ? { de: String(p.parcela_de), n: String(p.parcela) } : null; }
export function juntarParcela(grp, de, md) {
  const G = grp[de] || (grp[de] = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  G.x0 = Math.min(G.x0, md.x - md.bw / 2); G.x1 = Math.max(G.x1, md.x + md.bw / 2); G.y0 = Math.min(G.y0, md.y - md.bh / 2); G.y1 = Math.max(G.y1, md.y + md.bh / 2);
}
export function rotulosGrupos(grp) {
  return Object.keys(grp).filter((de) => grp[de].x1 > grp[de].x0).map((de) => {
    const G = grp[de], bw = G.x1 - G.x0, bh = G.y1 - G.y0;
    return { x: (G.x0 + G.x1) / 2, y: (G.y0 + G.y1) / 2, bw, bh: Math.max(bh, 30), a: bw * bh * 10, l1: de, l2: '' };
  });
}

/* lista: [{ x, y, bw, bh, a, l1, l2 }] (l2 = segunda linha opcional, menor; soCabe = não entra com a letra mínima)
   op: { W, H, max1, min1, r2, min2, larg }
   devolve só os que cabem: [{ x, y, l1, l2, fs1, fs2, y1, y2 }] (y1/y2 = linha de base de cada linha) */
export function posicionarRotulos(lista, op) {
  const o = Object.assign({ max1: 24, min1: 12, r2: 0.82, min2: 10, larg: 0.6, W: 1000, H: 1000 }, op || {});
  const cands = [];
  lista.forEach((L) => {
    const n1 = String(L.l1 || '').length;
    if (!n1 || !(L.bw > 0)) return;
    // letra que cabe na largura (90%) e na altura do talhão
    let fs = Math.min(o.max1, (L.bw * 0.9) / (o.larg * n1), L.bh * 0.5);
    const cabe = fs >= o.min1;
    if (!cabe && L.soCabe) return;
    if (!cabe) fs = o.min1;   // talhão pequeno: letra mínima, só se não encostar em nenhum outro
    let fs2 = 0;
    if (L.l2 && cabe) {
      fs2 = Math.min(fs * o.r2, (L.bw * 0.9) / (o.larg * String(L.l2).length));
      if (fs2 < o.min2 || L.bh < (fs + fs2) * 1.2) fs2 = 0;   // segunda linha só se couber
    }
    const w = Math.max(o.larg * fs * n1, fs2 ? o.larg * fs2 * String(L.l2).length : 0) + 4;
    const h = fs * 1.15 + (fs2 ? fs2 * 1.15 : 0);
    cands.push({ L, fs, fs2, w, h, cabe });
  });
  // os que cabem primeiro (do maior talhão para o menor); depois os pequenos, onde sobrar espaço
  cands.sort((a, b) => (a.cabe === b.cabe ? b.L.a - a.L.a : a.cabe ? -1 : 1));
  const postos = [], out = [];
  const livre = (x, y, w, h) => {
    if (x - w / 2 < 2 || x + w / 2 > o.W - 2 || y - h / 2 < 2 || y + h / 2 > o.H - 2) return false;
    for (let i = 0; i < postos.length; i++) {
      const P = postos[i];
      if (Math.abs(P.x - x) * 2 < P.w + w + 4 && Math.abs(P.y - y) * 2 < P.h + h + 2) return false;
    }
    return true;
  };
  cands.forEach((c) => {
    const L = c.L, dy = Math.min(L.bh * 0.25, c.h), dx = Math.min(L.bw * 0.2, c.w * 0.4);
    const tentativas = [[0, 0], [0, -dy], [0, dy], [-dx, 0], [dx, 0]];
    for (let i = 0; i < tentativas.length; i++) {
      const x = L.x + tentativas[i][0], y = L.y + tentativas[i][1];
      if (!livre(x, y, c.w, c.h)) continue;
      postos.push({ x, y, w: c.w, h: c.h });
      const topo = y - c.h / 2;
      out.push({ x, y, l1: L.l1, l2: c.fs2 ? L.l2 : '', fs1: c.fs, fs2: c.fs2,
        y1: topo + c.fs * 0.92, y2: c.fs2 ? topo + c.fs * 1.15 + c.fs2 * 0.92 : 0 });
      break;
    }
  });
  return out;
}

const r1 = (v) => Math.round(v * 10) / 10;
// <text> de cada rótulo, com contorno branco proporcional à letra (lê em cima de qualquer cor)
export function textosRotulos(postos, op) {
  const o = Object.assign({ cor: '#0b0b0b', peso1: 700, peso2: 600, classe1: '', classe2: '', esc: (s) => s }, op || {});
  return postos.map((P) => {
    const st = (fs, peso) => 'font-size:' + r1(fs) + 'px;font-weight:' + peso + ';stroke-width:' + r1(Math.max(2, fs * 0.2)) + 'px';
    return '<text x="' + r1(P.x) + '" y="' + r1(P.y1) + '" text-anchor="middle"' + (o.classe1 ? ' class="' + o.classe1 + '"' : '') +
      ' fill="' + o.cor + '" stroke="#fff" paint-order="stroke" stroke-linejoin="round" font-family="sans-serif" style="' + st(P.fs1, o.peso1) + '">' + o.esc(P.l1) + '</text>' +
      (P.l2 ? '<text x="' + r1(P.x) + '" y="' + r1(P.y2) + '" text-anchor="middle"' + (o.classe2 ? ' class="' + o.classe2 + '"' : '') +
        ' fill="' + o.cor + '" stroke="#fff" paint-order="stroke" stroke-linejoin="round" font-family="sans-serif" style="' + st(P.fs2, o.peso2) + '">' + o.esc(P.l2) + '</text>' : '');
  }).join('');
}
