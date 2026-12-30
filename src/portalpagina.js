/* ============================================================
   portalpagina.js — a página amvs.ia.br/portal (login da fazenda e do operador)
   Uma página só: entra com login/senha e mostra a visão do papel do acesso.
   (O JavaScript abaixo fica dentro de um template literal: nada de crases nem dólar+chave.)
   ============================================================ */

import { AGRO_REL_CSS, AGRO_REL_JS } from './agrorel.js';
import { DPG_CSS, DPG_JS } from './graficodp.js';
import { EXPORTA_CHUVA_JS } from './exportachuva.js';
import { CHUVA_GRAF_JS } from './chuvagraf.js';

export function paginaPortal() {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#1B7A43">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="AMVS Fazenda">
<link rel="apple-touch-icon" href="/api/icone/app.png">
<link rel="manifest" href="/portal.webmanifest">
<title>Acesso da fazenda · AMVS</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<style>
:root{--verde:#1B7A43;--verde-escuro:#146034;--verde-claro:#E3F2E8;--linha:#E1E7E3;--fraco:#6B7B72;--texto:#1C2B23;--fundo:#F3F5F4;--erro:#C62828;--laranja:#E08A00}
*{box-sizing:border-box}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--fundo);color:var(--texto);-webkit-text-size-adjust:100%;overflow-wrap:break-word}
.obs,.ap-sub,.tl .n,.caixa,.nota,.grupo-leg,.px{overflow-wrap:anywhere;min-width:0}
button{font:inherit;cursor:pointer}
.oculto{display:none!important}
.login{min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:20px}
.login .card{background:#fff;border-radius:18px;padding:26px 22px;width:100%;max-width:380px;box-shadow:0 6px 24px rgba(0,0,0,.08)}
.login h1{margin:0 0 4px;font-size:22px;color:var(--verde-escuro)}.login p{margin:0 0 18px;color:var(--fraco);font-size:14px}
.campo{margin-bottom:12px}.campo label{display:block;font-size:12.5px;color:var(--fraco);margin-bottom:4px}
.campo input,.campo select{width:100%;font-size:16px;padding:11px 12px;border:1px solid #CFD8D3;border-radius:10px;background:#fff;color:var(--texto)}
.btn{display:block;width:100%;border:0;border-radius:12px;background:var(--verde);color:#fff;font-weight:700;font-size:16px;padding:13px}
.btn:disabled{opacity:.5}.btn.sec{background:#fff;color:var(--verde);border:1.5px solid var(--verde)}
.msg{font-size:13.5px;color:var(--erro);margin-top:10px;min-height:18px}
header.topo{background:var(--verde);color:#fff;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px;position:sticky;top:0;z-index:1000;display:flex;align-items:center;gap:10px}
header.topo .info{flex:1;min-width:0}header.topo h1{margin:0;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
header.topo p{margin:2px 0 0;font-size:12.5px;opacity:.85}
header.topo button{background:rgba(255,255,255,.18);color:#fff;border:0;border-radius:10px;padding:8px 12px;font-size:13px;font-weight:600}
header.topo .sino-p{position:relative;font-size:17px;line-height:1;padding:7px 10px}
header.topo .sino-p b{position:absolute;top:-5px;right:-6px;background:#E53935;color:#fff;font-size:11px;border-radius:10px;padding:1px 6px;font-weight:800}
.av-veu{position:fixed;inset:0;background:rgba(10,30,18,.45);z-index:5000;display:flex;align-items:flex-end;justify-content:center}
.av-cx{background:#F4F7F5;width:100%;max-width:640px;max-height:88vh;overflow:auto;border-radius:20px 20px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)}
.av-cab{position:sticky;top:0;z-index:1;background:#fff;padding:16px 16px 10px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #E5ECE7}
.av-cab b{font-size:18px;color:#146034;flex:1}.av-cab button{border:0;background:none;font:inherit;cursor:pointer}
.av-cab .lid{font-size:12.5px;color:#1B7A43;font-weight:600}.av-cab .fx{font-size:20px;color:#6B7B72;margin-left:6px}
.av-fil{display:flex;gap:6px;padding:10px 14px 4px;overflow:auto}.av-fil button{background:#fff;border:1px solid #D5DED9;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;white-space:nowrap;color:#33443A;cursor:pointer}
.av-fil button.on{background:#1B7A43;color:#fff;border-color:#1B7A43}
.av-dia{font-size:12px;font-weight:700;color:#6B7B72;text-transform:uppercase;letter-spacing:.04em;padding:14px 16px 6px}
.av{display:flex;gap:11px;background:#fff;margin:0 12px 8px;border-radius:14px;padding:12px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.av.nova{box-shadow:inset 3px 0 0 #1B7A43,0 1px 3px rgba(0,0,0,.06)}
.av .ic{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;font-size:19px;flex:none}
.av .t{flex:1;min-width:0}.av .t b{display:block;font-size:14.5px;color:#1B2B22}.av .t p{margin:3px 0 0;font-size:13px;color:#3E4F45;line-height:1.45;white-space:pre-line}.av .t small{display:block;margin-top:4px;font-size:11.5px;color:#7A8A80}
.av .ponto{width:9px;height:9px;border-radius:50%;background:#1B7A43;flex:none;margin-top:6px}
.av-vazio{margin:30px 20px;text-align:center;color:#6B7B72;font-size:14px}.av-nota{margin:14px 12px 22px;font-size:12px;color:#6B7B72;text-align:center}
.corpo{max-width:900px;margin:0 auto;padding:12px 14px 60px}
.sel{display:flex;gap:10px;flex-wrap:wrap}.sel .campo{flex:1;min-width:150px;margin-bottom:8px}
.abas{display:flex;gap:4px;background:#E4EAE6;border-radius:12px;padding:3px;margin:4px 0 14px;overflow-x:auto}
.abas button{flex:1;white-space:nowrap;border:0;background:none;padding:9px 10px;border-radius:10px;font-size:14px;font-weight:600;color:var(--fraco)}
.abas button.on{background:#fff;color:var(--verde-escuro);box-shadow:0 1px 3px rgba(0,0,0,.12)}
h2.talhao{font-size:16px;color:var(--verde-escuro);margin:18px 0 10px;padding-bottom:6px;border-bottom:2px solid var(--verde)}
h2.talhao small{float:right;font-weight:400;color:var(--fraco);font-size:12px;padding-top:3px}
.caixa{background:#fff;border:1px solid var(--linha);border-radius:12px;padding:12px;margin-bottom:12px}
.vazio{background:#fff;border:1px dashed #CFD8D3;border-radius:12px;padding:18px;text-align:center;color:var(--fraco);font-size:14px}
.kpis{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.kpis div{background:#fff;border:1px solid var(--linha);border-radius:12px;padding:10px 12px;flex:1;min-width:140px}
.kpis b{display:block;font-size:18px;color:var(--verde-escuro)}.kpis span{font-size:12px;color:var(--fraco)}
.estq tr.grp td{background:#EEF6F0;border-top:2px solid #CFE3D5;padding:9px 12px;text-align:left;white-space:nowrap}
.estq tr.grp:first-child td,.estq tr:first-child+tr.grp td{border-top:0}
.grp-c{position:sticky;left:12px;display:inline-block}
.grp-n{font-weight:800;color:#145A32;font-size:14px}
.grp-i{color:#5D7066;font-size:12px;margin-left:10px}
.tab{overflow-x:auto;background:#fff;border:1px solid var(--linha);border-radius:12px;margin-bottom:14px}
table{width:100%;border-collapse:collapse;font-size:13px;min-width:560px}
th{font-size:11.5px;color:var(--fraco);text-align:right;padding:8px;border-bottom:1px solid var(--linha);white-space:nowrap}
td{text-align:right;padding:8px;border-bottom:1px solid #EEF1EF;white-space:nowrap}
th:first-child,td:first-child{text-align:left}tr:last-child td{border-bottom:0}
.neg{color:var(--erro);font-weight:700}.sem{color:var(--fraco)}
.mapa-sat{height:420px;border-radius:12px;overflow:hidden;border:1px solid var(--linha);background:#DDE5DF}
.leg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;margin:8px 2px 4px}.leg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.tg{display:flex;gap:6px;margin-bottom:8px}.tg button{border:1px solid var(--linha);background:#fff;border-radius:16px;padding:6px 12px;font-size:13px}
.tg button.on{background:var(--verde);border-color:var(--verde);color:#fff}
.plv-chips{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 10px}.plv-chips span{background:#EEF4FB;color:#1F4E79;border-radius:999px;padding:5px 10px;font-size:12.5px}
.plv-esc{display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--fraco);margin-top:8px}.plv-esc i{flex:1;height:9px;border-radius:5px;background:linear-gradient(90deg,#D6EAF8,#82BAE8,#3480CC,#0E2F66)}
.plv-datas{display:flex;gap:8px;margin:0 0 10px}.plv-datas label{flex:1;min-width:0;font-size:12.5px;color:var(--fraco);display:flex;flex-direction:column;gap:3px}
.plv-datas input{width:100%;min-width:0;padding:8px;border:1px solid var(--linha);border-radius:10px;font:inherit;font-size:14px;background:#fff;color:var(--texto,#1B2B22);-webkit-appearance:none;appearance:none;min-height:40px}
.plvg-cab{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px;flex-wrap:wrap}.plvg-cab h3{margin:0;font-size:15.5px;color:var(--verde-escuro)}
.plvg-cab span{display:flex;gap:6px}.plvg-cab button{border:1px solid #BFD6EE;background:#F3F8FD;color:#1F5FA8;border-radius:10px;padding:6px 10px;font-size:13px;font-weight:700;cursor:pointer}
.plvg-sel{width:100%;margin:0 0 10px;padding:9px 10px;border:1px solid var(--linha);border-radius:10px;background:#fff;font:inherit;font-size:14px}
.plvg-g{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:4px -4px 0;padding:0 4px}
.plvg-cols{display:flex;align-items:flex-end;gap:4px}
.plvg-c{flex:1 1 0;min-width:34px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.plvg-c .bar{width:100%;height:162px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.plvg-c .bar b{color:#0E2F66;font-size:12px;margin-bottom:3px;white-space:nowrap}
.plvg-c .bar i{display:block;width:70%;max-width:38px;background:linear-gradient(180deg,#3480CC,#1F5FA8);border-radius:6px 6px 0 0}
.plvg-c .d{height:52px;padding-top:4px;text-align:center;font-size:11.5px;line-height:1.15;color:#3A4A41;border-top:1px solid #C9D6CF;width:100%}.plvg-c .d small{display:block;color:var(--fraco);font-size:10.5px}
.plvg-c .d .fx{font-size:9.5px;white-space:nowrap}
.plv-l{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #EDF1EE}.plv-l:first-of-type{border-top:0}
.plv-l .mm{min-width:64px;text-align:center;background:#EAF3FC;color:#1F5FA8;border-radius:10px;padding:6px 4px;font-weight:800;font-size:15px}
.plv-l .t{flex:1;min-width:0;font-size:14px}.plv-l .t small{display:block;color:var(--fraco);font-size:12px;margin-top:1px}
.plv-l button{border:0;background:none;color:#C0392B;font-size:12.5px;text-decoration:underline;padding:4px}
.plv-tal{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.plv-tal button{border:1.5px solid #CFE0EE;background:#fff;border-radius:999px;padding:7px 12px;font-size:13.5px;color:#1F4E79;font-weight:600}
.plv-tal button.on{background:#1F6FB5;border-color:#1F6FB5;color:#fff}.plv-tal button.todos{border-style:dashed}
.rot{background:none;border:0;box-shadow:none;color:#fff;font-weight:700;font-size:12px;text-shadow:0 0 3px #000,0 0 3px #000;white-space:nowrap;text-align:center;line-height:1.15}
.rot small{display:block;font-size:11px;font-weight:600}
.rot-ic{background:none;border:0}.rot-ic .rot{pointer-events:auto;cursor:pointer}
.leaflet-tooltip.rot-parc{font-size:10px;padding:0 2px}.leaflet-tooltip.rot-parc.mp-vert{writing-mode:vertical-rl;padding:2px 0}
.rot-ic .rot-bloco{pointer-events:none;background:rgba(20,48,31,.85);padding:1px 6px;border-radius:5px;text-shadow:none}
.fz-tit{margin-top:18px}
/* operador */
.chips{display:flex;gap:6px;margin-bottom:10px}.chips button{border:1px solid var(--linha);background:#fff;border-radius:16px;padding:7px 14px;font-size:14px}
.chips button.on{background:var(--verde);color:#fff;border-color:var(--verde)}
.ap{background:#fff;border:1px solid var(--linha);border-radius:14px;padding:12px;margin-bottom:12px;border-left:5px solid var(--laranja)}
.ap.aplicada{border-left-color:var(--verde)}.ap.atrasada{border-left-color:var(--erro)}
.ap-h{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}.ap-h b{font-size:16.5px}
.selo{display:inline-block;font-size:11.5px;padding:3px 9px;border-radius:10px;background:#FFF3DC;color:#8A5A00;font-weight:700;white-space:nowrap}
.selo.ok{background:var(--verde-claro);color:var(--verde-escuro)}.selo.venc{background:#FDE4E4;color:var(--erro)}
.ap-sub{font-size:13px;color:var(--fraco);margin:3px 0 8px}
.pr{display:grid;grid-template-columns:1fr auto auto;gap:4px 12px;font-size:14px;padding:8px 10px;background:#F6F8F7;border-radius:10px;margin-bottom:8px}
.pr .h{font-size:11px;color:var(--fraco);text-transform:uppercase;letter-spacing:.3px}.pr .q{font-weight:700;color:var(--verde-escuro);text-align:right}.pr .d{text-align:right;color:var(--fraco)}
.pr.t4{grid-template-columns:1fr auto auto auto;gap:4px 10px}.pr .tq{font-weight:700;color:#1A4E85;text-align:right;background:#E6F0FA;border-radius:6px;padding:0 5px}
.pr .h.tq{background:none;color:#1A4E85}
.calda b{color:#0F3A66}
.campo-sel select{width:100%;font-size:15px;padding:10px;border:1px solid var(--linha);border-radius:10px;background:#fff;margin-bottom:8px}
.calda{font-size:13px;background:#E6F0FA;color:#1A4E85;border-radius:10px;padding:7px 10px;margin-bottom:8px}
.obs{font-size:13px;background:#FFFBEF;border-radius:10px;padding:7px 10px;margin-bottom:8px}
.tl{display:flex;align-items:center;gap:10px;padding:9px 4px;border-top:1px dashed var(--linha);font-size:14.5px}
.tl input{width:24px;height:24px;accent-color:var(--verde);flex:none}.tl .n{flex:1}.tl .n small{display:block;font-size:12px;color:var(--fraco)}
.tl .feito{color:var(--verde-escuro);font-size:12.5px;text-align:right}.tl .desf{border:0;background:none;color:var(--fraco);text-decoration:underline;font-size:12px}
.marcar{display:flex;gap:8px;align-items:flex-end;margin-top:10px;flex-wrap:wrap}.marcar .campo{margin:0;flex:0 0 150px}.marcar .btn{flex:1;min-width:160px}
.vermapa{border:0;background:none;color:var(--verde);font-weight:600;font-size:13px;padding:4px 0}
.mini{height:260px;border-radius:10px;overflow:hidden;margin-top:8px;border:1px solid var(--linha)}
.faixa{border-radius:12px;padding:9px 12px;font-size:13.5px;margin-bottom:10px;background:#E6F0FA;color:#1A4E85}
.faixa.am{background:#FFF3DC;color:#7A5200}
.push{display:flex;flex-direction:column;gap:8px;background:#EEF6F0;border:1px solid #CFE5D6;border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:14px}
.reg{font-size:12.5px;color:#1A4E85;margin-top:3px;overflow-wrap:anywhere}.reg img{width:56px;height:56px;object-fit:cover;border-radius:7px;margin:4px 4px 0 0}
.espera{color:#7A5200;font-size:12.5px}
.veu{position:fixed;inset:0;background:rgba(10,30,20,.5);z-index:2000;display:flex;align-items:flex-end;justify-content:center}
.folha{background:#fff;width:100%;max-width:560px;max-height:94dvh;overflow-y:auto;border-radius:18px 18px 0 0;padding:14px 16px calc(16px + env(safe-area-inset-bottom,0px))}
.folha h3{margin:0 0 2px;font-size:18px}.folha .q{font-size:13px;color:var(--fraco);margin-bottom:10px}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.g3 .campo{margin-bottom:8px;min-width:0}
.gdh{display:grid;grid-template-columns:1.45fr 1fr 1fr;gap:6px}.gdh .campo{margin-bottom:8px;min-width:0}
.folha .gdh .campo input{padding:7px 6px;height:40px;font-size:15px;-webkit-appearance:none;appearance:none;min-width:0;max-width:100%;text-align:left;background:#fff}
.folha .g3 .campo input{padding:8px;height:40px}
.seg{display:flex;gap:6px;margin:2px 0 8px}.seg button{flex:1;border:1px solid #CFD8D3;background:#fff;border-radius:10px;padding:9px 6px;font-size:14px;font-weight:600;color:var(--fraco)}
.seg button.on{background:var(--verde);border-color:var(--verde);color:#fff}
.seg.apmodo{margin:0 0 12px}
.parc{font-size:12.5px;color:#9A6400;margin-top:2px}.parc button{border:0;background:none;color:#C0392B;text-decoration:underline;font-size:12px;padding:0 4px}
.folha .campo input,.folha .campo textarea{width:100%;font-size:16px;padding:10px;border:1px solid #CFD8D3;border-radius:10px;font-family:inherit}
.folha .campo select{width:100%;font-size:16px;padding:10px;border:1px solid #CFD8D3;border-radius:10px;background:#fff;font-family:inherit}
/* iPhone: o campo de data tem largura e altura próprias e passava por cima do campo ao lado; aqui ele cabe na coluna e fica da mesma altura */
.campo input{min-width:0;max-width:100%}
.campo input[type=date]{-webkit-appearance:none;appearance:none;display:block;height:46px;line-height:normal;text-align:left;background:#fff}
.folha .campo input[type=date],.folha .g2 .campo input{height:44px}
.campo input[type=date]::-webkit-date-and-time-value{text-align:left;margin:0}
.g2>.campo{min-width:0;overflow:hidden}
.lanc{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid var(--linha);border-radius:10px;padding:8px 10px;margin:6px 0;font-size:14px}
.lanc .t{flex:1;min-width:0}.lanc small{display:block;color:var(--fraco);font-size:12px}
.lanc button{border:0;background:none;color:#C0392B;font-size:13px;text-decoration:underline;padding:4px}
.barra{height:6px;background:#E4EAE6;border-radius:3px;overflow:hidden;margin-top:3px;min-width:60px}.barra i{display:block;height:100%;background:#2E7D32}
.folha label.l{display:block;font-size:12px;color:var(--fraco);margin-bottom:3px}
.alerta{background:#FFF3DC;color:#7A5200;border-radius:10px;padding:8px 10px;font-size:13px;margin-bottom:8px}
.fotos{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px}.fotos img{width:64px;height:64px;object-fit:cover;border-radius:8px}
.addfoto{border:1.5px dashed #9AA5A0;background:none;border-radius:10px;padding:10px;font-size:14px;width:100%;color:var(--texto)}
.folha .btn{margin-top:8px}
.rm-calc{background:#F3F7F4;border-radius:10px;padding:4px 12px;margin:4px 0 8px;font-size:14px}.rm-calc:empty{display:none}
.rm-calc>div{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed #DCE5DF}.rm-calc>div:last-child{border-bottom:0}
.rm-calc>div.tot b{color:var(--verde-escuro);font-size:15.5px}.rm-calc .alerta{display:block;margin:6px 0}
.rm-det summary{font-size:13px;color:var(--verde);font-weight:600;cursor:pointer;padding:4px 0}
.cal-h{display:flex;align-items:center;justify-content:space-between;margin:4px 0 8px}.cal-h b{font-size:15px}
.cal-h button{border:1px solid var(--linha);background:#fff;border-radius:50%;width:34px;height:34px;font-size:16px}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.cal .dw{font-size:11px;color:var(--fraco);text-align:center;padding-bottom:2px}
.cal button{background:#fff;border:1px solid var(--linha);border-radius:9px;aspect-ratio:1/1.05;display:flex;flex-direction:column;align-items:center;padding:4px 0 0;gap:2px;font-size:13px;color:var(--texto)}
.cal button.hj{box-shadow:inset 0 0 0 1.5px var(--verde)}.cal button.sl{background:#E4F2E8;color:#14532D;font-weight:800;border:2.5px solid var(--verde);padding-top:2.5px}
.cal button i{display:flex;gap:1px;height:20px;align-items:center;font-style:normal}
.ico{width:19px;height:19px;display:block}
.ico.colh{width:30px;height:17px}.ico.pulv{width:32px;height:15px}.legc .ico.pulv{width:28px;height:13px}.ev .ico.pulv{width:40px;height:19px}
.cal button i{flex-direction:column;height:auto;min-height:16px}.cal button i .ico.colh{width:26px;height:15px}.legc .ico.colh{width:28px;height:16px}
.k-prev{color:#3B78C3}.k-apl{color:#2F9E5B}.k-venc{color:#C0392B}.k-colh{color:#9A5B12}

.legc{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--fraco);margin:8px 2px 12px}.legc span{display:inline-flex;align-items:center;gap:4px}
.ev{display:flex;gap:10px;align-items:center;background:#fff;border:1px solid var(--linha);border-radius:12px;padding:9px 11px;margin-bottom:7px;font-size:13.5px}
.ev .ico{width:24px;height:24px;flex:none}.ev .ico.colh{width:42px;height:24px}.ev small{display:block;color:var(--fraco);font-size:12px}
.sems{display:flex;align-items:flex-end;gap:4px;height:110px;border-bottom:1px solid var(--linha);padding:0 2px}
.sems .c{flex:1;display:flex;flex-direction:column-reverse;gap:1px;min-width:0}.sems u{display:block;border-radius:2px}
.semr{display:flex;gap:4px;font-size:10.5px;color:var(--fraco);padding:3px 2px 0}.semr span{flex:1;text-align:center;min-width:0;overflow:hidden}
.toast{position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:#222;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;z-index:3000;max-width:90%}
.rodape{text-align:center;color:var(--fraco);font-size:12px;margin-top:24px}.rodape a{color:var(--verde)}
${AGRO_REL_CSS}
${DPG_CSS}
.ini-ola{font-size:13px;color:var(--fraco);margin:2px 2px 10px}.ini-ola>div>b{color:var(--texto);font-size:17px;display:block}
.ini-card{background:#fff;border:1px solid var(--linha);border-radius:16px;padding:13px;margin-bottom:12px}
.ini-ct{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}.ini-ct h3{margin:0;font-size:14.5px;color:var(--verde-escuro)}.ini-ct span{font-size:12px;color:var(--fraco)}
.ini-lk{border:0;background:none;color:var(--verde);font-size:12.5px;font-weight:600;padding:0;cursor:pointer}
.ini-vz{font-size:13px;color:var(--fraco);padding:4px 0}
.ini-pe{font-size:11px;color:var(--fraco);margin-top:8px;line-height:1.35}
.ini-card.clima{background:linear-gradient(160deg,#2F80C9,#1E5F9E);color:#fff;border:0}
.clima .ini-ct h3,.clima .ini-ct span,.clima .ini-vz,.clima .ini-pe{color:#fff}.clima .ini-ct span,.clima .ini-pe{opacity:.85}
.clima select{max-width:58%;border:0;border-radius:8px;padding:4px 6px;font-size:13px;background:rgba(255,255,255,.92);color:#1C2B23}
.ini-agora{display:flex;align-items:center;gap:12px}.ini-agora .ic{font-size:44px;line-height:1}.ini-agora .t{font-size:42px;font-weight:300;line-height:1}.ini-agora .d{font-size:13px;opacity:.92;line-height:1.5}
.ini-dias{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin-top:12px;background:rgba(255,255,255,.13);border-radius:12px;padding:8px 2px}
.ini-dias div{text-align:center;font-size:11.5px;min-width:0}.ini-dias i{font-style:normal;display:block;font-size:19px;margin:3px 0}.ini-dias b{display:block;font-size:12.5px}.ini-dias small{display:block;opacity:.85}
.ini-dias u{display:inline-block;text-decoration:none;margin-top:3px;background:rgba(255,255,255,.22);border-radius:6px;padding:1px 3px;font-size:10px;white-space:nowrap}
.ini-jan{margin-top:10px;background:#fff;color:var(--texto);border-radius:12px;padding:9px 11px;font-size:13px;display:flex;gap:9px;align-items:center}
.ini-jan .tr{font-size:22px}.ini-jan .bar{flex:1;min-width:0}.ini-jan small{display:block;font-size:10.5px;color:var(--fraco);margin-top:3px}
.ini-jan .hrs{display:flex;gap:2px;margin-top:5px}.ini-jan .hrs u{flex:1;height:8px;border-radius:2px;background:#DCE2DE}.ini-jan .hrs u.ok{background:#2F9E5B}.ini-jan .hrs u.md{background:#F2C14E}
.ini-jan .hx{display:flex;justify-content:space-between;font-size:10px;color:var(--fraco);margin-top:2px}
.ini-mk{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ini-m{border:1px solid var(--linha);border-radius:12px;padding:9px 10px;min-width:0}
.ini-m:last-child:nth-child(odd){grid-column:1/-1}
.ini-m small{font-size:11.5px;color:var(--fraco);display:block}.ini-m small.ini-pr b{color:var(--texto);font-size:16px;display:inline;margin:0}
.ini-m small.ini-pr{font-size:11px;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ini-m b{font-size:18px;display:block;margin:2px 0}.ini-m b span{font-size:12px;font-weight:400}
.ini-m.grande{grid-column:1/-1;border:2px solid var(--verde);background:#F1F8F3;padding:12px 14px}.ini-m.grande>small:first-child{font-size:14px;font-weight:700;color:var(--verde)}
.ini-m.grande>b{font-size:34px;line-height:1.1}.ini-m.grande>b span{font-size:16px}.ini-m.grande small.ini-pr{font-size:13px;white-space:normal}
.ini-m em{font-style:normal;font-size:12px;font-weight:700;color:var(--fraco)}.ini-m em.up{color:#2F9E5B}.ini-m em.dn{color:#C62828}
.ini-m svg{display:block;width:100%;height:24px;margin-top:4px}
.ini-k2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px}.ini-k2 .ini-card{margin:0}
.ini-anel{display:flex;align-items:center;gap:10px}.ini-anel svg{flex:none}.ini-anel b{font-size:19px;display:block}.ini-anel span{font-size:12px;color:var(--fraco)}
.cal-ic{flex:none;width:46px;border-radius:9px;border:1px solid var(--linha);text-align:center;font-size:20px;font-weight:700;line-height:1.1;padding-bottom:3px;overflow:hidden}
.cal-ic small{display:block;background:#C77700;color:#fff;font-size:10px;font-weight:700;text-transform:uppercase;padding:2px 0;margin-bottom:2px}
.ini-mini{font-size:12px;color:var(--fraco);margin-top:8px}.ini-mini b{color:var(--texto)}
.ini-cont{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:6px}.ini-cont div{text-align:center;border-radius:10px;padding:7px 4px}
.ini-cont b{display:block;font-size:20px}.ini-cont span{font-size:11.5px}
.ini-cont .at{background:#FDE7E7;color:#C62828}.ini-cont .hj{background:#FFF1DB;color:#8A5300}.ini-cont .se{background:#E8F3EC;color:#146034}
.ini-ap{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px dashed var(--linha);font-size:13.5px}
.ini-ap .sel{font-size:11.5px;font-weight:700;border-radius:10px;padding:3px 8px;flex:none;white-space:nowrap}
.ini-ap .sel.at{background:#FDE7E7;color:#C62828}.ini-ap .sel.hj{background:#FFF1DB;color:#8A5300}.ini-ap .sel.pr{background:#EEF2F0;color:var(--fraco)}
.ini-ap div{flex:1;min-width:0}.ini-ap small{display:block;color:var(--fraco);font-size:12px}
.ini-cust{display:flex;justify-content:space-between;align-items:flex-end;gap:8px}.ini-cust b{font-size:22px}.ini-cust .dir{text-align:right}.ini-cust .dir b{font-size:17px}.ini-cust span{font-size:12px;color:var(--fraco)}
.ini-fp>div{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:6px 0;border-top:1px dashed var(--linha);font-size:13.5px}.ini-fp>div:first-child{border-top:0}
.ini-fp>div span{color:var(--fraco);min-width:0}.ini-fp>div b{white-space:nowrap}.ini-fp em{font-style:normal;font-size:11.5px;background:#FFF1DB;color:#8A5300;border-radius:8px;padding:1px 6px}
.ini-fp .tot span{color:var(--texto);font-weight:600}.ini-fp .tot{border-top:1px solid var(--linha)}
.ini-fp .tot.fz{background:#E8F3EC;border:0;border-radius:10px;padding:9px 10px;margin-top:6px}.ini-fp .tot.fz b{font-size:19px;color:var(--verde-escuro)}
.ini-fed{display:block!important;background:#F6F8F7;border-radius:10px;padding:10px!important;border:0!important}
.ini-fed label{display:block;font-size:12.5px;color:var(--fraco);margin-bottom:8px}.ini-fed input,.ini-fed select{display:block;width:100%;margin-top:3px;border:1px solid #CFD8D3;border-radius:9px;padding:9px;font-size:15px;background:#fff}
.ini-fed .btn{padding:10px;font-size:14.5px;margin-bottom:6px}
.ini-fpc{font-size:13px;line-height:1.5;margin-top:10px;background:#F6F8F7;border-radius:10px;padding:8px 10px}.ini-fpc .dn{color:#C62828}.ini-fpc .up{color:#2F9E5B}
.chv-cab{display:flex;align-items:center;gap:8px;width:100%;border:0;background:none;padding:0;text-align:left;cursor:pointer;color:inherit;font:inherit;flex-wrap:wrap}
.chv-cab .t{font-size:14.5px;font-weight:700;color:var(--verde-escuro);flex:1 1 auto}.chv-cab .r{font-size:12.5px;color:#134A7C}.chv-cab i{font-style:normal;color:var(--verde);transition:transform .15s}
.chv.aberto .chv-cab{margin-bottom:10px}.chv.aberto .chv-cab i{transform:rotate(180deg)}
.chv-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.chv-chips span{font-size:12.5px;background:#E6F0FA;color:#134A7C;border-radius:12px;padding:4px 10px}
.chv-t{margin:14px 0 8px;font-size:14px;color:var(--verde-escuro)}
.chv-seg{display:flex;gap:4px;background:#EEF2F0;border-radius:10px;padding:3px;margin-bottom:8px}.chv-seg button{flex:1;border:0;background:none;font-size:12.5px;padding:7px 2px;border-radius:8px;color:var(--fraco);font-weight:600}
.chv-seg button.on{background:#fff;color:#134A7C;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.chv-mapa{position:relative;height:320px;border-radius:12px;overflow:hidden}.chv-cv{filter:blur(2px) saturate(1.35) contrast(1.08)}.chv-mapa #chvMapa{position:absolute;inset:0}
.chv-tit,.chv-dia{position:absolute;z-index:500;top:8px;background:rgba(10,40,25,.85);color:#fff;border-radius:8px;pointer-events:none}
.chv-tit{left:8px;font-size:11px;padding:4px 8px;line-height:1.3}
.chv-logo{position:absolute;z-index:500;right:56px;bottom:8px;display:flex;align-items:center;gap:7px;pointer-events:none;background:rgba(255,255,255,.95);border-radius:11px;padding:5px 12px 5px 5px;box-shadow:0 1px 5px rgba(0,0,0,.3)}
.chv-logo img{width:32px;height:32px;border-radius:8px;display:block}.chv-logo b{font-size:16px;font-weight:800;color:#17703D;letter-spacing:1px;line-height:1}
.chv-esc{height:11px;border-radius:3px;margin-top:8px;background:linear-gradient(90deg,#BDBDBD,#9BE29B 8%,#2EAA3C 16%,#0B6B2B 24%,#1E3FD8 32%,#2E7BFF 40%,#8FD6FF 48%,#F7F3C2 56%,#FFB000 64%,#FF6A00 72%,#E31A1C 80%,#FFB3D9 88%,#8E5CFF)}
.chv-escx{position:relative;height:14px;font-size:10px;color:var(--fraco);margin-top:2px}.chv-escx span{position:absolute;top:0;white-space:nowrap}
.chv-ctrl{display:flex;align-items:center;gap:10px;margin-top:8px}.chv-ctrl button{width:38px;height:38px;border-radius:50%;border:0;background:#134A7C;color:#fff;font-size:14px;flex:none}.chv-ctrl input{flex:1;accent-color:#134A7C}
.ini-ola{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}.ini-agora-mini{font-size:15px;white-space:nowrap;color:var(--texto)}.ini-agora-mini b{display:inline;font-size:16px}
.ini-sec{font-size:11.5px;font-weight:800;letter-spacing:.06em;color:var(--fraco);text-transform:uppercase;margin:16px 4px 8px;display:flex;align-items:center;gap:8px}.ini-sec::after{content:"";flex:1;height:1px;background:var(--linha)}
.fp-cab{display:flex;align-items:center;gap:10px;width:100%;border:0;background:#E8F3EC;border-radius:12px;padding:12px;text-align:left;cursor:pointer;font:inherit;color:inherit}
.fp-cab span{flex:1;font-weight:600;font-size:14px}.fp-cab b{font-size:20px;color:var(--verde-escuro);white-space:nowrap}.fp-cab i{font-style:normal;color:var(--verde);transition:transform .15s}
.fp-card{padding:8px}.fp-card.aberto{padding:13px}.fp-card.aberto .fp-cab i{transform:rotate(180deg)}
.chv-mapa .chv-fs{position:absolute;z-index:600;right:8px;bottom:8px;width:40px;height:38px;border:0;border-radius:9px;background:#fff;font-size:19px;box-shadow:0 1px 5px rgba(0,0,0,.35);cursor:pointer}
.chv-cheia-cab{display:none}
.chv-bloco.cheia{position:fixed;inset:0;z-index:3000;background:#0B1F14;display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top,0px)) 10px calc(10px + env(safe-area-inset-bottom,0px))}
.chv-bloco.cheia .chv-cheia-cab{display:flex;justify-content:space-between;align-items:center;color:#fff;padding:2px 2px 8px}
.chv-bloco.cheia .chv-cheia-cab button{width:38px;height:38px;border-radius:50%;border:0;background:#fff;font-size:16px;cursor:pointer}
.chv-bloco.cheia .chv-logo{right:8px}.chv-cab-bt{display:flex;align-items:center;gap:10px}
.chv-bloco.cheia .chv-cheia-cab .chv-exp{width:34px;height:34px;background:transparent;color:#fff;border:1px solid rgba(255,255,255,.35);opacity:.8;display:grid;place-items:center;padding:0}
.chv-bloco.cheia .chv-mapa{flex:1;height:auto}.chv-bloco.cheia .chv-escx{color:#DDE7E1}.chv-bloco.cheia .chv-fs{display:none}
body.sem-rolar{overflow:hidden}
.mapa-sat.mapa-cheia{position:fixed!important;top:0;left:0;right:0;bottom:0;z-index:3000;height:auto;border-radius:0;border:0}
.mapa-fs{width:34px;height:34px;border-radius:4px;border:2px solid rgba(0,0,0,.2);background:#fff;color:#1B3A28;font-size:18px;line-height:1;padding:0;cursor:pointer;display:grid;place-items:center}
.mapa-cheia .mapa-fs{width:42px;height:42px;font-size:20px;margin-top:calc(10px + env(safe-area-inset-top,0px))}
.chv-pe b{color:var(--texto)}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.g2 .campo{min-width:0}
.pl-calc{font-size:12.5px;line-height:1.55;color:#1C2B23;background:#EEF6F0;border-radius:10px;padding:7px 10px;margin:-2px 0 10px}.pl-calc:empty{display:none}
.ini-fp .fp-fut{align-items:center}.fp-fut small{display:block;font-size:11px;color:var(--fraco);font-weight:400}.fp-fut b{text-align:right;line-height:1.25}.fp-fut b small{display:inline}
.ini-al{display:flex;gap:9px;align-items:flex-start;font-size:13px;padding:7px 0;border-top:1px dashed var(--linha)}.ini-al:first-of-type{border-top:0}

.caixa.gr{padding:10px 12px 12px;margin-bottom:12px}
</style></head><body>

<div class="login" id="telaLogin">
  <div class="card">
    <h1>🌱 Acesso da fazenda</h1>
    <p>Entre com o login e a senha que o consultor passou para você.</p>
    <div class="campo"><label>Login</label><input id="lgLogin" autocomplete="username" autocapitalize="none" placeholder="ex.: fazenda.catarinense"></div>
    <div class="campo"><label>Senha</label><input id="lgSenha" type="password" autocomplete="current-password"></div>
    <button class="btn" id="lgEntrar">Entrar</button>
    <div class="msg" id="lgMsg"></div>
    <div class="rodape">AMVS Relatório · <a href="/termos">Termos de Uso</a></div>
  </div>
</div>

<div id="telaApp" class="oculto">
  <header class="topo"><div class="info"><h1 id="hNome">—</h1><p id="hSub">—</p></div><button id="btnSino" class="sino-p" hidden aria-label="Avisos">🔔<b id="sinoN" hidden></b></button><button id="btnSair">Sair</button></header>
  <div class="corpo">
    <div class="sel"><div class="campo" id="boxFaz"><label>Fazenda</label><select id="selFaz"></select></div>
      <div class="campo" id="boxSafra"><label>Safra</label><select id="selSafra"></select></div></div>
    <div id="faixa" class="faixa oculto"></div>
    <div id="conteudo"><div class="vazio">Carregando…</div></div>
    <div class="rodape">AMVS Relatório · <a href="/termos">Termos de Uso</a></div>
  </div>
</div>

<script>${AGRO_REL_JS}</script>
<script>${DPG_JS}</script>
<script>${EXPORTA_CHUVA_JS}</script>
<script>${CHUVA_GRAF_JS}</script>
<script>
(function () {
  var CH = 'amvs-portal', tok = '', eu = null, D = null, aba = 'inicio', filtro = 'fazer', mapas = [], modoMapa = 'var';
  var opAba = 'apl', opMapa = '*', selec = {}, apModo = 'ver';   // apModo: gerente vê a programação ou lança a aplicação
  var GR = { plantio: DPG.estado('p'), colh: DPG.estado('c') };   // gráficos da aba Plantio e da aba Colheita   // operador: aba, aplicação do mapa e talhões que ele marcou
  try { tok = localStorage.getItem(CH) || ''; } catch (e) {}
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n(v, d) { return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function brl(v) { return 'R$ ' + n(v, 2); }
  function dataBR(i) { var p = String(i || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : '—'; }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dif(a, b) { return Math.round((new Date(a + 'T12:00:00Z') - new Date(b + 'T12:00:00Z')) / 864e5); }
  function toast(m) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4500); }
  // total para o tanque: mL vira L e g vira kg (o operador mede em litro/quilo)
  function total(q, u) { var x = String(u || '').split('/')[0]; if (x === 'mL') return [q / 1000, 'L']; if (x === 'g') return [q / 1000, 'kg']; if (x === 't') return [q, 't']; return [q, x || 'L']; }

  var semRede = false;
  async function api(rota, corpo, extra) {
    var r;
    try {
      r = await fetch(rota, Object.assign({ method: corpo ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + tok }, corpo && !(corpo instanceof Blob) ? { 'Content-Type': 'application/json' } : {}, (extra && extra.headers) || {}),
        body: corpo ? (corpo instanceof Blob ? corpo : JSON.stringify(corpo)) : undefined }));
    } catch (e) { var er = new Error('Sem internet agora'); er.rede = true; throw er; }
    if (!corpo) semRede = r.headers.get('X-Portal-Cache') === '1';
    var j = null; try { j = await r.json(); } catch (e) {}
    if (r.status === 401 && rota !== '/api/portal/entrar') { sair(); throw new Error('Entre de novo'); }
    if (!r.ok) throw new Error((j && j.erro) || ('HTTP ' + r.status));
    return j;
  }
  function sair() {
    tok = ''; try { localStorage.removeItem(CH); } catch (e) {}
    try { caches.delete('amvs-portal-v1'); } catch (e) {}   // dados guardados para abrir sem internet
    $('#telaApp').classList.add('oculto'); $('#telaLogin').classList.remove('oculto');
  }

  $('#lgEntrar').onclick = async function () {
    var b = this; b.disabled = true; $('#lgMsg').textContent = '';
    try {
      var r = await api('/api/portal/entrar', { login: $('#lgLogin').value, senha: $('#lgSenha').value });
      tok = r.token; try { localStorage.setItem(CH, tok); } catch (e) {}
      $('#lgSenha').value = ''; await iniciar(); convidarAlerta();
    } catch (e) { $('#lgMsg').textContent = e.message; }
    b.disabled = false;
  };
  $('#lgSenha').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#lgEntrar').click(); });
  $('#btnSair').onclick = async function () {
    var nf = (await filaTudo()).length;
    if (!confirm(nf ? 'Ainda há ' + nf + ' marcação(ões) esperando internet. Se sair, elas se perdem. Sair mesmo assim?' : 'Sair deste acesso?')) return;
    if (nf) await filaLimpar();
    sair();
  };

  /* ---------- sininho: histórico de avisos do dono/gerente (soja, aplicações, atrasos, chuva) ---------- */
  var AVI = { filtro: 'todos', ligado: false };
  var AV_IC = { soja: ['📊', '#E8F4EC'], aplicacao: ['✔️', '#E7F0FD'], alerta: ['⚠️', '#FDECEA'], chuva: ['🌧️', '#E6F3FB'] };
  function sinoAv(n) { var b = $('#sinoN'); b.textContent = n > 99 ? '99+' : String(n || ''); b.hidden = !n; }
  function contarAvisos() { if (!eu || eu.papel === 'operador') return; api('/api/portal/avisos?so=n').then(function (r) { sinoAv(r.nao_lidas); }).catch(function () {}); }
  function iniciarAvisos() {
    var op = !eu || eu.papel === 'operador';
    $('#btnSino').hidden = op;
    if (op) return;
    contarAvisos();
    if (!AVI.ligado) { AVI.ligado = true; setInterval(function () { if (!document.hidden) contarAvisos(); }, 120000); }
    if (/[?&]avisos=1/.test(location.search)) { try { history.replaceState(null, '', '/portal'); } catch (e) {} abrirAvisos(); }
  }
  $('#btnSino').onclick = function () { abrirAvisos(); };
  function diaAv(iso) {
    var d = new Date(iso), h = new Date(), on = new Date(Date.now() - 86400e3);
    var k = function (x) { return x.toLocaleDateString('pt-BR', { timeZone: 'America/Cuiaba' }); };
    return k(d) === k(h) ? 'Hoje' : k(d) === k(on) ? 'Ontem' : d.toLocaleDateString('pt-BR', { timeZone: 'America/Cuiaba', weekday: 'short', day: '2-digit', month: '2-digit' });
  }
  function horaAv(iso) { try { return new Date(iso).toLocaleTimeString('pt-BR', { timeZone: 'America/Cuiaba', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  async function abrirAvisos() {
    var v = document.getElementById('avVeu'); if (v) v.remove();
    v = document.createElement('div'); v.id = 'avVeu'; v.className = 'av-veu';
    v.innerHTML = '<div class="av-cx"><div class="av-cab"><b>🔔 Avisos</b><button class="lid" id="avLid">marcar todos como lidos</button><button class="fx" id="avFx" aria-label="Fechar">✕</button></div><div id="avCorpo"><div class="av-vazio">Carregando…</div></div></div>';
    document.body.appendChild(v);
    v.addEventListener('click', function (e) { if (e.target === v) v.remove(); });
    $('#avFx').onclick = function () { v.remove(); };
    var R;
    try { R = await api('/api/portal/avisos'); } catch (e) { $('#avCorpo').innerHTML = '<div class="av-vazio">' + esc(e.rede ? 'Sem internet agora. Abra de novo com sinal.' : e.message) + '</div>'; return; }
    var lista = R.avisos || [];
    function pintarAv() {
      var fil = [['todos', 'Todos'], ['soja', '📈 Soja e mercado'], ['aplicacao', '🚜 Aplicações'], ['alerta', '⚠️ Alertas'], ['chuva', '🌧️ Chuva']];
      var l = lista.filter(function (x) { return AVI.filtro === 'todos' || x.cat === AVI.filtro; }), ult = '';
      var h = '<div class="av-fil">' + fil.map(function (f) { return '<button data-avf="' + f[0] + '"' + (AVI.filtro === f[0] ? ' class="on"' : '') + '>' + f[1] + '</button>'; }).join('') + '</div>';
      if (!l.length) h += '<div class="av-vazio">' + (lista.length ? 'Nenhum aviso deste tipo.' : 'Nenhum aviso ainda. O fechamento da soja, as aplicações lançadas, os atrasos e as chuvas aparecem aqui.') + '</div>';
      l.forEach(function (x) {
        var d = diaAv(x.criado_em); if (d !== ult) { h += '<div class="av-dia">' + esc(d) + '</div>'; ult = d; }
        var ic = AV_IC[x.cat] || ['🔔', '#EEF2EF'], tit = String(x.titulo || '');
        if (x.cat === 'soja' && tit.indexOf('alta') >= 0) ic = ['📈', '#E8F4EC'];
        if (x.cat === 'aplicacao' && tit.indexOf('parcial') >= 0) ic = ['◐', '#E7F0FD'];
        tit = tit.replace(/^[^A-Za-zÀ-ÿ0-9]+/, '');
        h += '<div class="av' + (x.lida ? '' : ' nova') + '"><div class="ic" style="background:' + ic[1] + '">' + ic[0] + '</div><div class="t"><b>' + esc(tit) + '</b>' +
          (x.corpo ? '<p>' + esc(x.corpo) + '</p>' : '') + '<small>' + esc(horaAv(x.criado_em)) + '</small></div>' + (x.lida ? '' : '<div class="ponto"></div>') + '</div>';
      });
      if (lista.length) h += '<div class="av-nota">Os avisos ficam guardados por 60 dias.</div>';
      $('#avCorpo').innerHTML = h;
      document.querySelectorAll('[data-avf]').forEach(function (b) { b.onclick = function () { AVI.filtro = b.dataset.avf; pintarAv(); }; });
    }
    pintarAv();
    $('#avLid').onclick = function () { lista.forEach(function (x) { x.lida = 1; }); pintarAv(); api('/api/portal/avisos/lidas', {}).catch(function () {}); sinoAv(0); };
    // abriu a lista: os avisos contam como vistos (a marca de novo continua até fechar)
    if (R.nao_lidas) { api('/api/portal/avisos/lidas', {}).catch(function () {}); sinoAv(0); }
  }

  async function iniciar() {
    eu = await api('/api/portal/eu');
    $('#telaLogin').classList.add('oculto'); $('#telaApp').classList.remove('oculto');
    $('#hSub').textContent = eu.papel_nome + ' · ' + eu.nome;
    iniciarAvisos();
    var sf = $('#selFaz'), ult = ''; try { ult = localStorage.getItem(CH + ':faz') || ''; } catch (e) {}
    // produtor com mais de uma fazenda pode ver todas juntas
    var todas = eu.fazendas.length > 1;
    sf.innerHTML = (todas ? '<option value="*"' + (ult === '*' ? ' selected' : '') + '>Todas as fazendas</option>' : '') +
      eu.fazendas.map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === ult ? ' selected' : '') + '>' + esc(f.nome) + '</option>'; }).join('');
    $('#boxFaz').classList.toggle('oculto', eu.fazendas.length < 2);
    $('#boxSafra').classList.toggle('oculto', eu.papel === 'operador');
    if (!eu.fazendas.length) { $('#conteudo').innerHTML = '<div class="vazio">Nenhuma fazenda liberada para este acesso. Fale com o consultor.</div>'; return; }
    await carregar();
  }
  $('#selFaz').onchange = function () { try { localStorage.setItem(CH + ':faz', this.value); } catch (e) {} D = null; carregar(); };
  $('#selSafra').onchange = function () { carregar(this.value); };

  async function carregar(safra) {
    var fid = $('#selFaz').value;
    if (!D) $('#conteudo').innerHTML = '<div class="vazio">Carregando…</div>';
    DPG.limpar(GR.plantio); DPG.limpar(GR.colh);
    try { D = await api('/api/portal/fazenda?id=' + encodeURIComponent(fid) + (safra ? '&safra=' + encodeURIComponent(safra) : '')); }
    catch (e) { $('#conteudo').innerHTML = '<div class="vazio">' + esc(e.rede ? 'Sem internet e esta fazenda ainda não foi aberta neste celular. Abra uma vez com sinal para ela ficar guardada.' : e.message) + '</div>'; return; }
    await sobreporFila();
    $('#hNome').textContent = D.fazenda.nome;
    $('#selSafra').innerHTML = (D.safras.length ? D.safras : [D.safra]).map(function (s) { return '<option' + (s === D.safra ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('');
    pintar();
    faixa();
  }

  /* ---------- mapa (satélite + talhões) ---------- */
  // ponto para escrever o nome do talhão: um só por talhão, mesmo em várias partes (no centro da maior parte).
  // talhão dividido em parcelas (3 ou mais partes juntas, que cobrem pelo menos 30% da caixa em volta delas):
  // o nome vai no meio do conjunto. Partes espalhadas (mesmo nome em lugares diferentes) seguem como antes.
  function grupoParcelas(g) {
    var polys = !g || g.type !== 'MultiPolygon' ? [] : (g.coordinates || []);
    if (polys.length < 3) return null;
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, soma = 0;
    polys.forEach(function (rings) {
      var r = rings && rings[0]; if (!r || r.length < 3) return;
      var a = 0;
      for (var i = 0, j = r.length - 1; i < r.length; j = i++) {
        a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
        if (r[i][0] < x0) x0 = r[i][0]; if (r[i][0] > x1) x1 = r[i][0]; if (r[i][1] < y0) y0 = r[i][1]; if (r[i][1] > y1) y1 = r[i][1];
      }
      soma += Math.abs(a / 2);
    });
    var caixa = (x1 - x0) * (y1 - y0);
    if (!(caixa > 0) || soma < caixa * 0.3) return null;
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, a: soma, x0: x0, x1: x1, y0: y0, y1: y1 };
  }
  function rotulosParte(g) {
    var gp = grupoParcelas(g); if (gp) return [{ x: gp.x, y: gp.y, a: gp.a }];
    var polys = !g ? [] : g.type === 'Polygon' ? [g.coordinates] : (g.coordinates || []), l = [];
    polys.forEach(function (rings) {
      var r = rings && rings[0]; if (!r || !r.length) return;
      var a = 0, cx = 0, cy = 0;
      for (var i = 0, j = r.length - 1; i < r.length; j = i++) { var f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += f; cx += (r[j][0] + r[i][0]) * f; cy += (r[j][1] + r[i][1]) * f; }
      if (Math.abs(a) < 1e-14) { cx = 0; cy = 0; r.forEach(function (p) { cx += p[0]; cy += p[1]; }); l.push({ x: cx / r.length, y: cy / r.length, a: 0 }); }
      else l.push({ x: cx / (3 * a), y: cy / (3 * a), a: Math.abs(a / 2) });
    });
    var max = l.reduce(function (m, p) { return Math.max(m, p.a); }, 0);
    return l.filter(function (p) { return p.a === max; }).slice(0, 1);
  }

  // número de cada parcela só quando cabe nela na tela (deitado ou em pé); longe, fica só o nome do bloco
  function numerosParcelas(mapa, pqs, blocos) {
    var ver = function () {
      pqs.forEach(function (l) {
        var tt = l.getTooltip(), el = tt && tt.getElement(); if (!el) return;
        var b = l.getBounds(), p1 = mapa.latLngToContainerPoint(b.getNorthWest()), p2 = mapa.latLngToContainerPoint(b.getSouthEast());
        var w = Math.abs(p2.x - p1.x), h = Math.abs(p2.y - p1.y);
        el.style.display = ''; el.classList.remove('mp-vert');
        var ow = el.offsetWidth, oh = el.offsetHeight, deitado = w >= ow + 4 && h >= oh + 2, emPe = !deitado && h >= ow + 4 && w >= oh + 2;
        if (emPe) el.classList.add('mp-vert');
        el.style.display = deitado || emPe ? '' : 'none';
        try { tt.update(); } catch (e) {}
      });
      // número que encosta no nome do bloco fica escondido
      setTimeout(function () {
        (blocos || []).forEach(function (bl) {
          var be = bl.getElement && bl.getElement(), bx = be && (be.firstElementChild || be).getBoundingClientRect(); if (!bx || !bx.width) return;
          pqs.forEach(function (l) {
            var tt = l.getTooltip(), el = tt && tt.getElement(); if (!el || el.style.display === 'none') return;
            var r = el.getBoundingClientRect();
            if (r.left < bx.right && r.right > bx.left && r.top < bx.bottom && r.bottom > bx.top) el.style.display = 'none';
          });
        });
      }, 0);
    };
    mapa.whenReady(ver); mapa.on('zoomend', ver);
  }

  // botão de tela cheia no canto do mapa (sai pelo mesmo botão ou pela tecla Esc)
  function botaoTelaCheia(m, el) {
    var Fs = L.Control.extend({ options: { position: 'topright' }, onAdd: function () {
      var b = L.DomUtil.create('button', 'mapa-fs');
      b.type = 'button'; b.title = 'Tela cheia'; b.setAttribute('aria-label', 'Tela cheia'); b.textContent = '⛶';
      L.DomEvent.disableClickPropagation(b);
      b.onclick = function () {
        var sim = !el.classList.contains('mapa-cheia');
        el.classList.toggle('mapa-cheia', sim); document.body.classList.toggle('sem-rolar', sim);
        b.textContent = sim ? '✕' : '⛶'; b.title = sim ? 'Sair da tela cheia' : 'Tela cheia'; b.setAttribute('aria-label', b.title);
        if (sim) m.scrollWheelZoom.enable(); else m.scrollWheelZoom.disable();
        setTimeout(function () { try { m.invalidateSize(); } catch (e) {} }, 60);
      };
      return b;
    } });
    new Fs().addTo(m);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var c = document.querySelector('.mapa-cheia .mapa-fs'); if (c) c.click();
  });
  var CORES = ['#2E7D32', '#F9A825', '#1565C0', '#C62828', '#6A1B9A', '#00838F', '#EF6C00', '#558B2F', '#AD1457', '#4E342E'];
  // etiqueta (opcional): o que vai escrito dentro do talhão; sem ela, só o nome
  function desenharMapa(el, estilo, rotulo, etiqueta, clicar) {
    if (!window.L || !D.mapa || !D.mapa.features || !D.mapa.features.length) { el.innerHTML = '<div class="vazio" style="border:0">Mapa da fazenda ainda não cadastrado (KML).</div>'; return null; }
    var m = L.map(el, { scrollWheelZoom: false });
    botaoTelaCheia(m, el);
    var esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
    L.tileLayer(esri + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 18, attribution: 'Imagens © Esri' }).addTo(m);
    var g = L.geoJSON(D.mapa);
    m.fitBounds(g.getBounds(), { padding: [16, 16], maxZoom: 17 });   // enquadra antes de desenhar
    var extras = [], pqs = [], grpL = {};
    m.camada = L.geoJSON(D.mapa, {
      style: function (f) { return estilo((f.properties || {}).nome || ''); },
      onEachFeature: function (f, c) {
        var nm = (f.properties || {}).nome || '';
        if (clicar) c.on('click', function () { clicar(nm); });
        else c.bindPopup(rotulo(nm, f.properties || {}));
        var curto = D.todas ? nm.split(' · ').slice(1).join(' · ') || nm : nm;
        var pr = f.properties || {}, pq = pr.parcela_de && pr.parcela ? String(pr.parcela) : '';   // parcela de bloco dividido: só o número
        if (pq) curto = pq;
        var txtR = etiqueta ? etiqueta(curto, f.properties || {}) : esc(curto), pts = rotulosParte(f.geometry);
        if (pq) {
          c.bindTooltip(txtR, { permanent: true, direction: 'center', className: 'rot rot-parc' }); pqs.push(c);
          var kg = (D.todas ? nm.split(' · ')[0] + ' · ' : '') + pr.parcela_de, bb = c.getBounds();
          if (grpL[kg]) grpL[kg].b.extend(bb); else grpL[kg] = { t: String(pr.parcela_de), b: L.latLngBounds(bb.getSouthWest(), bb.getNorthEast()) };
          return;
        }
        if (pts.length <= 1 && !grupoParcelas(f.geometry)) { c.bindTooltip(txtR, { permanent: true, direction: 'center', className: 'rot' }); return; }
        // talhão em várias partes: o nome em cada parte (tocar no nome também seleciona o talhão)
        pts.forEach(function (pt) {
          var mk = L.marker([pt.y, pt.x], { icon: L.divIcon({ className: 'rot-ic', html: '<div class="rot" style="transform:translate(-50%,-50%);display:inline-block">' + txtR + '</div>', iconSize: [0, 0] }), keyboard: false });
          if (clicar) mk.on('click', function () { clicar(nm); });
          extras.push(mk);
        });
      }
    }).addTo(m);
    extras.forEach(function (mk) { m.camada.addLayer(mk); });
    // bloco dividido em parcelas: o nome do bloco uma vez no meio
    var blocos = Object.keys(grpL).map(function (k) {
      var mk = L.marker(grpL[k].b.getCenter(), { icon: L.divIcon({ className: 'rot-ic', html: '<div class="rot rot-bloco" style="transform:translate(-50%,-50%);display:inline-block">' + esc(grpL[k].t) + '</div>', iconSize: [0, 0] }), keyboard: false, interactive: false });
      m.camada.addLayer(mk); return mk;
    });
    if (pqs.length) numerosParcelas(m, pqs, blocos);
    mapas.push(m);
    return m;
  }
  function plantioDe(t) { return (D.plantio || []).filter(function (p) { return p.talhao === t; })[0] || null; }
  var NC = { soja: 'Soja', milho: 'Milho', algodao: 'Algodão', feijao: 'Feijão', sorgo: 'Sorgo', trigo: 'Trigo', pastagem: 'Pastagem', pousio: 'Pousio', outra: 'Outra' };

  function vistaMapas() {
    var vars = {}, haVar = {}, i = 0, areas = {};
    ((D.mapa && D.mapa.features) || []).forEach(function (f) { var q = f.properties || {}; if (q.nome) areas[q.nome] = (areas[q.nome] || 0) + (Number(q.area_ha) || 0); });
    (D.plantio || []).forEach(function (p) {
      var pts = p.partes && p.partes.length ? p.partes.map(function (x) { return [x.variedade, x.ha]; }) : [[p.variedade || (p.cultura ? NC[p.cultura] || p.cultura : ''), areas[p.talhao] || 0]];
      pts.forEach(function (x) { var k = x[0]; if (!k) return; if (!vars[k]) vars[k] = CORES[i++ % CORES.length]; haVar[k] = (haVar[k] || 0) + x[1]; });
    });
    var h = '<div class="tg"><button data-mm="var" class="' + (modoMapa === 'var' ? 'on' : '') + '">Variedade</button><button data-mm="area" class="' + (modoMapa === 'area' ? 'on' : '') + '">Áreas</button></div>' +
      '<div class="mapa-sat" id="mapaFaz"></div>';
    if (modoMapa === 'var') h += '<div class="leg">' + (Object.keys(vars).length ? Object.keys(vars).map(function (k) { return '<span><i style="background:' + vars[k] + '"></i>' + esc(k) + (haVar[k] ? ' · ' + n(haVar[k], 1) + ' ha' : '') + '</span>'; }).join('') + '<span><i style="background:#9AA5A0"></i>sem plantio</span>' : '<span>Plantio ainda não informado.</span>') + '</div>';
    else {
      var tot = Object.keys(areas).reduce(function (s, k) { return s + areas[k]; }, 0);
      h += '<div class="leg"><span><b>Área total: ' + n(tot, 1) + ' ha</b> · ' + Object.keys(areas).length + ' talhões</span></div>';
    }
    $('#conteudo').innerHTML = abas() + h;
    document.querySelectorAll('[data-mm]').forEach(function (b) { b.onclick = function () { modoMapa = b.dataset.mm; pintar(); }; });
    var divididos = {}; (D.mapaPartes || []).forEach(function (x) { divididos[x.properties.talhao] = 1; });
    var mm = desenharMapa($('#mapaFaz'), function (nm) {
      if (modoMapa === 'area') return { color: '#FFFFFF', weight: 2, fillColor: '#2FA05A', fillOpacity: 0.22 };
      if (divididos[nm]) return { color: '#FFFFFF', weight: 2, fillOpacity: 0 };   // as partes coloridas vão por baixo
      var p = plantioDe(nm), k = p ? (p.variedade || NC[p.cultura] || p.cultura) : '';
      return { color: '#FFFFFF', weight: 2, fillColor: vars[k] || '#9AA5A0', fillOpacity: 0.55 };
    }, function (nm, q) {
      var p = plantioDe(nm);
      return '<b>' + esc(nm) + '</b>' + (q.area_ha ? '<br>' + n(q.area_ha, 1) + ' ha' : '') +
        (p ? '<br>' + esc(NC[p.cultura] || p.cultura || '') + (p.partes && p.partes.length ? '<br>' + p.partes.map(function (x) { return esc(x.variedade) + ' · ' + n(x.ha, 1) + ' ha'; }).join('<br>') : p.variedade ? ' · ' + esc(p.variedade) : '') + (p.data_plantio ? '<br>plantio ' + dataBR(p.data_plantio) : '') : '');
    }, modoMapa === 'area' ? function (nm, q) { return esc(nm) + (q.area_ha ? '<small>' + n(q.area_ha, 1) + ' ha</small>' : ''); } : null);
    // talhão com mais de uma variedade: cada parte na cor da variedade, na proporção da área
    if (mm && modoMapa === 'var' && (D.mapaPartes || []).length) {
      L.geoJSON({ type: 'FeatureCollection', features: D.mapaPartes }, { interactive: false,
        style: function (f) { return { color: '#FFFFFF', weight: 1, dashArray: '4 3', fillColor: vars[f.properties.variedade] || '#9AA5A0', fillOpacity: 0.55 }; }
      }).addTo(mm).bringToBack();
    }
  }

  /* ---------- Início: tempo na fazenda, mercado e resumo da safra (dono/gerente) ---------- */
  var INI = { chave: '', dados: null, carregando: false, erro: '', loc: '' };
  function iniChave() { var f = $('#selFaz').value; return f + '|' + (f === '*' ? INI.loc : ''); }
  function iniCarregar() {
    var k = iniChave();
    if (INI.carregando || INI.chave === k) return;
    INI.carregando = true; INI.erro = '';
    var f = $('#selFaz').value;
    api('/api/portal/inicio?id=' + encodeURIComponent(f) + (f === '*' && INI.loc ? '&loc=' + encodeURIComponent(INI.loc) : ''))
      .then(function (r) { INI.dados = r; INI.chave = k; })
      .catch(function (e) { INI.erro = e.message; INI.chave = k; INI.dados = null; })
      .then(function () { INI.carregando = false; if (D && (eu.papel === 'operador' ? opAba === 'apl' : aba === 'inicio')) pintar(); });
  }
  var DIAS_S = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function diaSem(iso) { return DIAS_S[new Date(iso + 'T12:00:00Z').getUTCDay()]; }
  function linhaMini(l, cor) {
    if (!l || l.length < 2) return '';
    var mn = Math.min.apply(null, l), mx = Math.max.apply(null, l), rg = mx - mn || 1;
    return '<svg viewBox="0 0 100 26" preserveAspectRatio="none"><polyline fill="none" stroke="' + cor + '" stroke-width="2" vector-effect="non-scaling-stroke" points="' +
      l.map(function (v, i) { return (i / (l.length - 1) * 100).toFixed(1) + ',' + (23 - (v - mn) / rg * 20).toFixed(1); }).join(' ') + '"/></svg>';
  }
  function varTxt(v) { return v == null ? '' : '<em class="' + (v > 0 ? 'up' : v < 0 ? 'dn' : '') + '">' + (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + n(Math.abs(v), 1) + '%</em>'; }
  // cartão do tempo (Início e operador)
  function cartaoClima(compacto) {
    var I = INI.dados, c = I && I.clima;
    var sel = '';
    if (D && D.todas && eu.fazendas.length > 1) {
      sel = '<select id="iniLoc" aria-label="Fazenda do tempo">' + eu.fazendas.map(function (f) {
        return '<option value="' + esc(f.id) + '"' + (I && I.fazenda && I.fazenda.id === f.id ? ' selected' : '') + '>' + esc(f.nome) + '</option>'; }).join('') + '</select>';
    }
    var h = '<div class="ini-card clima"><div class="ini-ct"><h3>🌦️ Tempo ' + (I && I.fazenda && !sel ? 'na fazenda' : 'em') + '</h3>' + (sel || '<span>' + (c && c.agora ? 'agora ' + esc(c.agora.hora) : '') + '</span>') + '</div>';
    if (INI.carregando && !I) return h + '<div class="ini-vz">Carregando a previsão…</div></div>';
    if (!I || !I.local) return h + '<div class="ini-vz">' + (INI.erro ? esc(INI.erro) : 'Para ver o tempo, o consultor precisa cadastrar o mapa (KML) ou o município da fazenda.') + '</div></div>';
    if (!c || c.erro) return h + '<div class="ini-vz">' + esc((c && c.erro) || 'Previsão do tempo indisponível agora.') + '</div></div>';
    var a = c.agora;
    h += '<div class="ini-agora"><div class="ic">' + a.ic + '</div><div class="t">' + a.temp + '°</div><div class="d">' + esc(a.txt) + '<br>💧 ' + a.umid + '% · 🌬️ ' + a.vento + ' km/h' + (a.prob != null ? ' · ☔ ' + a.prob + '%' : '') + '</div></div>';
    h += '<div class="ini-dias">' + c.dias.map(function (d, i) {
      return '<div><span>' + (i === 0 ? 'hoje' : diaSem(d.d)) + '</span><i>' + d.ic + '</i><b>' + d.max + '°</b><small>' + d.min + '°</small><u>' + (d.mm >= 1 ? n(d.mm) + ' mm' : d.prob >= 40 ? d.prob + '%' : '0') + '</u></div>'; }).join('') + '</div>';
    var j = c.janela;
    if (j && j.horas.length) {
      h += '<div class="ini-jan"><span class="tr">🚜</span><div class="bar"><b>Pulverização ' + (j.hoje ? 'hoje' : 'amanhã') + ':</b> ' +
        (j.melhor ? 'boa das ' + ('0' + j.melhor.de).slice(-2) + 'h às ' + ('0' + j.melhor.ate).slice(-2) + 'h' : 'sem horário bom') +
        '<div class="hrs">' + j.horas.map(function (x) { return '<u class="' + x.st + '" title="' + x.h + 'h · vento ' + x.vento + ' km/h · ' + x.temp + '° · umid. ' + x.umid + '% · chuva ' + x.prob + '%"></u>'; }).join('') + '</div>' +
        '<div class="hx"><span>' + j.horas[0].h + 'h</span><span>' + j.horas[Math.floor(j.horas.length / 2)].h + 'h</span><span>' + j.horas[j.horas.length - 1].h + 'h</span></div>' +
        (compacto ? '' : '<small>verde = vento ' + c.limites.ventoMin + '–' + c.limites.vento + ' km/h, até ' + c.limites.temp + '°, umidade ' + c.limites.umid + '%+, sem chuva</small>') + '</div></div>';
    }
    if (I.local.fonte === 'municipio' && !compacto) h += '<div class="ini-pe">Local pelo município (' + esc(I.fazenda.municipio) + '). Com o mapa da fazenda fica mais preciso.</div>';
    return h + '</div>';
  }
  // fazenda na Bolívia: soja disponível em US$ por tonelada (San Ignacio), em saca e Chicago
  function cartaoMercadoBO(m) {
    var B = m.bolivia;
    var h = '<div class="ini-card"><div class="ini-ct"><h3>📈 Mercado</h3><span>' + (B ? 'hoje ' + dataBR(B.em) : '') + '</span></div><div class="ini-mk">';
    function cx(ic, tit, x, pre, suf, sub, grande) {
      if (!x || x.preco == null) return '';
      var cor = x.var > 0 ? '#2F9E5B' : x.var < 0 ? '#C62828' : '#6B7B72';
      return '<div class="ini-m' + (grande ? ' grande' : '') + '"><small>' + ic + ' ' + tit + '</small><b>' + pre + n(x.preco, 2) + '<span>' + suf + '</span></b>' + (x.var != null ? varTxt(x.var) : '') +
        (sub ? '<small class="ini-pr">' + sub + '</small>' : '') + (x.serie ? linhaMini(x.serie, cor) : '') + '</div>';
    }
    var Bs = m.dolar_bob;
    // soja disponível em destaque (quadro grande, linha inteira): US$/t, em saca e em bolivianos
    if (B) h += cx('🌱', 'Soja disponível · ' + (B.auto ? 'Bolívia' : esc(B.regiao) + ' · Bolívia'), B, 'US$ ', '/t',
      'US$ ' + n(B.sc, 2) + '/sc 60 kg' + (Bs ? ' · Bs ' + n(B.preco * Bs.preco) + '/t' : ''), true);
    h += cx('💵', 'Dólar → boliviano', Bs, 'Bs ', '') +
      cx('🏛️', 'Soja Chicago', m.cbot_soja, 'US$ ', '/bu') + cx('🏛️', 'Milho Chicago', m.cbot_milho, 'US$ ', '/bu') + '</div>';
    return h + '<div class="ini-pe">' + esc(m.fonte) + '.</div></div>';
  }
  function cartaoFormacaoBO(B, Bs) {
    if (B.auto) {   // disponível = Chicago em tonelada
      var cabA = '<button class="fp-cab" id="fpAbre" aria-expanded="' + FORM_AB + '"><span>💰 Soja disponível na fazenda</span><b>US$ ' + n(B.preco, 2) + '/t</b><i>▾</i></button>';
      if (!FORM_AB) return '<div class="ini-card fp-card">' + cabA + '</div>';
      return '<div class="ini-card fp-card aberto">' + cabA + '<div class="ini-ct" style="margin-top:10px"><h3>🧮 Como sai o preço</h3><span>' + dataBR(B.em) + '</span></div><div class="ini-fp">' +
        '<div><span>🏛️ Chicago hoje</span><b>US$ ' + n(B.cbot_hoje, 2) + '/bu</b></div>' +
        '<div><span>× 36,74 bushels por tonelada</span><b></b></div>' +
        '<div class="tot fz"><span>= Soja disponível</span><b>US$ ' + n(B.preco, 2) + '/t</b></div></div>' +
        '<div class="ini-fpc">Em saca: <b>US$ ' + n(B.sc, 2) + '/sc</b>' + (Bs ? '<br>Em bolivianos (dólar Bs ' + n(Bs.preco, 2) + '): <b>Bs ' + n(B.preco * Bs.preco) + '/t</b> · Bs ' + n(B.sc * Bs.preco, 2) + '/sc' : '') + '</div>' +
        '<div class="ini-pe">1 t = 36,74 bushels = 16,67 sacas de 60 kg. Atualiza sozinho com Chicago.</div></div>';
    }
    var cab = '<button class="fp-cab" id="fpAbre" aria-expanded="' + FORM_AB + '"><span>💰 Soja disponível na fazenda</span><b>US$ ' + n(B.preco, 2) + '/t</b><i>▾</i></button>';
    if (!FORM_AB) return '<div class="ini-card fp-card">' + cab + '</div>';
    var sinal = function (v) { return (v >= 0 ? '+ ' : '− ') + 'US$ ' + n(Math.abs(v), 2); };
    return '<div class="ini-card fp-card aberto">' + cab + '<div class="ini-ct" style="margin-top:10px"><h3>🧮 Preço da região</h3><span>' + dataBR(B.em) + '</span></div><div class="ini-fp">' +
      '<div><span>📍 Cotação informada em ' + esc(B.regiao) + ' <em>' + dataBR(B.ref_data) + '</em></span><b>US$ ' + n(B.ref_preco, 2) + '/t</b></div>' +
      '<div><span>🏛️ Chicago naquele dia (US$ ' + n(B.ref_cbot, 2) + '/bu)</span><b>US$ ' + n(B.ref_cbot_t, 2) + '/t</b></div>' +
      '<div><span>📏 Base da região (diferença para Chicago)</span><b>' + sinal(B.base_t) + '/t</b></div>' +
      '<div><span>🏛️ Chicago hoje (US$ ' + n(B.cbot_hoje, 2) + '/bu)</span><b>US$ ' + n(B.cbot_t, 2) + '/t</b></div>' +
      '<div class="tot fz"><span>= Disponível hoje</span><b>US$ ' + n(B.preco, 2) + '/t</b></div></div>' +
      '<div class="ini-fpc">Nos próximos dias o preço acompanha Chicago mantendo essa base, até o consultor informar uma cotação nova. Em saca: <b>US$ ' + n(B.sc, 2) + '/sc</b>.' +
        (Bs ? '<br>Em bolivianos (dólar Bs ' + n(Bs.preco, 2) + '): <b>Bs ' + n(B.preco * Bs.preco) + '/t</b> · Bs ' + n(B.sc * Bs.preco, 2) + '/sc' : '') + '</div>' +
      '<div class="ini-pe">1 t = 36,74 bushels = 16,67 sacas de 60 kg.</div></div>';
  }
  function cartaoMercado() {
    var m = INI.dados && INI.dados.mercado;
    if (m && m.pais === 'BO') return cartaoMercadoBO(m);
    var h = '<div class="ini-card"><div class="ini-ct"><h3>📈 Mercado</h3><span>' + (m && m.soja ? 'fechamento ' + dataBR(m.soja.em) : '') + '</span></div>';
    if (INI.carregando && !INI.dados) return h + '<div class="ini-vz">Carregando…</div></div>';
    if (!m) return h + '<div class="ini-vz">Cotações indisponíveis agora.</div></div>';
    function caixa(ic, tit, x, pre, suf, casas, sub) {
      if (!x) return '';
      var cor = x.var > 0 ? '#2F9E5B' : x.var < 0 ? '#C62828' : '#6B7B72';
      return '<div class="ini-m"><small>' + ic + ' ' + tit + '</small><b>' + pre + n(x.preco, casas) + (suf ? '<span>' + suf + '</span>' : '') + '</b>' + varTxt(x.var) +
        (sub ? '<small class="ini-pr">' + sub + '</small>' : '') + linhaMini(x.serie, cor) + '</div>';
    }
    // preço da região (calibrado com cotação real): disponível e futuro junto das cotações
    var Cb = m.formacao && m.formacao.calib, cd = Cb && Cb.disp, cf = Cb && Cb.futuro;
    var dAno2 = function (i) { return i.slice(8, 10) + '/' + i.slice(5, 7) + '/' + i.slice(2, 4); };
    var hReg = (cd ? caixa('🌱', 'Soja disponível', cd, 'R$ ', '', 2, '📍 ' + esc(cd.municipio) + (cd.km > 15 ? ' · ' + cd.km + ' km' : '')) : '') +
      (cf ? caixa('🗓️', 'Soja futuro ' + dAno2(cf.venc), { preco: cf.usd, var: cf.var, serie: cf.serie }, 'US$ ', '', 2, cf.brl ? '<b>R$ ' + n(cf.brl, 2) + '</b>/sc' : '') : '');
    // prêmio no porto: sobe ou desce (em centavos de dólar por bushel)
    var Pr = m.premio, hPr = '';
    if (Pr) {
      var dc = Pr.dif != null ? Math.round(Pr.dif * 100) : null, corP = dc > 0 ? '#2F9E5B' : dc < 0 ? '#C62828' : '#6B7B72';
      hPr = '<div class="ini-m"><small>⚓ Prêmio ' + esc(Pr.porto) + '</small><b>' + (Pr.valor >= 0 ? '+' : '−') + n(Math.abs(Pr.valor), 2) + '<span> US$/bu</span></b>' +
        (dc != null ? '<em class="' + (dc > 0 ? 'up' : dc < 0 ? 'dn' : '') + '">' + (dc > 0 ? '▲ subiu ' : dc < 0 ? '▼ caiu ' : '= ') + (dc ? Math.abs(dc) + ' ¢' : 'igual') + '</em>' : '') +
        '<small class="ini-pr">porto R$ ' + n(Pr.preco_porto, 2) + ' · ' + dataBR(Pr.em) + '</small>' + linhaMini(Pr.serie, corP) + '</div>';
    }
    h += '<div class="ini-mk">' + caixa('💵', 'Dólar', m.dolar, 'R$ ', '', 2) + hReg + hPr +
      caixa('🌱', 'Soja · sc 60 kg', m.soja, 'R$ ', '', 2, m.soja ? '📍 ' + esc(m.soja.praca) + (m.soja.km > 15 ? ' · ' + m.soja.km + ' km' : '') : '') +
      caixa('🌽', 'Milho · sc 60 kg', m.milho, 'R$ ', '', 2, m.milho ? '📍 ' + esc(m.milho.praca) + (m.milho.km > 15 ? ' · ' + m.milho.km + ' km' : '') : '') +
      caixa('🏛️', 'Soja Chicago', m.cbot_soja, 'US$ ', '/bu', 2) + caixa('🏛️', 'Milho Chicago', m.cbot_milho, 'US$ ', '/bu', 2) + '</div>';
    if (!m.soja && !m.milho) h += '<div class="ini-pe">Preço da praça aparece quando a fazenda tiver mapa (KML) ou município cadastrado.</div>';
    return h + '<div class="ini-pe">' + esc(m.fonte) + '. Praça mais perto da fazenda.</div></div>';
  }
  // formação do preço da soja: Chicago + prêmio do porto × dólar − frete = valor na fazenda
  var FRETE_ED = false, FORM_AB = false;
  function cartaoFormacao() {
    var m = INI.dados && INI.dados.mercado, F = m && m.formacao;
    if (m && m.pais === 'BO') return m.bolivia ? cartaoFormacaoBO(m.bolivia, m.dolar_bob) : '';
    if (!F) return '';
    var sinal = function (v, c) { return (v >= 0 ? '+ ' : '− ') + n(Math.abs(v), c); };
    var venda = F.venda != null ? F.venda : F.fazenda;
    var C = F.calib || {}, fut = C.futuro, dAno = function (i) { return i ? i.slice(8, 10) + '/' + i.slice(5, 7) + '/' + i.slice(2, 4) : ''; };
    var mesC = { F: 'jan', H: 'mar', K: 'mai', N: 'jul', Q: 'ago', U: 'set', X: 'nov' };
    var linhaFut = fut ? '<div class="fp-fut"><span>🗓️ Futuro · entrega ' + dAno(fut.venc) + (fut.regiao ? ' · ' + esc((fut.regiao.comprador ? fut.regiao.comprador + ' ' : '') + fut.regiao.municipio) : '') + '<small>' + (fut.regiao ? 'cotação de ' + dAno(fut.regiao.data) + ' (R$ ' + n(fut.regiao.brl_ref, 2) + '), acompanha Chicago e o dólar · ' : '') + 'base ' + sinal(fut.base, 2) + ' US$/bu sobre Chicago ' + (mesC[fut.contrato.charAt(2)] || '') + '/' + fut.contrato.slice(3, 5) +
      ' (US$ ' + n(fut.cbot_hoje, 2) + ')' + (fut.brl ? ' · dólar a termo ' + sinal(fut.prem, 1) + '%' : '') + '</small></span><b>US$ ' + n(fut.usd, 2) + (fut.brl ? '<br>R$ ' + n(fut.brl, 2) : '') + '<small>/sc</small></b></div>' : '';
    var cab = '<button class="fp-cab" id="fpAbre" aria-expanded="' + FORM_AB + '"><span>💰 ' + (C.disp ? 'Soja disponível na fazenda' : F.venda != null ? 'Soja na fazenda (venda estimada)' : 'Soja na fazenda (paridade)') + '</span><b>R$ ' + n(venda, 2) + '/sc</b><i>▾</i></button>';
    if (!FORM_AB) return '<div class="ini-card fp-card">' + cab + '</div>';
    if (C.disp && C.disp.auto) {   // região da praça: preço do dia do sindicato/cooperativa
      var D3 = C.disp;
      return '<div class="ini-card fp-card aberto">' + cab + '<div class="ini-ct" style="margin-top:10px"><h3>🧮 Preço da região</h3><span>praça ' + dataBR(D3.data) + '</span></div><div class="ini-fp">' +
        '<div class="tot fz"><span>📍 Disponível em ' + esc(D3.municipio) + '</span><b>R$ ' + n(D3.preco, 2) + '/sc</b></div>' +
        (D3.porto_hoje ? '<div><span>⚓ Porto de ' + esc(D3.porto) + ' hoje</span><b>R$ ' + n(D3.porto_hoje, 2) + '/sc</b></div>' : '') + linhaFut + '</div>' +
        '<div class="ini-fpc">📍 Preço do dia do sindicato/cooperativa de <b>' + esc(D3.municipio) + '</b> (' + dataBR(D3.data) + ')' +
        (D3.km > 15 ? ' · fazenda a ' + n(D3.km) + ' km' : '') + '. Atualiza sozinho todo dia útil.</div>' +
        '<div class="ini-pe">Fonte: Notícias Agrícolas (sindicatos e cooperativas). Chicago US$ ' + n(F.cbot, 2) + '/bu · dólar R$ ' + n(F.dolar, 2) + '.</div></div>';
    }
    if (C.disp) {   // calibrado com a cotação real da região
      var D2 = C.disp;
      return '<div class="ini-card fp-card aberto">' + cab + '<div class="ini-ct" style="margin-top:10px"><h3>🧮 Preço da região</h3><span>porto ' + dataBR(D2.porto_em) + '</span></div><div class="ini-fp">' +
        '<div><span>⚓ Preço no porto de ' + esc(D2.porto) + ' hoje</span><b>R$ ' + n(D2.porto_hoje, 2) + '/sc</b></div>' +
        '<div><span>📍 Diferença da região <em>calibrada</em></span><b>' + sinal(D2.dif, 2) + '/sc</b></div>' +
        '<div class="tot fz"><span>= Disponível na fazenda</span><b>R$ ' + n(D2.preco, 2) + '/sc</b></div>' + linhaFut + '</div>' +
        '<div class="ini-fpc">📍 Calibrado com a cotação de <b>' + esc(D2.municipio) + '</b>: R$ ' + n(D2.preco_ref, 2) + ' em ' + dataBR(D2.data) + ' (porto R$ ' + n(D2.porto_ref, 2) + ' naquele dia)' +
        (D2.km > 15 ? ' · fazenda a ' + n(D2.km) + ' km' : '') + '.' +
        (D2.ajuste_frete ? '<br>Ajuste pela distância até o porto: <b>' + sinal(D2.ajuste_frete, 2) + '/sc</b> (' + (D2.ajuste_frete > 0 ? 'fazenda mais perto do porto' : 'fazenda mais longe do porto') + ' que ' + esc(D2.municipio) + ')' : '') +
        '<br>O preço acompanha o porto todo dia mantendo essa diferença' + (fut ? '; o futuro acompanha Chicago e o dólar mantendo a base' : '') + '.' +
        (F.praca ? '<br>Praça de ' + esc(F.praca.nome) + ' hoje: R$ ' + n(F.praca.preco, 2) + '/sc' : '') + '</div>' +
        '<div class="ini-pe">Chicago US$ ' + n(F.cbot, 2) + '/bu · prêmio do porto ' + sinal(F.premio, 2) + ' US$/bu · dólar R$ ' + n(F.dolar, 2) + '. Com a cotação real da região, frete, custos e margem já estão dentro da diferença calibrada.</div></div>';
    }
    var h = '<div class="ini-card fp-card aberto">' + cab + '<div class="ini-ct" style="margin-top:10px"><h3>🧮 Da bolsa à fazenda</h3><span>' + dataBR(F.porto.em) + '</span></div><div class="ini-fp">' +
      '<div><span>🏛️ Chicago</span><b>US$ ' + n(F.cbot, 2) + '/bu</b></div>' +
      '<div><span>⚓ Prêmio no porto (' + esc(F.porto.nome) + ')</span><b>' + sinal(F.premio, 2) + ' US$/bu</b></div>' +
      '<div><span>💵 Dólar</span><b>× R$ ' + n(F.dolar, 2) + '</b></div>' +
      '<div class="tot"><span>= Preço no porto de ' + esc(F.porto.nome) + '</span><b>R$ ' + n(F.porto.preco, 2) + '/sc</b></div>' +
      '<div><span>🚛 Frete até o porto · R$ ' + n(F.frete.rt) + '/t' + (F.frete.estimado ? ' <em>estimado ~' + n(F.frete.km) + ' km</em>' : '') +
        ' <button class="ini-lk" id="fpEd">' + (FRETE_ED ? 'fechar' : 'alterar') + '</button></span><b>− R$ ' + n(F.frete.sc, 2) + '/sc</b></div>';
    if (FRETE_ED) {
      h += '<div class="ini-fed"><label>Frete real (R$ por tonelada)<input id="fpRt" inputmode="decimal" placeholder="ex.: ' + n(F.frete.rt_estimado) + '" value="' + (F.frete.estimado ? '' : n(F.frete.rt, 2)) + '"></label>' +
        '<label>Porto<select id="fpPorto">' + F.portos.map(function (p) { return '<option' + (p === F.porto.nome ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select></label>' +
        '<button class="btn" id="fpSalva">Salvar frete</button>' + (F.frete.estimado ? '' : '<button class="ini-lk" id="fpEst">voltar ao estimado (R$ ' + n(F.frete.rt_estimado) + '/t)</button>') + '</div>';
    }
    if (F.venda != null) {
      h += '<div class="tot"><span>= Paridade de exportação na fazenda</span><b>R$ ' + n(F.fazenda, 2) + '/sc</b></div>' +
        '<div><span>🏢 Custos e margem da região <em>porto, impostos, armazém, trade</em></span><b>− R$ ' + n(F.custos.sc, 2) + '/sc</b></div>' +
        '<div class="tot fz"><span>= Preço estimado de venda na fazenda</span><b>R$ ' + n(F.venda, 2) + '/sc</b></div>' + linhaFut + '</div>';
    } else h += '<div class="tot fz"><span>= Paridade de exportação na fazenda</span><b>R$ ' + n(F.fazenda, 2) + '/sc</b></div></div>';
    if (F.praca) {
      var d = F.praca.dif;
      h += '<div class="ini-fpc">📍 Praça de <b>' + esc(F.praca.nome) + '</b>' + (F.praca.km > 15 ? ' (' + n(F.praca.km) + ' km)' : '') + ' hoje: <b>R$ ' + n(F.praca.preco, 2) + '/sc</b>' +
        (F.custos ? '<br>Paridade lá: R$ ' + n(F.custos.paridade_praca, 2) + ' − R$ ' + n(F.praca.preco, 2) + ' pagos = <b>R$ ' + n(F.custos.sc, 2) + '/sc</b> de custos e margem' : '') +
        (F.venda != null && Math.abs(d) >= 0.5 ? '<br>A praça paga <b class="' + (d < 0 ? 'dn' : 'up') + '">R$ ' + n(Math.abs(d), 2) + (d < 0 ? ' a menos' : ' a mais') + '</b> que o estimado para a fazenda' + (d > 0 ? ' (está mais perto do porto)' : '') : '') +
        '<br>Base local: <b>' + sinal(F.praca.base, 2) + ' US$/bu</b> sobre Chicago</div>';
    }
    return h + '<div class="ini-pe">1 saca = 60 kg = 2,2046 bushels · 1 t = 16,67 sacas. O prêmio sai do preço do porto do dia. ' +
      (F.custos ? 'Os custos e a margem da região saem da praça: o que ela paga a menos que a paridade de exportação dela. ' : '') +
      (F.frete.estimado ? 'Frete estimado pela distância (~R$ 0,16 por t·km): toque em "alterar" e coloque o frete real.' : 'Frete informado' + (F.frete.por ? ' por ' + esc(F.frete.por) : '') + (F.frete.em ? ' em ' + dataBR(F.frete.em) : '') + '.') + '</div></div>';
  }
  function ligarFormacao() {
    var ab = document.getElementById('fpAbre'); if (ab) ab.onclick = function () { FORM_AB = !FORM_AB; if (!FORM_AB) FRETE_ED = false; pintar(); };
    var ed = document.getElementById('fpEd'); if (ed) ed.onclick = function () { FRETE_ED = !FRETE_ED; pintar(); };
    var sv = document.getElementById('fpSalva'), es = document.getElementById('fpEst');
    function salvar(rt) {
      var fid = INI.dados && INI.dados.fazenda && INI.dados.fazenda.id;
      api('/api/portal/frete', { id: fid, rt: rt, porto: document.getElementById('fpPorto').value })
        .then(function () { toast('Frete salvo'); FRETE_ED = false; INI.chave = ''; iniCarregar(); })
        .catch(function (e) { toast(e.message); });
    }
    if (sv) sv.onclick = function () { var v = document.getElementById('fpRt').value.trim(); if (!v) { toast('Informe o frete em R$ por tonelada'); return; } salvar(v); };
    if (es) es.onclick = function () { salvar(''); };
  }

  /* ---------- chuva dos próximos 15 dias + mapa da chuva (dono/gerente; atualiza todo dia às 4h30 de MT) ---------- */
  var CHV = { chave: '', dados: null, carregando: false, aberto: false, modo: 'dia', dia: 0, play: null, mapa: null, canvas: null };
  function chvCarregar() {
    var k = iniChave();
    if (CHV.carregando || CHV.chave === k) return;
    CHV.carregando = true;
    var f = $('#selFaz').value;
    api('/api/portal/chuva?id=' + encodeURIComponent(f) + (f === '*' && INI.loc ? '&loc=' + encodeURIComponent(INI.loc) : ''))
      .then(function (r) { CHV.dados = r; }).catch(function () { CHV.dados = null; })
      .then(function () { CHV.chave = k; CHV.carregando = false; if (D && aba === 'inicio') pintar(); });
  }
  var ESC_CHUVA = [[1, [189, 189, 189]], [5, [155, 226, 155]], [10, [46, 170, 60]], [13, [11, 107, 43]], [17, [30, 63, 216]], [20, [46, 123, 255]], [30, [143, 214, 255]],
    [40, [247, 243, 194]], [50, [255, 176, 0]], [70, [255, 106, 0]], [120, [227, 26, 28]], [180, [255, 179, 217]], [270, [142, 92, 255]]];
  // acumulado (7 e 15 dias): mesmas cores numa escala até 500 mm (senão fica tudo vermelho na época das chuvas)
  var LIM_15 = [3, 10, 20, 30, 45, 60, 80, 110, 150, 200, 280, 380, 500];
  function limites() { return CHV.modo !== 'dia' ? LIM_15 : ESC_CHUVA.map(function (x) { return x[0]; }); }   // 7 e 15 dias: até 500 mm
  function rotulosEscala() {   // números da régua embaixo do mapa, cada um embaixo da sua cor (cor k em k×8%, a última em 100%)
    var l = limites();
    return [0, 2, 4, 6, 8, 10, 12].map(function (k, i, a) {
      var pos = k === 12 ? 100 : k * 8, ali = i === 0 ? 'left:0' : i === a.length - 1 ? 'right:0' : 'left:' + pos + '%;transform:translateX(-50%)';
      return '<span style="' + ali + '">' + (i === 0 ? '&lt;' : '') + l[k] + (i === a.length - 1 ? '+ mm' : '') + '</span>';
    }).join('');
  }
  function corChuva(v) {
    var L = limites();
    if (v < L[0]) return null;
    for (var i = 1; i < ESC_CHUVA.length; i++) if (v <= L[i]) {
      var t = (v - L[i - 1]) / (L[i] - L[i - 1]);
      return ESC_CHUVA[i - 1][1].map(function (c, j) { return Math.round(c + (ESC_CHUVA[i][1][j] - c) * t); });
    }
    return ESC_CHUVA[ESC_CHUVA.length - 1][1];
  }
  function cartaoChuva() {
    chvCarregar();
    var C = CHV.dados, P = C && C.ponto;
    if (!C || C.erro === 'sem local') return '';
    if (!P) return CHV.carregando ? '<div class="ini-card"><div class="ini-ct"><h3>🌧️ Chuva nos próximos 15 dias</h3></div><div class="ini-vz">Carregando…</div></div>' : '';
    var prov = P.dias.filter(function (x) { return x.p1 >= 70; }).length, prox = P.dias.filter(function (x) { return x.p5 >= 50; })[0];
    var h = '<div class="ini-card chv aberto"><div class="ini-ct"><h3>🌧️ Chuva e mapa · próximos 15 dias</h3></div>';
    h += '<div class="chv-chips"><span>Acumulado 15 dias: <b>~' + n(P.acc[1]) + ' mm</b> (' + n(P.acc[0]) + ' a ' + n(P.acc[2]) + ')</span><span>' + prov + ' dias com chuva provável</span>' +
      (prox ? '<span>1ª chuva ≥ 5 mm: <b>' + dataBR(prox.d) + '</b> (' + prox.p5 + '%)</span>' : '<span>sem chuva ≥ 5 mm provável</span>') + '</div>';
    var M = C.mapa;
    if (M && M.v && M.v.length) {
      h += '<div class="chv-bloco" id="chvBloco"><div class="chv-cheia-cab"><b>🌧️ Mapa da chuva</b><span class="chv-cab-bt"><button id="chvExp" class="chv-exp" aria-label="Exportar vídeo ou GIF" title="Exportar vídeo ou GIF">' + (window.ExportaChuva ? ExportaChuva.icone : '⤓') + '</button><button id="chvSai" aria-label="Fechar tela cheia">✕</button></span></div>' +
        '<div class="chv-seg">' + [['dia', 'Dia a dia'], ['a7', '7 dias'], ['a15', '15 dias']].map(function (x) {
        return '<button data-chvm="' + x[0] + '" class="' + (CHV.modo === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="chv-mapa"><div id="chvMapa"></div><div class="chv-tit" id="chvTit"></div><div class="chv-dia" id="chvDia"></div>' +
        '<div class="chv-logo" aria-label="AMVS"><img src="/icon-192.png" alt=""><b>AMVS</b></div>' +
        '<button class="chv-fs" id="chvFs" aria-label="Tela cheia" title="Tela cheia">⛶</button></div>' +
        '<div class="chv-esc"></div><div class="chv-escx" id="chvEscx">' + rotulosEscala() + '</div>' +
        '<div class="chv-ctrl' + (CHV.modo === 'dia' ? '' : ' oculto') + '" id="chvCtrl"><button id="chvPlay" aria-label="Animar">▶</button><input type="range" id="chvSl" min="0" max="' + (M.v.length - 1) + '" value="' + CHV.dia + '"></div></div>';
    }
    var em = new Date(P.gerado_em);
    return h + '<div class="ini-pe chv-pe">🌍 <b>Modelo europeu (ECMWF)</b> · atualizado ' + em.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }) +
      ' · atualiza todo dia de manhã cedo</div></div>';
  }
  // camada da chuva: canvas no mapa (projeção do mapa), bordas que somem, textura de nuvem que anda com o tempo
  var CanvasCamada = window.L && L.ImageOverlay.extend({
    _initImage: function () {
      var el = this._image = this._url;
      L.DomUtil.addClass(el, 'leaflet-image-layer');
      if (this._zoomAnimated) L.DomUtil.addClass(el, 'leaflet-zoom-animated');
      el.onselectstart = L.Util.falseFn; el.onmousemove = L.Util.falseFn;
    }
  });
  var RUIDO = (function () { var a = [], s = 7; for (var i = 0; i < 64 * 64; i++) { s = (s * 16807) % 2147483647; a.push(s / 2147483647); } return a; })();
  function ruido(x, y) {
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    function r(i, j) { return RUIDO[((j & 63) * 64) + (i & 63)]; }
    return r(x0, y0) * (1 - fx) * (1 - fy) + r(x0 + 1, y0) * fx * (1 - fy) + r(x0, y0 + 1) * (1 - fx) * fy + r(x0 + 1, y0 + 1) * fx * fy;
  }
  function merc(la) { var r = la * Math.PI / 180; return Math.log(Math.tan(Math.PI / 4 + r / 2)); }
  function chvDesenhar(t) {
    var M = CHV.dados && CHV.dados.mapa, cv = CHV.canvas; if (!M || !cv) return;
    var np = M.nlat * M.nlon, G = new Array(np), i, d;
    if (CHV.modo === 'dia') {
      var d0 = Math.floor(t), d1 = Math.min(M.v.length - 1, d0 + 1), f = t - d0;
      for (i = 0; i < np; i++) G[i] = (M.v[d0][i] || 0) * (1 - f) + (M.v[d1][i] || 0) * f;
    } else {
      var nd = Math.min(M.v.length, CHV.modo === 'a7' ? 7 : 15);
      for (i = 0; i < np; i++) { var s = 0; for (d = 0; d < nd; d++) s += M.v[d][i] || 0; G[i] = s; }
    }
    var cw = cv.width, ch = cv.height, cx = cv.getContext('2d'), im = cx.createImageData(cw, ch), fz = cw / 220;   // fz: canvas maior (exportar) = mesma textura, mais nítida
    var m1 = merc(M.la1), m0 = merc(M.la0), dx = CHV.modo === 'dia' ? t * 2.2 : 0, dy = CHV.modo === 'dia' ? -t * 1.3 : 0;
    function g(a, b) { a = a < 0 ? 0 : a > M.nlat - 1 ? M.nlat - 1 : a; b = b < 0 ? 0 : b > M.nlon - 1 ? M.nlon - 1 : b; return G[a * M.nlon + b]; }
    for (var y = 0; y < ch; y++) {
      var la = Math.atan(Math.sinh(m1 - (y + 0.5) / ch * (m1 - m0))) * 180 / Math.PI;   // linha da tela → latitude (Mercator)
      var fa = (M.la1 - la) / M.passo, a0 = Math.floor(fa), ta = fa - a0;
      var ey = Math.min(y, ch - 1 - y) / (ch * 0.12);
      for (var x = 0; x < cw; x++) {
        var fb = (x + 0.5) / cw * (M.nlon - 1), b0 = Math.floor(fb), tb = fb - b0;
        var v = g(a0, b0) * (1 - ta) * (1 - tb) + g(a0 + 1, b0) * ta * (1 - tb) + g(a0, b0 + 1) * (1 - ta) * tb + g(a0 + 1, b0 + 1) * ta * tb;
        if (v < 1) continue;
        var nz = 0.65 * ruido(x / (9 * fz) + dx, y / (9 * fz) + dy) + 0.35 * ruido(x / (4 * fz) - dx * 1.6, y / (4 * fz) + dy * 1.4);   // nuvem: duas escalas
        var vv = v * (CHV.modo === 'dia' ? 0.7 + 0.6 * nz : 0.94 + 0.12 * nz), c = corChuva(vv);   // no acumulado a textura quase não mexe no valor
        if (!c) continue;
        var ex = Math.min(x, cw - 1 - x) / (cw * 0.12), borda = Math.min(1, ex, ey);   // bordas somem aos poucos
        var al = Math.min(1, (vv - 0.8) / 4) * (0.72 + 0.28 * nz) * borda * borda * 240;   // nuvem mais densa
        var o = (y * cw + x) * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = al;
      }
    }
    cx.putImageData(im, 0, 0);
    var di = Math.min(M.v.length - 1, Math.round(t)), nd2 = Math.min(M.v.length, CHV.modo === 'a7' ? 7 : 15);
    $('#chvTit').innerHTML = CHV.modo === 'dia' ? 'Chuva prevista<br>no dia (mm)' : 'Acumulado<br>' + dataBR(M.datas[0]) + ' a ' + dataBR(M.datas[nd2 - 1]);
    $('#chvDia').textContent = CHV.modo === 'dia' ? dataBR(M.datas[di]) : (CHV.modo === 'a7' ? '7 dias' : '15 dias');
    var ex = document.getElementById('chvEscx'); if (ex) ex.innerHTML = rotulosEscala();
  }
  function chvParar() { if (CHV.play) { cancelAnimationFrame(CHV.play); CHV.play = null; } var pl = document.getElementById('chvPlay'); if (pl) pl.textContent = '▶'; }
  function ligarChuva() {
    document.body.classList.remove('sem-rolar');
    chvParar();
    CHV.mapa = null; CHV.canvas = null;
    var el = document.getElementById('chvMapa');
    if (!el || !window.L || !CanvasCamada) return;
    var P = CHV.dados.ponto, M = CHV.dados.mapa;
    CHV.mapa = L.map(el, { zoomControl: false, attributionControl: false, scrollWheelZoom: false }).setView([P.lat || -14, P.lon || -54], 4);
    mapas.push(CHV.mapa);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 10, crossOrigin: true }).addTo(CHV.mapa);
    // divisas dos estados e dos países (com os nomes) por cima da chuva
    CHV.mapa.createPane('limites'); CHV.mapa.getPane('limites').style.zIndex = 450; CHV.mapa.getPane('limites').style.pointerEvents = 'none';
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 10, pane: 'limites', crossOrigin: true }).addTo(CHV.mapa);
    // divisas dos estados (linhas do Brasil guardadas no próprio app)
    var mp = CHV.mapa;
    (window.UFS_GEO ? Promise.resolve(window.UFS_GEO) : fetch('/portal/ufs.json').then(function (r) { return r.json(); }).then(function (g) { window.UFS_GEO = g; return g; }))
      .then(function (g) { if (CHV.mapa === mp) L.geoJSON(g, { pane: 'limites', interactive: false, style: { color: '#FFFFFF', weight: 1.1, opacity: 0.85 } }).addTo(mp); }).catch(function () {});
    CHV.canvas = document.createElement('canvas'); CHV.canvas.width = 220; CHV.canvas.height = 240; CHV.canvas.className = 'chv-cv';
    new CanvasCamada(CHV.canvas, [[M.la0, M.lo0], [M.la1, M.lo1]], { interactive: false }).addTo(CHV.mapa);
    if (P.lat) L.circleMarker([P.lat, P.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#C62828', fillOpacity: 1 }).addTo(CHV.mapa).bindTooltip(esc(CHV.dados.fazenda.nome));
    chvDesenhar(CHV.dia);
    document.querySelectorAll('[data-chvm]').forEach(function (b) { b.onclick = function () {
      CHV.modo = b.dataset.chvm; chvParar();
      document.querySelectorAll('[data-chvm]').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#chvCtrl').classList.toggle('oculto', CHV.modo !== 'dia');
      chvDesenhar(CHV.dia);
    }; });
    var bloco = document.getElementById('chvBloco'), mp2 = CHV.mapa;
    function cheia(sim) {
      bloco.classList.toggle('cheia', sim); document.body.classList.toggle('sem-rolar', sim);
      setTimeout(function () { try { mp2.invalidateSize(); } catch (e) {} }, 60);
    }
    var fs = document.getElementById('chvFs'), sai = document.getElementById('chvSai');
    if (fs) fs.onclick = function () { cheia(!bloco.classList.contains('cheia')); };
    if (sai) sai.onclick = function () { cheia(false); };
    // exportar a animação (vídeo ou GIF): ícone pequeno só na tela cheia
    var exb = document.getElementById('chvExp');
    if (exb) exb.onclick = function () {
      if (!window.ExportaChuva) return;
      chvParar();
      var modo0 = CHV.modo, dia0 = CHV.dia, em0 = new Date(CHV.dados.ponto.gerado_em || M.gerado_em || Date.now());
      ExportaChuva.abrir({ mapa: CHV.mapa, cont: el, canvas: CHV.canvas, n: M.v.length, datas: M.datas, local: CHV.dados.fazenda.nome,
        atualizado: em0.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }),
        pontos: P.lat ? [{ lat: P.lat, lon: P.lon, nome: CHV.dados.fazenda.nome }] : [],
        desenhar: function (t) { CHV.modo = 'dia'; chvDesenhar(t); },
        restaurar: function () { CHV.modo = modo0; CHV.dia = dia0; chvDesenhar(CHV.dia); } });
    };
    var sl = document.getElementById('chvSl'), pl = document.getElementById('chvPlay');
    if (sl) sl.oninput = function () { chvParar(); CHV.dia = Number(sl.value); chvDesenhar(CHV.dia); };
    // ▶: um dia vira o outro aos poucos (~1,4 s por dia), como a chuva andando
    if (pl) pl.onclick = function () {
      if (CHV.play) { chvParar(); return; }
      pl.textContent = '❚❚';
      var ult = 0, n = M.v.length;
      function passo(ts) {
        if (!document.getElementById('chvSl')) { CHV.play = null; return; }
        if (ts - ult > 50) {
          CHV.dia = ult ? CHV.dia + (ts - ult) / 1400 : CHV.dia; ult = ts;
          if (CHV.dia > n - 1) CHV.dia = 0;
          sl.value = Math.floor(CHV.dia); chvDesenhar(CHV.dia);
        }
        CHV.play = requestAnimationFrame(passo);
      }
      CHV.play = requestAnimationFrame(passo);
    };
  }

  function resumoAplic() {
    var hj = hoje(), sem = somaDias(hj, 7), l = [];
    (D.aplicacoes || []).forEach(function (a) {
      if (a.status === 'aplicada') return;
      l.push({ a: a, d: a.data || '', pend: a.tal.filter(function (t) { return !t.feito; }) });
    });
    l.sort(function (x, y) { return (x.d || '9') < (y.d || '9') ? -1 : 1; });
    var at = l.filter(function (x) { return x.d && x.d < hj; }).length, ho = l.filter(function (x) { return x.d === hj; }).length,
      se = l.filter(function (x) { return x.d > hj && x.d <= sem; }).length;
    var feitos = 0, haF = 0, ini7 = somaDias(hj, -6);
    (D.aplicacoes || []).forEach(function (a) { a.tal.forEach(function (t) { if (t.feito && t.feito >= ini7 && t.feito <= hj) { feitos++; haF += t.ha; } }); });
    return { lista: l, at: at, ho: ho, se: se, feitos: feitos, haF: haF };
  }
  function chuvaNo(d) {
    var c = INI.dados && INI.dados.clima, x = c && c.dias ? c.dias.filter(function (y) { return y.d === d; })[0] : null;
    return x && (x.mm >= 5 || x.prob >= 60) ? x : null;
  }
  function vistaInicio() {
    iniCarregar();
    var g = D.graf || {}, hj = hoje();
    var pl = (g.linha || []).reduce(function (s, x) { return s + x.ha; }, 0), pc = g.total_ha ? pl / g.total_ha * 100 : 0;
    var plHoje = (g.linha || []).filter(function (x) { return x.d === hj; }).reduce(function (s, x) { return s + x.ha; }, 0);
    var nd = (g.linha || []).length;
    var nome = D.todas ? 'Todas as fazendas' : D.fazenda.nome;
    var hr = new Date().getHours(), sau = hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';
    var dt = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    var ag = INI.dados && INI.dados.clima && INI.dados.clima.agora;
    var h = abas() + '<div class="ini-ola"><div><b>' + sau + ' 👋</b>' + esc(nome) + ' · ' + esc(dt) + ' · safra ' + esc(D.safra || '') + '</div>' +
      (ag ? '<span class="ini-agora-mini">' + ag.ic + ' <b>' + ag.temp + '°</b></span>' : '') + '</div>';
    var hTopo = h, secao = function (t) { return '<div class="ini-sec">' + t + '</div>'; }; h = '';
    // plantio e colheita
    var pv = (g.prev || []), prox = pv.filter(function (x) { return !x.col && x.d >= hj; }).map(function (x) { return x.d; }).sort()[0];
    var semanas = {}; pv.forEach(function (x) { var dd = new Date(x.d + 'T12:00:00Z'); dd.setUTCDate(dd.getUTCDate() - ((dd.getUTCDay() + 6) % 7)); var k = dd.toISOString().slice(0, 10); semanas[k] = (semanas[k] || 0) + x.ha; });
    var pico = Object.keys(semanas).sort(function (a, b) { return semanas[b] - semanas[a]; })[0];
    var totPv = pv.reduce(function (s, x) { return s + x.ha; }, 0);
    h += '<div class="ini-k2"><div class="ini-card"><div class="ini-ct"><h3>🌱 Plantio</h3></div>' +
      (g.total_ha ? '<div class="ini-anel"><svg width="58" height="58" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9" fill="none" stroke="#E1E7E3" stroke-width="4"/>' +
        '<circle cx="18" cy="18" r="15.9" fill="none" stroke="#1B7A43" stroke-width="4" stroke-dasharray="' + Math.min(100, pc).toFixed(1) + ' 100" stroke-linecap="round" transform="rotate(-90 18 18)"/>' +
        '<text x="18" y="21" text-anchor="middle" font-size="8.5" font-weight="700" fill="#146034">' + Math.round(pc) + '%</text></svg><div><b>' + n(pl) + ' ha</b><span>de ' + n(g.total_ha) + ' ha</span></div></div>' +
        '<div class="ini-mini">' + (plHoje ? 'hoje <b>+' + n(plHoje, 1) + ' ha</b> · ' : '') + (nd ? 'média <b>' + n(pl / nd) + ' ha/dia</b>' : 'sem plantio lançado') + '</div>'
        : '<div class="ini-vz">Sem área cadastrada.</div>') + '</div>' +
      '<div class="ini-card"><div class="ini-ct"><h3>🚜 Colheita</h3></div>' +
      (prox ? '<div class="ini-anel"><div class="cal-ic"><small>' + MESES[Number(prox.slice(5, 7)) - 1].slice(0, 3) + '</small>' + Number(prox.slice(8, 10)) + '</div><div><b>' + dataBR(prox) + '</b><span>' +
        (dif(prox, hj) === 0 ? 'hoje' : 'em ' + dif(prox, hj) + ' dias') + '</span></div></div><div class="ini-mini">' + (pico ? 'pico <b>' + dataBR(pico) + '–' + dataBR(somaDias(pico, 6)) + '</b> · ' : '') + n(totPv) + ' ha previstos</div>'
        : '<div class="ini-vz">' + (pv.length ? 'Colheita prevista já passou.' : 'Aparece quando houver plantio lançado.') + '</div>') + '</div></div>';
    // aplicações
    var R = resumoAplic();
    h += '<div class="ini-card"><div class="ini-ct"><h3>💧 Aplicações</h3><button class="ini-lk" data-ir="apl">ver todas ›</button></div>' +
      '<div class="ini-cont"><div class="at"><b>' + R.at + '</b><span>atrasadas</span></div><div class="hj"><b>' + R.ho + '</b><span>hoje</span></div><div class="se"><b>' + R.se + '</b><span>próx. 7 dias</span></div></div>' +
      (R.lista.length ? R.lista.slice(0, 3).map(function (x) {
        var d = x.d, cls = !d ? 'pr' : d < hj ? 'at' : d === hj ? 'hj' : 'pr', tx = !d ? 'sem data' : d < hj ? 'atrasada ' + dif(hj, d) + ' d' : d === hj ? 'hoje' : diaSem(d) + ' ' + dataBR(d);
        var ha = x.pend.reduce(function (s, t) { return s + Math.max(0, t.ha - (t.feitoHa || 0)); }, 0), ch = d && d >= hj ? chuvaNo(d) : null;
        return '<div class="ini-ap"><span class="sel ' + cls + '">' + tx + '</span><div><b>' + esc(x.a.titulo) + '</b><small>' + (D.todas && x.a.fazenda ? esc(x.a.fazenda) + ' · ' : '') +
          esc(x.pend.slice(0, 4).map(function (t) { return t.nome; }).join(', ') + (x.pend.length > 4 ? '…' : '')) + ' · ' + n(ha) + ' ha' + (ch ? ' · ⚠️ chuva ' + (ch.mm >= 1 ? n(ch.mm) + ' mm' : ch.prob + '%') : '') + '</small></div></div>';
      }).join('') : '<div class="ini-vz">Nenhuma aplicação pendente. 👍</div>') +
      '<div class="ini-mini">Últimos 7 dias: <b>' + R.feitos + (R.feitos === 1 ? ' talhão' : ' talhões') + '</b> aplicados · <b>' + n(R.haF) + ' ha</b></div></div>';
    var hLav = h; h = '';
    // custo
    var ct = D.custo && D.custo.talhoes ? D.custo.talhoes : [], cT = 0, cHa = 0;
    ct.forEach(function (t) { if (t.custo) { cT += t.custo; cHa += t.ha; } });
    var soja = INI.dados && INI.dados.mercado && INI.dados.mercado.soja;
    if (cT) {
      h += '<div class="ini-card"><div class="ini-ct"><h3>💰 Custo da safra</h3><button class="ini-lk" data-ir="est">detalhes ›</button></div>' +
        '<div class="ini-cust"><div><b>R$ ' + n(cT / (cHa || 1)) + '</b><span> /ha</span><br><span>R$ ' + (cT >= 1e6 ? n(cT / 1e6, 2) + ' mi' : n(cT)) + ' em produtos aplicados</span></div>' +
        (soja ? '<div class="dir"><b>' + n(cT / (cHa || 1) / soja.preco, 1) + ' sc/ha</b><br><span>em sacas de soja (' + esc(soja.praca.split('/')[0]) + ')</span></div>' : '') + '</div>' +
        (D.custo.sem_preco && D.custo.sem_preco.length ? '<div class="ini-pe">Sem preço no estoque: ' + esc(D.custo.sem_preco.slice(0, 4).join(', ')) + (D.custo.sem_preco.length > 4 ? '…' : '') + '</div>' : '') + '</div>';
    }
    var hCusto = h; h = '';
    // atenção
    var al = [];
    (D.estoque || []).filter(function (e) { return e.sobra < 0 && e.a_aplicar > 0; }).sort(function (a, b) { return a.sobra - b.sobra; }).slice(0, 3).forEach(function (e) {
      al.push('📦<div><b>' + esc(e.produto) + '</b>: faltam ' + n(-e.sobra, -e.sobra < 10 ? 1 : 0) + ' ' + esc(e.unidade) + ' no estoque para as aplicações programadas</div>'); });
    R.lista.forEach(function (x) { var ch = x.d && x.d >= hj && x.d <= somaDias(hj, 3) ? chuvaNo(x.d) : null; if (ch && ch.mm >= 10 && al.length < 6) al.push('🌧️<div><b>' + (ch.mm >= 1 ? n(ch.mm) + ' mm' : ch.prob + '% de chuva') + ' ' + (x.d === hj ? 'hoje' : diaSem(x.d) + ' ' + dataBR(x.d)) + '</b>: confira a ' + esc(x.a.titulo) + ' marcada para esse dia</div>'); });
    if (R.at) al.push('⏰<div><b>' + R.at + (R.at === 1 ? ' aplicação atrasada' : ' aplicações atrasadas') + '</b>: veja na aba Aplicações</div>');
    if (al.length) h += '<div class="ini-card"><div class="ini-ct"><h3>🔔 Atenção</h3></div>' + al.map(function (x) { return '<div class="ini-al">' + x + '</div>'; }).join('') + '</div>';
    var hAt = h;
    h = hTopo + cartaoPush() + secao('Lavoura') + hLav + hAt + secao('Mercado') + cartaoMercado() + cartaoFormacao() + secao('Clima') + cartaoClima(false) + cartaoChuva() + (hCusto ? secao('Custos') + hCusto : '');
    $('#conteudo').innerHTML = h;
    document.querySelectorAll('[data-ir]').forEach(function (b) { b.onclick = function () { aba = b.dataset.ir; pintar(); window.scrollTo(0, 0); }; });
    var sl = document.getElementById('iniLoc'); if (sl) sl.onchange = function () { INI.loc = sl.value; iniCarregar(); };
    var bpi = document.getElementById('btnPush'); if (bpi) bpi.onclick = ativarAvisos;
    ligarFormacao();
    ligarChuva();
  }

  /* ---------- visão da fazenda ---------- */
  function abas() {
    if (eu.papel === 'operador') return '';
    return '<div class="abas">' + [['inicio', 'Início'], ['apl', 'Aplicações'], ['mapa', 'Mapas'], ['clima', '🌧️ Clima'], ['plantio', 'Plantio'], ['colh', 'Colheita'], ['est', 'Estoque e custos']].map(function (x) {
      return '<button data-aba="' + x[0] + '" class="' + (aba === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function ligarAbas() { document.querySelectorAll('[data-aba]').forEach(function (b) { b.onclick = function () { aba = b.dataset.aba; pintar(); window.scrollTo(0, 0); }; }); }

  function pintar() {
    mapas.forEach(function (m) { try { m.remove(); } catch (e) {} }); mapas = [];
    document.body.classList.remove('sem-rolar');
    if (eu.papel === 'operador') return vistaOperador();
    if (aba === 'inicio') vistaInicio();
    else if (aba === 'mapa') vistaMapas();
    else if (aba === 'plantio') vistaPlantio();
    else if (aba === 'est') vistaEstoque();
    else if (aba === 'colh') vistaColheita();
    else if (aba === 'clima') vistaClima();
    else {
      var seg = '<div class="seg apmodo"><button data-apm="ver" class="' + (apModo === 'ver' ? 'on' : '') + '">📋 Programação</button>' +
        '<button data-apm="lancar" class="' + (apModo === 'lancar' ? 'on' : '') + '">✔ Lançar aplicação</button>' +
        '<button data-apm="cal" class="' + (apModo === 'cal' ? 'on' : '') + '">📅 Calendário</button></div>';
      if (apModo === 'lancar') listaAplic(abas() + seg);
      else if (apModo === 'cal') vistaCalAplic(abas() + seg);
      else $('#conteudo').innerHTML = abas() + seg + ((D.blocos.proximas || '') + (D.blocos.aplicacoes || '') || '<div class="vazio">Nenhuma aplicação nesta safra ainda.</div>');
      document.querySelectorAll('[data-apm]').forEach(function (b) { b.onclick = function () { apModo = b.dataset.apm; pintar(); }; });
    }
    ligarAbas();
  }

  function vistaEstoque() {
    var e = D.estoque || [], val = 0, gasto = 0;
    e.forEach(function (x) { val += x.valor_saldo; gasto += x.gasto; });
    var h = abas() + '<div class="kpis"><div><b>' + brl(val) + '</b><span>valor em estoque</span></div><div><b>' + brl(gasto) + '</b><span>gasto em produtos aplicados</span></div></div>';
    // por categoria (herbicidas, fungicidas, inseticidas…), cada uma com o valor em estoque dela
    var ord = e.slice().sort(function (a, b) { return ((a.ordem < 0 ? 99 : a.ordem) - (b.ordem < 0 ? 99 : b.ordem)) || a.produto.localeCompare(b.produto, 'pt-BR'); });
    var gv = {}, gn = {}; ord.forEach(function (x) { var g = x.grupo || 'Outros'; gv[g] = (gv[g] || 0) + x.valor_saldo; gn[g] = (gn[g] || 0) + 1; });
    var gAt = null;
    h += '<h2 class="talhao">Estoque de produtos</h2>' + (D.estoque_grupo && D.estoque_grupo.fazendas ? '<div class="obs">Estoque compartilhado: ' + esc(D.estoque_grupo.fazendas.join(', ')) + ' (a compra é geral e todas dão baixa nele)</div>' : '') + (e.length ? '<div class="tab"><table class="estq"><tr><th>Produto</th><th>Entradas</th><th>Aplicado</th><th>A aplicar</th><th>Saldo</th><th>Sobra após recomendações</th><th>Preço médio</th></tr>' +
      ord.map(function (x) { var u = x.unidade, g = x.grupo || 'Outros', cab = '';
        if (g !== gAt) { gAt = g; cab = '<tr class="grp"><td colspan="7"><div class="grp-c"><span class="grp-n">' + esc(g) + '</span><span class="grp-i">' + gn[g] + (gn[g] > 1 ? ' produtos' : ' produto') + ' · ' + brl(gv[g]) + ' em estoque</span></div></td></tr>'; }
        return cab + '<tr><td><b>' + esc(x.produto) + '</b></td><td>' + n(x.entradas, 1) + ' ' + u + '</td><td>' + n(x.aplicado, 1) + ' ' + u + '</td><td>' + n(x.a_aplicar, 1) + ' ' + u + '</td>' +
        '<td' + (x.saldo < 0 ? ' class="neg"' : '') + '>' + n(x.saldo, 1) + ' ' + u + '</td><td' + (x.sobra < 0 ? ' class="neg"' : '') + '>' + (x.sobra < 0 ? 'faltam ' + n(-x.sobra, 1) : n(x.sobra, 1)) + ' ' + u + '</td>' +
        '<td>' + (x.custo_unit ? brl(x.custo_unit) + '/' + u : '<span class="sem">—</span>') + '</td></tr>'; }).join('') + '</table></div>' : '<div class="vazio">Nenhum produto lançado no estoque desta fazenda.</div>');
    var c = D.custo, col = {}; (D.colheita || []).forEach(function (x) { col[x.talhao] = x.sc_ha; });
    h += '<h2 class="talhao">Custo por talhão<small>produtos aplicados × preço médio</small></h2>';
    if (c && c.talhoes && c.talhoes.length) {
      var tot = { ha: 0, g: 0 };
      h += '<div class="tab"><table><tr><th>Talhão</th><th>Área (ha)</th><th>Aplicações</th><th>Gasto</th><th>Gasto/ha</th><th>Colheita (sc/ha)</th></tr>' + c.talhoes.map(function (t) {
        tot.ha += t.ha; tot.g += t.custo;
        return '<tr><td><b>' + esc(t.nome) + '</b></td><td>' + n(t.ha, 1) + '</td><td>' + (t.aplicacoes || '—') + '</td><td>' + (t.custo ? brl(t.custo) : '<span class="sem">—</span>') + '</td><td>' + (t.custo_ha ? brl(t.custo_ha) : '<span class="sem">—</span>') + '</td><td>' + (t.sc_ha ? n(t.sc_ha, 1) : '<span class="sem">—</span>') + '</td></tr>';
      }).join('') + '<tr><td><b>Total</b></td><td><b>' + n(tot.ha, 1) + '</b></td><td></td><td><b>' + brl(tot.g) + '</b></td><td><b>' + (tot.ha ? brl(tot.g / tot.ha) : '—') + '</b></td><td></td></tr></table></div>' +
        (c.sem_preco && c.sem_preco.length ? '<div class="obs">Sem preço no estoque (fora do gasto): ' + esc(c.sem_preco.join(', ')) + '</div>' : '');
    } else h += '<div class="vazio">O custo por talhão aparece quando houver aplicações marcadas como feitas.</div>';
    $('#conteudo').innerHTML = h;
  }


  /* ---------- colheita: previsão = plantio + ciclo do material (± 5 dias) ---------- */
  var CICLO_PADRAO = { soja: 115, milho: 135, algodao: 180, feijao: 90, sorgo: 120, outra: 120 };
  var ICO_PULV = '<svg class="ico pulv" viewBox="0 0 64 30" aria-hidden="true"><g fill="#38B6E8"><path d="M3.5 16 l-1.6 4.2 h3.2z M9.5 16 l-1.6 4.2 h3.2z M15.5 16 l-1.6 4.2 h3.2z M21 16 l-1.6 4.2 h3.2z M43 16 l-1.6 4.2 h3.2z M48.5 16 l-1.6 4.2 h3.2z M54.5 16 l-1.6 4.2 h3.2z M60.5 16 l-1.6 4.2 h3.2z"/></g><g stroke="currentColor" stroke-linecap="round" fill="none"><path d="M1.5 11.2 H24 M40 11.2 H62.5" stroke-width="1.6"/><path d="M2 15 H24 M40 15 H62" stroke-width="1.8"/><path d="M2 15 L5 11.2 L8 15 L11 11.2 L14 15 L17 11.2 L20 15 L23 11.2 M41 11.2 L44 15 L47 11.2 L50 15 L53 11.2 L56 15 L59 11.2 L62 15" stroke-width="1"/></g><g fill="#1F2A22"><rect x="2.8" y="15" width="1.4" height="1.4"/><rect x="8.8" y="15" width="1.4" height="1.4"/><rect x="14.8" y="15" width="1.4" height="1.4"/><rect x="20.3" y="15" width="1.4" height="1.4"/><rect x="42.3" y="15" width="1.4" height="1.4"/><rect x="47.8" y="15" width="1.4" height="1.4"/><rect x="53.8" y="15" width="1.4" height="1.4"/><rect x="59.8" y="15" width="1.4" height="1.4"/></g><rect x="23.2" y="15.5" width="4.4" height="13" rx="1.6" fill="#222"/><rect x="36.4" y="15.5" width="4.4" height="13" rx="1.6" fill="#222"/><rect x="25" y="14" width="14" height="4.2" rx="1" fill="currentColor"/><path d="M24.5 6.2 Q24.5 3.4 27.3 3.4 H36.7 Q39.5 3.4 39.5 6.2 V15 H24.5 Z" fill="currentColor"/><rect x="26.6" y="6" width="10.8" height="5.6" rx="1" fill="#24312A"/><path d="M27.6 7 h3 l-1.8 3.6 h-1.2z" fill="#fff" opacity=".35"/><rect x="30.8" y="1.6" width="2.4" height="1.8" rx=".6" fill="#F5B400"/><rect x="22.4" y="7.2" width="1.6" height="2.6" rx=".5" fill="#1F2A22"/><rect x="40" y="7.2" width="1.6" height="2.6" rx=".5" fill="#1F2A22"/></svg>';
  var ICO_COLH = '<svg class="ico colh" viewBox="0 0 72 40" aria-hidden="true"><g stroke="#B8962E" stroke-width="1.2" stroke-linecap="round"><path d="M60.5 38.5 v-1.8 M63.5 38.5 v-1.5 M66.5 38.5 v-1.9 M69.5 38.5 v-1.4"/></g><path d="M44 11.2 L66 9.6 L66 12.2 L44 13.6 Z" fill="#1E8E3E"/><path d="M65.3 9.2 h3.2 l1.6 5.4 h-2.4 Z" fill="#222"/><path d="M33 15 L30.5 8.5 H50 L47.5 15 Z" fill="#167030"/><path d="M30 14.5 H57 Q60.5 14.5 61 18 L61.5 28.5 H30 Z" fill="#1E8E3E"/><path d="M33 23.5 Q45 20.6 61 20 L61.1 21.6 Q45 22.2 33 24.9 Z" fill="#F2C400"/><rect x="42" y="27.5" width="12" height="4.5" rx="1" fill="#167030"/><path d="M19.5 9 H31 V10.8 H19.5 Z" fill="#1E8E3E"/><rect x="24.3" y="6.6" width="1.8" height="2.4" rx=".6" fill="#F5A623"/><path d="M21 10.8 H30 V21 H22.6 Z" fill="#A9D3DC" stroke="#1F2A22" stroke-width=".9" stroke-linejoin="round"/><path d="M26.3 10.8 V21" stroke="#1F2A22" stroke-width=".8"/><rect x="20.5" y="21" width="10" height="3" fill="#1E8E3E"/><path d="M30 21 L30 28.5 L18 33.5 L16 29 Z" fill="#17803A"/><g stroke="#4F7F22" stroke-width="1.3" stroke-linecap="round" fill="none"><path d="M3 38.5 V24 M3 33 L0.8 30.5 M3 29 L5.4 26.6 M3 26 L1.2 23.8"/><path d="M8.2 38.5 V22.5 M8.2 31.5 L10.6 29.2 M8.2 27.5 L6 25.2 M8.2 25 L10.2 22.8"/></g><g fill="#7DAF3A"><ellipse cx="0.9" cy="30" rx="1.6" ry="1"/><ellipse cx="5.7" cy="26.2" rx="1.6" ry="1"/><ellipse cx="1.1" cy="23.3" rx="1.5" ry="1"/><ellipse cx="10.8" cy="28.8" rx="1.6" ry="1"/><ellipse cx="5.8" cy="24.8" rx="1.5" ry="1"/><ellipse cx="10.4" cy="22.3" rx="1.5" ry="1"/></g><g fill="#C9A227"><ellipse cx="3" cy="23.3" rx="1" ry="1.5"/><ellipse cx="4.1" cy="30.6" rx=".7" ry="1.2"/><ellipse cx="1.9" cy="27.4" rx=".7" ry="1.2"/><ellipse cx="8.2" cy="21.7" rx="1" ry="1.5"/><ellipse cx="9.3" cy="26.6" rx=".7" ry="1.2"/><ellipse cx="7.1" cy="29.8" rx=".7" ry="1.2"/></g><path d="M6.5 35 L9.5 30.5 H22 L24 33.5 L22 37 H8.5 Z" fill="#1E8E3E"/><path d="M8 35.5 L10.6 32.3 H19 L18.2 33.3 H11.4 L9.4 35.5 Z" fill="#F2C400"/><g stroke="#222" stroke-linecap="round"><circle cx="14.5" cy="26" r="5.8" fill="none" stroke-width="1.5"/><path d="M14.5 20.2 V31.8 M9.5 23.1 L19.5 28.9 M9.5 28.9 L19.5 23.1" stroke-width="1"/><path d="M14.5 20.2 l-1.6 -0.6 M19.5 23.1 l0.2 -1.7 M19.5 28.9 l1.4 1 M14.5 31.8 l1.6 .6 M9.5 28.9 l-.2 1.7 M9.5 23.1 l-1.4 -1" stroke-width=".9"/></g><circle cx="14.5" cy="26" r="1.4" fill="#1E8E3E"/><path d="M28.6 24 V35 M30.4 24 V35 M28.6 27 H30.4 M28.6 30 H30.4 M28.6 33 H30.4" stroke="#2DB24F" stroke-width=".6"/><circle cx="37" cy="30.5" r="8.3" fill="#222"/><circle cx="37" cy="30.5" r="4.3" fill="#F2C400"/><circle cx="37" cy="30.5" r="1.2" fill="#B89200"/><circle cx="56" cy="32.6" r="6.2" fill="#222"/><circle cx="56" cy="32.6" r="3.2" fill="#F2C400"/><circle cx="56" cy="32.6" r="0.9" fill="#B89200"/></svg>';
  function chave(x) { return String(x || '').trim().replace(/\\s+/g, ' ').toLowerCase(); }
  function somaDias(iso, k) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); }
  // de onde veio o ciclo: informado pelo consultor ou calculado pelo grupo de maturação (GMR) da cultivar
  function rotCiclo(c) {
    if (!c || !c.dias) return 'estimado';
    var g = String(Number(c.gmr || 0).toFixed(1)).replace('.', ',');
    return c.fonte === 'gmr' ? 'GMR ' + g : c.fonte === 'faixa' ? 'GMR ~' + g : 'informado';
  }
  function previsoes() {
    var areas = {}, col = {};
    ((D.mapa && D.mapa.features) || []).forEach(function (f) { var q = f.properties || {}; if (q.nome) areas[q.nome] = (areas[q.nome] || 0) + (Number(q.area_ha) || 0); });
    (D.colheita || []).forEach(function (c) { if (c.sc_ha) col[c.talhao] = c; });
    var lista = [];
    (D.plantio || []).filter(function (p) { return p.cultura && p.cultura !== 'pastagem' && p.cultura !== 'pousio'; }).forEach(function (p) {
      // talhão em partes (mais de uma variedade): uma previsão para cada parte
      var pts = p.partes && p.partes.length ? p.partes.map(function (x) { return { v: x.variedade, ha: x.ha, d: x.data_plantio || p.data_plantio }; })
        : [{ v: p.variedade, ha: areas[p.talhao] || 0, d: p.data_plantio }];
      pts.forEach(function (x) {
        if (!x.d) return;
        var c = (D.ciclos || []).filter(function (y) { return x.v && chave(y.variedade) === chave(x.v); })[0];
        var dias = c && c.dias ? Number(c.dias) : CICLO_PADRAO[p.cultura]; if (!dias) return;
        lista.push({ talhao: p.talhao, mat: x.v || NC[p.cultura] || p.cultura, cultura: p.cultura, ha: x.ha, plantio: x.d,
          dias: dias, est: !(c && c.dias), lab: rotCiclo(c), data: somaDias(x.d, dias), colhido: col[p.talhao] || null });
      });
    });
    return lista.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : String(a.talhao).localeCompare(b.talhao, 'pt-BR', { numeric: true }); });
  }
  // eventos do calendário: aplicações (pulverizador) e colheita prevista (colheitadeira)
  function eventosCal(pv) {
    var ev = [];
    (D.aplicacoes || []).forEach(function (a) {
      var g = {};
      a.tal.forEach(function (t) {
        var d = t.feito || t.data; if (!d) return;
        var k = (t.feito ? 'apl' : (t.data < hoje() ? 'venc' : 'prev')) + '|' + d;
        (g[k] = g[k] || []).push(t.nome);
      });
      Object.keys(g).forEach(function (k) { var p = k.split('|'); ev.push({ d: p[1], k: p[0], txt: (D.todas && a.fazenda ? a.fazenda + ' · ' : '') + a.titulo + (p[0] === 'apl' ? ' aplicada' : ' prevista'), tal: g[k] }); });
    });
    var gc = {};
    pv.forEach(function (x) { if (x.colhido) return; var k = x.data + '|' + x.mat; (gc[k] = gc[k] || { d: x.data, k: 'colh', txt: 'Colheita prevista · ' + x.mat, tal: [], est: x.est }).tal.push(x.talhao); });
    Object.keys(gc).forEach(function (k) { ev.push(gc[k]); });
    return ev;
  }
  var CAL = { y: 0, m: 0, sel: '' };
  // grade do mês com ícones e a lista do dia escolhido
  function calendario(ev, comColh) {
    var ini = new Date(Date.UTC(CAL.y, CAL.m, 1)).getUTCDay(), nd = new Date(Date.UTC(CAL.y, CAL.m + 1, 0)).getUTCDate(), g = '';
    ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].forEach(function (x) { g += '<div class="dw">' + x + '</div>'; });
    for (var i = 0; i < ini; i++) g += '<div></div>';
    for (var d = 1; d <= nd; d++) {
      var iso = CAL.y + '-' + ('0' + (CAL.m + 1)).slice(-2) + '-' + ('0' + d).slice(-2), es = ev.filter(function (e) { return e.d === iso; });
      var ap = es.filter(function (e) { return e.k !== 'colh'; }), co = es.filter(function (e) { return e.k === 'colh'; });
      var cor = ap.some(function (e) { return e.k === 'venc'; }) ? 'venc' : ap.some(function (e) { return e.k === 'prev'; }) ? 'prev' : 'apl';
      g += '<button data-dia="' + iso + '" class="' + (iso === hoje() ? 'hj ' : '') + (iso === CAL.sel ? 'sl' : '') + '"><span>' + d + '</span><i>' +
        (ap.length ? '<span class="k-' + cor + '">' + ICO_PULV + '</span>' : '') + (co.length ? '<span class="k-colh">' + ICO_COLH + '</span>' : '') + '</i></button>';
    }
    var ds = ev.filter(function (e) { return e.d === CAL.sel; });
    return '<div class="cal-h"><button data-mes="-1" aria-label="mês anterior">‹</button><b>' + MESES[CAL.m].charAt(0).toUpperCase() + MESES[CAL.m].slice(1) + ' de ' + CAL.y + '</b><button data-mes="1" aria-label="próximo mês">›</button></div>' +
      '<div class="cal">' + g + '</div>' +
      '<div class="legc"><span class="k-prev">' + ICO_PULV + 'aplicação prevista</span><span class="k-apl">' + ICO_PULV + 'aplicada</span><span class="k-venc">' + ICO_PULV + 'atrasada</span>' + (comColh ? '<span class="k-colh">' + ICO_COLH + 'colheita prevista</span>' : '') + '</div>' +
      '<div style="font-weight:700;margin:4px 2px 6px">' + dataBR(CAL.sel) + (CAL.sel === hoje() ? ' (hoje)' : '') + '</div>' +
      (ds.length ? ds.map(function (e) {
        return '<div class="ev"><span class="k-' + (e.k === 'colh' ? 'colh' : e.k) + '">' + (e.k === 'colh' ? ICO_COLH : ICO_PULV) + '</span><div><b>' + esc(e.txt) + '</b>' + (e.est ? ' <span class="sem">(estimado)</span>' : '') +
          '<small>' + esc(e.tal.join(', ')) + (e.k === 'colh' ? ' · janela ' + dataBR(somaDias(e.d, -5)) + ' a ' + dataBR(somaDias(e.d, 5)) : '') + '</small></div></div>';
      }).join('') : '<div class="sem" style="margin:0 2px 10px">Nada neste dia.</div>');
  }
  function ligarCal() {
    document.querySelectorAll('[data-dia]').forEach(function (b) { b.onclick = function () { CAL.sel = b.dataset.dia; pintar(); }; });
    document.querySelectorAll('[data-mes]').forEach(function (b) { b.onclick = function () { CAL.m += Number(b.dataset.mes); if (CAL.m < 0) { CAL.m = 11; CAL.y--; } if (CAL.m > 11) { CAL.m = 0; CAL.y++; } pintar(); }; });
  }
  // aba Aplicações → Calendário: datas das aplicações (previstas, atrasadas e feitas) e a lista das próximas
  function vistaCalAplic(topo) {
    var ev = eventosCal([]), hj = hoje();
    if (!CAL.y) { CAL.y = Number(hj.slice(0, 4)); CAL.m = Number(hj.slice(5, 7)) - 1; CAL.sel = hj; }
    var linha = function (e) {
      var d = dif(e.d, hj), q = d < 0 ? 'atrasada ' + (-d) + (d === -1 ? ' dia' : ' dias') : d === 0 ? 'hoje' : d === 1 ? 'amanhã' : 'em ' + d + ' dias';
      return '<div class="ev"><span class="k-' + e.k + '">' + ICO_PULV + '</span><div><b>' + dataBR(e.d) + ' · ' + esc(e.txt) + '</b> <span class="sem">(' + q + ')</span><small>' + esc(e.tal.join(', ')) + '</small></div></div>';
    };
    var atr = ev.filter(function (e) { return e.k === 'venc'; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    var prox = ev.filter(function (e) { return e.k === 'prev' && e.d >= hj; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; }).slice(0, 12);
    $('#conteudo').innerHTML = topo + '<h2 class="talhao">Calendário<small>datas das aplicações</small></h2>' + calendario(ev, false) +
      (atr.length ? '<h2 class="talhao">Atrasadas</h2>' + atr.map(linha).join('') : '') +
      '<h2 class="talhao">Próximas aplicações</h2>' + (prox.length ? prox.map(linha).join('') : '<div class="sem" style="margin:0 2px 10px">Nenhuma aplicação prevista daqui para a frente.</div>');
    ligarCal();
  }
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function vistaColheita() {
    var pv = previsoes(), ev = eventosCal(pv);
    if (!CAL.y) {   // abre no mês da próxima colheita prevista (ou no mês atual)
      var prox = pv.filter(function (x) { return !x.colhido && x.data >= hoje(); })[0], base = prox ? prox.data : hoje();
      CAL.y = Number(base.slice(0, 4)); CAL.m = Number(base.slice(5, 7)) - 1; CAL.sel = base;
    }
    var h = abas() + romaneioHtml() + '<h2 class="talhao">Calendário<small>aplicações e colheita prevista</small></h2>' + calendario(ev, true) +
      (D.graf && D.graf.prev && D.graf.prev.length ? grafHtml(GR.colh, 'c') : '');

    if (!pv.length) {
      h += '<div class="vazio">A previsão de colheita aparece quando o consultor lançar a data de plantio dos talhões.</div>';
    } else {
      // resumo por material
      var mats = {}, cores = {}, ci = 0;
      pv.forEach(function (x) {
        var m = mats[x.mat] || (mats[x.mat] = { ha: 0, ini: x.data, fim: x.data, est: false, colhido: 0, lab: x.lab, dias: x.dias });
        m.ha += x.ha; if (x.data < m.ini) m.ini = x.data; if (x.data > m.fim) m.fim = x.data; if (x.est) m.est = true; if (x.colhido) m.colhido += x.ha;
        if (!cores[x.mat]) cores[x.mat] = CORES[ci++ % CORES.length];
      });
      h += '<h2 class="talhao">Previsão por material</h2><div class="tab"><table><tr><th>Material</th><th>Área</th><th>Colheita prevista</th><th>Ciclo</th></tr>' + Object.keys(mats).map(function (k) {
        var m = mats[k];
        return '<tr><td><b><i style="display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;background:' + cores[k] + '"></i>' + esc(k) + '</b></td><td>' + n(m.ha, 1) + ' ha' + (m.colhido ? '<br><span class="sem">' + n(m.colhido, 1) + ' ha colhidos</span>' : '') + '</td>' +
          '<td>' + dataBR(m.ini) + (m.fim !== m.ini ? ' a ' + dataBR(m.fim) : '') + '</td><td>' + m.dias + ' dias<br><span class="sem">' + esc(m.lab) + '</span></td></tr>';
      }).join('') + '</table></div>';
      // hectares prontos por semana (segunda-feira de cada semana), por material
      var sem = {}, mx = 0;
      pv.forEach(function (x) {
        if (x.colhido) return;
        var dt = new Date(x.data + 'T12:00:00Z'), seg = new Date(dt); seg.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7));
        var k = seg.toISOString().slice(0, 10), w = sem[k] || (sem[k] = { tot: 0, m: {} });
        w.tot += x.ha; w.m[x.mat] = (w.m[x.mat] || 0) + x.ha; if (w.tot > mx) mx = w.tot;
      });
      var ks = Object.keys(sem).sort();
      if (ks.length > 1) {
        var todas = [], cur = ks[0];
        while (cur <= ks[ks.length - 1] && todas.length < 40) { todas.push(cur); if (!sem[cur]) sem[cur] = { tot: 0, m: {} }; cur = somaDias(cur, 7); }
        ks = todas;
      }
      if (ks.length) {
        h += '<h2 class="talhao">Hectares prontos por semana</h2><div class="caixa"><div class="sems">' + ks.map(function (k) {
          return '<div class="c" title="' + n(sem[k].tot, 1) + ' ha">' + Object.keys(sem[k].m).map(function (m) { return '<u style="height:' + Math.max(2, sem[k].m[m] / mx * 100) + 'px;background:' + cores[m] + '"></u>'; }).join('') + '</div>';
        }).join('') + '</div><div class="semr">' + ks.map(function (k) { return '<span>' + dataBR(k) + '</span>'; }).join('') + '</div>' +
          '<div class="leg">' + Object.keys(mats).map(function (k) { return '<span><i style="background:' + cores[k] + '"></i>' + esc(k) + '</span>'; }).join('') + '</div></div>';
      }
      // tabela por talhão
      h += '<h2 class="talhao">Por talhão</h2><div class="tab"><table><tr><th>Talhão</th><th>Material</th><th>Área</th><th>Plantio</th><th>Ciclo</th><th>Previsão</th><th>Janela</th><th>Faltam</th></tr>' + pv.map(function (x) {
        var f = dif(x.data, hoje());
        return '<tr><td><b>' + esc(x.talhao) + '</b></td><td style="text-align:left">' + esc(x.mat) + '</td><td>' + n(x.ha, 1) + '</td><td>' + dataBR(x.plantio) + '</td>' +
          '<td>' + x.dias + ' d' + (x.est ? ' <span class="sem">(est.)</span>' : '') + '</td><td><b>' + dataBR(x.data) + '</b></td>' +
          '<td>' + dataBR(somaDias(x.data, -5)) + ' – ' + dataBR(somaDias(x.data, 5)) + '</td>' +
          '<td>' + (x.colhido ? '<span style="color:#2F9E5B;font-weight:700">colhido</span>' : f > 0 ? f + ' dias' : f === 0 ? 'hoje' : '<span class="neg">' + (-f) + ' dias atrás</span>') + '</td></tr>';
      }).join('') + '</table></div>' +
        '<div class="sem" style="font-size:12.5px;margin:0 2px">Previsão = data de plantio + ciclo do material, com janela de ± 5 dias (clima e chuva mexem na colheita). Na soja o ciclo sai do grupo de maturação (GMR) da cultivar; "estimado" = ciclo padrão da cultura.</div>';
    }
    $('#conteudo').innerHTML = h;
    DPG.ligar($('#conteudo'), GR.colh, pintar);
    ligarCal();
    ligarRomaneio();
  }

  /* ---------- colheita: cargas do dia (romaneio) por talhão ---------- */
  // regra padrão: umidade até 14% e impureza até 1% (o mesmo cálculo do servidor)
  function rmPadrao(bruto, u, i) { var kg = bruto || 0; if (u > 14) kg = kg * (100 - u) / 86; if (i > 1) kg = kg * (1 - (i - 1) / 100); return Math.max(0, kg); }
  function rmNum(s) { s = String(s == null ? '' : s).trim(); if (s.indexOf(',') >= 0) s = s.split('.').join('').replace(',', '.'); else if (/^[0-9]{1,3}([.][0-9]{3})+$/.test(s)) s = s.split('.').join(''); var x = Number(s); return isFinite(x) ? x : 0; }
  function rmKg(v) { return n(Math.round(v)) + ' kg'; }
  function rmTalhoes() {
    var areas = areasMapa(), cg = (D.romaneio && D.romaneio.cargas) || [], col = {}, T = {};
    (D.colheita || []).forEach(function (c) { if (Number(c.sc_ha) > 0) col[c.talhao] = c; });
    function tl(k) { return T[k] || (T[k] = { nome: k, ha: areas[k] || 0, cargas: [], bruto: 0, liq: 0, um: 0 }); }
    cg.forEach(function (c) { var t = tl(c.talhao); t.cargas.push(c); t.bruto += c.bruto; t.liq += c.liquido; t.um += c.umidade * c.bruto; });
    Object.keys(col).forEach(tl);
    return Object.keys(T).map(function (k) { var t = T[k]; t.col = col[k] || null; return t; }).sort(function (a, b) {
      if (!a.col !== !b.col) return a.col ? 1 : -1;   // colhendo primeiro, depois os colhidos (mais recente em cima)
      if (a.col) return a.col.data < b.col.data ? 1 : a.col.data > b.col.data ? -1 : porNome(a.nome, b.nome);
      return porNome(a.nome, b.nome);
    });
  }
  function romaneioHtml() {
    if (D.todas || !D.romaneio) return D.todas ? '<div class="sem" style="margin:0 2px 10px">Para lançar a colheita (cargas do dia), escolha uma fazenda no topo.</div>' : '';
    var L = rmTalhoes(), areas = areasMapa(), haTot = 0, haCol = 0, scCol = 0, liq = 0, bruto = 0, liqC = 0, extra = 0;
    Object.keys(areas).forEach(function (k) { haTot += areas[k]; });
    L.forEach(function (t) {
      if (t.col) { haCol += t.ha; scCol += Number(t.col.sc_ha) * t.ha; if (!t.cargas.length) extra += Number(t.col.sc_ha) * t.ha; }
      liq += t.liq; bruto += t.bruto;
    });
    var h = '<h2 class="talhao">🌾 Colheita<small>cargas do dia (romaneio) e talhões colhidos</small></h2>' +
      '<button class="btn" id="btnCarga" style="margin-bottom:12px">🚛 Lançar carga do dia</button>';
    if (!L.length) return h + '<div class="sem" style="margin:0 2px 14px">Lance cada caminhão que sair da lavoura: peso bruto, umidade e impureza. O líquido e as sacas por hectare saem sozinhos.</div>';
    h += '<div class="kpis"><div><b>' + (haCol ? n(scCol / haCol, 1) + ' sc/ha' : '—') + '</b><span>média líquida (talhões colhidos)</span></div>' +
      '<div><b>' + n(liq / 60 + extra) + ' sc</b><span>líquido colhido</span></div>' +
      '<div><b>' + n(haCol, 1) + ' ha</b><span>colhidos de ' + n(haTot, 1) + ' ha</span></div>' +
      '<div><b>' + (bruto ? n((1 - liq / bruto) * 100, 1) + '%' : '—') + '</b><span>desconto médio</span></div></div>';
    h += L.map(function (t) {
      var sc = t.liq / 60, um = t.bruto ? t.um / t.bruto : 0, desc = t.bruto ? (1 - t.liq / t.bruto) * 100 : 0, rom = t.col && t.col.fonte === 'romaneio';
      var info = t.cargas.length ? t.cargas.length + (t.cargas.length > 1 ? ' cargas' : ' carga') + ' · ' + n(sc) + ' sc líquidas · ' +
        (t.col ? n(t.col.sc_ha, 1) + ' sc/ha' : (t.ha ? n(sc / t.ha, 1) + ' sc/ha até agora' : '')) + ' · umid. média ' + n(um, 1) + '% · desc. ' + n(desc, 1) + '%'
        : n(t.col.sc_ha, 1) + ' sc/ha · lançado pelo consultor';
      var cargas = t.cargas.slice().reverse().map(function (c) {
        var d = c.bruto ? (1 - c.liquido / c.bruto) * 100 : 0;
        return '<div class="lanc"><div class="t"><b>' + dataBR(c.data) + (c.placa ? ' · ' + esc(c.placa) : '') + (c.destino ? ' · ' + esc(c.destino) : '') + (c.numero ? ' · nº ' + esc(c.numero) : '') + '</b>' +
          '<small>' + rmKg(c.bruto) + ' → ' + rmKg(c.liquido) + ' · ' + n(c.liquido / 60, 1) + ' sc · ' + (c.modo === 'armazem' ? 'desc. armazém ' : 'regra padrão ') + n(d, 1) + '%' +
          ' · umid. ' + n(c.umidade, 1) + '%' + (c.impureza ? ' · imp. ' + n(c.impureza, 1) + '%' : '') + '</small></div>' +
          '<button data-rmdel="' + esc(c.id) + '">apagar</button></div>';
      }).join('');
      return '<div class="caixa rm-t"><div class="ap-h"><b>' + esc(t.nome) + ' · ' + n(t.ha, 1) + ' ha</b>' +
        (t.col ? '<span class="selo ok">colhido ' + dataBR(t.col.data) + '</span>' : '<span class="selo">colhendo</span>') + '</div>' +
        '<div class="ap-sub">' + info + '</div>' +
        (t.col ? (cargas ? '<details class="rm-det"><summary>Ver as cargas</summary>' + cargas + '</details>' : '') : cargas) +
        (!t.col ? '<button class="btn sec" data-rmfim="' + esc(t.nome) + '" style="margin-top:8px">✔ Terminei de colher este talhão</button>'
          : rom ? '<button class="vermapa" data-rmabre="' + esc(t.nome) + '">Reabrir o talhão (ainda tem carga para lançar)</button>' : '') + '</div>';
    }).join('');
    return h;
  }
  async function rmEnviar(rota, corpo, msg) {
    var r = null;
    try { r = await api('/api/portal/romaneio' + rota, Object.assign({ fazenda: $('#selFaz').value, safra: D.safra }, corpo)); }
    catch (e) { toast(e.rede ? 'Sem internet agora: tente salvar de novo com sinal' : e.message); return null; }
    if (msg) toast(typeof msg === 'function' ? msg(r) : msg);
    try { await carregar(D.safra); } catch (e) { /* salvou; a tela atualiza na próxima vez */ }
    return r;
  }
  function ligarRomaneio() {
    var b = document.getElementById('btnCarga'); if (b) b.onclick = function () { folhaCarga(''); };
    document.querySelectorAll('[data-rmdel]').forEach(function (x) { x.onclick = function () {
      if (!confirm('Apagar esta carga?')) return;
      rmEnviar('/apagar', { id: x.dataset.rmdel }, 'Carga apagada');
    }; });
    document.querySelectorAll('[data-rmfim]').forEach(function (x) { x.onclick = function () {
      var t = x.dataset.rmfim;
      if (!confirm('Terminou de colher o ' + t + '? A soma das cargas vira a produtividade do talhão (sc/ha).')) return;
      rmEnviar('/fechar', { talhao: t, fechar: true }, function (r) { return '✔ ' + t + ' colhido · ' + n(r && r.sc_ha, 1) + ' sc/ha'; });
    }; });
    document.querySelectorAll('[data-rmabre]').forEach(function (x) { x.onclick = function () {
      rmEnviar('/fechar', { talhao: x.dataset.rmabre, fechar: false }, 'Talhão reaberto');
    }; });
  }
  function folhaCarga(talIni) {
    var areas = areasMapa(), nomes = Object.keys(areas).sort(porNome), L = rmTalhoes(), col = {}, ult = null;
    L.forEach(function (t) { if (t.col) col[t.nome] = 1; });
    ((D.romaneio && D.romaneio.cargas) || []).forEach(function (c) { ult = c; });   // a última lançada (vêm em ordem de data)
    var dest = (D.romaneio && D.romaneio.destinos) || [];
    var st = { modo: 'padrao', reg: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) };
    var v = document.createElement('div'); v.className = 'veu';
    v.innerHTML = '<div class="folha"><h3>🚛 Lançar carga do dia</h3><div class="q">' + esc(D.fazenda.nome) + ' · Safra ' + esc(D.safra || '') + '</div>' +
      '<div class="g2"><div class="campo"><label class="l">Data *</label><input type="date" id="rData" value="' + hoje() + '" max="' + hoje() + '"></div>' +
      '<div class="campo"><label class="l">Talhão *</label><select id="rTal"><option value="">— escolher —</option>' + nomes.map(function (t) {
        return '<option value="' + esc(t) + '"' + (t === (talIni || (ult && !col[ult.talhao] ? ult.talhao : '')) ? ' selected' : '') + '>' + esc(t) + (col[t] ? ' · colhido' : '') + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="g3"><div class="campo"><label class="l">Placa</label><input id="rPlaca" autocapitalize="characters" placeholder="QBX-4C21"></div>' +
      '<div class="campo"><label class="l">Nº romaneio</label><input id="rNum" inputmode="numeric"></div>' +
      '<div class="campo"><label class="l">Destino</label><input id="rDest" list="rDestL" value="' + esc((ult && ult.destino) || '') + '" placeholder="armazém"></div></div>' +
      '<datalist id="rDestL">' + dest.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
      '<div class="campo"><label class="l">Peso bruto (kg) *</label><input id="rBruto" inputmode="decimal" placeholder="ex.: 38540"></div>' +
      '<div class="g2"><div class="campo"><label class="l">Umidade (%)</label><input id="rUmid" inputmode="decimal" placeholder="ex.: 16,8"></div>' +
      '<div class="campo"><label class="l">Impureza (%)</label><input id="rImp" inputmode="decimal" placeholder="ex.: 1,6"></div></div>' +
      '<label class="l">Desconto</label><div class="seg" id="rModo"><button data-m="padrao" class="on">Regra padrão</button><button data-m="armazem">Líquido do armazém</button></div>' +
      '<div class="campo oculto" id="rLiqBox"><label class="l">Peso líquido do romaneio (kg) *</label><input id="rLiq" inputmode="decimal" placeholder="o líquido que veio no romaneio"></div>' +
      '<div class="rm-calc" id="rCalc"></div>' +
      '<button class="btn" id="rOk">✔ Salvar carga</button><button class="btn sec" id="rOutra">Salvar e lançar outra</button><button class="btn sec" id="rNao" style="border:0">Cancelar</button></div>';
    document.body.appendChild(v);
    var q = function (s) { return v.querySelector(s); };
    function vals() { return { bruto: rmNum(q('#rBruto').value), u: rmNum(q('#rUmid').value), i: rmNum(q('#rImp').value), liq: rmNum(q('#rLiq').value) }; }
    function calc() {
      var x = vals(), box = q('#rCalc');
      if (!(x.bruto > 0)) { box.innerHTML = ''; return; }
      var seco = x.u > 14 ? x.bruto * (100 - x.u) / 86 : x.bruto, pad = rmPadrao(x.bruto, x.u, x.i);
      var lin = function (a, b, c) { return '<div class="' + (c || '') + '"><span>' + a + '</span><b>' + b + '</b></div>'; };
      var h = lin('Peso bruto', rmKg(x.bruto));
      if (st.modo === 'padrao') {
        if (x.u > 14) h += lin('Umidade ' + n(x.u, 1) + '% (padrão 14%)', '− ' + rmKg(x.bruto - seco));
        if (x.i > 1) h += lin('Impureza ' + n(x.i, 1) + '% (padrão 1%)', '− ' + rmKg(seco - pad));
        h += lin('Líquido', rmKg(pad) + ' · ' + n(pad / 60, 1) + ' sc', 'tot') + lin('Desconto total', rmKg(x.bruto - pad) + ' (' + n((1 - pad / x.bruto) * 100, 1) + '%)');
      } else if (x.liq > 0) {
        h += lin('Desconto do armazém', '− ' + rmKg(x.bruto - x.liq) + ' (' + n((1 - x.liq / x.bruto) * 100, 1) + '%)') +
          lin('Líquido', rmKg(x.liq) + ' · ' + n(x.liq / 60, 1) + ' sc', 'tot') + lin('Pela regra padrão seria', rmKg(pad));
        if (x.liq > x.bruto) h += '<div class="alerta">O líquido não pode ser maior que o peso bruto.</div>';
        else if (pad - x.liq >= 1) h += '<div class="alerta">⚠️ O armazém descontou ' + rmKg(pad - x.liq) + ' (' + n((pad - x.liq) / 60, 1) + ' sc) a mais que a regra padrão nesta carga.</div>';
      }
      box.innerHTML = h;
    }
    ['#rBruto', '#rUmid', '#rImp', '#rLiq'].forEach(function (s) { q(s).oninput = calc; });
    v.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () {
      st.modo = b.dataset.m; v.querySelectorAll('[data-m]').forEach(function (o) { o.classList.toggle('on', o === b); });
      q('#rLiqBox').classList.toggle('oculto', st.modo !== 'armazem'); calc();
    }; });
    q('#rNao').onclick = function () { v.remove(); };
    async function salvar(outra) {
      var x = vals(), t = q('#rTal').value;
      if (!t) { q('#rTal').focus(); toast('Escolha o talhão'); return; }
      if (!(x.bruto >= 100)) { q('#rBruto').focus(); toast('Informe o peso bruto em kg'); return; }
      if (st.modo === 'armazem' && !(x.liq > 0 && x.liq <= x.bruto)) { q('#rLiq').focus(); toast('Informe o líquido do romaneio (até o peso bruto)'); return; }
      v.querySelectorAll('.btn').forEach(function (b) { b.disabled = true; });
      var r = await rmEnviar('', { talhao: t, data: q('#rData').value, placa: q('#rPlaca').value, numero: q('#rNum').value, destino: q('#rDest').value,
        bruto: x.bruto, umidade: x.u, impureza: x.i, modo: st.modo, liquido: st.modo === 'armazem' ? x.liq : '', reg_id: st.reg },
        function (r) { return '✔ Carga lançada: ' + t + ' · ' + n((r && r.liquido) / 60, 1) + ' sc'; });
      v.querySelectorAll('.btn').forEach(function (b) { b.disabled = false; });
      if (!r) return;
      if (!outra) { v.remove(); return; }
      // próxima carga: mesmo dia, talhão e destino; limpa os pesos
      st.reg = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      ['#rPlaca', '#rNum', '#rBruto', '#rUmid', '#rImp', '#rLiq'].forEach(function (s) { q(s).value = ''; });
      calc(); q('#rBruto').focus();
    }
    q('#rOk').onclick = function () { salvar(false); };
    q('#rOutra').onclick = function () { salvar(true); };
    calc();
  }

  /* ---------- plantio: evolução, talhões e lançamento da área plantada no dia (gerente) ---------- */
  function areasMapa() { var o = {}; ((D.mapa && D.mapa.features) || []).forEach(function (f) { var q = f.properties || {}; if (q.nome) o[q.nome] = (o[q.nome] || 0) + (Number(q.area_ha) || 0); }); return o; }
  function porNome(a, b) { return String(a).localeCompare(String(b), 'pt-BR', { numeric: true }); }
  // gráfico com troca para o lado (plantio ⇄ previsão de colheita); st = estado da aba
  function grafHtml(st, so) { return D.graf ? '<div class="caixa gr">' + DPG.html(st, D.graf, { resumo: true, so: so }) + '</div>' : ''; }
  /* ---------- Clima: chuva lançada por talhão (pluviômetro) e o mapa da chuva acumulada ---------- */
  var PLV = { chave: '', dados: null, carregando: false, erro: '', per: 'safra', sel: [], agr: 'dia', tal: '' };
  var DSEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  function plvCarregar(forcar) {
    var k = $('#selFaz').value + '|' + (D.safra || '');
    if (PLV.carregando || (!forcar && PLV.chave === k)) return Promise.resolve();
    if (PLV.chave !== k) PLV.sel = [];
    PLV.carregando = true; PLV.erro = '';
    return api('/api/portal/pluvio?fazenda=' + encodeURIComponent($('#selFaz').value) + '&safra=' + encodeURIComponent(D.safra || ''))
      .then(function (r) { PLV.dados = r; PLV.chave = k; }, function (e) { PLV.erro = e.message; PLV.chave = k; PLV.dados = null; })
      .then(function () { PLV.carregando = false; if (D && aba === 'clima') pintar(); });
  }
  function plvDesde() { return PLV.per === '30' ? somaDias(hoje(), -29) : PLV.per === '7' ? somaDias(hoje(), -6) : PLV.per === 'datas' ? PLV.de || '' : ''; }
  function plvAte() { return PLV.per === 'datas' ? PLV.ate || '' : ''; }
  function dataLonga(i) { var p = String(i || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
  // título do período: safra, últimos N dias ou as datas escolhidas
  function plvTitulo() {
    if (PLV.per === 'safra') return 'safra ' + (D.safra || '');
    if (PLV.per !== 'datas') return 'últimos ' + PLV.per + ' dias';
    if (PLV.de && PLV.ate) return PLV.de === PLV.ate ? 'dia ' + dataLonga(PLV.de) : 'de ' + dataLonga(PLV.de) + ' a ' + dataLonga(PLV.ate);
    return PLV.de ? 'desde ' + dataLonga(PLV.de) : PLV.ate ? 'até ' + dataLonga(PLV.ate) : 'safra ' + (D.safra || '');
  }
  // soma por talhão no período escolhido
  function plvSoma() {
    var de = plvDesde(), ate = plvAte(), tot = {}, lotes = {}, ult = null;
    ((PLV.dados && PLV.dados.chuvas) || []).forEach(function (c) {
      if (de && c.data < de) return;
      if (ate && c.data > ate) return;
      tot[c.talhao] = (tot[c.talhao] || 0) + Number(c.mm);
      lotes[c.lote] = 1; if (!ult || c.data > ult.data) ult = c;
    });
    return { tot: tot, n: Object.keys(lotes).length, ult: ult };
  }
  // talhão sem chuva lançada: estimada pelos talhões vizinhos que têm (média ponderada pela distância, os 4 mais perto)
  function plvEstimar(tot) {
    var cen = {}, est = {};
    ((D.mapa && D.mapa.features) || []).forEach(function (f) {
      var nm = (f.properties || {}).nome; if (!nm || cen[nm]) return;
      var p = rotulosParte(f.geometry)[0]; if (p) cen[nm] = p;
    });
    var com = Object.keys(tot).filter(function (t) { return cen[t] && tot[t] > 0; });
    if (!com.length) return est;
    Object.keys(cen).forEach(function (nm) {
      if (tot[nm]) return;
      var c = cen[nm], kx = Math.cos(c.y * Math.PI / 180);
      var viz = com.map(function (t) { var dx = (cen[t].x - c.x) * kx, dy = cen[t].y - c.y; return { v: tot[t], d: Math.sqrt(dx * dx + dy * dy) }; })
        .sort(function (a, b) { return a.d - b.d; }).slice(0, 4);
      var sw = 0, sv = 0;
      viz.forEach(function (x) { var w = 1 / Math.max(1e-9, x.d * x.d); sw += w; sv += w * x.v; });
      if (sw) est[nm] = sv / sw;
    });
    return est;
  }
  // azul claro (pouca) → azul escuro (muita), relativo ao maior acumulado do período
  // (nome próprio: corChuva já é a escala da previsão de chuva no Início)
  function corPluvio(mm, max) {
    var paradas = [[0, [214, 234, 248]], [0.35, [130, 186, 232]], [0.65, [52, 128, 204]], [1, [14, 47, 102]]], t = max > 0 ? Math.min(1, mm / max) : 0;
    for (var i = 1; i < paradas.length; i++) if (t <= paradas[i][0]) {
      var a = paradas[i - 1], b = paradas[i], u = (t - a[0]) / (b[0] - a[0] || 1);
      return 'rgb(' + [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * u); }).join(',') + ')';
    }
    return 'rgb(14,47,102)';
  }
  /* chuva por data (gráfico de barras): no período escolhido (safra, 30 ou 7 dias), por dia ou por mês,
     a média da fazenda (ponderada pela área dos talhões com chuva lançada) ou um talhão; exporta em Excel e PDF */
  var MES3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function plvSerie() {
    var de = plvDesde(), ate = plvAte(), areas = areasMapa(), g = {};
    ((PLV.dados && PLV.dados.chuvas) || []).forEach(function (c) {
      if (de && c.data < de) return;
      if (ate && c.data > ate) return;
      if (PLV.tal && c.talhao !== PLV.tal) return;
      var k = PLV.agr === 'mes' ? c.data.slice(0, 7) : c.data, x = g[k] || (g[k] = { k: k, tal: {} });
      x.tal[c.talhao] = (x.tal[c.talhao] || 0) + Number(c.mm);
    });
    return Object.keys(g).sort().map(function (k) {
      var x = g[k], ts = Object.keys(x.tal), sw = 0, sv = 0, mi = Infinity, ma = 0;
      ts.forEach(function (t) { var v = x.tal[t], w = areas[t] || 1; sw += w; sv += w * v; mi = Math.min(mi, v); ma = Math.max(ma, v); });
      return { k: k, v: sw ? sv / sw : 0, min: ts.length ? mi : 0, max: ma, n: ts.length, tal: x.tal };
    });
  }
  function plvRot(k) { return k.length === 7 ? MES3[Number(k.slice(5, 7)) - 1] + '/' + k.slice(0, 4) : dataBR(k).slice(0, 5); }
  function plvDia(k) { return k.length === 7 ? '' : DSEM[new Date(k + 'T12:00:00').getDay()]; }
  function mmTxt(v) { v = Math.round(v * 10) / 10; return n(v, v % 1 ? 1 : 0); }
  function plvGrafHtml(titulo) {
    var se = plvSerie(), max = 0, nomes = Object.keys(areasMapa()).sort(porNome);
    se.forEach(function (x) { max = Math.max(max, x.v); });
    var h = '<div class="ini-card"><div class="plvg-cab"><h3>📊 Chuva por data</h3>' + (se.length ? '<span><button data-plvx="xlsx">⤓ Excel</button><button data-plvx="pdf">⤓ PDF</button></span>' : '') + '</div>' +
      '<div class="tg">' + [['dia', 'Por dia'], ['mes', 'Por mês']].map(function (x) { return '<button data-plvg="' + x[0] + '" class="' + (PLV.agr === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<select class="plvg-sel" id="plvTal"><option value="">Média da fazenda</option>' + nomes.map(function (t) { return '<option value="' + esc(t) + '"' + (PLV.tal === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>';
    if (!se.length) return h + '<div class="sem" style="padding:4px 0 2px">' + (PLV.carregando ? 'Carregando…' : 'Nenhuma chuva ' + (PLV.tal ? 'lançada em ' + esc(PLV.tal) + ' ' : '') + (PLV.per === 'safra' ? 'nesta safra' : 'no período') + '.') + '</div></div>';
    // colunas (barras em pé); com muitas datas, a área rola para o lado (começa no fim: as mais recentes)
    h += '<div class="plvg-g" id="plvG"><div class="plvg-cols" style="min-width:' + (se.length * 40) + 'px">' + se.map(function (x) {
      var faixa = !PLV.tal && x.n > 1 && x.max - x.min > 0.05 ? mmTxt(x.min) + ' a ' + mmTxt(x.max) + ' mm' : '';
      return '<div class="plvg-c" title="' + plvRot(x.k) + ' · ' + mmTxt(x.v) + ' mm' + (faixa ? ' (' + faixa + ')' : '') + '">' +
        '<span class="bar"><b>' + mmTxt(x.v) + '</b><i style="height:' + Math.round(max ? Math.max(3, 140 * x.v / max) : 3) + 'px"></i></span>' +
        '<span class="d">' + plvRot(x.k) + (plvDia(x.k) ? '<small>' + plvDia(x.k).slice(0, 3) + '</small>' : '') + (faixa ? '<small class="fx">' + faixa.replace(' mm', '') + '</small>' : '') + '</span></div>';
    }).join('') + '</div></div>' + (se.length > 8 ? '<div class="sem" style="font-size:11.5px;text-align:right;margin-top:2px">arraste para o lado para ver mais ›</div>' : '');
    var maior = se.reduce(function (a, b) { return b.v > a.v ? b : a; }, se[0]);
    h += '<div class="sem" style="font-size:12.5px;margin-top:8px">' + (PLV.agr === 'mes' ? se.length + (se.length === 1 ? ' mês' : ' meses') : se.length + (se.length === 1 ? ' dia com chuva' : ' dias com chuva')) +
      ' · maior: <b>' + plvRot(maior.k) + ' · ' + mmTxt(maior.v) + ' mm</b>' + (PLV.tal ? ' · total no período: <b>' + mmTxt(se.reduce(function (s, x) { return s + x.v; }, 0)) + ' mm</b>' : '') + '</div>' +
      '<div class="sem" style="font-size:12px;margin-top:4px">' + esc(titulo.charAt(0).toUpperCase() + titulo.slice(1)) + (PLV.tal ? '' : ' · média ponderada pela área dos talhões com chuva lançada' + (PLV.agr === 'mes' ? ' no mês' : ' no dia') + '; embaixo da data, o menor e o maior talhão quando foram diferentes') + '.</div></div>';
    return h;
  }
  function plvExportar(tipo, titulo) {
    var se = plvSerie(); if (!se.length || !window.ChuvaGraf) return;
    var sf = $('#selFaz'), faz = sf && sf.selectedOptions && sf.selectedOptions[0] ? sf.selectedOptions[0].textContent : 'Fazenda';
    var quem = PLV.tal || 'Média da fazenda', porMes = PLV.agr === 'mes', nomes = Object.keys(areasMapa()).sort(porNome);
    var base = ChuvaGraf.nomeArq('chuva-' + faz + '-' + (PLV.tal || 'media') + '-' + (porMes ? 'mes' : 'dia') + '-' + hoje());
    var tit = 'Chuva por ' + (porMes ? 'mês' : 'data') + ' · ' + faz, sub = titulo.charAt(0).toUpperCase() + titulo.slice(1) + ' · ' + quem;
    var dataCel = function (k) { return k.length === 7 ? MESES[Number(k.slice(5, 7)) - 1] + '/' + k.slice(0, 4) : k.slice(8, 10) + '/' + k.slice(5, 7) + '/' + k.slice(0, 4); };
    try {
      if (tipo === 'xlsx') {
        var neg = function (v) { return { v: v, b: true }; };
        var l1 = [[neg(tit)], ['Período', sub], PLV.tal ? [] : ['Média', 'ponderada pela área dos talhões com chuva lançada'], []];
        l1.push(PLV.tal ? [neg(porMes ? 'Mês' : 'Data'), neg('Dia'), neg('Chuva (mm)')] : [neg(porMes ? 'Mês' : 'Data'), neg('Dia'), neg('Média (mm)'), neg('Menor talhão (mm)'), neg('Maior talhão (mm)'), neg('Talhões com chuva')]);
        se.forEach(function (x) { l1.push(PLV.tal ? [dataCel(x.k), plvDia(x.k), x.v] : [dataCel(x.k), plvDia(x.k), x.v, x.min, x.max, x.n]); });
        if (PLV.tal) l1.push([neg('Total'), '', neg(se.reduce(function (s, x) { return s + x.v; }, 0))]);
        var abas = [{ nome: porMes ? 'Por mês' : 'Por data', linhas: l1, larguras: [16, 12, 14, 18, 18, 18] }];
        if (!PLV.tal) {
          var usados = nomes.filter(function (t) { return se.some(function (x) { return x.tal[t] != null; }); });
          var l2 = [[neg('Chuva por talhão (mm) · ' + faz)], ['Período', sub.split(' · ')[0]], [], [neg(porMes ? 'Mês' : 'Data')].concat(usados.map(neg))];
          se.forEach(function (x) { l2.push([dataCel(x.k)].concat(usados.map(function (t) { return x.tal[t] != null ? x.tal[t] : ''; }))); });
          l2.push([neg('Total')].concat(usados.map(function (t) { return neg(se.reduce(function (s, x) { return s + (x.tal[t] || 0); }, 0)); })));
          abas.push({ nome: 'Por talhão', linhas: l2, larguras: [16].concat(usados.map(function () { return 10; })) });
        }
        ChuvaGraf.entregar(ChuvaGraf.xlsx({ abas: abas }), base + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', tit, toast);
      } else {
        var cab = PLV.tal ? [porMes ? 'Mês' : 'Data', 'Dia', 'Chuva (mm)'] : [porMes ? 'Mês' : 'Data', 'Dia', 'Média (mm)', 'Menor', 'Maior', 'Talhões'];
        var linhas = se.map(function (x) { return PLV.tal ? [dataCel(x.k), plvDia(x.k), mmTxt(x.v)] : [dataCel(x.k), plvDia(x.k), mmTxt(x.v), mmTxt(x.min), mmTxt(x.max), String(x.n)]; });
        if (PLV.tal) { var tl = ['Total', '', mmTxt(se.reduce(function (s, x) { return s + x.v; }, 0))]; tl.negrito = true; linhas.push(tl); }
        var cols = PLV.tal ? [40, 140, 300] : [40, 140, 290, 370, 450, 535], dir = PLV.tal ? [0, 0, 1] : [0, 0, 1, 1, 1, 1];
        ChuvaGraf.entregar(ChuvaGraf.pdf({ titulo: tit, sub: sub, nota: PLV.tal ? '' : 'Média ponderada pela área dos talhões com chuva lançada' + (porMes ? ' no mês.' : ' no dia.'),
          barras: se.map(function (x) { return { rot: plvRot(x.k), sub: plvDia(x.k).slice(0, 3), v: Math.round(x.v * 10) / 10 }; }), cab: cab, linhas: linhas, colunas: cols, direita: dir }),
          base + '.pdf', 'application/pdf', tit, toast);
      }
    } catch (e) { toast('Não deu para exportar: ' + e.message); }
  }
  function vistaClima() {
    if (D.todas) { $('#conteudo').innerHTML = abas() + '<div class="vazio">Para ver e lançar a chuva por talhão, escolha uma fazenda no topo.</div>'; return; }
    plvCarregar();
    var areas = areasMapa(), S = plvSoma(), max = 0, somaHa = 0, somaMmHa = 0, EST = plvEstimar(S.tot), nEst = Object.keys(EST).length;
    Object.keys(S.tot).forEach(function (t) { max = Math.max(max, S.tot[t]); if (areas[t]) { somaHa += areas[t]; somaMmHa += S.tot[t] * areas[t]; } });
    var media = somaHa ? somaMmHa / somaHa : 0, nSel = PLV.sel.length;
    var titulo = plvTitulo();
    var h = abas() + '<button class="btn" id="plvLancar" style="margin-bottom:12px">🌧️ Lançar chuva' + (nSel ? ' em ' + nSel + (nSel === 1 ? ' talhão' : ' talhões') : '') + '</button>' +
      '<div class="ini-card"><h3 style="margin:0 0 8px;font-size:15.5px;color:var(--verde-escuro)">Chuva acumulada · ' + esc(titulo) + '</h3>' +
      '<div class="plv-chips">' + (S.n ? '<span>Média ' + (Object.keys(S.tot).length < Object.keys(areas).length ? 'dos talhões com chuva' : 'da fazenda') + ' <b>' + n(media) + ' mm</b></span><span><b>' + S.n + '</b> ' + (S.n === 1 ? 'chuva lançada' : 'chuvas lançadas') + '</span>' +
        (S.ult ? '<span>Última: <b>' + dataBR(S.ult.data) + ' · ' + n(S.ult.mm, S.ult.mm % 1 ? 1 : 0) + ' mm</b></span>' : '') : '<span>Nenhuma chuva lançada ' + (PLV.per === 'safra' ? 'nesta safra' : 'no período') + '</span>') + '</div>' +
      '<div class="tg" style="flex-wrap:wrap">' + [['safra', 'Safra'], ['30', '30 dias'], ['7', '7 dias'], ['datas', '📅 Datas']].map(function (x) { return '<button data-plvp="' + x[0] + '" class="' + (PLV.per === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (PLV.per === 'datas' ? '<div class="plv-datas"><label>De<input type="date" id="plvDe" value="' + esc(PLV.de || '') + '" max="' + hoje() + '"></label><label>Até<input type="date" id="plvAte" value="' + esc(PLV.ate || '') + '" max="' + hoje() + '"></label></div>' : '') +
      '<div class="mapa-sat" id="mapaChuva"></div>' +
      (max ? '<div class="plv-esc"><span>0</span><i></i><span>' + n(max) + ' mm</span></div>' : '') +
      (nEst ? '<div class="sem" style="font-size:12.5px;margin-top:4px">〰️ <b>~</b> e contorno tracejado = estimada pelos talhões vizinhos (sem chuva lançada); não entra na média.</div>' : '') +
      '<div class="sem" style="font-size:12.5px;margin-top:6px">👆 Toque nos talhões do mapa para marcar onde lançar a chuva.' + (nSel ? ' <a href="#" id="plvLimpar">Desmarcar</a>' : '') + '</div></div>';
    h += plvGrafHtml(titulo);
    // lançamentos (um por lote: data, mm e talhões)
    var lotes = {}, ordem = [];
    ((PLV.dados && PLV.dados.chuvas) || []).forEach(function (c) {
      var l = lotes[c.lote]; if (!l) { l = lotes[c.lote] = { lote: c.lote, data: c.data, mm: c.mm, por: c.por, tal: [] }; ordem.push(l); }
      l.tal.push(c.talhao);
    });
    ordem.sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
    var nTal = Object.keys(areas).length;
    h += '<div class="ini-card"><h3 style="margin:0 0 6px;font-size:15.5px;color:var(--verde-escuro)">Chuvas lançadas</h3>' + (ordem.length ? ordem.slice(0, 60).map(function (l) {
      l.tal.sort(porNome);
      return '<div class="plv-l"><div class="mm">' + n(l.mm, l.mm % 1 ? 1 : 0) + ' mm</div><div class="t"><b>' + dataBR(l.data) + ' · ' + DSEM[new Date(l.data + 'T12:00:00').getDay()] + '</b><small>' +
        (nTal && l.tal.length === nTal ? 'Todos os talhões (' + nTal + ')' : esc(l.tal.join(', '))) + (l.por ? ' · ' + esc(String(l.por).split(' (fazenda)').join('')) : '') + '</small></div>' +
        '<button data-plva="' + esc(l.lote) + '">apagar</button></div>';
    }).join('') : '<div class="sem" style="padding:6px 0">' + (PLV.carregando ? 'Carregando…' : PLV.erro ? 'Não deu para carregar: ' + esc(PLV.erro) : 'Ainda não há chuva lançada nesta safra. Toque em <b>Lançar chuva</b>.') + '</div>') + '</div>';
    $('#conteudo').innerHTML = h;
    ligarAbas();
    var estilo = function (nm) {
      var mm = S.tot[nm] || 0, sel = PLV.sel.indexOf(nm) >= 0, es = !mm && EST[nm];
      if (es) return { color: sel ? '#FFD400' : '#FFFFFF', weight: sel ? 4 : 2, dashArray: sel ? null : '5 4', fillColor: corPluvio(es, max), fillOpacity: 0.5 };
      return { color: sel ? '#FFD400' : '#FFFFFF', weight: sel ? 4 : 2, dashArray: null, fillColor: mm ? corPluvio(mm, max) : '#9AA5A0', fillOpacity: mm ? 0.85 : 0.35 };
    };
    var mm1 = desenharMapa($('#mapaChuva'), estilo, function () { return ''; }, function (nm) {
      var mm = S.tot[nm] || 0, es = !mm && EST[nm]; return esc(nm) + '<small>' + (mm ? n(mm, mm % 1 ? 1 : 0) + ' mm' : es ? '<i>~' + n(es, 0) + ' mm</i>' : '—') + '</small>';
    }, function (nm) {
      var i = PLV.sel.indexOf(nm); if (i >= 0) PLV.sel.splice(i, 1); else PLV.sel.push(nm);
      if (mm1 && mm1.camada) mm1.camada.setStyle(function (f) { return estilo((f.properties || {}).nome || ''); });
      var b = $('#plvLancar'); if (b) b.textContent = '🌧️ Lançar chuva' + (PLV.sel.length ? ' em ' + PLV.sel.length + (PLV.sel.length === 1 ? ' talhão' : ' talhões') : '');
    });
    document.querySelectorAll('[data-plvp]').forEach(function (b) { b.onclick = function () {
      PLV.per = b.dataset.plvp;
      if (PLV.per === 'datas' && !PLV.de && !PLV.ate) { PLV.de = somaDias(hoje(), -29); PLV.ate = hoje(); }   // começa nos últimos 30 dias
      pintar();
    }; });
    // datas escolhidas: com "De" depois do "Até", troca os dois
    ['#plvDe', '#plvAte'].forEach(function (sel) { var el = $(sel); if (el) el.onchange = function () {
      PLV.de = ($('#plvDe') || {}).value || ''; PLV.ate = ($('#plvAte') || {}).value || '';
      if (PLV.de && PLV.ate && PLV.de > PLV.ate) { var t = PLV.de; PLV.de = PLV.ate; PLV.ate = t; }
      pintar();
    }; });
    document.querySelectorAll('[data-plvg]').forEach(function (b) { b.onclick = function () { PLV.agr = b.dataset.plvg; pintar(); }; });
    var pg = $('#plvG'); if (pg) pg.scrollLeft = pg.scrollWidth;   // abre nas datas mais recentes
    var st = $('#plvTal'); if (st) st.onchange = function () { PLV.tal = st.value; pintar(); };
    document.querySelectorAll('[data-plvx]').forEach(function (b) { b.onclick = function () { plvExportar(b.dataset.plvx, titulo); }; });
    var lp = $('#plvLimpar'); if (lp) lp.onclick = function (ev) { ev.preventDefault(); PLV.sel = []; pintar(); };
    $('#plvLancar').onclick = function () { folhaChuva(); };
    document.querySelectorAll('[data-plva]').forEach(function (b) { b.onclick = async function () {
      var l = lotes[b.dataset.plva]; if (!l || !confirm('Apagar a chuva de ' + dataBR(l.data) + ' (' + n(l.mm, l.mm % 1 ? 1 : 0) + ' mm em ' + l.tal.length + (l.tal.length === 1 ? ' talhão' : ' talhões') + ')?')) return;
      try { await api('/api/portal/pluvio/apagar', { fazenda: $('#selFaz').value, lote: l.lote }); toast('Chuva apagada'); await plvCarregar(true); }
      catch (e) { toast(e.rede ? 'Sem internet agora: tente de novo com sinal' : 'Não deu para apagar: ' + e.message); }
    }; });
  }
  function folhaChuva() {
    var areas = areasMapa(), nomes = Object.keys(areas).sort(porNome), sel = PLV.sel.slice();
    var v = document.createElement('div'); v.className = 'veu';
    v.innerHTML = '<div class="folha"><h3>🌧️ Lançar chuva</h3>' +
      // um embaixo do outro: no iPhone o campo de data é largo e ficava por cima dos milímetros
      '<div class="campo"><label class="l">Data *</label><input type="date" id="plvData" value="' + hoje() + '" max="' + hoje() + '"></div>' +
      '<div class="campo"><label class="l">Milímetros *</label><input id="plvMm" inputmode="decimal" placeholder="ex.: 25"></div>' +
      '<div class="campo" style="margin-bottom:4px"><label class="l">Talhões * <span id="plvConta" style="float:right;color:#1F6FB5;font-weight:700"></span></label></div>' +
      '<div class="plv-tal"><button data-plvt="*" class="todos">Todos</button>' + nomes.map(function (t) { return '<button data-plvt="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>' +
      '<div class="sem" style="font-size:12.5px;margin:2px 0 6px">Lançar de novo a mesma data no mesmo talhão corrige o valor.</div>' +
      '<button class="btn" id="plvOk">✔ Salvar chuva</button><button class="btn sec" id="plvNao">Cancelar</button></div>';
    document.body.appendChild(v);
    var marcar = function () {
      v.querySelectorAll('[data-plvt]').forEach(function (b) { var t = b.dataset.plvt; b.classList.toggle('on', t === '*' ? sel.length === nomes.length && nomes.length > 0 : sel.indexOf(t) >= 0); });
      var ha = sel.reduce(function (s, t) { return s + (areas[t] || 0); }, 0);
      $('#plvConta').textContent = sel.length ? sel.length + (sel.length === 1 ? ' selecionado' : ' selecionados') + (ha ? ' · ' + n(ha) + ' ha' : '') : '';
    };
    v.querySelectorAll('[data-plvt]').forEach(function (b) { b.onclick = function () {
      var t = b.dataset.plvt;
      if (t === '*') sel = sel.length === nomes.length ? [] : nomes.slice();
      else { var i = sel.indexOf(t); if (i >= 0) sel.splice(i, 1); else sel.push(t); }
      marcar();
    }; });
    marcar();
    v.querySelector('#plvNao').onclick = function () { v.remove(); };
    v.querySelector('#plvOk').onclick = async function () {
      var mm = Number(String(v.querySelector('#plvMm').value || '').replace(',', '.')), d = v.querySelector('#plvData').value;
      if (!(mm > 0)) { toast('Informe quantos milímetros choveu'); v.querySelector('#plvMm').focus(); return; }
      if (!sel.length) { toast('Escolha os talhões onde choveu'); return; }
      this.disabled = true;
      try {
        await api('/api/portal/pluvio', { fazenda: $('#selFaz').value, data: d, mm: mm, talhoes: sel });
        toast('✔ Chuva lançada: ' + n(mm, mm % 1 ? 1 : 0) + ' mm em ' + sel.length + (sel.length === 1 ? ' talhão' : ' talhões'));
        v.remove(); PLV.sel = []; await plvCarregar(true);
      } catch (e) { toast(e.rede ? 'Sem internet agora: tente de novo com sinal' : 'Não deu para salvar: ' + e.message); this.disabled = false; }
    };
    setTimeout(function () { var m = v.querySelector('#plvMm'); if (m) m.focus(); }, 150);
  }

  function vistaPlantio() {
    var areas = areasMapa(), pl = {}, lanc = [];
    (D.plantio || []).forEach(function (p) { pl[p.talhao] = p; var mv = (p.lanc || []).some(function (x) { return x.v; }); (p.lanc || []).forEach(function (x) { lanc.push({ t: p.talhao, d: x.d, ha: x.ha, id: x.id || '', por: x.por, sem: x.sem, esp: x.esp, aj: x.aj, vv: mv ? (x.v || p.variedade || '') : '' }); }); });
    lanc.sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : porNome(a.t, b.t); });
    var nomes = Object.keys(areas).concat(Object.keys(pl).filter(function (t) { return !(t in areas); })).sort(porNome);
    var lin = nomes.map(function (t) {
      var p = pl[t] || {}, ar = areas[t] || 0, hp = Number(p.ha_plantada) || 0, pc = ar ? Math.min(100, hp / ar * 100) : 0;
      var dae = p.data_emerg ? dif(hoje(), p.data_emerg) : null;
      return '<tr><td><b>' + esc(t) + '</b></td><td style="text-align:left">' + esc(NC[p.cultura] || p.cultura || '—') + (p.partes && p.partes.length ? '<br><span class="sem">' + p.partes.map(function (x) { return esc(x.variedade) + ' ' + n(x.ha, 1) + ' ha'; }).join('<br>') + '</span>' : p.variedade ? '<br><span class="sem">' + esc(p.variedade) + '</span>' : '') + '</td>' +
        '<td style="white-space:nowrap">' + (hp ? n(hp, 1) + ' ha · ' + pc.toFixed(0) + '%<div class="barra"><i style="width:' + pc.toFixed(0) + '%"></i></div>' : '<span class="sem">' + n(ar, 1) + ' ha</span>') + '</td>' +
        '<td>' + dataBR(p.data_plantio) + '</td><td>' + (dae !== null && dae >= 0 ? dae : '—') + '</td></tr>';
    }).join('');
    var gerente = eu.papel !== 'operador';
    var h = abas() + (gerente && !D.todas ? '<button class="btn" id="btnLancPl">🌱 Lançar plantio do dia</button>' : '') +
      (gerente && D.todas ? '<div class="sem" style="margin:0 2px 10px">Para lançar o plantio do dia, escolha uma fazenda no topo.</div>' : '') +
      (D.graf && D.graf.linha && D.graf.linha.length ? grafHtml(GR.plantio, 'p') : D.blocos.evolucao || '<div class="vazio">A evolução do plantio aparece quando a área plantada for lançada.</div>') +
      (lin ? '<h2 class="talhao">Talhões</h2><div class="tab"><table><tr><th>Talhão</th><th style="text-align:left">Cultura / variedade</th><th>Plantado</th><th>Plantio</th><th>DAE</th></tr>' + lin + '</table></div>' : '');
    if (lanc.length) h += '<h2 class="talhao">Lançamentos por dia</h2>' + lanc.slice(0, 40).map(function (x) {
      return '<div class="lanc"><div class="t"><b>' + dataBR(x.d) + ' · ' + esc(x.t) + ' · ' + n(x.ha, 1) + ' ha</b><small>' + (x.vv ? '🌾 ' + esc(x.vv) + ' · ' : '') +
        (x.sem ? '🌱 ' + n(x.sem, 1) + ' sem/m · ' + n(x.esp) + ' cm · ' + n(x.sem * 1000000 / x.esp) + ' sem/ha · ' : '') + esc(x.por || 'lançado') + '</small></div>' +
        (gerente && !D.todas && !x.aj ? '<button data-apl="' + esc(x.t) + '|' + esc(x.d) + '|' + esc(x.id || '') + '|' + x.ha + '">apagar</button>' : '') + '</div>';
    }).join('');
    $('#conteudo').innerHTML = h;
    DPG.ligar($('#conteudo'), GR.plantio, pintar);
    var bl = document.getElementById('btnLancPl'); if (bl) bl.onclick = function () { folhaPlantio(); };
    document.querySelectorAll('[data-apl]').forEach(function (b) { b.onclick = function () {
      var p = b.dataset.apl.split('|');
      if (!confirm('Apagar o lançamento de ' + dataBR(p[1]) + ' em ' + p[0] + ' (' + nHa(Number(p[3]) || 0) + ' ha)?')) return;
      enviarPlantio({ talhao: p[0], data: p[1], apagar: true, id: p[2] || '', ha_lanc: Number(p[3]) || 0 }, 'Lançamento apagado');
    }; });
  }
  var CULT = null;
  function carregarCult() {
    if (CULT) return Promise.resolve(CULT);
    return api('/api/portal/cultivares?v=2026-12-30').then(function (r) { CULT = r.catalogo || []; return CULT; }).catch(function () { return []; });
  }
  async function enviarPlantio(corpo, msg) {
    var r = null;
    try {
      r = await api('/api/portal/plantio', Object.assign({ fazenda: $('#selFaz').value, safra: D.safra }, corpo));
    } catch (e) { toast(e.rede ? 'Sem internet agora: tente salvar de novo com sinal' : 'Não foi possível salvar agora, tente de novo'); return false; }
    toast(typeof msg === 'function' ? msg(r) : msg);
    try { await carregar(D.safra); } catch (e) { /* salvou; a tela atualiza na próxima vez */ }
    return true;
  }
  function nHa(v) { return n(v, Math.abs(v * 10 - Math.round(v * 10)) > 0.001 ? 2 : 1); }   // 2,15 ha (não "2,2") quando precisa
  function folhaPlantio() {
    var areas = areasMapa(), pl = {}; (D.plantio || []).forEach(function (p) { pl[p.talhao] = p; });
    var nomes = Object.keys(areas).sort(porNome);
    var resta = function (t) { var p = pl[t] || {}; return Math.max(0, (areas[t] || 0) - (Number(p.ha_plantada) || 0)); };
    var v = document.createElement('div'); v.className = 'veu';
    v.innerHTML = '<div class="folha"><h3>Lançar plantio do dia</h3><div class="q">A área entra na evolução do plantio do relatório e no app do consultor.</div>' +
      '<div class="campo"><label class="l">Data *</label><input type="date" id="pData" value="' + hoje() + '" max="' + hoje() + '"></div>' +
      '<div class="campo"><label class="l">Talhão *</label><select id="pTal"><option value="">— escolher —</option>' + nomes.map(function (t) {
        var r = resta(t); return '<option value="' + esc(t) + '">' + esc(t) + ' · ' + (r > 0.005 ? 'faltam ' + nHa(r) + ' ha' : 'completo') + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label class="l">Hectares plantados neste dia *</label><input id="pHa" inputmode="decimal" placeholder="ex.: 45,5"></div>' +
      '<div class="g2"><div class="campo"><label class="l">Sementes por metro *</label><input id="pSem" inputmode="decimal" placeholder="ex.: 14"></div>' +
      '<div class="campo"><label class="l">Espaçamento da plantadeira (cm) *</label><input id="pEsp" inputmode="decimal" placeholder="ex.: 45"></div></div>' +
      '<div class="pl-calc" id="pCalc"></div>' +
      '<div class="campo"><label class="l">Cultura</label><select id="pCult">' + ['soja', 'milho', 'algodao', 'feijao', 'sorgo', 'trigo', 'outra'].map(function (c) { return '<option value="' + c + '">' + NC[c] + '</option>'; }).join('') + '</select></div>' +
      '<div id="pVarBox"></div>' +
      '<button class="btn" id="pOk">✔ Salvar</button><button class="btn sec" id="pNao">Cancelar</button></div>';
    document.body.appendChild(v);
    var st = { emp: '', vari: '', outra: false, tal: null, reg: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) };   // reg: o mesmo envio repetido não duplica
    // variedades que o talhão já tem (a principal e as outras já lançadas)
    function varsDoTalhao(p) {
      var l = []; if (p.variedade) l.push(p.variedade);
      (p.partes || []).forEach(function (x) { if (x.variedade && l.indexOf(x.variedade) < 0) l.push(x.variedade); });
      (p.lanc || []).forEach(function (x) { if (x.v && l.indexOf(x.v) < 0) l.push(x.v); });
      return l;
    }
    function pintarVar() {
      var t = v.querySelector('#pTal').value, p = pl[t] || {}, box = v.querySelector('#pVarBox'), ja = varsDoTalhao(p);
      if (st.tal !== t) {   // trocou de talhão: começa na variedade do último lançamento dele (ou a principal)
        st.tal = t; st.outra = false; st.emp = '';
        var ul = (p.lanc || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }).pop();
        st.vari = ja.length ? ((ul && ul.v) || ja[0]) : '';
      }
      var sel = '';
      if (ja.length) {
        // talhão que já tem variedade: escolhe uma das dele ou lança outra (talhão com mais de uma variedade)
        sel = '<div class="campo"><label class="l">Variedade</label><select id="pVarJa">' + ja.map(function (x) {
          return '<option' + (!st.outra && x === st.vari ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') +
          '<option value="*"' + (st.outra ? ' selected' : '') + '>＋ Outra variedade neste talhão</option></select></div>';
        if (!st.outra) {
          box.innerHTML = sel;
          box.querySelector('#pVarJa').onchange = function () { if (this.value === '*') { st.outra = true; st.vari = ''; st.emp = ''; } else st.vari = this.value; pintarVar(); };
          return;
        }
      }
      if (v.querySelector('#pCult').value !== 'soja' || !CULT || !CULT.length || st.emp === '*') {
        box.innerHTML = sel + (CULT && CULT.length && v.querySelector('#pCult').value === 'soja' ? '<div class="campo"><label class="l">Variedade: empresa</label><select id="pEmp"><option value="">— escolher —</option>' + CULT.map(function (e) { return '<option>' + esc(e[0]) + '</option>'; }).join('') + '<option value="*" selected>Outra / digitar</option></select></div>' : '') +
          '<div class="campo"><label class="l">' + (sel ? 'Nome da outra variedade' : 'Variedade (opcional)') + '</label><input id="pVarTxt" value="' + esc(st.vari) + '" placeholder="ex.: NEO 790 IPRO"></div>';
      } else {
        var it = st.emp ? ((CULT.filter(function (e) { return e[0] === st.emp; })[0] || [0, []])[1]).slice().sort(porNome) : [];
        box.innerHTML = sel + '<div class="campo"><label class="l">' + (sel ? 'Outra variedade: empresa' : 'Variedade: empresa') + '</label><select id="pEmp"><option value="">— escolher —</option>' + CULT.map(function (e) {
          return '<option' + (e[0] === st.emp ? ' selected' : '') + '>' + esc(e[0]) + '</option>'; }).join('') + '<option value="*">Outra / digitar</option></select></div>' +
          (st.emp ? '<div class="campo"><label class="l">Variedade</label><select id="pVar"><option value="">— escolher —</option>' + it.map(function (x) {
            return '<option' + (x === st.vari ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' : '');
      }
      var vj = box.querySelector('#pVarJa'); if (vj) vj.onchange = function () { if (this.value === '*') return; st.outra = false; st.vari = this.value; pintarVar(); };
      var e = box.querySelector('#pEmp'); if (e) e.onchange = function () { st.emp = e.value; st.vari = ''; pintarVar(); };
      var s2 = box.querySelector('#pVar'); if (s2) s2.onchange = function () { st.vari = s2.value; };
      var tx = box.querySelector('#pVarTxt'); if (tx) tx.oninput = function () { st.vari = tx.value; };
    }
    // sementes e espaçamento: começa com os do talhão (ou do último plantio lançado na fazenda)
    var ultL = null;
    (D.plantio || []).forEach(function (p) { (p.lanc || []).forEach(function (x) { if (x.sem && x.esp && (!ultL || x.d >= ultL.d)) ultL = x; }); });
    function preencher(t) {
      var p = pl[t] || {}, sem = p.sem_m || (ultL && ultL.sem), esp = p.espac_cm || (ultL && ultL.esp);
      if (sem && !v.querySelector('#pSem').value) v.querySelector('#pSem').value = String(sem).replace('.', ',');
      if (esp && !v.querySelector('#pEsp').value) v.querySelector('#pEsp').value = String(esp).replace('.', ',');
      calc();
    }
    function num2(id) { return Number(String(v.querySelector(id).value || '').replace(',', '.')); }
    function calc() {
      var sem = num2('#pSem'), esp = num2('#pEsp'), d = v.querySelector('#pData').value, t = v.querySelector('#pTal').value, p = pl[t] || {};
      var ds = (p.lanc || []).map(function (x) { return x.d; }).filter(function (x) { return x !== d; }).concat(d ? [d] : []).sort(), dp = ds[0] || '';   // igual ao servidor: 1º dia lançado
      v.querySelector('#pCalc').innerHTML = (sem > 0 && esp > 0 ? '🌱 <b>' + n(sem * 1000000 / esp) + ' sementes/ha</b> (' + n(sem, 1) + ' por metro a ' + n(esp) + ' cm)<br>' : '') +
        (dp ? '🌿 Germinação (emergência) automática: <b>' + dataBR(somaDias(dp, 4)) + '</b> · 4 dias após o plantio' : '');
    }
    v.querySelector('#pSem').oninput = calc; v.querySelector('#pEsp').oninput = calc; v.querySelector('#pData').onchange = calc;
    preencher('');
    v.querySelector('#pTal').onchange = function () {
      var t = this.value, p = pl[t] || {}, r = resta(t);
      if (p.sem_m) v.querySelector('#pSem').value = String(p.sem_m).replace('.', ',');
      if (p.espac_cm) v.querySelector('#pEsp').value = String(p.espac_cm).replace('.', ',');
      preencher(t);
      if (p.cultura) v.querySelector('#pCult').value = p.cultura;
      if (r > 0.005) v.querySelector('#pHa').placeholder = 'até ' + nHa(r) + ' ha';
      pintarVar();
    };
    v.querySelector('#pCult').onchange = pintarVar;
    pintarVar(); carregarCult().then(pintarVar);
    v.querySelector('#pNao').onclick = function () { v.remove(); };
    v.querySelector('#pOk').onclick = async function () {
      // sem avisos de erro: o servidor corrige (data, hectares acima do que falta, unidade do espaçamento)
      var t = v.querySelector('#pTal').value, d = v.querySelector('#pData').value, ha = Number(String(v.querySelector('#pHa').value || '').replace(',', '.'));
      if (!t) { v.querySelector('#pTal').focus(); return; }   // só o talhão precisa ser escolhido
      this.disabled = true;
      var ok = await enviarPlantio({ talhao: t, data: d, ha: ha > 0 ? ha : '', cultura: v.querySelector('#pCult').value, variedade: st.vari, sem_m: num2('#pSem'), espac_cm: num2('#pEsp'), reg_id: st.reg },
        function (r) { return r && r.completo ? '✔ ' + t + ' já está todo plantado' : '✔ Plantio lançado: ' + t + ' · ' + nHa(r && r.ha ? r.ha : ha) + ' ha'; });
      if (ok) v.remove(); else this.disabled = false;
    };
  }

  /* ---------- visão do operador / encarregado ---------- */
  var aberto = {};
  function vistaOperador() {
    if (opAba === 'mapa') return mapaOperador();
    if (opAba === 'cal') return calOperador();
    listaAplic(abasOp() + cartaoPush());
  }
  // lista das aplicações com os talhões para marcar (operador e gerente da fazenda)
  function listaAplic(topo) {
    var l = (D.aplicacoes || []).filter(function (a) { return filtro === 'fazer' ? a.status !== 'aplicada' : a.tal.some(function (t) { return t.feito; }); });
    l.sort(function (a, b) { return filtro === 'fazer' ? (a.data < b.data ? -1 : 1) : (a.data > b.data ? -1 : 1); });
    var nFazer = (D.aplicacoes || []).filter(function (a) { return a.status !== 'aplicada'; }).length;
    var h = topo + '<div class="chips"><button data-f="fazer" class="' + (filtro === 'fazer' ? 'on' : '') + '">A fazer (' + nFazer + ')</button><button data-f="feitas" class="' + (filtro === 'feitas' ? 'on' : '') + '">Aplicadas</button></div>';
    if (!l.length) h += '<div class="vazio">' + (filtro === 'fazer' ? 'Nenhuma aplicação pendente. 👍' : 'Nenhuma aplicação marcada ainda.') + '</div>';
    h += l.map(cartao).join('');
    $('#conteudo').innerHTML = h;
    document.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { filtro = b.dataset.f; pintar(); }; });
    document.querySelectorAll('[data-marcar]').forEach(function (b) { b.onclick = function () { abrirFolha(b.dataset.marcar); }; });
    document.querySelectorAll('[data-cancela]').forEach(function (b) { b.onclick = function () { cancelarFila(b.dataset.cancela); }; });
    var bp = document.getElementById('btnPush'); if (bp) bp.onclick = ativarAvisos;
    document.querySelectorAll('[data-desp]').forEach(function (b) { b.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation(); var p = b.dataset.desp.split('|');
      if (!confirm('Desfazer esta parte lançada em ' + p.slice(2).join('|') + '?')) return;
      api('/api/portal/aplicar', { rec_id: p[0], talhoes: [p.slice(2).join('|')], desfazer: true, parc_id: p[1] }).then(function () { toast('Desfeito'); return carregar(); }).catch(function (e) { toast(e.message); });
    }; });
    document.querySelectorAll('[data-desf]').forEach(function (b) { b.onclick = function () { var p = b.dataset.desf.split('|'); desfazer(p[0], p.slice(1).join('|')); }; });
    document.querySelectorAll('[data-vm]').forEach(function (b) { b.onclick = function () { aberto[b.dataset.vm] = !aberto[b.dataset.vm]; pintar(); }; });
    ligarAbasOp();
    document.querySelectorAll('.ap input[type=checkbox]').forEach(function (c) { c.onchange = function () { selec[c.dataset.rec] = marcados(c.dataset.rec); contar(c.dataset.rec); }; });
    l.forEach(function (a) { contar(a.id); if (aberto[a.id]) miniMapa(a); });
  }
  function quando(a) {
    if (a.status === 'aplicada') return '<span class="selo ok">Aplicada</span>';
    if (!a.data) return '<span class="selo">Pendente</span>';
    var d = dif(a.data, hoje());
    return d < 0 ? '<span class="selo venc">Atrasada ' + (-d) + (d === -1 ? ' dia' : ' dias') + '</span>' : d === 0 ? '<span class="selo venc">Hoje</span>' : d === 1 ? '<span class="selo">Amanhã</span>' : '<span class="selo">' + dataBR(a.data) + '</span>';
  }
  function cartao(a) {
    var pend = a.tal.filter(function (t) { return !t.feito; }), haP = pend.reduce(function (s, t) { return s + Math.max(0, t.ha - (t.feitoHa || 0)); }, 0);
    var haT = a.tal.reduce(function (s, t) { return s + t.ha; }, 0), base = haP || haT;
    var cls = a.status === 'aplicada' ? 'aplicada' : a.atrasada ? 'atrasada' : '';
    var h = '<div class="ap ' + cls + '"><div class="ap-h"><b>' + esc(a.titulo) + '</b>' + quando(a) + '</div>' +
      '<div class="ap-sub">' + (D.todas && a.fazenda ? '<b>🌾 ' + esc(a.fazenda) + '</b> · ' : '') + a.tal.length + ' talhão(ões) · ' + n(haT, 1) + ' ha' + (a.resp ? ' · resp.: ' + esc(a.resp) : '') + '</div>';
    // quanto de cada produto vai em um tanque cheio: dose × hectares que um tanque cobre (tanque ÷ calda)
    var haTq = a.calda && a.tanque ? a.tanque / a.calda : 0;
    if (a.prods.length) h += '<div class="pr' + (haTq ? ' t4' : '') + '"><span class="h">Produto</span><span class="h d">Dose</span>' + (haTq ? '<span class="h tq">Por tanque</span>' : '') + '<span class="h q">Total ' + (haP ? 'a aplicar' : '') + '</span>' +
      a.prods.map(function (p) {
        var t = total(p.dose * base, p.unidade), k = haTq ? total(p.dose * haTq, p.unidade) : null;
        return '<span>' + esc(p.nome) + '</span><span class="d">' + n(p.dose, p.dose < 1 ? 2 : 1) + ' ' + esc(p.unidade) + '</span>' +
          (k ? '<span class="tq">' + qtd(k) + '</span>' : '') + '<span class="q">' + n(t[0], t[0] < 10 ? 1 : 0) + ' ' + esc(t[1]) + '</span>';
      }).join('') + '</div>';
    if (a.calda) h += '<div class="calda">' + caldaTxt(a, base, haTq) + '</div>';
    if (a.obs) h += '<div class="obs">📝 ' + esc(a.obs) + '</div>';
    h += a.tal.map(function (t) {
      if (t.feito) return '<div class="tl"><span style="width:24px;text-align:center">' + (t.fila ? '⏳' : '✅') + '</span><div class="n"><b>' + esc(t.nome) + '</b><small>' + n(t.ha, 1) + ' ha</small>' + regDe(a, t.nome) + '</div>' +
        '<div class="feito">aplicado ' + dataBR(t.feito) + (t.fila ? '<br><span class="espera">esperando internet</span><br><button class="desf" data-cancela="' + esc(t.fila) + '">cancelar</button>'
          : (t.por ? '<br>' + esc(t.por) : '') + (t.meu ? '<br><button class="desf" data-desf="' + esc(a.id) + '|' + esc(t.nome) + '">desfazer</button>' : '')) + '</div></div>';
      var pa = (t.parc || []).length ? '<div class="parc">◐ parcial: ' + n(t.feitoHa, 1) + ' de ' + n(t.ha, 1) + ' ha · faltam ' + n(Math.max(0, t.ha - t.feitoHa), 1) + ' ha' +
        t.parc.map(function (x) { return '<br>' + dataBR(x.d) + ' · ' + n(x.ha, 1) + ' ha' + (x.fila ? ' ⏳' : (x.por ? ' · ' + esc(x.por) : '') + (x.meu ? '<button data-desp="' + esc(a.id) + '|' + esc(x.id) + '|' + esc(t.nome) + '">desfazer</button>' : '')); }).join('') + '</div>' : '';
      return '<label class="tl"><input type="checkbox" data-rec="' + esc(a.id) + '" value="' + esc(t.nome) + '"' + ((selec[a.id] || []).indexOf(t.nome) >= 0 ? ' checked' : '') + '><div class="n"><b>' + esc(t.nome) + '</b><small>' + n(t.ha, 1) + ' ha' + (t.data ? ' · prevista ' + dataBR(t.data) : '') + '</small>' + pa + '</div></label>';
    }).join('');
    if (pend.length) h += '<div class="marcar"><button class="btn" data-marcar="' + esc(a.id) + '" id="bt_' + esc(a.id) + '">✔ Marcar aplicado</button></div>';
    h += '<button class="vermapa" data-vm="' + esc(a.id) + '">' + (aberto[a.id] ? '▴ Esconder mapa' : '🗺️ Ver no mapa') + '</button>' + (aberto[a.id] ? '<div class="mini" id="mm_' + esc(a.id) + '"></div>' : '') + '</div>';
    return h;
  }
  function qtd(t) { return n(t[0], t[0] < 1 ? 2 : t[0] < 10 ? 1 : 0) + ' ' + esc(t[1]); }
  // calda e tanques: quantos tanques cheios e quanto vai no último (quando sobra área)
  function caldaTxt(a, base, haTq) {
    var s = 'Calda ' + n(a.calda) + ' L/ha';
    if (!haTq) return s;
    s += ' · tanque de ' + n(a.tanque) + ' L = <b>' + n(haTq, 1) + ' ha por tanque</b>';
    if (!base) return s;
    var cheios = Math.floor(base / haTq + 1e-6), resto = base - cheios * haTq;
    if (resto < 0.05) return s + ' · ' + cheios + (cheios === 1 ? ' tanque' : ' tanques');
    return s + ' · ' + cheios + (cheios === 1 ? ' tanque cheio' : ' tanques cheios') + ' + 1 último de <b>' + n(resto * a.calda) + ' L</b> (' + n(resto, 1) + ' ha): ' +
      a.prods.map(function (p) { return esc(p.nome) + ' ' + qtd(total(p.dose * resto, p.unidade)); }).join(' · ');
  }
  function marcados(id) { return Array.prototype.slice.call(document.querySelectorAll('input[data-rec="' + id + '"]:checked')).map(function (c) { return c.value; }); }
  function contar(id) { var b = document.getElementById('bt_' + id); if (!b) return; var k = marcados(id).length; b.disabled = !k; b.textContent = k ? '✔ Marcar aplicado (' + k + (k > 1 ? ' talhões' : ' talhão') + ')' : 'Toque no talhão que você aplicou'; }
  async function desfazer(id, t) {
    if (!confirm('Desfazer a aplicação marcada em ' + t + '?')) return;
    try { await api('/api/portal/aplicar', { rec_id: id, talhoes: [t], desfazer: true }); toast('Desfeito'); await carregar(); }
    catch (e) { toast(e.message); }
  }
  /* ---------- operador: aba Mapa (onde já foi aplicado) ---------- */
  function abasOp() {
    return '<div class="abas">' + [['apl', 'Aplicações'], ['mapa', 'Mapa'], ['cal', 'Calendário']].map(function (x) {
      return '<button data-opa="' + x[0] + '" class="' + (opAba === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  // o calendário do operador sempre abre no dia de hoje
  function calHoje() { var h = hoje(); CAL.y = Number(h.slice(0, 4)); CAL.m = Number(h.slice(5, 7)) - 1; CAL.sel = h; }
  function ligarAbasOp() { document.querySelectorAll('[data-opa]').forEach(function (b) { b.onclick = function () { opAba = b.dataset.opa; if (opAba === 'cal') calHoje(); pintar(); window.scrollTo(0, 0); }; }); }
  function calOperador() {
    var ev = eventosCal([]);
    if (!CAL.y) calHoje();
    $('#conteudo').innerHTML = abasOp() + '<h2 class="talhao">Calendário<small>aplicações a fazer e feitas</small></h2>' + calendario(ev, false);
    ligarAbasOp(); ligarCal();
  }
  var COR_ST = { ok: '#2E7D32', pend: '#E08A00', atr: '#C62828' };
  function stTal(a, t) { return t.feito ? 'ok' : (t.data && t.data < hoje()) ? 'atr' : 'pend'; }
  function mapaOperador() {
    var ap = (D.aplicacoes || []).slice().sort(function (x, y) { return (x.status === 'aplicada') - (y.status === 'aplicada') || (x.data < y.data ? -1 : 1); });
    if (opMapa !== '*' && !ap.some(function (x) { return x.id === opMapa; })) opMapa = '*';
    var areas = {}; ((D.mapa && D.mapa.features) || []).forEach(function (f) { var q = f.properties || {}; if (q.nome) areas[q.nome] = (areas[q.nome] || 0) + (Number(q.area_ha) || 0); });
    // situação de cada talhão: numa aplicação escolhida, ou somando todas (pior situação vence)
    var st = {}, det = {}, peso = { atr: 3, pend: 2, ok: 1 };
    ap.forEach(function (x) {
      if (opMapa !== '*' && x.id !== opMapa) return;
      x.tal.forEach(function (t) {
        var s = stTal(x, t);
        var k = t.chave || t.nome;   // em "Todas as fazendas" o talhão leva o nome da fazenda
        if (!st[k] || peso[s] > peso[st[k]]) st[k] = s;
        (det[k] = det[k] || []).push(esc(x.titulo) + ': ' + (s === 'ok' ? 'aplicado ' + dataBR(t.feito) : s === 'atr' ? 'atrasado (prevista ' + dataBR(t.data) + ')' : 'a aplicar' + (t.data ? ' · prevista ' + dataBR(t.data) : '')));
      });
    });
    var ha = { ok: 0, pend: 0, atr: 0 }; Object.keys(st).forEach(function (k) { ha[st[k]] += areas[k] || 0; });
    var h = abasOp() + '<div class="campo-sel"><select id="selOpMapa"><option value="*">Todas as aplicações</option>' + ap.map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (x.id === opMapa ? ' selected' : '') + '>' + esc(x.titulo) + (x.status === 'aplicada' ? ' (aplicada)' : x.data ? ' · ' + dataBR(x.data) : '') + '</option>'; }).join('') + '</select></div>' +
      '<div class="mapa-sat" id="mapaOp"></div>' +
      '<div class="leg"><span><i style="background:' + COR_ST.ok + '"></i>Aplicado · ' + n(ha.ok, 1) + ' ha</span><span><i style="background:' + COR_ST.pend + '"></i>A aplicar · ' + n(ha.pend, 1) + ' ha</span>' +
      '<span><i style="background:' + COR_ST.atr + '"></i>Atrasado · ' + n(ha.atr, 1) + ' ha</span><span><i style="background:#9AA5A0"></i>' + (opMapa === '*' ? 'sem aplicação' : 'fora desta aplicação') + '</span></div>' +
      '<div class="sem" style="font-size:12.5px;margin:4px 2px">' + (opMapa === '*' ? 'Com todas as aplicações, o talhão mostra a situação mais urgente. ' : '') + 'Toque no talhão para ver o detalhe.</div>';
    $('#conteudo').innerHTML = h;
    ligarAbasOp();
    $('#selOpMapa').onchange = function () { opMapa = this.value; pintar(); };
    desenharMapa($('#mapaOp'), function (nm) {
      return st[nm] ? { color: '#FFFFFF', weight: 2, fillColor: COR_ST[st[nm]], fillOpacity: 0.6 } : { color: '#FFFFFF', weight: 1, fillColor: '#9AA5A0', fillOpacity: 0.15 };
    }, function (nm, q) { return '<b>' + esc(nm) + '</b>' + (q.area_ha ? ' · ' + n(q.area_ha, 1) + ' ha' : '') + (det[nm] ? '<br>' + det[nm].join('<br>') : '<br>sem aplicação'); });
  }
  function miniMapa(a) {
    var el = document.getElementById('mm_' + a.id); if (!el) return;
    var st = {}; a.tal.forEach(function (t) { st[t.chave || t.nome] = t.feito ? 'ok' : 'pend'; });
    desenharMapa(el, function (nm) {
      return st[nm] === 'pend' ? { color: '#FFFFFF', weight: 2, fillColor: '#E08A00', fillOpacity: 0.6 }
        : st[nm] === 'ok' ? { color: '#FFFFFF', weight: 2, fillColor: '#2E7D32', fillOpacity: 0.55 }
        : { color: '#FFFFFF', weight: 1, fillColor: '#9AA5A0', fillOpacity: 0.15 };
    }, function (nm, q) { return '<b>' + esc(nm) + '</b>' + (q.area_ha ? '<br>' + n(q.area_ha, 1) + ' ha' : '') + (st[nm] ? '<br>' + (st[nm] === 'ok' ? 'aplicado' : 'a aplicar') : ''); });
  }

  /* ---------- registro mostrado no cartão ---------- */
  function n1(v) { return String(Math.round(Number(v) * 10) / 10).replace('.', ','); }
  function regDe(a, nome) {
    var g = (a.registros || []).filter(function (x) { return (x.talhoes || []).indexOf(nome) >= 0; }).pop();
    if (!g) return '';
    var l = [g.inicio ? g.inicio + (g.fim ? '–' + g.fim : '') : '', g.vento != null ? 'vento ' + n1(g.vento) + ' km/h' : '', g.temp != null ? n1(g.temp) + ' °C' : '', g.umid != null ? n1(g.umid) + '% umid.' : ''].filter(Boolean);
    return '<div class="reg">' + esc(l.join(' · ')) + (g.obs ? (l.length ? '<br>' : '') + '“' + esc(g.obs) + '”' : '') +
      ((g.fotos || []).length ? '<div>' + g.fotos.map(function (u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt=""></a>'; }).join('') + '</div>' : '') + '</div>';
  }

  /* ---------- folha "Marcar aplicado": só a data é obrigatória ---------- */
  var LIM = { vento: 10, temp: 30, umid: 55 };   // boas práticas de pulverização: só avisa, não impede
  function abrirFolha(id) {
    var a = (D.aplicacoes || []).filter(function (x) { return x.id === id; })[0], tal = marcados(id);
    if (!a || !tal.length) return;
    var sel = a.tal.filter(function (t) { return tal.indexOf(t.nome) >= 0; });
    var ha = sel.reduce(function (s, t) { return s + Math.max(0, t.ha - (t.feitoHa || 0)); }, 0);
    var fotos = [], modo = 'todo', um = sel.length === 1 ? sel[0] : null, falta1 = um ? Math.max(0, um.ha - (um.feitoHa || 0)) : 0;
    var parteHtml = um ? '<div class="seg"><button type="button" data-modo="todo" class="on">Talhão todo · ' + n(falta1, 1) + ' ha</button><button type="button" data-modo="parte">Só uma parte</button></div>' +
        '<div class="campo oculto" id="fParteBox"><label class="l">Hectares aplicados agora *</label><input id="fHa" inputmode="decimal" placeholder="até ' + n(falta1, 1) + ' ha"></div>'
      : '<div class="sem" style="font-size:12.5px;margin:-4px 0 8px">Para lançar só parte de um talhão, marque um talhão por vez.</div>';
    var v = document.createElement('div'); v.className = 'veu';
    v.innerHTML = '<div class="folha"><h3>Marcar aplicado</h3><div class="q">' + esc(a.titulo) + ' · ' + esc(tal.join(', ')) + ' · ' + n(ha, 1) + ' ha</div>' +
      parteHtml +
      '<div class="gdh"><div class="campo"><label class="l">Data *</label><input type="date" id="fData" value="' + hoje() + '" max="' + hoje() + '"></div>' +
      '<div class="campo"><label class="l">Início</label><input type="time" id="fIni"></div><div class="campo"><label class="l">Fim</label><input type="time" id="fFim"></div></div>' +
      '<div class="g3"><div class="campo"><label class="l">Vento (km/h)</label><input id="fVento" inputmode="decimal" placeholder="—"></div>' +
      '<div class="campo"><label class="l">Temp. (°C)</label><input id="fTemp" inputmode="decimal" placeholder="—"></div>' +
      '<div class="campo"><label class="l">Umidade (%)</label><input id="fUmid" inputmode="decimal" placeholder="—"></div></div>' +
      '<div id="fAlerta"></div>' +
      '<div class="fotos" id="fFotos"></div><button type="button" class="addfoto" id="fAdd">📷 Adicionar foto (opcional)</button>' +
      '<input type="file" id="fArq" accept="image/*" capture="environment" class="oculto">' +
      '<div class="campo" style="margin-top:10px"><label class="l">Observação (opcional)</label><textarea id="fObs" rows="2" placeholder="ex.: parei 20 min por garoa"></textarea></div>' +
      '<button class="btn" id="fOk">✔ Confirmar aplicação</button><button class="btn sec" id="fNao">Cancelar</button></div>';
    document.body.appendChild(v);
    v.querySelectorAll('[data-modo]').forEach(function (bt) { bt.onclick = function () {
      modo = bt.dataset.modo; v.querySelectorAll('[data-modo]').forEach(function (x) { x.classList.toggle('on', x === bt); });
      v.querySelector('#fParteBox').classList.toggle('oculto', modo !== 'parte'); if (modo === 'parte') v.querySelector('#fHa').focus();
    }; });
    var val = function (i) { var x = String(v.querySelector(i).value || '').replace(',', '.').trim(); return x === '' ? '' : Number(x); };
    var avisar = function () {
      var al = [], ve = val('#fVento'), te = val('#fTemp'), um = val('#fUmid');
      if (ve !== '' && ve > LIM.vento) al.push('vento acima de ' + LIM.vento + ' km/h');
      if (te !== '' && te > LIM.temp) al.push('temperatura acima de ' + LIM.temp + ' °C');
      if (um !== '' && um < LIM.umid) al.push('umidade abaixo de ' + LIM.umid + '%');
      v.querySelector('#fAlerta').innerHTML = al.length ? '<div class="alerta">⚠ Clima fora do ideal: ' + al.join(', ') + '. Pode registrar mesmo assim.</div>' : '';
    };
    ['#fVento', '#fTemp', '#fUmid'].forEach(function (i) { v.querySelector(i).addEventListener('input', avisar); });
    v.querySelector('#fAdd').onclick = function () { if (fotos.length >= 3) { toast('Até 3 fotos por aplicação'); return; } v.querySelector('#fArq').click(); };
    v.querySelector('#fArq').onchange = async function () {
      var f = this.files && this.files[0]; this.value = ''; if (!f) return;
      try { var b = await reduzir(f); fotos.push(b); v.querySelector('#fFotos').innerHTML = fotos.map(function (x) { return '<img src="' + URL.createObjectURL(x) + '" alt="">'; }).join(''); }
      catch (e) { toast('Não deu para usar essa foto'); }
    };
    v.querySelector('#fNao').onclick = function () { v.remove(); };
    v.querySelector('#fOk').onclick = async function () {
      var dt = v.querySelector('#fData').value;
      if (!dt) { toast('Informe a data da aplicação'); return; }
      if (dt > hoje()) { toast('A data não pode ser no futuro'); return; }
      var haParte = 0;
      if (modo === 'parte') {
        haParte = Number(String(v.querySelector('#fHa').value || '').replace(',', '.'));
        if (!(haParte > 0)) { toast('Informe quantos hectares aplicou'); return; }
        if (haParte > falta1 + 0.05) { toast('Passa do que falta no talhão (' + n(falta1, 1) + ' ha)'); return; }
      }
      var item = { ha: haParte || undefined, id: 'rg' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), rec_id: id, talhoes: tal, data: dt, em: new Date().toISOString(),
        registro: { inicio: v.querySelector('#fIni').value, fim: v.querySelector('#fFim').value, vento: val('#fVento'), temp: val('#fTemp'), umid: val('#fUmid'), obs: v.querySelector('#fObs').value.trim() },
        fotos: fotos, fazenda: $('#selFaz').value };
      this.disabled = true;
      // o Safari do iPhone às vezes recusa guardar Blob: guarda os bytes da foto
      item.fotos = await Promise.all(fotos.map(function (b) { return b.arrayBuffer().then(function (buf) { return { buf: buf, tipo: b.type || 'image/jpeg' }; }); }));
      await filaPor(item);          // guarda primeiro: sem internet nada se perde
      selec[id] = [];
      v.remove();
      await sobreporFila(); pintar(); faixa();
      var ok = await enviarFila();
      toast(ok ? '✔ Aplicação registrada. O consultor já vê no app.' : '✔ Guardado no celular. Envia sozinho quando tiver internet.');
    };
  }
  // foto menor antes de guardar/enviar (até 1600 px, JPEG)
  function reduzir(arq) {
    return new Promise(function (ok, falha) {
      var u = URL.createObjectURL(arq), im = new Image();
      im.onload = function () {
        var e = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * e); c.height = Math.round(im.naturalHeight * e);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? ok(b) : falha(new Error('foto')); }, 'image/jpeg', 0.8);
      };
      im.onerror = function () { URL.revokeObjectURL(u); falha(new Error('foto')); };
      im.src = u;
    });
  }

  /* ---------- fila sem internet (IndexedDB: guarda também as fotos) ---------- */
  var dbP = null;
  function db() {
    if (!dbP) dbP = new Promise(function (ok, falha) {
      var r = indexedDB.open('amvs-portal', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('fila', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { falha(r.error); };
    });
    return dbP;
  }
  function loja(modo, fn) { return db().then(function (d) { return new Promise(function (ok, falha) { var t = d.transaction('fila', modo), s = t.objectStore('fila'), r = fn(s); t.oncomplete = function () { ok(r && r.result); }; t.onerror = function () { falha(t.error); }; }); }); }
  function filaPor(item) { return loja('readwrite', function (s) { return s.put(item); }); }
  function filaTudo() { return loja('readonly', function (s) { return s.getAll(); }).then(function (l) { return (l || []).sort(function (a, b) { return a.em < b.em ? -1 : 1; }); }).catch(function () { return []; }); }
  function filaTirar(id) { return loja('readwrite', function (s) { return s.delete(id); }); }
  function filaLimpar() { return loja('readwrite', function (s) { return s.clear(); }); }

  // o que está na fila aparece como aplicado (⏳) até subir
  async function sobreporFila() {
    if (!D || !D.aplicacoes) return;
    var f = await filaTudo();
    f.forEach(function (it) {
      var a = D.aplicacoes.filter(function (x) { return x.id === it.rec_id; })[0]; if (!a) return;
      a.tal.forEach(function (t) {
        if (it.talhoes.indexOf(t.nome) < 0 || t.feito) return;
        if (it.ha && (t.feitoHa || 0) + it.ha < t.ha - 0.05) { t.feitoHa = (t.feitoHa || 0) + it.ha; (t.parc = t.parc || []).push({ id: it.id, d: it.data, ha: it.ha, fila: it.id }); return; }
        t.feito = it.data; t.fila = it.id;
      });
      var pend = a.tal.filter(function (t) { return !t.feito; }).length;
      a.status = !pend ? 'aplicada' : pend < a.tal.length ? 'andamento' : 'pendente';
    });
  }
  var enviando = false;
  async function enviarFila() {
    if (enviando || !tok) return false;
    enviando = true;
    var tudoOk = true;
    try {
      var f = await filaTudo();
      for (var i = 0; i < f.length; i++) {
        var it = f[i], chaves = [];
        try {
          for (var k = 0; k < (it.fotos || []).length; k++) {
            var fo = it.fotos[k], blob = fo instanceof Blob ? fo : new Blob([fo.buf], { type: fo.tipo || 'image/jpeg' });
            var r = await api('/api/portal/foto', blob, { headers: { 'Content-Type': 'image/jpeg', 'X-Foto-Id': it.id + 'f' + k } });
            chaves.push(r.midia);
          }
          var reg = Object.assign({}, it.registro, { fotos: chaves });
          await api('/api/portal/aplicar', { rec_id: it.rec_id, talhoes: it.talhoes, data: it.data, reg_id: it.id, em: it.em, registro: reg, ha: it.ha || undefined });
          await filaTirar(it.id);
        } catch (e) {
          tudoOk = false;
          if (e.rede) break;                   // sem sinal: tenta de novo depois
          await filaTirar(it.id);              // recusado pelo servidor (ex.: já aplicado por outro): avisa e tira
          toast('Não foi possível registrar ' + it.talhoes.join(', ') + ': ' + e.message);
        }
      }
    } finally { enviando = false; }
    if (f && f.length && D) { await carregarQuieto(); }
    faixa();
    return tudoOk;
  }
  async function cancelarFila(id) {
    if (!confirm('Cancelar esta marcação que ainda não foi enviada?')) return;
    await filaTirar(id); await carregarQuieto();
  }
  async function carregarQuieto() { try { await carregar($('#selSafra').value || undefined); } catch (e) {} }
  async function faixa() {
    var el = $('#faixa'); if (!el) return;
    var nf = (await filaTudo()).length, sem = semRede || !navigator.onLine;
    var t = [];
    if (sem) t.push('📶 Sem internet · mostrando os dados guardados neste celular');
    if (nf) t.push('⏳ ' + nf + (nf > 1 ? ' marcações esperando' : ' marcação esperando') + ' internet para enviar');
    el.textContent = t.join(' · ');
    el.className = 'faixa' + (nf ? ' am' : '') + (t.length ? '' : ' oculto');
  }
  window.addEventListener('online', function () { enviarFila(); });
  window.addEventListener('offline', faixa);
  setInterval(function () { if (navigator.onLine) filaTudo().then(function (f) { if (f.length) enviarFila(); }); }, 30000);

  /* ---------- aviso no celular (5h00) ---------- */
  function pushPossivel() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function instalado() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function perguntado() { try { return !!localStorage.getItem(CH + ':push'); } catch (e) { return false; } }
  function cartaoPush() {
    if (!eu || perguntado()) return '';
    if (pushPossivel() && Notification.permission !== 'default') return '';
    var op = eu.papel === 'operador';
    if (!pushPossivel()) {
      if (!/iPhone|iPad|iPod/.test(navigator.userAgent) || instalado()) return '';
      return '<div class="push">🔔 Para receber ' + (op ? 'às 5h o aviso das aplicações do dia' : 'o resumo da soja no fim do dia') + ': no Safari toque em <b>Compartilhar → Adicionar à Tela de Início</b> e abra pelo ícone <b>AMVS Fazenda</b>.</div>';
    }
    // gerente/dono: alerta de alta da soja (disponível da região e futuro 30/04)
    return '<div class="push"><span>' + (op ? '🔔 Receba às 5h da manhã, no celular, as aplicações do dia — mesmo com o portal fechado.'
      : '📈 Receba no celular, no fim do dia, o <b>resumo da soja</b>: disponível da sua região, futuro 30/04 e dólar, com aviso quando bater o maior valor dos últimos 30 dias.') +
      '</span><button class="btn" id="btnPush">' + (op ? 'Receber avisos' : 'Receber alerta') + '</button></div>';
  }
  /* dono/gerente: ao abrir o portal, convite em destaque para ligar o alerta de alta da soja (o celular só liga
     as notificações com o toque da própria pessoa). Se fechar sem ligar, pergunta de novo depois de 3 dias,
     até 3 vezes. Com o aviso já liberado, não aparece. */
  function convidarAlerta() {
    try {
      if (!eu || eu.papel === 'operador' || document.getElementById('veuAlerta')) return;
      var K = CH + ':convite-alta', st = {}; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { st = {}; }
      if (st.n >= 3 || (st.em && Date.now() - st.em < 3 * 864e5)) return;
      var ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      if (pushPossivel() && Notification.permission !== 'default') return;   // já liberado (ou bloqueado nos ajustes)
      if (!pushPossivel() && !(ios && !instalado())) return;                  // navegador sem notificação
      var v = document.createElement('div'); v.className = 'veu'; v.id = 'veuAlerta';
      v.innerHTML = '<div class="folha"><div style="font-size:34px;line-height:1">📈</div><h3 style="margin:8px 0 6px">Resumo da soja no fim do dia</h3>' +
        '<div class="q" style="margin-bottom:12px">Todo dia, no fim da tarde, chega no celular o <b>resumo da soja</b>: disponível da sua região, futuro 30/04 e dólar, com aviso quando bater o <b>maior valor dos últimos 30 dias</b>.</div>' +
        (pushPossivel()
          ? '<button class="btn" id="alSim">🔔 Ativar o alerta</button>'
          : '<div class="push" style="margin-bottom:10px">No iPhone: toque em <b>Compartilhar → Adicionar à Tela de Início</b> e abra pelo ícone <b>AMVS Fazenda</b>. Lá o portal pede para ativar.</div>') +
        '<button class="btn sec" id="alNao">Agora não</button></div>';
      document.body.appendChild(v);
      var fechar = function () { st.n = (st.n || 0) + 1; st.em = Date.now(); try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {} v.remove(); };
      v.querySelector('#alNao').onclick = fechar;
      var sim = v.querySelector('#alSim'); if (sim) sim.onclick = function () { st.n = 3; try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {} v.remove(); ativarAvisos(); };
    } catch (e) { /* sem convite */ }
  }
  function chaveBytes(b) { var x = String(b).replace(/-/g, '+').replace(/_/g, '/'), bin = atob(x + '==='.slice((x.length + 3) % 4)), o = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i); return o; }
  async function assinarPush() {
    var reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (!sub) { var k = await api('/api/portal/push/chave'); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBytes(k.chave) }); }
    await api('/api/portal/push/assinar', { assinatura: sub.toJSON() });
  }
  function ativarAvisos() {
    try { localStorage.setItem(CH + ':push', '1'); } catch (e) {}   // pergunta uma vez só
    Notification.requestPermission().then(async function (p) {
      if (p !== 'granted') { toast('Avisos bloqueados. Dá para liberar nos Ajustes do celular.'); pintar(); return; }
      try { await assinarPush(); toast(eu && eu.papel !== 'operador' ? '📈 Pronto! O resumo da soja chega no celular no fim do dia.' : '🔔 Pronto! Às 5h chegam as aplicações do dia.'); } catch (e) { toast('Não deu para ligar os avisos: ' + e.message); }
      pintar();
    });
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/portal-sw.js', { scope: '/portal' }).catch(function () {});
    navigator.serviceWorker.addEventListener('message', function (ev) { if (ev.data && ev.data.abrir === 'avisos') { if (eu && eu.papel !== 'operador') abrirAvisos(); return; } if (ev.data && ev.data.abrir === 'fazer') { filtro = 'fazer'; if (D) pintar(); } });
  }
  if (/[?&]aba=fazer/.test(location.search)) { filtro = 'fazer'; try { history.replaceState(null, '', '/portal'); } catch (e) {} }
  // sessão guardada: abre mesmo sem internet (dados do aparelho); só sai se o servidor recusar o login
  if (tok) iniciar().then(function () {
    if (eu) enviarFila();   // o que ficou guardado sem internet (operador ou gerente)
    if (eu) {   // operador (aplicações) e gerente (alerta de alta da soja): renova a assinatura do aviso
      if (pushPossivel() && Notification.permission === 'granted' && navigator.onLine) assinarPush().catch(function () {});
    }
    convidarAlerta();
  }).catch(function (e) {
    if (e && e.rede) { $('#telaLogin').classList.add('oculto'); $('#telaApp').classList.remove('oculto'); $('#conteudo').innerHTML = '<div class="vazio">Sem internet e o portal ainda não foi aberto neste celular com sinal. Abra uma vez com internet.</div>'; }
  });
})();
</script>
</body></html>`;
}
