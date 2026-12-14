/* ============================================================
   chuvagraf.js — exporta a chuva por data (gráfico de barras) em Excel (.xlsx) e PDF
   Feito no próprio navegador, sem biblioteca: o .xlsx é um ZIP simples (sem compressão) e o PDF
   usa as fontes padrão (Helvetica). Usado no portal da fazenda (aba Clima).
   ChuvaGraf.xlsx({ abas: [{ nome, linhas: [[célula, ...], ...] }] }) → Uint8Array
   ChuvaGraf.pdf({ titulo, sub, nota, barras: [{ rot, v }], cab: [...], linhas: [[...]] }) → Uint8Array
   ChuvaGraf.entregar(bytes, nome, tipo, titulo, aviso): compartilha no celular ou baixa no computador
   O código entra em outras páginas por ${...}: aqui não pode ter crase nem "${".
   ============================================================ */
export const CHUVA_GRAF_JS = String.raw`
var ChuvaGraf = (function () {
  /* ---------- texto em bytes ---------- */
  function utf8(s) { return new TextEncoder().encode(String(s)); }
  function xml(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- ZIP sem compressão (o .xlsx é um ZIP de XMLs) ---------- */
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; }());
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(arqs) {   // arqs: [{ nome, dados: Uint8Array }]
    var partes = [], central = [], pos = 0;
    function u16(v) { return [v & 255, (v >>> 8) & 255]; }
    function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    arqs.forEach(function (a) {
      var nome = utf8(a.nome), d = a.dados, c = crc32(d);
      var loc = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(nome.length), u16(0));
      partes.push(new Uint8Array(loc), nome, d);
      central.push([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(nome.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(pos)), nome);
      pos += loc.length + nome.length + d.length;
    });
    var ini = pos, tam = 0;
    central.forEach(function (x, i) { if (i % 2 === 0) { partes.push(new Uint8Array(x)); tam += x.length; } else { partes.push(x); tam += x.length; } });
    partes.push(new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(arqs.length), u16(arqs.length), u32(tam), u32(ini), u16(0))));
    var total = partes.reduce(function (s, p) { return s + p.length; }, 0), out = new Uint8Array(total), o = 0;
    partes.forEach(function (p) { out.set(p, o); o += p.length; });
    return out;
  }

  /* ---------- planilha Excel (.xlsx) ---------- */
  function col(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function folha(linhas, larg) {
    var h = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
    if (larg && larg.length) h += '<cols>' + larg.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>';
    h += '<sheetData>';
    linhas.forEach(function (l, r) {
      h += '<row r="' + (r + 1) + '">';
      (l || []).forEach(function (v, c) {
        if (v === '' || v == null) return;
        var ref = col(c) + (r + 1);
        var neg = typeof v === 'object' && v.b;   // { v, b: true } = negrito
        var val = neg ? v.v : v, s = neg ? ' s="1"' : '';
        if (typeof val === 'number' && isFinite(val)) h += '<c r="' + ref + '"' + (neg ? ' s="2"' : '') + '><v>' + Math.round(val * 100) / 100 + '</v></c>';
        else h += '<c r="' + ref + '" t="inlineStr"' + s + '><is><t xml:space="preserve">' + xml(val) + '</t></is></c>';
      });
      h += '</row>';
    });
    return h + '</sheetData></worksheet>';
  }
  function xlsx(o) {
    var abas = o.abas || [];
    var nomeAba = function (s, i) { return String(s || ('Planilha ' + (i + 1))).replace(/[\[\]\*\?\/\\:]/g, ' ').slice(0, 31); };
    var arqs = [
      { nome: '[Content_Types].xml', dados: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        abas.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>') },
      { nome: '_rels/.rels', dados: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>') },
      { nome: 'xl/workbook.xml', dados: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        abas.map(function (a, i) { return '<sheet name="' + xml(nomeAba(a.nome, i)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>') },
      { nome: 'xl/_rels/workbook.xml.rels', dados: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        abas.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
        '<Relationship Id="rId' + (abas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>') },
      { nome: 'xl/styles.xml', dados: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>') }
    ];
    abas.forEach(function (a, i) { arqs.push({ nome: 'xl/worksheets/sheet' + (i + 1) + '.xml', dados: utf8(folha(a.linhas || [], a.larguras)) }); });
    return zip(arqs);
  }

  /* ---------- PDF (A4, Helvetica) ---------- */
  function ch(s) {   // texto para a fonte padrão (WinAnsi), com parênteses escapados
    var out = '';
    String(s == null ? '' : s).replace(/\s+/g, ' ').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").split('').forEach(function (c) {
      var k = c.charCodeAt(0); if (k >= 32 && k < 256) out += c;
    });
    return out.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  }
  // largura aproximada do texto em Helvetica (para alinhar à direita)
  function larg(s, tam) { var w = 0; String(s).split('').forEach(function (c) { w += /[ il.,:;'|!]/.test(c) ? 0.28 : /[mwMW]/.test(c) ? 0.83 : /[A-Z0-9]/.test(c) ? 0.64 : 0.53; }); return w * tam; }
  function montarPdf(pgs, W, H) {
    var objs = [], n = pgs.length;
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = '<< /Type /Pages /Kids [' + pgs.map(function (_, i) { return (5 + i * 2) + ' 0 R'; }).join(' ') + '] /Count ' + n + ' >>';
    objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    pgs.forEach(function (ops, i) {
      var cont = ops.join('\n');
      objs[5 + i * 2] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (6 + i * 2) + ' 0 R >>';
      objs[6 + i * 2] = '<< /Length ' + cont.length + ' >>\nstream\n' + cont + '\nendstream';
    });
    var pdf = '%PDF-1.4\n', offs = [];
    for (var k = 1; k < objs.length; k++) { offs[k] = pdf.length; pdf += k + ' 0 obj\n' + objs[k] + '\nendobj\n'; }
    var xr = pdf.length;
    pdf += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
    for (var j = 1; j < objs.length; j++) pdf += ('0000000000' + offs[j]).slice(-10) + ' 00000 n \n';
    pdf += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF';
    var b = new Uint8Array(pdf.length);
    for (var i2 = 0; i2 < pdf.length; i2++) b[i2] = pdf.charCodeAt(i2) & 255;
    return b;
  }
  function num(v, d) { return Number(v || 0).toFixed(d == null ? 1 : d).replace('.', ','); }
  function pdf(o) {
    var W = 595, H = 842, M = 40, pgs = [[]], y = H - M, pg = pgs[0];
    function nova() { pg = []; pgs.push(pg); y = H - M; }
    function txt(x, yy, s, tam, neg, cor) { pg.push('BT /' + (neg ? 'F2' : 'F1') + ' ' + tam + ' Tf ' + (cor || '0.1 0.17 0.13') + ' rg ' + x.toFixed(1) + ' ' + yy.toFixed(1) + ' Td (' + ch(s) + ') Tj ET'); }
    function ret(x, yy, w, h, cor) { pg.push(cor + ' rg ' + x.toFixed(1) + ' ' + yy.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + ' re f'); }
    function linha(x1, yy, x2, cor) { pg.push((cor || '0.85 0.85 0.85') + ' RG 0.6 w ' + x1 + ' ' + yy.toFixed(1) + ' m ' + x2 + ' ' + yy.toFixed(1) + ' l S'); }
    // cabeçalho
    ret(0, H - 70, W, 70, '0.106 0.478 0.263');
    txt(M, H - 36, o.titulo || 'Chuva por data', 17, true, '1 1 1');
    txt(M, H - 55, o.sub || '', 10, false, '0.88 0.95 0.9');
    y = H - 96;
    if (o.nota) { txt(M, y, o.nota, 9, false, '0.37 0.43 0.4'); y -= 18; }
    // gráfico de colunas (barras em pé: uma por data), com linhas de referência em mm
    var bar = o.barras || [], max = 0;
    bar.forEach(function (b) { max = Math.max(max, Number(b.v) || 0); });
    if (bar.length) {
      txt(M, y, 'Gráfico', 12, true, '0.106 0.478 0.263'); y -= 8; linha(M, y, W - M, '0.106 0.478 0.263'); y -= 24;
      var GH = 190, x0 = M + 34, larguraG = W - M - x0, slot = larguraG / bar.length, bw = Math.min(28, slot * 0.68);
      var deitado = bar.length > 10, base = y - GH;
      // escala "redonda" (10, 20, 25, 50...) com 4 linhas
      var passo = 0, nl = 4;
      [1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500].forEach(function (p) { [4, 5].forEach(function (k) { if (p * k >= max && (!passo || p * k < passo * nl)) { passo = p; nl = k; } }); });
      if (!passo) { passo = Math.ceil(max / 4); nl = 4; }
      var topo = passo * nl;
      for (var g = 0; g <= nl; g++) {
        var yy = base + GH * g / nl;
        linha(x0, yy, W - M, g ? '0.9 0.9 0.9' : '0.6 0.6 0.6');
        var et = String(Math.round(passo * g * 10) / 10).replace('.', ',');
        txt(x0 - 6 - larg(et, 7.5), yy - 2.5, et, 7.5, false, '0.45 0.5 0.47');
      }
      txt(M, base + GH + 10, 'mm', 7.5, true, '0.45 0.5 0.47');
      bar.forEach(function (b, i) {
        var v = Number(b.v) || 0, h = topo ? Math.max(1.2, GH * v / topo) : 1.2, cx = x0 + slot * (i + 0.5);
        ret(cx - bw / 2, base, bw, h, '0.204 0.502 0.8');
        if (bar.length <= 40) { var vt = num(v, v % 1 ? 1 : 0); txt(cx - larg(vt, 7) / 2, base + h + 3, vt, 7, true, '0.06 0.18 0.4'); }
        if (!deitado) {
          txt(cx - larg(b.rot, 8) / 2, base - 11, b.rot, 8, false, '0.25 0.3 0.27');
          if (b.sub) txt(cx - larg(b.sub, 7) / 2, base - 21, b.sub, 7, false, '0.5 0.55 0.52');
        } else {
          var r = b.rot + (b.sub ? ' ' + b.sub : '');
          pg.push('BT /F1 7 Tf 0.25 0.3 0.27 rg 0 1 -1 0 ' + (cx + 2.5).toFixed(1) + ' ' + (base - 4 - larg(r, 7)).toFixed(1) + ' Tm (' + ch(r) + ') Tj ET');
        }
      });
      y = base - (deitado ? 66 : 48);
    }
    // tabela
    var cab = o.cab || [], L = o.linhas || [];
    if (cab.length) {
      if (y < M + 80) nova();
      txt(M, y, 'Tabela', 12, true, '0.106 0.478 0.263'); y -= 8; linha(M, y, W - M, '0.106 0.478 0.263'); y -= 16;
      var pos = o.colunas || cab.map(function (_, i) { return M + i * ((W - 2 * M) / cab.length); });
      var dir = o.direita || [];
      var cabec = function () { cab.forEach(function (c, i) { var x = dir[i] ? pos[i] - larg(c, 8.5) : pos[i]; txt(x, y, c, 8.5, true, '0.37 0.43 0.4'); }); y -= 5; linha(M, y, W - M); y -= 12; };
      cabec();
      L.forEach(function (l) {
        if (y < M + 30) { nova(); cabec(); }
        var neg = l.negrito;
        l.forEach(function (c, i) {
          var s = String(c == null ? '' : c), max2 = i === l.length - 1 ? 60 : 40;
          if (s.length > max2) s = s.slice(0, max2 - 1) + '…';
          var x = dir[i] ? pos[i] - larg(s, 8.5) : pos[i];
          txt(x, y, s, 8.5, !!neg);
        });
        y -= 4; linha(M, y, W - M, '0.93 0.93 0.93'); y -= 11;
      });
    }
    // rodapé em todas as páginas
    pgs.forEach(function (ops, i) {
      ops.push('0.85 0.85 0.85 RG 0.6 w ' + M + ' 30 m ' + (W - M) + ' 30 l S');
      ops.push('BT /F2 8 Tf 0.106 0.478 0.263 rg ' + M + ' 18 Td (' + ch('AMVS Relatório de Campo') + ') Tj ET');
      ops.push('BT /F1 8 Tf 0.5 0.5 0.5 rg ' + (M + 104) + ' 18 Td (' + ch('amvs.ia.br  ·  gerado em ' + new Date().toLocaleDateString('pt-BR')) + ') Tj ET');
      ops.push('BT /F1 8 Tf 0.5 0.5 0.5 rg ' + (W - M - 52) + ' 18 Td (' + ch('Página ' + (i + 1) + ' de ' + pgs.length) + ') Tj ET');
    });
    return montarPdf(pgs, W, H);
  }

  /* ---------- entregar: no celular abre o "compartilhar" (salvar, WhatsApp, e-mail); no computador baixa ---------- */
  function celular() { return /iP(hone|ad|od)|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function baixar(blob, nome) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function entregar(bytes, nome, tipo, titulo, aviso) {
    var blob = new Blob([bytes], { type: tipo }), arq = null, pode = false;
    try { arq = new File([blob], nome, { type: tipo }); pode = !!(navigator.canShare && navigator.canShare({ files: [arq] })); } catch (e) { pode = false; }
    if (pode && celular()) {
      navigator.share({ files: [arq], title: titulo }).catch(function (e) { if (!e || e.name !== 'AbortError') { baixar(blob, nome); if (aviso) aviso('Arquivo salvo em Downloads'); } });
      return;
    }
    baixar(blob, nome); if (aviso) aviso('Arquivo salvo em Downloads');
  }
  function nomeArq(s) { return String(s || 'chuva').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').toLowerCase(); }
  return { xlsx: xlsx, pdf: pdf, entregar: entregar, nomeArq: nomeArq };
}());
`;
