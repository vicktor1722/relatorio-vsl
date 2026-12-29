import { DPG_CSS, DPG_JS } from './graficodp.js';
import { MAPA_CHUVA_CSS, MAPA_CHUVA_JS } from './mapachuva.js';
import { EXPORTA_CHUVA_JS } from './exportachuva.js';
/* ============================================================
   agroadmin.js — pedaços do painel /admin ligados a Plantio e Recomendações.
   O admin.js só encaixa estes textos em lugares marcados; aqui ficam
   abas, estilos e o JavaScript do painel. (Dentro de um template literal do
   admin.js: nada de crases nem de dólar+chave aqui.)
   ============================================================ */

export const AGRO_ABAS =
  '<button data-aba="plantio" id="abaPlantio" style="display:none">Plantio</button>' +
  '<button data-aba="mapas" id="abaMapas" style="display:none">🗺️ Mapas</button>' +
  '<button data-aba="recs" id="abaRecs" style="display:none">Recomendações</button>' +
  '<button data-aba="colheita" id="abaColheita" style="display:none">🌾 Colheita</button>' +
  '<button data-aba="agenda" id="abaAgenda" style="display:none">📅 Calendário</button>' +
  '<button data-aba="custo" id="abaCusto" style="display:none">Custo × produção</button>' +
  '<button data-aba="acessos" id="abaAcessos" style="display:none">Acessos fazenda</button>' +
  '<button data-aba="modulos" id="abaModulos" style="display:none">Módulos</button>';

export const AGRO_PAINEIS = `
    <section class="painel" id="pPlantio"><div id="agPlantio" class="ag-tela"></div></section>
    <section class="painel" id="pMapas"><div id="agMapas" class="ag-tela"></div></section>
    <section class="painel" id="pRecs"><div id="agRecs" class="ag-tela"></div></section>
    <section class="painel" id="pAgenda"><div id="agAgenda"><div class="aviso">Carregando…</div></div><script src="/planopdf.js" defer></script></section>
    <section class="painel" id="pColheita"><div id="agColheita"><div class="aviso">Carregando…</div></div></section>
    <section class="painel" id="pCusto"><div id="agCusto"><div class="aviso">Carregando…</div></div></section>
    <section class="painel" id="pAcessos"><div id="agAcessos"><div class="aviso">Carregando…</div></div></section>
    <section class="painel" id="pModulos">
      <div id="boxModulos"><div class="aviso">Carregando…</div></div>
    </section>
`;

export const AGRO_CSS = `

/* ---------- cartão Agenda da semana (Visão geral) ---------- */
.agd{cursor:pointer}.agd h2 small{font-weight:400;color:var(--fraco);font-size:13px;margin-left:6px}
.agd-sem{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.agd-dia{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;border:1px solid var(--linha);border-radius:10px;background:#FAFBFA;padding:6px 2px 8px;cursor:pointer;min-width:0;min-height:78px}
.agd-dia small{font-size:11px;color:var(--fraco);text-transform:uppercase}.agd-dia b{font-size:16px}
.agd-dia.hoje{border-color:var(--verde);background:var(--verde-claro)}.agd-dia.hoje b{color:var(--verde-escuro)}.agd-dia.passou{opacity:.6}
.agd-dia i{display:flex;gap:1px;flex-wrap:wrap;justify-content:center;font-style:normal}.agd-dia i .ai{width:18px;height:13px}
.agd-dia em{position:absolute;top:4px;right:5px;font-style:normal;font-size:10.5px;font-weight:700;background:var(--verde);color:#fff;border-radius:9px;padding:0 5px;line-height:16px}
.agd-res{display:flex;gap:16px;font-size:13px;color:var(--fraco);margin:10px 2px 4px}.agd-res b{color:var(--texto);font-size:15px}
.agd-prox{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px;margin-top:6px}
.agd-it{display:flex;align-items:center;gap:7px;border:0;border-left:4px solid currentColor;border-radius:8px;background:#FAFBFA;padding:7px 9px;font-size:13px;text-align:left;cursor:pointer;min-width:0}
.agd-it b{color:var(--texto);white-space:nowrap}.agd-it span{color:var(--fraco);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.agd-it .ai{width:18px;height:13px;flex:none}
.agd .c-vis{color:#7B3FBF}.agd .c-lem{color:#D9822B}.agd .c-prev{color:#3B78C3}.agd .c-apl{color:#2F9E5B}.agd .c-perto{color:#E0A100}.agd .c-venc{color:#C0392B}.agd .c-ok{color:#2E8B8B}
@media (max-width:620px){.agd-dia em{display:none}.agd-sem{gap:3px}.agd-dia{min-height:66px;padding:5px 1px 6px}.agd-dia i .ai{width:15px;height:11px}.agd-res{gap:10px}}
/* ---------- Calendário (agenda) ---------- */
.agc-ev.c-visf.feito,.agc-it.c-visf.feito{opacity:1}
#agAgenda .agc-it.c-vis b .ai{color:#7B3FBF}#agAgenda .agc-it.c-lem b .ai{color:#D9822B}#agAgenda .agc-it.c-visf b .ai{color:#2F9E5B}#agAgenda .agc-it.c-prev b .ai{color:#3B78C3}#agAgenda .agc-it.c-apl b .ai{color:#2F9E5B}#agAgenda .agc-it.c-perto b .ai{color:#E0A100}#agAgenda .agc-it.c-venc b .ai{color:#C0392B}#agAgenda .agc-it.c-ok b .ai{color:#2E8B8B}#agAgenda .agc-it.c-colh b .ai{color:#9A5B12}
#agAgenda .c-visf,.agd .c-visf,.agc-ver .c-visf{color:#2F9E5B}.agc-ev.c-visf{background:#E8F5EE}.agc-ver button.on.c-visf{background:#EEF8F2}
.agc-vr{background:#F3FAF6;border:1px solid #D3EBDD;border-radius:8px;padding:6px 8px;margin-top:6px;font-size:12.5px;color:var(--texto)}
.agc-vr div{display:flex;gap:6px;margin:1px 0}.agc-vr i{font-style:normal;color:var(--fraco);min-width:74px}
.agc-acoes a{font-size:12.5px;font-weight:700;color:var(--verde);text-decoration:none}
.agc-ver{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px}.agc-ver>span{font-size:12.5px;color:var(--fraco)}
.agc-ver button{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--linha);background:#fff;border-radius:18px;padding:5px 11px;font-size:13px;color:var(--fraco);cursor:pointer;opacity:.75}
.agc-ver button .ai{filter:grayscale(1);opacity:.6}
.agc-ver button.on{opacity:1;border-color:currentColor;background:#fff;font-weight:700}.agc-ver button.on .ai{filter:none;opacity:1}
.agc-ver button.on.c-vis{background:#F6F0FC}.agc-ver button.on.c-prev{background:#F1F6FC}.agc-ver button.on.c-colh{background:#FBF4EA}
.ai.vis{width:20px;height:13px}.ai.lem{width:13px;height:13px}.ai.pulv{width:30px;height:14px}.ai.colh{width:27px;height:15px}
.agc-ev .ai.pulv{width:24px;height:11px}.agc-ev .ai.colh{width:22px;height:12px}.agc-ev .ai.vis{width:17px;height:11px}.agc-ev .ai.lem{width:11px;height:11px}
.agc-it .ai.pulv{width:30px;height:14px}.agc-it .ai.colh{width:28px;height:16px}
.agd-dia i .ai.pulv{width:24px;height:11px}.agd-dia i .ai.colh{width:22px;height:12px}.agd-it .ai.pulv{width:26px;height:12px}
.agc-leg .ai.pulv{width:28px;height:13px}.agc-leg .ai.colh{width:26px;height:14px}.agd-it .ai.colh{width:24px;height:13px}
#agAgenda .c-colh,.agd .c-colh,.agc-ver .c-colh{color:#9A5B12}.agc-ev.c-colh{background:#FBF4EA}

.agc-barra{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
.agc-f{display:flex;align-items:center;gap:6px;background:#fff;border:1px solid var(--linha);border-radius:10px;padding:2px 4px 2px 10px;font-size:12.5px;color:var(--fraco)}
.agc-f select{border:0;background:transparent;font-size:14px;padding:7px 4px;max-width:200px;color:var(--texto)}
.agc-seg{display:inline-flex;border:1px solid var(--linha);border-radius:10px;overflow:hidden;background:#fff}
.agc-seg button{border:0;background:#fff;padding:8px 13px;font-size:13.5px;cursor:pointer}.agc-seg button.on{background:var(--verde-claro);font-weight:700;color:var(--verde-escuro)}
.agc-ck{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;cursor:pointer}.agc-ck input{width:18px;height:18px;accent-color:var(--verde)}
.agc-esp{flex:1}
.agc-bt{border:1px solid var(--linha);background:#fff;border-radius:10px;padding:8px 14px;font-size:13.5px;font-weight:700;cursor:pointer}
.agc-bt.v{background:var(--verde);border-color:var(--verde);color:#fff}
.agc{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:14px;align-items:start}
.agc-mes{display:flex;align-items:center;gap:10px;margin:2px 0 8px}.agc-mes b{font-size:18px}
.agc-mes button{width:32px;height:32px;border-radius:50%;border:1px solid var(--linha);background:#fff;font-size:18px;cursor:pointer}
.agc-mes .agc-hoje{width:auto;border-radius:16px;padding:0 12px;font-size:13px}
.agc-grade{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));background:#fff;border:1px solid var(--linha);border-radius:12px;overflow:hidden}
.agc-dow{font-size:11.5px;font-weight:700;color:var(--fraco);text-transform:uppercase;padding:6px 8px;background:#F7FAF8;border-bottom:1px solid var(--linha)}
.agc-dia{min-height:96px;border-right:1px solid #EDF1EE;border-bottom:1px solid #EDF1EE;padding:4px 5px 6px;cursor:pointer;min-width:0}
.agc-dia:nth-child(7n){border-right:0}.agc-dia.alto{min-height:320px}
.agc-dia.fora{background:#FAFBFA;color:#B5BEB8}.agc-dia.sel{box-shadow:inset 0 0 0 2px var(--verde);background:#F4FAF6}
.agc-n{display:flex;align-items:center;justify-content:space-between;gap:4px;height:22px}.agc-n b{font-size:13px;padding:1px 6px;white-space:nowrap;overflow:hidden}.agc-n small{font-weight:400;color:var(--fraco)}
.agc-dia.hoje .agc-n b{background:var(--verde);color:#fff;border-radius:11px}
.agc-add{border:0;background:transparent;color:#8A9A90;font-size:15px;cursor:pointer;opacity:0;padding:0 4px}.agc-dia:hover .agc-add,.agc-dia.sel .agc-add{opacity:1}
.agc-ev{display:flex;gap:4px;align-items:center;width:100%;border:0;border-radius:6px;padding:2px 4px;margin-top:3px;font-size:11.5px;text-align:left;cursor:pointer;min-width:0}
.agc-ev span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--texto)}.agc-dia.alto .agc-ev span{white-space:normal}
.agc-ev .ai,.agc-it .ai,.agc-leg .ai,.agc-tipo .ai{width:17px;height:12px;flex:none}
.agc-ev.feito{opacity:.5}
.agc-mais{border:0;background:transparent;color:var(--fraco);font-size:11.5px;font-weight:700;padding:2px 4px;cursor:pointer}
#agAgenda .c-vis{color:#7B3FBF}#agAgenda .c-lem{color:#D9822B}#agAgenda .c-prev{color:#3B78C3}#agAgenda .c-apl{color:#2F9E5B}#agAgenda .c-perto{color:#E0A100}#agAgenda .c-venc{color:#C0392B}#agAgenda .c-ok{color:#2E8B8B}
.agc-ev.c-vis{background:#F3ECFB}.agc-ev.c-lem{background:#FDF2E6}.agc-ev.c-prev{background:#EAF1FA}.agc-ev.c-apl{background:#E8F5EE}.agc-ev.c-perto{background:#FFF6DA}.agc-ev.c-venc{background:#FBEAE8}.agc-ev.c-ok{background:#E6F4F4}
.agc-leg{display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--fraco);margin-top:8px}.agc-leg span{display:inline-flex;gap:4px;align-items:center}
.agc-lado{display:flex;flex-direction:column;gap:12px}
.agc-cx{background:#fff;border:1px solid var(--linha);border-radius:12px;padding:12px}.agc-cx h3{margin:0 0 8px;font-size:15px}
.agc-it{border-left:4px solid currentColor;border-radius:8px;background:#FAFBFA;padding:8px 10px;margin-top:8px;font-size:13px}
.agc-it b{display:flex;gap:6px;align-items:center;color:var(--texto)}.agc-it span{display:block;color:var(--fraco);margin-top:2px}
.agc-it.feito{opacity:.6}.agc-it.mini{cursor:pointer}
.agc-acoes{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.agc-acoes button{font-size:12px;border:1px solid var(--linha);border-radius:8px;padding:4px 9px;background:#fff;cursor:pointer}
.agc-tipo{display:flex;gap:8px;margin:4px 0 12px}
.agc-tipo button{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:9px 6px;border:1.5px solid var(--linha);border-radius:10px;background:#fff;font-size:14px;cursor:pointer}
.agc-tipo button.on{border-color:var(--verde);background:var(--verde-claro);font-weight:700}
.agc-tipo button[data-t=visita] .ai{color:#7B3FBF}.agc-tipo button[data-t=lembrete] .ai{color:#D9822B}
.agc-freq{border:1.5px solid #CFE3D6;background:#F3F8F4;border-radius:12px;padding:10px 12px;margin:2px 0 12px}
.agc-freq-t{font-weight:700;color:var(--verde);margin-bottom:8px}
.agc-seg{display:flex;background:#E4ECE6;border-radius:9px;padding:3px;gap:3px}
.agc-seg button{flex:1;border:0;background:transparent;border-radius:7px;padding:7px 6px;font-size:14px;color:#5B6B60;font-weight:600;cursor:pointer}
.agc-seg button.on{background:#fff;color:var(--verde);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.agc-freq-n{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0 8px;font-size:14px}
.agc-freq-n input{width:70px;text-align:center;font-size:16px;font-weight:700;padding:6px;border:1.5px solid var(--verde);border-radius:8px}
.agc-freq-n .ag-chip{cursor:pointer}
.agc-freq-n .ag-chip.on{background:var(--verde-claro);color:var(--verde);border-color:var(--verde);font-weight:700}
.agc-freq .campo{margin-bottom:8px}
.agc-freq-prox{background:#fff;border-radius:8px;padding:8px 10px;font-size:13px;color:var(--verde)}
.agc-semnav{display:flex;align-items:center;justify-content:space-between;border:1px solid var(--linha);border-radius:10px;padding:4px;margin:0 0 10px}
.agc-semnav button{width:36px;height:36px;border-radius:8px;border:0;background:#F3F7F4;font-size:20px;cursor:pointer}
@media (min-width:700px){.agc-ov{align-items:center}.agc-ov .ag-mod{border-radius:18px}}
@media (max-width:979px){.agc{grid-template-columns:1fr}.agc-dia{min-height:70px;padding:3px 2px 5px}.agc-add{display:none}.agc-n b{padding:1px 3px;overflow:visible}.agc-n small{display:none}.agc-ev{justify-content:center;padding:2px 1px}.agc-ev span{display:none}.agc-dia.alto{min-height:120px}.agc-mais{padding:2px 0;font-size:10.5px}}
.sw{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.35;cursor:pointer}
.sw input{width:22px;height:22px;flex:none;accent-color:var(--verde);margin-top:1px}
.ck{display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer}
.ck input{width:20px;height:20px;accent-color:var(--verde)}
.ck.fixo{color:var(--fraco);cursor:default}
.nota{font-size:12.5px;color:var(--fraco);line-height:1.4;margin:6px 0 0}
/* ---------- Acessos da fazenda / operador ---------- */
.ac-topo{background:#EEF6F0;border:1px solid #CFE5D6;border-radius:12px;padding:12px 14px;margin-bottom:12px;font-size:14px;line-height:1.45}
.ac-topo a{color:var(--verde);font-weight:700}
.ac-lista{background:#fff;border:1px solid var(--linha);border-radius:12px;overflow-x:auto}
.ac-lista table{width:100%;border-collapse:collapse;font-size:13.5px;min-width:620px}
.ac-lista th{text-align:left;font-size:11.5px;color:var(--fraco);padding:8px 10px;border-bottom:1px solid var(--linha)}
.ac-lista td{padding:9px 10px;border-bottom:1px solid #EEF1EF;vertical-align:top}
.ac-tipo{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:10px;background:#E6F0FA;color:#1A4E85}
.ac-tipo.op{background:#FFF3DC;color:#8A5A00}
.ac-fz{display:flex;flex-direction:column;gap:6px;max-height:220px;overflow:auto;border:1px solid var(--linha);border-radius:10px;padding:8px 10px;margin-bottom:12px}
.ac-fz label{display:flex;gap:8px;align-items:center;font-size:14px}.ac-fz input{width:18px;height:18px;accent-color:var(--verde)}
.ag-reg{font-size:12.5px;color:#1A4E85;margin-top:3px;line-height:1.4;overflow-wrap:anywhere}
.ag-regf{display:flex;gap:6px;flex-wrap:wrap;margin-top:5px}.ag-regf img{width:64px;height:64px;object-fit:cover;border-radius:8px;display:block}
/* ---------- Custo × produção ---------- */
.cp-topo{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-bottom:12px}
.cp-topo label{display:block;font-size:12px;color:var(--fraco);margin-bottom:3px}
.cp-topo select,.cp-topo input{padding:8px 10px;border:1px solid var(--linha);border-radius:8px;font-size:14px;background:#fff}
.cp-topo input{width:110px}
.cp-faz{background:#fff;border:1px solid var(--linha);border-radius:12px;padding:12px;margin:0 0 14px;overflow-x:auto}
.cp-faz h3{margin:0 0 2px;font-size:16px;color:var(--verde-escuro)}
.cp-faz .sub{font-size:12.5px;color:var(--fraco);margin-bottom:8px}
.cp-kpis{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 10px}
.cp-kpis div{background:#F3F7F4;border-radius:10px;padding:8px 12px;min-width:120px}
.cp-kpis b{display:block;font-size:17px;color:var(--verde-escuro)}.cp-kpis span{font-size:11.5px;color:var(--fraco)}
.cp-faz table{width:100%;border-collapse:collapse;font-size:13px;min-width:640px}
.cp-faz th{text-align:right;font-size:11.5px;color:var(--fraco);font-weight:600;padding:6px 6px;border-bottom:1px solid var(--linha);white-space:nowrap}
.cp-faz td{text-align:right;padding:6px;border-bottom:1px solid #EEF1EF;white-space:nowrap}
.cp-faz th:first-child,.cp-faz td:first-child{text-align:left}
.cp-faz tr.tot td{font-weight:700;border-top:2px solid var(--linha);border-bottom:0}
/* aba Colheita: cargas (romaneio) por talhão */
.cl-tab tr.cl-lin{cursor:pointer}.cl-tab tr.cl-lin:hover td,.cl-tab tr.cl-lin.on td{background:#F3F8F5}
.cl-ok{background:#E3F2E8;color:#146034;border-radius:8px;padding:2px 8px;font-size:12px;font-weight:700}
.cl-and{background:#FFF3DC;color:#8A5A00;border-radius:8px;padding:2px 8px;font-size:12px;font-weight:700}
.cl-mais{border:1px solid #CFE3D6;background:#F1F8F3;border-radius:8px;padding:4px 8px;font-size:13px;cursor:pointer}
.cl-tab tr.cl-det td{background:#FAFCFB;text-align:left;white-space:normal;padding:8px 10px 10px}
.cl-cg{display:flex;align-items:center;gap:10px;border-bottom:1px dashed #E1E8E3;padding:6px 0}.cl-cg>div{flex:1;min-width:0}
.cl-cg small{display:block;color:var(--fraco);font-size:12px}.cl-del{border:0;background:none;color:#C0392B;text-decoration:underline;font-size:12.5px;cursor:pointer}
.cl-acoes{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px}.cl-acoes .btn{width:auto;margin:0;padding:8px 14px}
.cl-man{display:flex;gap:6px;align-items:center;font-size:12.5px;color:var(--fraco)}.cl-man input{width:80px;padding:7px 8px;border:1px solid var(--linha);border-radius:8px;font-size:14px}
.cl-calc{background:#F3F7F4;border-radius:10px;padding:4px 12px;margin:2px 0 8px;font-size:14px}.cl-calc:empty{display:none}
.cl-calc>div{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed #DCE5DF}.cl-calc>div:last-child{border-bottom:0}
.cl-calc>div.tot b{color:var(--verde-escuro);font-size:15.5px}
.cl-calc .cl-alerta{display:block;background:#FFF3DC;color:#7A5200;border-radius:8px;padding:8px 10px;margin:6px 0;font-size:13px}
.cp-pos{color:#1B7A43}.cp-neg{color:#C62828}.cp-sem{color:var(--fraco)}
.cp-barra{height:8px;border-radius:4px;background:#E3E8E5;overflow:hidden;min-width:70px}
.cp-barra i{display:block;height:100%;background:#D9A21B}
.cp-aviso{background:#FFF3DC;color:#7A5200;border-radius:10px;padding:8px 10px;font-size:12.5px;margin:8px 0 0}
/* ---------- Plantio e Recomendações (módulos novos) ---------- */
.ag-nova-aba::after{content:"novo";margin-left:6px;background:#E53935;color:#fff;font-size:9px;font-weight:700;padding:1px 5px;border-radius:8px;text-transform:uppercase;vertical-align:middle}
.ag-novo{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px}
.ag-novo-card{background:#fff;border-radius:16px;padding:22px 20px;max-width:380px;width:100%;text-align:center}
.ag-novo-ic{font-size:40px}.ag-novo-card h3{margin:6px 0 8px;font-size:19px;color:#146034}
.ag-novo-card p{font-size:14.5px;line-height:1.45;color:#333;margin:0 0 10px}.ag-novo-como{background:#EEF6F0;border-radius:10px;padding:8px 10px}
.ag-novo-card .btn{width:100%;margin:6px 0 0}
.ag-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px;align-items:center}
.ag-chips>span{font-size:12.5px;color:var(--texto-fraco)}
.ag-lapis{border:1px solid #cfe3d6;background:#E8F4EC;border-radius:8px;padding:2px 7px;font-size:14px;margin-left:6px;cursor:pointer;vertical-align:middle}
.ag-ren{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.ag-ren input{font-size:16px;padding:7px 10px;border:2px solid var(--verde,#1B7A43);border-radius:8px;width:170px;max-width:100%}
.ag-ren .btn{padding:8px 12px;width:auto;margin:0}.ag-ren-err{color:#C0392B}
.mp-card{background:#fff;border:2px solid var(--verde,#1B7A43);border-radius:14px;padding:12px 14px;margin:10px 0 14px;box-shadow:0 2px 10px rgba(0,0,0,.06)}
.mp-card .mp-tit{font-size:13px;color:#6B7B72;margin-bottom:6px}.mp-card .mp-tit b{color:#14301F;font-size:16px}
.mp-card .mp-lin{display:flex;gap:8px;align-items:center}
.mp-card input{flex:1;min-width:0;font-size:17px;padding:10px 12px;border:1.5px solid #cfd8d2;border-radius:10px}
.mp-card input:focus{outline:none;border-color:var(--verde,#1B7A43)}
.mp-card .btn{width:auto;margin:0;padding:10px 16px}.mp-card.mp-ver{border-width:1.5px;border-color:#9FD0B1}.mp-card.mp-ver .btn{white-space:nowrap}
.mp-card .mp-acoes{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px}
.mp-card .mp-acoes small{color:#6B7B72;font-size:12px;line-height:1.35}
.mp-card .mp-cancel{border:0;background:none;color:#6B7B72;font-size:14px;cursor:pointer;padding:4px 0;white-space:nowrap}
.mp-card .ag-ren-err{display:block;font-size:13.5px;margin-top:6px}
.mp-sat{height:380px;border-radius:14px;overflow:hidden;border:1px solid #cfd8d2;background:#1d2b22}
.mp-sat .leaflet-tooltip.mp-nome,.mp-ov .leaflet-tooltip.mp-nome{background:rgba(255,255,255,.88);border:0;box-shadow:none;font-weight:800;font-size:11px;color:#14301F;padding:1px 5px;border-radius:5px}
.mp-sat .leaflet-tooltip.mp-nome:before,.mp-ov .leaflet-tooltip.mp-nome:before{display:none}
.mp-sat.longe .leaflet-tooltip.mp-nome,.mp-ov .longe .leaflet-tooltip.mp-nome{display:none}
.mp-sat .leaflet-tooltip.mp-parc,.mp-ov .leaflet-tooltip.mp-parc{font-size:10px;padding:0 3px;background:rgba(255,255,255,.8)}
.mp-sat .leaflet-tooltip.mp-parc.mp-vert,.mp-ov .leaflet-tooltip.mp-parc.mp-vert{writing-mode:vertical-rl;padding:3px 0}
.mp-sat .leaflet-tooltip.mp-bloco,.mp-ov .leaflet-tooltip.mp-bloco{background:#14301F;color:#fff}
.mp-novo{margin:10px 0 4px}
.mp-ov{position:fixed;inset:0;z-index:3000;background:#000}
.mp-ov .mp-ov-mapa{position:absolute;inset:0}
.mp-ov .leaflet-top{top:calc(84px + env(safe-area-inset-top))}
.mp-ov-barra{position:absolute;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top));z-index:1000;background:rgba(20,48,31,.93);color:#fff;border-radius:14px;padding:10px 12px;font-size:13px;display:flex;justify-content:space-between;align-items:flex-end;gap:10px}
.mp-ov-barra small{opacity:.8;font-size:12px}.mp-ov-barra .ha{text-align:right;white-space:nowrap}.mp-ov-barra .ha b{font-size:21px}
.mp-ov-base{position:absolute;left:0;right:0;bottom:0;z-index:1000;background:#fff;padding:12px 14px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -4px 16px rgba(0,0,0,.15);border-radius:18px 18px 0 0}
.mp-ov-base small{display:block;color:#5B6B61;font-size:12.5px;margin-bottom:8px;text-align:center;line-height:1.35}
.mp-ov-base .mp-l2{display:flex;gap:8px}.mp-ov-base .btn{flex:1;margin:0;width:auto;padding:12px 10px}
.mp-ov-base .btn.ok{display:block;width:100%;margin-top:8px}
.mp-ov-base .btn.verm{background:#fff;color:#C0392B;border:1.5px solid #E5B4AE}
.mp-ov-base .btn.secundario{background:#fff;color:#17703D;border:1.5px solid #17703D}.mp-ov-base .btn:disabled{opacity:.45}
.mp-ov-base h3{margin:0 0 2px;font-size:17px}.mp-ov-base p{margin:0 0 10px;color:#5B6B61;font-size:13px}
.mp-ov-base input{width:100%;font-size:17px;padding:11px 12px;border:2px solid var(--verde,#1B7A43);border-radius:10px;margin:4px 0 8px}
.mp-pt{background:#17703D;border:3px solid #fff;border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,.5)}
.mp-lista .lista-item{cursor:pointer}.mp-lista .lista-item.on{background:#E8F4EC;border-color:#9FD0B1}
.mp-lista .mp-ed{margin-left:auto;align-self:center;border:1px solid #cfe3d6;background:#E8F4EC;border-radius:8px;padding:5px 10px;font-size:14px;cursor:pointer}
.ag-chip{padding:7px 12px;border-radius:16px;background:#fff;border:1px solid var(--linha);font-size:13px}
.ag-chip.on{background:var(--verde);color:#fff;border-color:var(--verde)}
.ag-dica{font-size:12.5px;color:var(--texto-fraco);margin:2px 0 12px;line-height:1.4}
.ag-nota{font-size:12.5px;color:var(--texto-fraco);margin:10px 2px;line-height:1.4}
.ag-nota.aviso-obs{background:#FFF3DC;color:#7A5200;padding:10px 12px;border-radius:10px}
.ag-l{display:block;font-size:12.5px;color:var(--texto-fraco);margin:6px 0 4px}
.ag-tal .ic{font-size:20px}
.ag-barra{height:5px;border-radius:3px;background:#E4EAE6;margin-top:6px;overflow:hidden}
.ag-barra i{display:block;height:100%;background:var(--verde-acento)}
.ag-barra.b{background:rgba(255,255,255,.3);margin-top:8px}
.ag-barra.b i{background:#fff}
.ag-capa{background:linear-gradient(135deg,#146034,#1B7A43);color:#fff;border-radius:14px;padding:14px 16px;margin-bottom:10px}
.ag-capa h3{margin:4px 0 2px;font-size:21px}
.ag-capa small{font-size:12px;opacity:.92}
.ag-sec{background:#fff;border-radius:12px;padding:12px;margin:10px 0;box-shadow:0 1px 2px rgba(0,0,0,.06)}
.ag-sec.azul{background:#E6F0FA}
.ag-sec>b{display:block;font-size:14px;margin-bottom:4px}
.ag-sec small{display:block;font-size:12.5px;color:var(--texto-fraco);margin:2px 0 6px;line-height:1.4}
.ag-mix{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid rgba(0,0,0,.06);font-size:14px}
.ag-mix span{flex:1;min-width:0}
.ag-mix em{font-style:normal;font-weight:600;white-space:nowrap}
.ag-ord{width:22px;height:22px;border-radius:50%;background:var(--verde);color:#fff;font-size:12px;display:inline-grid;place-items:center;flex:none}
.ag-talc{background:#fff;border-radius:12px;padding:12px;margin-bottom:10px;border-left:4px solid #D0D6D2;box-shadow:0 1px 2px rgba(0,0,0,.06)}
.ag-talc.ok{border-left-color:var(--verde-acento);background:#F4FBF6}
.ag-tt{display:flex;justify-content:space-between;align-items:baseline}
.ag-tt b{font-size:16px}.ag-tt span{font-size:12.5px;color:var(--texto-fraco)}
.ag-tp{margin:6px 0 2px}
.ag-tp div{display:flex;justify-content:space-between;font-size:13.5px;padding:3px 0}
.ag-feito{margin-top:8px;font-size:13.5px;color:var(--verde-escuro);font-weight:600}
.ag-link{color:var(--texto-fraco);text-decoration:underline;font-size:12.5px;margin-left:6px;font-weight:400}
.ag-parte{background:#fff;border:1px solid #DCE5DF;border-radius:10px;padding:8px 10px 6px;margin:8px 0}
.ag-parte .ag-link{margin:2px 0 4px;background:none;border:0;cursor:pointer;padding:0}
.ag-tela .btn.secundario[data-a="pextra"]{margin:6px 0 10px}
.ag-sw{display:flex;gap:10px;align-items:flex-start;font-size:14px;margin:14px 0 4px;line-height:1.35}
.ag-sw input{width:22px;height:22px;flex:none;accent-color:var(--verde)}
.ag-sw2{margin:6px 0 4px 32px}
.ag-faz{font-style:normal;font-weight:700;color:#1B7A43}
.ag-alerta{display:flex;gap:10px;align-items:center;background:#fff;border-radius:12px;padding:10px 12px;margin-bottom:8px;border-left:4px solid #2E8B8B;box-shadow:0 1px 2px rgba(0,0,0,.06)}
.ag-alerta.venc,.ag-alerta.hoje{border-left-color:#C0392B}
.ag-alerta.perto{border-left-color:#E0A100}
.ag-ai{font-size:20px}
.ag-ac{flex:1;min-width:0;font-size:14px}
.ag-ac span.badge{margin-left:4px}
.ag-ac>span:not(.badge){display:block;font-size:12.5px;color:var(--texto-fraco);margin-top:2px}
.ag-peq{padding:8px 12px;border-radius:10px;background:var(--verde);color:#fff;font-size:13px;font-weight:600;flex:none}
.ag-passos{display:flex;gap:6px;margin-bottom:12px}
.ag-passo{flex:1;text-align:center;font-size:12.5px;color:var(--texto-fraco);padding:6px 4px;border-radius:10px;background:#fff}
.ag-passo b{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#E4EAE6;margin-right:5px;font-size:11px}
.ag-passo.on{color:var(--verde-escuro);font-weight:600;box-shadow:inset 0 0 0 1.5px var(--verde)}
.ag-passo.on b,.ag-passo.ok b{background:var(--verde);color:#fff}
.ag-mapa{background:#fff;border-radius:12px;padding:6px;margin-bottom:8px}
.ag-mapa svg{width:100%;height:auto;max-height:340px;display:block}
.ag-poly{fill:#CFE3D5;stroke:#fff;stroke-width:3;cursor:pointer}
.ag-poly.feito{fill:#A8D5B5}
.ag-poly.on{fill:var(--verde-acento);stroke:var(--verde-escuro);stroke-width:4}
.ag-mapa text{font-size:24px;font-weight:700;fill:#10331f;pointer-events:none;paint-order:stroke;stroke:#fff;stroke-width:4px}
.ag-resumo-ha{background:#fff;border-radius:10px;padding:10px 12px;font-size:14px;margin-bottom:6px}
.ag-moeda{display:flex;background:#EEF2F0;border-radius:10px;padding:3px;gap:3px}.ag-moeda button{flex:1;border:0;background:none;padding:8px;border-radius:8px;font-weight:700;font-size:14px;color:#6B7B72;cursor:pointer}.ag-moeda button.on{background:#fff;color:#1B7A43;box-shadow:0 1px 3px rgba(0,0,0,.12)}.ag-conv{background:#F1F8F3;border:1px solid #CFE3D6;border-radius:8px;padding:8px 10px;font-size:13px;margin:2px 0 8px}.ag-usd{color:#1E5AA8;font-weight:700}.ag-res-exp{position:relative;padding-right:84px}.ag-exp{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:1.5px solid #CFE3D6;background:#F1F8F3;color:#1B7A43;border-radius:10px;padding:5px 9px;font-size:17px;line-height:1;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer}.ag-exp small{font-size:10px;font-weight:700}
.ag-est{background:#fff;border-radius:12px;padding:10px 12px;margin:8px 0;border-left:4px solid var(--verde);cursor:pointer}
.ag-est.falta{border-left-color:var(--erro)}
.ag-est-top{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
.ag-est-top em{font-style:normal;font-weight:700;color:var(--verde-escuro,#146034);white-space:nowrap}
.ag-est-top em.neg{color:var(--erro)}
.ag-est-l{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 10px;font-size:12.5px;color:var(--texto-fraco);margin-top:3px}
.ag-est-l .neg{color:var(--erro);font-weight:600}
.ag-seq{background:#E6F0FA;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.45;margin-bottom:12px}
.ag-prod{background:#fff;border-radius:12px;padding:10px;margin-bottom:10px;box-shadow:0 1px 2px rgba(0,0,0,.06)}
.ag-pt{display:flex;gap:10px;align-items:center}
.ag-pt .ag-ord{width:30px;height:30px;font-size:15px}
.ag-pt select{flex:1;min-width:0;min-height:50px;padding:12px 10px;border:1px solid var(--linha);border-radius:12px;background:#fff;font-size:17px}
.ag-mv{display:flex;gap:4px}
.ag-mv button{width:46px;height:46px;border-radius:10px;background:#F0F2F1;font-size:20px}
.ag-dose{display:flex;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap}
.ag-dose>button{width:50px;height:50px;border-radius:12px;background:#F0F2F1;font-size:26px;flex:none}
.ag-dose input{width:110px;min-height:50px;padding:12px;border:1px solid var(--linha);border-radius:12px;text-align:center;font-size:18px}
.ag-dose select{min-height:50px;padding:12px 8px;border:1px solid var(--linha);border-radius:12px;background:#fff;font-size:17px}
.ag-tot{flex-basis:100%;font-size:12.5px;color:var(--texto-fraco)}
.ag-duas{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.ag-duas .btn{margin-top:0;font-size:13.5px;padding:11px 6px}
.ag-rep{background:#fff;border-radius:12px;padding:10px 12px;margin-bottom:12px}
.ag-g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:10px}
.ag-g3 label{font-size:11.5px}
.ag-rodape{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px;margin-top:14px}
.ag-rodape .btn{margin-top:0}
.ag-ov{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:3000;display:flex;align-items:flex-end;justify-content:center}
.ag-mod{background:#fff;width:100%;max-width:480px;border-radius:18px 18px 0 0;padding:16px 16px calc(16px + 0px);max-height:90vh;overflow-y:auto}
.ag-mod h3{margin:0 0 8px;font-size:17px}
.ag-abas{display:flex;background:#E4EAE6;border-radius:12px;padding:3px;margin-bottom:12px}
.ag-abas button{flex:1;padding:9px;border-radius:10px;font-size:14px;font-weight:600;color:var(--texto-fraco)}
.ag-abas button.on{background:#fff;color:var(--verde-escuro);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.ag-calhead{display:flex;align-items:center;justify-content:space-between;margin:4px 0 8px}
.ag-calhead b{font-size:16px}
.ag-calhead button{width:40px;height:40px;border-radius:50%;background:#fff;font-size:22px;box-shadow:0 1px 2px rgba(0,0,0,.1)}
.ag-grade{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}
.ag-dow{text-align:center;font-size:11px;color:var(--texto-fraco);padding:2px 0}
.ag-dia{aspect-ratio:1/1.05;background:#fff;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:5px;font-size:14px;gap:3px}
.ag-dia.hoje{box-shadow:inset 0 0 0 1.5px var(--verde)}
.ag-dia.sel{background:#E4F2E8;color:#14532D;font-weight:800;box-shadow:inset 0 0 0 2.5px var(--verde)}
.ag-dia i{display:flex;flex-direction:column;align-items:center;gap:1px;min-height:16px;font-style:normal}
.ag-ico{display:block;flex:none}.ag-ico.pulv{width:42px;height:20px;max-width:100%}.ag-leg .ag-ico.pulv{width:28px;height:13px}.ag-ai .ag-ico.pulv{width:40px;height:19px}
.ag-leg span{display:inline-flex;align-items:center;gap:4px}
.ag-dia span.c-prev,.ag-leg span.c-prev,.ag-ai.c-prev{color:#3B78C3}.ag-dia span.c-apl,.ag-leg span.c-apl,.ag-ai.c-apl{color:#2F9E5B}.ag-dia span.c-perto,.ag-leg span.c-perto,.ag-ai.c-perto{color:#E0A100}.ag-dia span.c-venc,.ag-leg span.c-venc,.ag-ai.c-venc{color:#C0392B}.ag-dia span.c-hoje,.ag-leg span.c-hoje,.ag-ai.c-hoje{color:#C0392B}.ag-dia span.c-ok,.ag-leg span.c-ok,.ag-ai.c-ok{color:#2E8B8B}
.ag-grade u,.ag-leg u{display:inline-block;width:6px;height:6px;border-radius:50%;text-decoration:none}
u.c-prev{background:#3B78C3}u.c-apl{background:#2F9E5B}u.c-perto{background:#E0A100}u.c-venc{background:#C0392B}u.c-ok{background:#2E8B8B}
.ag-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11.5px;color:var(--texto-fraco);margin:8px 2px}
.ag-leg u{margin-right:4px}
.ag-alerta.c-prev{border-left-color:#3B78C3}.ag-alerta.c-apl{border-left-color:#2F9E5B}.ag-alerta.c-perto{border-left-color:#E0A100}.ag-alerta.c-venc{border-left-color:#C0392B}.ag-alerta.c-ok{border-left-color:#2E8B8B}

.ag-tela{max-width:720px;margin:0 auto;--texto-fraco:var(--fraco);--verde-acento:#25D366;--verde-claro:#DCF8C6}
.ag-tela h2{font-size:13px;margin:18px 0 8px;color:var(--fraco);text-transform:uppercase;letter-spacing:.5px}
.ag-tela .campo textarea{width:100%;padding:11px 12px;border:1px solid var(--linha);border-radius:9px;font:inherit;background:#fff}
.ag-tela .btn,.ag-mod .btn{display:block;margin-top:10px}
.ag-tela .btn.secundario,.ag-mod .btn.secundario{background:#fff;color:var(--verde);border:1.5px solid var(--verde)}
.ag-tela .btn.perigo,.ag-mod .btn.perigo{background:#fff;color:var(--erro);border:1.5px solid var(--erro)}
.ag-hd{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.ag-hd .info{flex:1;min-width:0}
.ag-hd h1{margin:0;font-size:18px;color:var(--verde-escuro)}
.ag-hd p{margin:1px 0 0;font-size:12.5px;color:var(--fraco)}
.ag-volta{border:1px solid var(--linha);background:#fff;border-radius:50%;width:38px;height:38px;font-size:19px;cursor:pointer}
.ag-tela button{cursor:pointer;font:inherit}
.ag-tela .lista-item{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid var(--linha);border-radius:12px;padding:12px;margin-bottom:10px;cursor:pointer}
.ag-tela .lista-item .ic{width:42px;height:42px;border-radius:10px;background:var(--verde-claro);display:grid;place-items:center;font-size:19px;flex:none}
.ag-tela .lista-item .txt{flex:1;min-width:0}
.ag-tela .lista-item .txt b{display:block;font-size:15px}
.ag-tela .lista-item .txt span{display:block;font-size:12.5px;color:var(--fraco)}
.ag-tela .badge,.ag-mod .badge{font-size:11px;padding:3px 8px;border-radius:10px;background:#eee;color:var(--fraco);white-space:nowrap;flex:none}
.ag-tela .badge.pub{background:var(--verde-claro);color:var(--verde-escuro)}
.ag-tela .badge.fila{background:#FFF3DC;color:#8A5A00}
.ag-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#222;color:#fff;padding:11px 18px;border-radius:22px;font-size:14px;z-index:4000;max-width:90vw}
.ag-tela input[type=checkbox],.ag-mod input[type=checkbox]{width:auto}
.ag-dose input,.ag-dose select,.ag-pt select{width:auto}
.ag-pt select{flex:1}
.ag-mod .campo input,.ag-mod .campo select{width:100%;padding:11px 12px;border:1px solid var(--linha);border-radius:9px;font-size:15px;background:#fff}
.ag-mod .campo label{display:block;font-size:12px;color:var(--fraco);margin-bottom:4px}
.ag-mod .linha2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ag-abas button,.ag-dia,.ag-calhead button,.ag-mv button,.ag-dose>button,.ag-peq{border:0}
.ag-abas button{background:none}
.ag-dia{font:inherit;aspect-ratio:auto;min-height:54px}
.ag-hd .btn-mini{margin-left:auto}

/* ---------- Dashboard: plantio das áreas ---------- */
.dp-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:10px}
.dp-k{background:var(--verde-claro);border-radius:10px;padding:10px 12px;min-width:0}
.dp-k b{display:block;font-size:22px;line-height:1.15;color:var(--verde-escuro)}
.dp-k b small{font-size:12px;font-weight:400;color:var(--fraco)}
.dp-k span{font-size:12px;color:var(--fraco)}
.dp-barra{height:10px;border-radius:5px;background:var(--linha);overflow:hidden;margin-bottom:10px}
.dp-barra i{display:block;height:100%;background:var(--verde)}
.dp-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
.dp-chip{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;border:1px solid var(--linha);border-radius:14px;padding:4px 10px;background:#fff}
.dp-chip i{width:10px;height:10px;border-radius:50%;display:inline-block}
.dp-t{margin:16px 0 8px;font-size:13.5px;color:var(--verde-escuro)}
.dp-det>summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px}
.dp-det>summary::-webkit-details-marker{display:none}
.dp-det>summary .dp-t{margin:16px 0 8px}
.dp-det>summary em{font-style:normal;font-size:12.5px;font-weight:600;color:var(--verde);white-space:nowrap}
.dp-det>summary em::after{content:"▸ Expandir"}.dp-det[open]>summary em::after{content:"▾ Recolher"}
.dp-t span{font-weight:400;color:var(--fraco);font-size:12px;margin-left:6px}
.dp-vars{display:flex;flex-direction:column;gap:8px}
.dp-v{display:grid;grid-template-columns:minmax(120px,1.2fr) minmax(80px,2fr) minmax(86px,.8fr);gap:10px;align-items:center}
.dp-vn{min-width:0}
.dp-vn b{display:block;font-size:13.5px;overflow-wrap:anywhere}
.dp-vn span,.dp-vh span{display:block;font-size:11.5px;color:var(--fraco)}
.dp-vb{height:12px;border-radius:6px;background:var(--linha);overflow:hidden}
.dp-vb i{display:block;height:100%;border-radius:6px}
.dp-vh{text-align:right;font-size:13px}
.dp-mini{height:7px;border-radius:4px;background:var(--linha);overflow:hidden;min-width:90px;margin-bottom:3px}
.dp-mini i{display:block;height:100%;background:var(--verde)}
.dp-tab td{vertical-align:top}
.dp-fz{position:relative;margin:2px 0 12px}
.dp-fzb{display:flex;align-items:center;gap:8px;width:100%;max-width:420px;border:1px solid var(--linha);background:#fff;border-radius:12px;padding:7px 12px;cursor:pointer;text-align:left;color:inherit;font:inherit}
.dp-fzb small{font-size:11.5px;color:var(--fraco);flex:none}
.dp-fzb b{flex:1;min-width:0;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dp-fzb b span{font-weight:400;color:var(--fraco);font-size:12.5px}
.dp-fzb i{font-style:normal;color:var(--verde);transition:transform .15s}.dp-fz.aberto .dp-fzb i{transform:rotate(180deg)}
.dp-fz.aberto .dp-fzb{border-color:var(--verde)}
.dp-fzl{display:none;position:absolute;z-index:30;left:0;top:calc(100% + 4px);width:100%;max-width:420px;background:#fff;border:1px solid var(--linha);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.14);padding:8px}
.dp-fz.aberto .dp-fzl{display:block}
.dp-fzl input[type=search]{width:100%;box-sizing:border-box;border:1px solid var(--linha);border-radius:9px;padding:7px 10px;font-size:14px;margin-bottom:6px}
.dp-fzo{max-height:260px;overflow-y:auto;-webkit-overflow-scrolling:touch}
.dp-fzo label{display:flex;align-items:center;gap:9px;padding:8px 6px;border-radius:8px;font-size:14px;cursor:pointer}
.dp-fzo label:active{background:var(--verde-claro)}
.dp-fzo label.todas{font-weight:700;border-bottom:1px solid var(--linha);border-radius:0;margin-bottom:2px}
.dp-fzo input{width:18px;height:18px;accent-color:var(--verde);flex:none;margin:0}
.dp-fzok{display:block;width:100%;margin-top:8px;border:0;border-radius:9px;background:var(--verde);color:#fff;font-weight:700;font-size:14px;padding:9px;cursor:pointer}
${DPG_CSS}
${MAPA_CHUVA_CSS}
.pf-qt{font-size:12.5px;color:var(--fraco)}
.pf-cal{margin:0 0 10px}.pf-calb{border:1px solid var(--linha);background:#fff;border-radius:10px;padding:7px 12px;font-size:13px;cursor:pointer;color:var(--verde-escuro);font-weight:600}
.pf-calc{background:#fff;border:1px solid var(--linha);border-radius:12px;padding:10px 12px;margin-top:8px;max-width:760px}
.pf-calr{display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px dashed var(--linha);font-size:13px}.pf-calr span{flex:1;min-width:0}.pf-calr small{display:block;color:var(--fraco);font-size:11.5px}
.pf-calf{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}.pf-calf input{border:1px solid var(--linha);border-radius:8px;padding:7px 9px;font-size:13px;min-width:0;flex:1 1 110px}

.ca-ps{font-size:12.5px;color:var(--fraco);max-width:55%;text-align:right}
.ca-mapa{position:relative;height:380px;border-radius:12px;overflow:hidden}.ca-mapa #caMapa{position:absolute;inset:0}
.ca-mapa .t,.ca-mapa .d{position:absolute;z-index:500;top:8px;background:rgba(10,40,25,.85);color:#fff;border-radius:8px;pointer-events:none;font-size:11px;padding:3px 8px}.ca-mapa .t{left:52px}.ca-mapa .d{right:8px;font-weight:800;font-size:15px}
.ca-marca{position:absolute;z-index:500;right:56px;bottom:8px;display:flex;align-items:center;gap:7px;pointer-events:none;background:rgba(255,255,255,.95);border-radius:11px;padding:5px 12px 5px 5px;box-shadow:0 1px 5px rgba(0,0,0,.3)}.ca-marca img{width:32px;height:32px;border-radius:8px;display:block}.ca-marca b{font-size:16px;font-weight:800;color:#17703D;letter-spacing:1px;line-height:1}.ca-bloco.cheia .ca-marca{right:8px}
.ca-fs{position:absolute;z-index:600;right:8px;bottom:8px;width:40px;height:38px;border:0;border-radius:9px;background:#fff;font-size:19px;box-shadow:0 1px 5px rgba(0,0,0,.35);cursor:pointer}
.ca-pe{font-size:11.5px;color:var(--fraco);margin-top:8px}.ca-pe b{color:var(--texto,#1C2B23)}.pf-pe{font-size:11.5px;color:var(--fraco)}
.ca-cheia-cab{display:none}
.ca-bloco.cheia{position:fixed;inset:0;z-index:3000;background:#0B1F14;display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top,0px)) 10px calc(10px + env(safe-area-inset-bottom,0px))}
.ca-bloco.cheia .ca-cheia-cab{display:flex;justify-content:space-between;align-items:center;color:#fff;padding:2px 2px 8px}.ca-bloco.cheia .ca-cheia-cab button{width:38px;height:38px;border-radius:50%;border:0;background:#fff;font-size:16px;cursor:pointer}
.ca-cab-bt{display:flex;align-items:center;gap:10px}.ca-bloco.cheia .ca-cheia-cab .ca-exp{width:34px;height:34px;background:transparent;color:#fff;border:1px solid rgba(255,255,255,.35);opacity:.8;display:grid;place-items:center;padding:0}
.ca-bloco.cheia .ca-mapa{flex:1;height:auto}.ca-bloco.cheia .mc-escx{color:#DDE7E1}.ca-bloco.cheia .ca-fs{display:none}

.pf-bloco{margin:0 0 16px}.pf-bloco>.cab-caixa{margin:4px 2px 10px}.pf-bloco>.cab-caixa h2{margin:0}
.pf-mk{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.pf-tk{overflow:hidden;margin-bottom:10px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent);mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent)}
.pf-tk-in{display:flex;width:max-content;animation:pfTk 40s linear infinite}.pf-tk:hover .pf-tk-in,.pf-tk:active .pf-tk-in{animation-play-state:paused}
.pf-tk-g{display:flex;gap:8px;padding-right:8px}.pf-tk-g .pf-m{flex:none;white-space:nowrap}
@keyframes pfTk{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.pf-tk{overflow-x:auto}.pf-tk-in{animation:none}.pf-tk-g[aria-hidden]{display:none}}
.pf-tg{display:block;width:100%;text-align:left;border:1px solid var(--linha);background:#fff;border-radius:11px;padding:9px 12px;margin:0 0 10px;font-size:13.5px;font-weight:700;color:var(--verde-escuro);cursor:pointer}
.pf-row .pf-mais,.pf-row .pf-seta{display:none}.pf-m{border:1px solid var(--linha);border-radius:11px;padding:7px 11px;background:#fff;display:flex;gap:7px;align-items:baseline;flex-wrap:wrap}
.pf-m small{font-size:11.5px;color:var(--fraco)}.pf-m b{font-size:15px}.pf-m em,.pf-k4 .dn{font-style:normal;font-size:11.5px;font-weight:700}.pf-m em.up{color:#2F9E5B}.pf-m em.dn,.pf-k4 b.dn{color:#C62828}
.pf-filtros{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.pf-filtros input{border:1px solid var(--linha);border-radius:9px;padding:8px 10px;font-size:13.5px;min-width:230px;flex:0 1 260px}
.pf-filtros button{border:1px solid var(--linha);background:#fff;border-radius:16px;padding:6px 12px;font-size:13px;cursor:pointer;color:inherit}.pf-filtros button.on{background:var(--verde);border-color:var(--verde);color:#fff}
.pf-lay{display:grid;grid-template-columns:minmax(0,1fr) 390px;gap:14px;align-items:start}
.pf-lista{padding:4px 6px!important}
.pf-cab,.pf-row{display:grid;grid-template-columns:minmax(130px,1.7fr) minmax(104px,1.3fr) 78px 86px 78px 92px;gap:8px;align-items:center}
.pf-cab{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--fraco);font-weight:700;padding:8px 8px;border-bottom:1px solid var(--linha)}
.pf-row{width:100%;border:0;border-bottom:1px solid #EEF2F0;background:none;text-align:left;padding:9px 8px;font:inherit;font-size:13px;color:inherit;cursor:pointer}
.pf-row:hover{background:#F7FAF8}.pf-row.sel{background:#EEF7F1;box-shadow:inset 3px 0 0 var(--verde)}
.pf-row .nm b{display:block}.pf-row small{display:block;color:var(--fraco);font-size:11.5px}.pf-row i{display:none}
.pf-row .pl u{display:block;height:6px;border-radius:4px;background:var(--linha);overflow:hidden;margin-top:3px;width:70px}.pf-row .pl u b{display:block;height:100%;background:var(--verde)}
.pf-c{display:inline-block;font-size:11.5px;font-weight:700;border-radius:10px;padding:2px 8px;margin:1px 3px 1px 0;white-space:nowrap}
.pf-c.at{background:#FDE7E7;color:#C62828}.pf-c.am{background:#FFF1DB;color:#8A5300}.pf-c.ok{background:#E8F3EC;color:#146034}.pf-c.az{background:#E6F0FA;color:#134A7C}.pf-c.cz{background:#EEF2F0;color:var(--fraco)}
.pf-det{position:sticky;top:10px;max-height:calc(100vh - 20px);overflow:auto}
.pf-dh{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px}.pf-dh h3{margin:0;font-size:17px}.pf-dh small{color:var(--fraco);font-size:12px}
.pf-x{display:none;border:0;background:#EEF2F0;border-radius:50%;width:34px;height:34px;font-size:15px;cursor:pointer}
.pf-heroi{background:linear-gradient(135deg,#14532D,#1B7A43);color:#fff;border-radius:12px;padding:11px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px}
.pf-heroi small{display:block;font-size:11px;opacity:.85}.pf-heroi b{font-size:22px}.pf-heroi b span{font-size:13px;font-weight:500}.pf-heroi .tp{text-align:right}
.pf-k4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:9px 0}.pf-k4 div{background:#F6F8F7;border-radius:10px;padding:7px 4px;text-align:center}.pf-k4 b{display:block;font-size:15px}.pf-k4 span{font-size:10.5px;color:var(--fraco)}
.pf-sec{font-size:12.5px;font-weight:700;color:var(--verde-escuro);margin:12px 0 6px}
.pf-al,.pf-ap{display:flex;gap:8px;align-items:flex-start;font-size:13px;padding:6px 0;border-top:1px dashed var(--linha)}.pf-al small,.pf-ap small{display:block;color:var(--fraco);font-size:11.5px}.pf-ap{align-items:center}
.pf-dias{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;background:linear-gradient(160deg,#2F80C9,#1E5F9E);color:#fff;border-radius:10px;padding:6px 2px}
.pf-dias div{text-align:center;font-size:10.5px}.pf-dias i{font-style:normal;display:block;font-size:16px}.pf-dias b{display:block;font-size:11px}.pf-dias u{display:inline-block;text-decoration:none;background:rgba(255,255,255,.22);border-radius:5px;padding:0 3px;font-size:9.5px}
.pf-jan{font-size:12.5px;background:#F6F8F7;border-radius:10px;padding:7px 9px;margin-top:6px}.pf-jan .hrs{display:flex;gap:2px;margin-top:5px}.pf-jan .hrs u{flex:1;height:7px;border-radius:2px;background:#DCE2DE}.pf-jan .hrs u.ok{background:#2F9E5B}.pf-jan .hrs u.md{background:#F2C14E}
.pf-chips{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:7px}.pf-chips span{font-size:12px;background:#E6F0FA;color:#134A7C;border-radius:11px;padding:3px 9px}
.pf-seg{display:flex;gap:4px;background:#EEF2F0;border-radius:10px;padding:3px;margin-bottom:7px}.pf-seg button{flex:1;border:0;background:none;font-size:12.5px;padding:6px 2px;border-radius:8px;color:var(--fraco);font-weight:600;cursor:pointer}
.pf-seg button.on{background:#fff;color:#134A7C;box-shadow:0 1px 3px rgba(0,0,0,.12)}.pf-seg #pfPlay{flex:0 0 40px;background:#134A7C;color:#fff}
.pf-mapa{position:relative;height:250px;border-radius:12px;overflow:hidden}.pf-mapa #pfMapa{position:absolute;inset:0}
.pf-mapa .t,.pf-mapa .d{position:absolute;z-index:500;top:8px;background:rgba(10,40,25,.85);color:#fff;border-radius:8px;pointer-events:none;font-size:11px;padding:3px 8px}.pf-mapa .t{left:8px}.pf-mapa .d{right:8px;font-weight:800;font-size:15px}
.pf-conta{font-size:12.5px;line-height:1.6;background:#F6F8F7;border-radius:10px;padding:8px 10px}
@media (max-width:979px){
  .pf-row{position:relative;padding-right:30px!important}.pf-row .pf-seta{display:block;position:absolute;right:10px;top:12px;font-style:normal;color:var(--verde);transition:transform .15s}
  .pf-row:not(.aberta)>span:not(.nm):not(.at){display:none}
  .pf-row.aberta .pf-seta{transform:rotate(180deg)}.pf-row.aberta .pf-mais{display:block;grid-column:1/-1}
  .pf-ver{width:100%;border:0;border-radius:9px;background:var(--verde);color:#fff;font-weight:700;font-size:13.5px;padding:9px;cursor:pointer}
  .pf-lay{display:block}.pf-cab{display:none}
  .pf-row{grid-template-columns:1fr 1fr;row-gap:6px;padding:11px 8px}.pf-row .nm,.pf-row .at{grid-column:1/-1}.pf-row i{display:block;font-style:normal;font-size:10.5px;color:var(--fraco)}
  .pf-det{display:none;position:fixed;inset:0;z-index:2000;max-height:none;border-radius:0;margin:0}.pf-det.aberto{display:block}.pf-x{display:block}
}
@media (max-width:620px){.dp-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.dp-v{grid-template-columns:1fr 1fr}.dp-vb{grid-column:1/-1;order:3}}
`;

// String.raw: o código abaixo tem expressões regulares com barra invertida
export const AGRO_JS = String.raw`
${DPG_JS}
${MAPA_CHUVA_JS}
${EXPORTA_CHUVA_JS}
  /* ---------- aba Fazendas: uma linha por fazenda + resumo ao lado (Opção A) ---------- */
  var PF = { d: null, sel: null, filtro: 'todas', busca: '', det: {}, mc: null, carregando: false };
  function pfN(v, c) { return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: c || 0, maximumFractionDigits: c || 0 }); }
  function pfBr(i) { return i ? i.slice(8, 10) + '/' + i.slice(5, 7) : '—'; }
  function pfVar(v) { return v == null ? '' : '<em class="' + (v > 0 ? 'up' : v < 0 ? 'dn' : '') + '">' + (v > 0 ? '▲' : v < 0 ? '▼' : '') + pfN(Math.abs(v), 1) + '%</em>'; }
  function pfLargo() { return window.matchMedia('(min-width: 980px)').matches; }
  async function agroFazendas(adm) {
    var box = document.getElementById('agFazendas');
    if (!box) {
      box = document.createElement('div'); box.id = 'agFazendas'; box.className = 'pf-bloco';
      (document.getElementById('caixaAgenda') || $('#kpis')).insertAdjacentElement('afterend', box);
    }
    if (!PF.d) box.innerHTML = '<h2>🌾 Fazendas hoje</h2><div class="aviso">Carregando as fazendas, o tempo e o mercado…</div>';
    try { PF.d = await api('/api/painel/fazendas'); }
    catch (e) {
      if (!adm) { box.remove(); return; }   // conta sem os módulos de lavoura: não mostra o bloco
      box.innerHTML = '<h2>🌾 Fazendas hoje</h2><div class="aviso ruim">' + esc(e.message) + '</div>'; return;
    }
    if (!(PF.d.fazendas || []).length) {
      if (!PF.d.admin) { box.remove(); return; }   // conta sem fazenda cadastrada: não mostra o bloco
      box.innerHTML = '<h2>🌾 Fazendas hoje</h2><div class="aviso">Nenhuma fazenda com mapa, município, plantio ou recomendação ainda.</div>'; return;
    }
    pfPintar();
    chvAdm();
  }

  /* ---------- mapa da chuva único (abaixo dos gráficos); ponto das fazendas escolhidas ---------- */
  var CA = { dados: null, mc: null, carregando: false };
  function chvAdm() {
    var cx = document.getElementById('caixaChuva');
    if (!cx) {
      cx = document.createElement('div'); cx.className = 'caixa'; cx.id = 'caixaChuva';
      var ref = document.getElementById('caixaPlantio') || document.getElementById('agFazendas') || $('#kpis');
      ref.insertAdjacentElement('afterend', cx);
    }
    if (CA.dados) return chvAdmPintar(cx);
    if (CA.carregando) return;
    CA.carregando = true; cx.innerHTML = '<h2>🌧️ Mapa da chuva</h2><div class="aviso">Carregando a previsão…</div>';
    api('/api/painel/chuva-mapa').then(function (r) { CA.dados = r; }).catch(function (e) { CA.dados = { erro: e.message }; })
      .then(function () { CA.carregando = false; chvAdmPintar(cx); });
  }
  function chvAdmPintar(cx) {
    var M = CA.dados && CA.dados.mapa;
    if (!M || !M.v) { cx.innerHTML = '<h2>🌧️ Mapa da chuva</h2><div class="aviso">' + esc((CA.dados && CA.dados.erro) || 'Previsão indisponível agora.') + '</div>'; return; }
    if (CA.mc) { CA.mc.destruir(); CA.mc = null; }
    var em = new Date(M.gerado_em);
    cx.innerHTML = '<div class="cab-caixa"><h2>🌧️ Mapa da chuva</h2><span class="ca-ps" id="caPs"></span></div>' +
      '<div class="ca-bloco" id="caBloco"><div class="ca-cheia-cab"><b>🌧️ Mapa da chuva</b><span class="ca-cab-bt"><button id="caExp" class="ca-exp" aria-label="Exportar vídeo ou GIF" title="Exportar vídeo ou GIF">' + (typeof ExportaChuva !== 'undefined' ? ExportaChuva.icone : '⤓') + '</button><button id="caSai" aria-label="Fechar tela cheia">✕</button></span></div>' +
      '<div class="pf-seg">' + [['a7', '7 dias'], ['a15', '15 dias'], ['dia', 'Dia a dia']].map(function (x, i) { return '<button data-cam="' + x[0] + '" class="' + (i === 0 ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') +
      '<button id="caPlay" class="oculto">▶</button></div>' +
      '<div class="ca-mapa"><div id="caMapa"></div><span class="t" id="caT"></span><span class="d" id="caD"></span><button class="ca-fs" id="caFs" title="Tela cheia">⛶</button><span class="ca-marca"><img src="/icon-192.png" alt=""><b>AMVS</b></span></div>' +
      '<div class="mc-esc"></div><div class="mc-escx">' + (typeof MapaChuva !== 'undefined' ? MapaChuva.rotulos('a7') : '') + '</div></div>' +
      '<div class="ca-pe">🌍 <b>Modelo europeu (ECMWF)</b> · atualizado ' + em.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }) +
      ' · atualiza todo dia de manhã cedo · escolha uma fazenda na lista ou no gráfico de plantio para ver o ponto dela</div>';
    var locs = ((PF.d && PF.d.fazendas) || []).filter(function (f) { return f.local; });
    var lat = locs.length ? locs.reduce(function (a, f) { return a + f.local.lat; }, 0) / locs.length : -14, lon = locs.length ? locs.reduce(function (a, f) { return a + f.local.lon; }, 0) / locs.length : -54;
    if (typeof MapaChuva === 'undefined') return;
    CA.mc = MapaChuva.criar(document.getElementById('caMapa'), M, null, { modo: 'a7', zoom: true, rotulos: true, lat: lat, lon: lon, nivel: 4, escala: cx.querySelector('.mc-escx'), info: function (t, d) {
      var a = document.getElementById('caT'), b = document.getElementById('caD'); if (a) a.textContent = t; if (b) b.textContent = d; } });
    var pl = document.getElementById('caPlay'), bl = document.getElementById('caBloco');
    cx.querySelectorAll('[data-cam]').forEach(function (b) { b.onclick = function () {
      cx.querySelectorAll('[data-cam]').forEach(function (x) { x.classList.toggle('on', x === b); });
      pl.classList.toggle('oculto', b.dataset.cam !== 'dia'); pl.textContent = '▶'; CA.mc.modo(b.dataset.cam);
    }; });
    pl.onclick = function () { pl.textContent = CA.mc.play() ? '❚❚' : '▶'; };
    function cheia(sim) { bl.classList.toggle('cheia', sim); document.body.style.overflow = sim ? 'hidden' : ''; setTimeout(function () { try { CA.mc.mapa.invalidateSize(); } catch (e) {} }, 60); }
    document.getElementById('caFs').onclick = function () { cheia(!bl.classList.contains('cheia')); };
    document.getElementById('caSai').onclick = function () { cheia(false); };
    document.getElementById('caExp').onclick = function () {   // exportar a animação (vídeo ou GIF)
      pl.textContent = '▶'; CA.mc.exportar('', em.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }));
    };
    chvPontos();
  }
  // pontos: fazendas escolhidas no gráfico de plantio + a fazenda aberta na lista
  function chvPontos() {
    if (!CA.mc || !PF.d) return;
    var ids = {}; (DP.faz || []).forEach(function (i) { ids[i] = 1; }); if (PF.sel) ids[PF.sel] = 1;
    var l = (PF.d.fazendas || []).filter(function (f) { return ids[f.id] && f.local; }).map(function (f) { return { lat: f.local.lat, lon: f.local.lon, nome: f.nome }; });
    CA.mc.pontos(l);
    var ps = document.getElementById('caPs'); if (ps) ps.textContent = l.length ? '📍 ' + l.map(function (p) { return p.nome; }).join(', ') : '';
    if (l.length === 1) { try { CA.mc.mapa.panTo([l[0].lat, l[0].lon]); } catch (e) {} }
  }
  function pfAlerta(f) { var a = f.alertas || {}; return a.atrasadas + a.estoque + a.chuva; }
  function pfFiltradas() {
    var q = PF.busca.trim().toLowerCase();
    return (PF.d.fazendas || []).filter(function (f) {
      if (q && (f.nome + ' ' + f.produtor + ' ' + f.municipio + ' ' + f.conta).toLowerCase().indexOf(q) < 0) return false;
      if (PF.filtro === 'alertas') return pfAlerta(f) > 0;
      if (PF.filtro === 'chuva') return f.chuva7 >= 40;
      if (PF.filtro === 'pulv') return !!(f.janela && f.janela.melhor);
      return true;
    }).sort(function (a, b) { return pfAlerta(b) - pfAlerta(a) || a.nome.localeCompare(b.nome, 'pt-BR'); });
  }
  function pfPintar() {
    var box = document.getElementById('agFazendas'), D = PF.d, M = D.mercado || {}, all = D.fazendas || [];
    var m = function (ic, t, x, pre, suf, c) { return x ? '<div class="pf-m"><small>' + ic + ' ' + t + '</small><b>' + pre + pfN(x.preco, c) + (suf || '') + '</b>' + pfVar(x.var) + '</div>' : ''; };
    var reg = (M.regiao || []).map(function (x) { return m('🌱', 'Soja disponível · ' + esc(x.municipio), x, 'R$ ', '', 2); }).join('') +
      (M.futuro ? '<div class="pf-m"><small>🗓️ Soja futuro ' + pfBr(M.futuro.venc) + '/' + M.futuro.venc.slice(2, 4) + '</small><b>US$ ' + pfN(M.futuro.usd, 2) + (M.futuro.brl ? ' · R$ ' + pfN(M.futuro.brl, 2) : '') + '</b>' + pfVar(M.futuro.var) + '</div>' : '');
    var h = '<div class="cab-caixa"><h2>🌾 Fazendas hoje</h2><span class="pf-qt">' + all.length + (all.length === 1 ? ' fazenda' : ' fazendas') + '</span></div>' +
      pfLetreiro(m('💵', 'Dólar', M.dolar, 'R$ ', '', 2) + reg + m('🏛️', 'Soja Chicago', M.cbot_soja, 'US$ ', '', 2) +
      m('🌱', 'Soja MT (média das praças)', M.soja_mt, 'R$ ', '', 2) + m('🌽', 'Milho MT', M.milho_mt, 'R$ ', '', 2) +
      (M.paranagua ? '<div class="pf-m"><small>⚓ Paranaguá</small><b>R$ ' + pfN(M.paranagua.p, 2) + '</b></div>' : '') +
      (M.premio ? (function (P) { var dc = P.dif != null ? Math.round(P.dif * 100) : null;
        return '<div class="pf-m"><small>⚓ Prêmio ' + esc(P.porto) + '</small><b>' + (P.valor >= 0 ? '+' : '−') + pfN(Math.abs(P.valor), 2) + ' US$/bu</b>' +
          (dc != null ? '<em class="' + (dc > 0 ? 'up' : dc < 0 ? 'dn' : '') + '">' + (dc > 0 ? '▲' : dc < 0 ? '▼' : '=') + (dc ? Math.abs(dc) + '¢' : '') + '</em>' : '') + '</div>'; })(M.premio) : ''));
    var nAl = all.filter(function (f) { return pfAlerta(f) > 0; }).length, nCh = all.filter(function (f) { return f.chuva7 >= 40; }).length, nPu = all.filter(function (f) { return f.janela && f.janela.melhor; }).length;
    if (D.admin) h += '<div class="pf-cal"><button class="pf-calb" id="pfCalAbre">⚙️ Cotações da região (calibração do preço da soja) ' + (PF.calAb ? '▴' : '▾') + '</button>' + (PF.calAb ? pfCalHtml() : '') + '</div>';
    var fechada = !PF.listaAberta;   // ao abrir o painel a lista vem sempre recolhida; abre só quando tocar
    h += '<button class="pf-tg" id="pfTg" aria-expanded="' + !fechada + '">' + (fechada ? '▸ Ver as ' + all.length + ' fazendas' + (nAl ? ' · ⚠️ ' + nAl + ' com alerta' : '') : '▾ Recolher a lista de fazendas') + '</button>';
    if (fechada) { box.innerHTML = h; pfLigarTopo(); return; }
    h += '<div class="pf-filtros"><input id="pfBusca" placeholder="🔍 Buscar fazenda ou produtor" value="' + esc(PF.busca) + '">' +
      [['todas', 'Todas (' + all.length + ')'], ['alertas', '⚠️ Com alertas (' + nAl + ')'], ['chuva', '🌧️ Chuva forte na semana (' + nCh + ')'], ['pulv', '🚜 Pulverizar amanhã (' + nPu + ')']].map(function (x) {
        return '<button data-pff="' + x[0] + '" class="' + (PF.filtro === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    h += '<div class="pf-lay"><div class="pf-lista caixa" id="pfLista">' + pfLista() + '</div><div class="pf-det caixa" id="pfDet">' + pfDetalhe() + '</div></div>';
    box.innerHTML = h;
    pfLigarTopo();
    var bu = document.getElementById('pfBusca');
    bu.oninput = function () { PF.busca = bu.value; document.getElementById('pfLista').innerHTML = pfLista(); pfLigarLista(); };
    box.querySelectorAll('[data-pff]').forEach(function (b) { b.onclick = function () { PF.filtro = b.dataset.pff; pfPintar(); }; });
    pfLigarLista(); pfLigarDet();
  }
  function pfLigarTopo() {
    var tg = document.getElementById('pfTg');
    if (tg) tg.onclick = function () { PF.listaAberta = tg.getAttribute('aria-expanded') !== 'true'; pfPintar(); };
    pfLigarCal();
  }
  // cotações passando sozinhas (letreiro); toque ou mouse em cima para parar
  function pfLetreiro(itens) {
    var n = (itens.match(/class="pf-m"/g) || []).length;
    return '<div class="pf-tk" aria-label="Cotações"><div class="pf-tk-in" style="animation-duration:' + Math.max(20, n * 7) + 's"><div class="pf-tk-g">' + itens + '</div><div class="pf-tk-g" aria-hidden="true">' + itens + '</div></div></div>';
  }
  function pfCalHtml() {
    var C = PF.cal;
    if (!C) {
      api('/api/painel/calibracao').then(function (r) { PF.cal = r.calibracao; pfPintar(); }).catch(function (e) { PF.cal = { erro: e.message }; pfPintar(); });
      return '<div class="aviso">Carregando…</div>';
    }
    if (C.erro) return '<div class="aviso ruim">' + esc(C.erro) + '</div>';
    var f = C.futuro;
    return '<div class="pf-calc"><div class="pf-sec">Disponível (R$/sc) por município</div>' +
      (C.pontos || []).map(function (p) {
        return '<div class="pf-calr"><span><b>' + esc(p.municipio) + '/' + esc(p.uf) + '</b><small>informado em ' + pfBr(p.data) + ' · porto ' + esc(p.ref.porto) + ' R$ ' + pfN(p.ref.porto_preco, 2) + ' · diferença ' + pfN(p.disp - p.ref.porto_preco, 2) + '</small></span>' +
          '<b>R$ ' + pfN(p.disp, 2) + '</b><button class="ini-lk" data-calx="' + esc(p.municipio) + '">remover</button></div>'; }).join('') +
      '<div class="pf-calf"><input id="calMun" placeholder="Município (ex.: Vila Bela)"><input id="calUf" value="MT" maxlength="2" style="width:52px"><input id="calDisp" inputmode="decimal" placeholder="R$/sc hoje"><button class="btn-mini" id="calSalvaD">Salvar disponível</button></div>' +
      '<div class="pf-sec">Futuro</div>' +
      (f ? '<div class="pf-calr"><span><b>Entrega ' + pfBr(f.venc) + '/' + f.venc.slice(2, 4) + '</b><small>informado em ' + pfBr(f.data) + ' · Chicago ' + esc(f.contrato.replace('.CBT', '')) + ' US$ ' + pfN(f.ref.cbot, 3) + '/bu · dólar ' + pfN(f.ref.dolar, 4) + '</small></span><b>US$ ' + pfN(f.usd_sc, 2) + (f.brl_sc ? ' · R$ ' + pfN(f.brl_sc, 2) : '') + '</b></div>' : '') +
      '<div class="pf-calf"><input id="calVenc" type="date" value="' + (f ? f.venc : '') + '"><input id="calUsd" inputmode="decimal" placeholder="US$/sc"><input id="calBrl" inputmode="decimal" placeholder="R$/sc"><button class="btn-mini" id="calSalvaF">Salvar futuro</button></div>' +
      '<div class="pf-sec">Futuro de outra região (R$/sc, mesma entrega)</div>' +
      (C.futuros_reg || []).map(function (g) {
        return '<div class="pf-calr"><span><b>' + esc(g.municipio) + '/' + esc(g.uf) + (g.comprador ? ' · ' + esc(g.comprador) : '') + '</b><small>informado em ' + pfBr(g.data) + ' · futuro principal R$ ' + pfN(g.principal_ref, 2) + ' · diferença ' + (g.dif >= 0 ? '+' : '') + pfN(g.dif, 2) + '</small></span>' +
          '<b>R$ ' + pfN(g.brl_ref, 2) + '</b><button class="ini-lk" data-calfr="' + esc(g.municipio) + '">remover</button></div>'; }).join('') +
      '<div class="pf-calf"><input id="calFrMun" placeholder="Município (ex.: Campo Novo do Parecis)"><input id="calFrComp" placeholder="Comprador" style="width:110px"><input id="calFrBrl" inputmode="decimal" placeholder="R$/sc hoje"><button class="btn-mini" id="calSalvaFr">Salvar</button></div>' +
      '<div class="pf-sec">🇧🇴 Bolívia · San Ignacio (US$/tonelada)</div>' +
      (C.bolivia ? '<div class="pf-calr"><span><b>Soja disponível</b><small>informado em ' + pfBr(C.bolivia.data) + ' · Chicago US$ ' + pfN(C.bolivia.ref.cbot, 3) + '/bu naquele dia</small></span><b>US$ ' + pfN(C.bolivia.usd_t, 2) + '/t</b>' +
        '<button class="ini-lk" id="calBoX">remover</button></div>' : '') +
      '<div class="pf-calf"><input id="calBoUsd" inputmode="decimal" placeholder="US$/t hoje (ex.: 419,44)"><input id="calBoData" type="date" value="' + new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10) + '"><button class="btn-mini" id="calSalvaBo">Salvar cotação da Bolívia</button></div>' +
      '<div class="pf-pe">Ao salvar, o painel guarda junto o preço do porto, Chicago e o dólar do dia. Daí em diante o preço de cada fazenda (até 150 km do município) acompanha o mercado mantendo essa diferença; o futuro vale para as fazendas até 250 km. ' +
      'Bolívia: vale para as fazendas com o mapa na Bolívia. Sem cotação aqui, a soja disponível é Chicago em tonelada (atualiza sozinha); com cotação, ela manda e acompanha Chicago mantendo a base.</div></div>';
  }
  function pfLigarCal() {
    var ab = document.getElementById('pfCalAbre'); if (ab) ab.onclick = function () { PF.calAb = !PF.calAb; pfPintar(); };
    function salvar(corpo, msg) {
      api('/api/painel/calibracao', corpo).then(function (r) { PF.cal = r.calibracao; alert(msg); return agroFazendas(true); }).catch(function (e) { alert(e.message); });
    }
    var sd = document.getElementById('calSalvaD'); if (sd) sd.onclick = function () {
      var mu = document.getElementById('calMun').value.trim(), dp = document.getElementById('calDisp').value.trim();
      if (!mu || !dp) { alert('Informe o município e o preço disponível'); return; }
      salvar({ municipio: mu, uf: document.getElementById('calUf').value.trim() || 'MT', disp: dp }, 'Cotação de ' + mu + ' salva');
    };
    var sf = document.getElementById('calSalvaF'); if (sf) sf.onclick = function () {
      var vc = document.getElementById('calVenc').value, us = document.getElementById('calUsd').value.trim();
      if (!vc || !us) { alert('Informe a data de entrega e o preço em US$/sc'); return; }
      salvar({ futuro: { venc: vc, usd_sc: us, brl_sc: document.getElementById('calBrl').value.trim() } }, 'Futuro salvo');
    };
    var sb = document.getElementById('calSalvaBo'); if (sb) sb.onclick = function () {
      var us = document.getElementById('calBoUsd').value.trim();
      if (!us) { alert('Informe o preço da soja disponível em US$ por tonelada'); return; }
      salvar({ bolivia: { usd_t: us, data: document.getElementById('calBoData').value } }, 'Cotação da Bolívia salva');
    };
    var bx = document.getElementById('calBoX'); if (bx) bx.onclick = function () { if (confirm('Remover a cotação da Bolívia?')) salvar({ apagar_bolivia: 1 }, 'Removida'); };
    document.querySelectorAll('[data-calfr]').forEach(function (b) { b.onclick = function () { if (confirm('Remover o futuro de ' + b.dataset.calfr + '?')) salvar({ apagar_futuro_reg: b.dataset.calfr }, 'Removido'); }; });
    var bfr = document.getElementById('calSalvaFr'); if (bfr) bfr.onclick = function () {
      var mun = document.getElementById('calFrMun').value.trim(), v = document.getElementById('calFrBrl').value;
      if (!mun || !v) return alert('Informe o município e o preço em R$/sc');
      salvar({ futuro_reg: { municipio: mun, uf: 'MT', comprador: document.getElementById('calFrComp').value.trim(), brl_sc: v } }, 'Futuro da região salvo');
    };
    document.querySelectorAll('[data-calx]').forEach(function (b) { b.onclick = function () { if (confirm('Remover a cotação de ' + b.dataset.calx + '?')) salvar({ apagar: b.dataset.calx }, 'Removida'); }; });
  }
  function pfLista() {
    var l = pfFiltradas();
    if (!l.length) return '<div class="aviso">Nenhuma fazenda neste filtro.</div>';
    return '<div class="pf-cab"><span>Fazenda</span><span>Atenção</span><span>Plantio</span><span>Chuva 7 dias</span><span>Pulverizar</span><span>Soja na fazenda</span></div>' + l.map(function (f) {
      var a = f.alertas || {}, ch = [];
      if (a.atrasadas) ch.push('<span class="pf-c at">' + a.atrasadas + (a.atrasadas === 1 ? ' atrasada' : ' atrasadas') + '</span>');
      if (a.chuva) ch.push('<span class="pf-c am">chuva no dia</span>');
      if (a.estoque) ch.push('<span class="pf-c am">estoque</span>');
      if (!ch.length) ch.push('<span class="pf-c ok">tudo em dia</span>');
      var j = f.janela && f.janela.melhor;
      var ab = PF.abertas && PF.abertas[f.id];
      return '<div class="pf-row' + (PF.sel === f.id ? ' sel' : '') + (ab ? ' aberta' : '') + '" data-pfs="' + esc(f.id) + '" role="button" tabindex="0" aria-expanded="' + !!ab + '">' +
        '<span class="nm"><b>' + esc(f.nome) + '</b><small>' + esc([f.produtor || f.conta, f.municipio ? f.municipio + (f.uf ? '/' + f.uf : '') : ''].filter(Boolean).join(' · ')) + '</small></span>' +
        '<span class="at">' + ch.join('') + '</span>' +
        '<span class="pl"><i>Plantio</i>' + pfN(f.plantio.pct) + '%<u><b style="width:' + Math.min(100, f.plantio.pct) + '%"></b></u></span>' +
        '<span><i>Chuva 7 dias</i>' + (f.chuva7 == null ? '—' : '<span class="pf-c az">' + (f.chuva7 >= 20 ? '🌧️ ' : f.chuva7 >= 5 ? '🌦️ ' : '☀️ ') + pfN(f.chuva7) + ' mm</span>') + '</span>' +
        '<span><i>Pulverizar ' + (f.janela && f.janela.hoje ? 'hoje' : 'amanhã') + '</i>' + (f.janela ? (j ? ('0' + j.de).slice(-2) + 'h–' + ('0' + j.ate).slice(-2) + 'h' : 'sem janela') : '—') + '</span>' +
        '<span class="vd"><i>Soja na fazenda</i>' + (f.bo ? (f.bo.preco != null ? '<b>US$ ' + pfN(f.bo.preco, 2) + '/t</b>' : '—') : f.venda != null ? '<b>R$ ' + pfN(f.venda, 2) + '</b>' : '—') + '</span>' +
        '<span class="pf-mais"><button class="pf-ver" data-pfv="' + esc(f.id) + '">Ver resumo completo ›</button></span><i class="pf-seta">▾</i></div>';
    }).join('');
  }
  function pfLigarLista() {
    function abrirResumo(b) {
      PF.sel = b.dataset.pfs;
      document.querySelectorAll('.pf-row').forEach(function (x) { x.classList.toggle('sel', x === b); });
      document.getElementById('pfDet').innerHTML = pfDetalhe(); pfLigarDet();
      if (!pfLargo()) document.getElementById('pfDet').classList.add('aberto');
    }
    document.querySelectorAll('[data-pfs]').forEach(function (b) {
      b.onclick = function (ev) {
        if (ev.target.closest('[data-pfv]')) { abrirResumo(b); return; }
        if (pfLargo()) { abrirResumo(b); return; }   // computador: a linha já mostra tudo; abre o resumo ao lado
        PF.abertas = PF.abertas || {};   // celular: abre/fecha os números da fazenda
        var ab = !PF.abertas[b.dataset.pfs]; PF.abertas[b.dataset.pfs] = ab;
        b.classList.toggle('aberta', ab); b.setAttribute('aria-expanded', ab);
      };
      b.onkeydown = function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); b.click(); } };
    });
  }
  function pfDetalhe() {
    if (!PF.sel) return '<div class="aviso">Escolha uma fazenda na lista para ver o resumo.</div>';
    var X = PF.det[PF.sel], f = (PF.d.fazendas || []).filter(function (x) { return x.id === PF.sel; })[0];
    if (!X) {
      if (!PF.carregando) {
        PF.carregando = true; var id = PF.sel;
        api('/api/painel/fazenda?id=' + encodeURIComponent(id)).then(function (r) { PF.det[id] = r; }).catch(function (e) { PF.det[id] = { erro: e.message }; })
          .then(function () { PF.carregando = false; var el = document.getElementById('pfDet'); if (el && PF.sel === id) { el.innerHTML = pfDetalhe(); pfLigarDet(); } });
      }
      return '<div class="pf-dh"><div><h3>' + esc(f ? f.nome : '') + '</h3></div><button class="pf-x" id="pfFecha">✕</button></div><div class="aviso">Carregando o resumo…</div>';
    }
    if (X.erro) return '<div class="aviso ruim">' + esc(X.erro) + '</div>';
    var F = X.mercado && X.mercado.formacao, c = X.clima, P = X.chuva && X.chuva.ponto, venda = F ? (F.venda != null ? F.venda : F.fazenda) : null;
    var h = '<div class="pf-dh"><div><h3>' + esc(X.fazenda.nome) + '</h3><small>' + esc([X.fazenda.produtor, X.fazenda.municipio ? X.fazenda.municipio + (X.fazenda.uf ? '/' + X.fazenda.uf : '') : ''].filter(Boolean).join(' · ')) + '</small></div><button class="pf-x" id="pfFecha">✕</button></div>';
    var BO = X.mercado && X.mercado.pais === 'BO' ? (X.mercado.bolivia || {}) : null;
    h += '<div class="pf-heroi"><div><small>' + (BO ? (BO.auto ? 'Soja disponível (Bolívia · Chicago em tonelada)' : 'Soja disponível (San Ignacio · Bolívia)') : 'Soja na fazenda (venda estimada)') + '</small><b>' +
      (BO ? (BO.preco != null ? 'US$ ' + pfN(BO.preco, 2) + '<span>/t</span>' : '—') : venda != null ? 'R$ ' + pfN(venda, 2) + '<span>/sc</span>' : '—') + '</b>' +
      (BO && X.mercado.dolar_bob ? '<small>dólar Bs ' + pfN(X.mercado.dolar_bob.preco, 2) + (BO.preco != null ? ' · Bs ' + pfN(BO.preco * X.mercado.dolar_bob.preco) + '/t' : '') + '</small>' : '') + '</div>' +
      (c && c.agora ? '<div class="tp"><small>agora</small><b>' + c.agora.ic + ' ' + c.agora.temp + '°</b></div>' : '') + '</div>';
    h += '<div class="pf-k4"><div><b>' + pfN(X.plantio.pct) + '%</b><span>plantado</span></div><div><b' + (X.alertas.atrasadas ? ' class="dn"' : '') + '>' + X.alertas.atrasadas + '</b><span>atrasadas</span></div>' +
      '<div><b>' + (P ? pfN(P.acc[1]) + ' mm' : '—') + '</b><span>chuva 15 dias</span></div><div><b>' + pfBr(X.colheita) + '</b><span>1ª colheita</span></div></div>';
    if (X.atencao.length) h += '<div class="pf-sec">⚠️ Precisa de atenção</div>' + X.atencao.map(function (a) { return '<div class="pf-al"><span>' + a.ic + '</span><div><b>' + esc(a.t) + '</b><small>' + esc(a.s) + '</small></div></div>'; }).join('');
    if (c && c.dias) {
      var dw = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
      h += '<div class="pf-sec">🌦️ Tempo na fazenda</div><div class="pf-dias">' + c.dias.map(function (d, i) {
        return '<div><span>' + (i ? dw[new Date(d.d + 'T12:00:00Z').getUTCDay()] : 'hoje') + '</span><i>' + d.ic + '</i><b>' + d.max + '°</b><u>' + (d.mm >= 1 ? pfN(d.mm) + ' mm' : '0') + '</u></div>'; }).join('') + '</div>';
      var j = c.janela;
      if (j && j.horas.length) h += '<div class="pf-jan">🚜 <b>Pulverização ' + (j.hoje ? 'hoje' : 'amanhã') + ':</b> ' + (j.melhor ? 'boa das ' + ('0' + j.melhor.de).slice(-2) + 'h às ' + ('0' + j.melhor.ate).slice(-2) + 'h' : 'sem horário bom') +
        '<div class="hrs">' + j.horas.map(function (x) { return '<u class="' + x.st + '"></u>'; }).join('') + '</div></div>';
    }
    if (X.chuva && X.chuva.mapa && P) {
      h += '<div class="pf-sec">🌧️ Chuva · próximos 15 dias</div><div class="pf-chips"><span>Acumulado: <b>~' + pfN(P.acc[1]) + ' mm</b> (' + pfN(P.acc[0]) + ' a ' + pfN(P.acc[2]) + ')</span><span>' +
        P.dias.filter(function (x) { return x.p1 >= 70; }).length + ' dias de chuva provável</span></div>' +
        '<div class="pf-pe">O mapa da chuva fica abaixo dos gráficos, com o ponto desta fazenda.</div>';
    }
    var CC = F && F.calib;
    if (CC && CC.disp && CC.disp.auto) h += '<div class="pf-sec">💰 Preço da soja (praça)</div><div class="pf-conta">Disponível em ' + esc(CC.disp.municipio) + ' <b>R$ ' + pfN(CC.disp.preco, 2) + '/sc</b> · preço do dia do sindicato/cooperativa (' + pfBr(CC.disp.data) + ')' +
      (CC.futuro ? '<br>🗓️ Futuro ' + pfBr(CC.futuro.venc) + '/' + CC.futuro.venc.slice(2, 4) + (CC.futuro.regiao ? ' ' + esc(CC.futuro.regiao.municipio) + (CC.futuro.regiao.comprador ? ' (' + esc(CC.futuro.regiao.comprador) + ')' : '') : '') + ': <b>US$ ' + pfN(CC.futuro.usd, 2) + '</b>' + (CC.futuro.brl ? ' · <b>R$ ' + pfN(CC.futuro.brl, 2) + '</b>' : '') + '/sc' : '') + '</div>';
    else if (CC && CC.disp) h += '<div class="pf-sec">💰 Preço da soja (calibrado)</div><div class="pf-conta">Porto ' + esc(CC.disp.porto) + ' hoje <b>R$ ' + pfN(CC.disp.porto_hoje, 2) + '</b> ' +
      (CC.disp.dif < 0 ? '−' : '+') + ' diferença da região <b>R$ ' + pfN(Math.abs(CC.disp.dif), 2) + '</b> = <b>R$ ' + pfN(CC.disp.preco, 2) + '/sc</b> disponível<br>Calibrado com ' + esc(CC.disp.municipio) + ' (R$ ' + pfN(CC.disp.preco_ref, 2) + ' em ' + pfBr(CC.disp.data) + ')' +
      (CC.futuro ? '<br>🗓️ Futuro ' + pfBr(CC.futuro.venc) + '/' + CC.futuro.venc.slice(2, 4) + (CC.futuro.regiao ? ' ' + esc(CC.futuro.regiao.municipio) + (CC.futuro.regiao.comprador ? ' (' + esc(CC.futuro.regiao.comprador) + ')' : '') : '') + ': <b>US$ ' + pfN(CC.futuro.usd, 2) + '</b>' + (CC.futuro.brl ? ' · <b>R$ ' + pfN(CC.futuro.brl, 2) + '</b>' : '') + '/sc' : '') + '</div>';
    else if (F) h += '<div class="pf-sec">💰 Preço da soja</div><div class="pf-conta">Porto ' + esc(F.porto.nome) + ' <b>R$ ' + pfN(F.porto.preco, 2) + '</b> − frete <b>R$ ' + pfN(F.frete.sc, 2) + '</b> (R$ ' + pfN(F.frete.rt) + '/t' + (F.frete.estimado ? ', estimado' : '') + ')' +
      (F.custos ? ' − custos da região <b>R$ ' + pfN(F.custos.sc, 2) + '</b>' : '') + ' = <b>R$ ' + pfN(venda, 2) + '/sc</b>' + (F.praca ? '<br>Praça ' + esc(F.praca.nome) + ': R$ ' + pfN(F.praca.preco, 2) : '') + '</div>';
    if (X.pendentes.length) h += '<div class="pf-sec">💧 Próximas aplicações</div>' + X.pendentes.map(function (a) {
      var hj = PF.d.hoje, cls = !a.data ? '' : a.data < hj ? 'at' : a.data === hj ? 'am' : '';
      return '<div class="pf-ap"><span class="pf-c ' + (cls || 'cz') + '">' + (!a.data ? 'sem data' : a.data < hj ? 'atrasada' : a.data === hj ? 'hoje' : pfBr(a.data)) + '</span><div><b>' + esc(a.titulo) + '</b><small>' + esc(a.tal.slice(0, 5).join(', ') + (a.tal.length > 5 ? '…' : '')) + ' · ' + pfN(a.ha) + ' ha</small></div></div>'; }).join('');
    return h;
  }
  function pfLigarDet() {
    var fx = document.getElementById('pfFecha'); if (fx) fx.onclick = function () { document.getElementById('pfDet').classList.remove('aberto'); };
    chvPontos();
  }

  /* ---------- módulos por conta (Plantio e Recomendações) ---------- */
  function agroAposPainel(adm) {
    $('#abaModulos').style.display = adm ? '' : 'none';
    if (adm) agroModulos();
    agroDash(adm);
    if (window.agroIniciar) window.agroIniciar();
  }

  /* ---------- Dashboard: evolução do plantio e variedades de todas as contas ---------- */
  var DP = { dados: null, safra: '', faz: null, g: DPG.estado('p') };   // faz: null = todas; senão lista de ids. g: gráfico (plantio/colheita e datas tocadas)
  var DP_CULT = { soja: 'Soja', milho: 'Milho', algodao: 'Algodão', feijao: 'Feijão', sorgo: 'Sorgo', outra: 'Outra cultura' };
  var DP_COR = { soja: '#1B7A43', milho: '#D9A21B', algodao: '#4A86C5', feijao: '#A5603B', sorgo: '#B5483A', outra: '#7A8A80' };
  function dpN(n, d) { return Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function dpData(i) { var p = String(i || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : '—'; }
  function dpCult(c) { return DP_CULT[c] || c || '—'; }

  // administrador: todas as contas; conta comum com o módulo de plantio: as fazendas dela
  async function agroDash(adm) {
    agroFazendas(adm);   // bloco "Fazendas hoje" na mesma tela (não espera)
    var box = document.getElementById('caixaPlantio'), d = null;
    try { d = await api('/api/agro/admin/plantio'); }
    catch (e) {
      if (!adm) { if (box) box.remove(); return; }   // conta sem o módulo de plantio: não mostra a caixa
      if (!box) { box = document.createElement('div'); box.className = 'caixa'; box.id = 'caixaPlantio'; (document.getElementById('agFazendas') || document.getElementById('caixaAgenda') || $('#kpis')).insertAdjacentElement('afterend', box); }
      box.innerHTML = '<h2>Plantio das áreas</h2><div class="aviso ruim">' + esc(e.message) + '</div>'; return;
    }
    if (!box) {
      box = document.createElement('div'); box.className = 'caixa'; box.id = 'caixaPlantio';
      (document.getElementById('agFazendas') || document.getElementById('caixaAgenda') || $('#kpis')).insertAdjacentElement('afterend', box);
    }
    DP.dados = d;
    var ss = DP.dados.safras || [];
    if (!ss.length) { box.innerHTML = '<h2>Plantio das áreas</h2><div class="nota">Nenhum plantio lançado ainda. Lance na aba Plantio.</div>'; return; }
    if (!DP.safra || !ss.some(function (s) { return s.safra === DP.safra; })) DP.safra = ss[0].safra;
    dpPintar(box);
  }

  // junta só as fazendas escolhidas (o servidor manda cada fazenda com a linha, culturas e variedades dela)
  function dpFiltrado(S) {
    if (!DP.faz) return Object.assign({}, S, { prev: [].concat.apply([], S.fazendas.map(function (f) { return f.prev || []; })) });
    var ids = {}; DP.faz.forEach(function (i) { ids[i] = 1; });
    var fz = S.fazendas.filter(function (f) { return ids[f.id]; });
    var R = { safra: S.safra, total_ha: 0, plantado_ha: 0, fora_ha: 0, culturas: [], variedades: [], linha: [], fazendas: fz,
      sem_lancamento: (S.sem_lancamento || []).filter(function (f) { return ids[f.id]; }) };
    var lin = {}, cu = {}, va = {};
    fz.forEach(function (f) {
      R.total_ha += f.total_ha; R.plantado_ha += f.plantado_ha; R.fora_ha += f.fora_ha || 0;
      (f.linha || []).forEach(function (x) { lin[x.d] = (lin[x.d] || 0) + x.ha; });
      (f.culturas || []).forEach(function (c) { var o = cu[c.cultura] || (cu[c.cultura] = { cultura: c.cultura, ha: 0, plantado: 0 }); o.ha += c.ha; o.plantado += c.plantado; });
      (f.vars || []).forEach(function (v) { var k = v.cultura + '|' + v.variedade, o = va[k] || (va[k] = { cultura: v.cultura, variedade: v.variedade, ha: 0, plantado: 0, fazendas: 0 }); o.ha += v.ha; o.plantado += v.plantado; o.fazendas++; });
    });
    R.sem_lancamento.forEach(function (f) { R.total_ha += f.total_ha; });
    R.prev = [].concat.apply([], fz.map(function (f) { return f.prev || []; }));
    R.linha = Object.keys(lin).sort().map(function (d) { return { d: d, ha: lin[d] }; });
    R.culturas = Object.keys(cu).map(function (k) { return cu[k]; }).sort(function (a, b) { return b.ha - a.ha; });
    R.variedades = Object.keys(va).map(function (k) { return va[k]; }).sort(function (a, b) { return b.ha - a.ha; });
    return R;
  }
  function dpPintar(box) {
    var S0 = DP.dados.safras.filter(function (s) { return s.safra === DP.safra; })[0];
    var todasF = S0.fazendas.concat(S0.sem_lancamento || []);
    if (DP.faz) DP.faz = DP.faz.filter(function (id) { return todasF.some(function (f) { return f.id === id; }); });
    if (DP.faz && !DP.faz.length) DP.faz = null;
    var S = dpFiltrado(S0);
    var pc = S.total_ha ? S.plantado_ha / S.total_ha * 100 : 0;
    var nFz = S.fazendas.reduce(function (a, f) { return a + (f.n || 1); }, 0);   // "Demais usuários" junta várias fazendas
    var sel = '<select id="dpSafra" aria-label="Safra">' + DP.dados.safras.map(function (s) {
      return '<option value="' + esc(s.safra) + '"' + (s.safra === DP.safra ? ' selected' : '') + '>Safra ' + esc(s.safra) + '</option>'; }).join('') + '</select>';
    var h = '<div class="cab-caixa"><h2>' + (DP.dados.propria ? 'Evolução do plantio' : 'Plantio das áreas') + '</h2>' + sel + '</div>';
    // escolha das fazendas: todas, uma ou algumas
    if (todasF.length > 1) {
      var ord = todasF.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
      var marc = DP.faz ? ord.filter(function (f) { return DP.faz.indexOf(f.id) >= 0; }) : [];
      var resumo = !DP.faz ? 'Todas as fazendas <span>(' + todasF.length + ')</span>'
        : marc.length === 1 ? esc(marc[0].nome) : marc.length + ' fazendas <span>' + esc(marc.map(function (f) { return f.nome; }).join(', ')) + '</span>';
      h += '<div class="dp-fz' + (DP.fzAberto ? ' aberto' : '') + '" id="dpFzBox"><button type="button" class="dp-fzb" id="dpFzBtn" aria-expanded="' + (DP.fzAberto ? 'true' : 'false') + '">' +
        '<small>Fazendas</small><b>' + resumo + '</b><i>▾</i></button>' +
        '<div class="dp-fzl">' + (todasF.length > 6 ? '<input type="search" id="dpFzBusca" placeholder="Buscar fazenda…" autocomplete="off">' : '') +
        '<div class="dp-fzo" id="dpFzOps"><label class="todas"><input type="checkbox" data-dpf="*"' + (DP.faz ? '' : ' checked') + '> Todas as fazendas</label>' +
        ord.map(function (f) {
          return '<label data-nome="' + esc(f.nome.toLowerCase()) + '"><input type="checkbox" data-dpf="' + esc(f.id) + '"' + (DP.faz && DP.faz.indexOf(f.id) >= 0 ? ' checked' : '') + '> ' + esc(f.nome) + '</label>'; }).join('') +
        '</div><button type="button" class="dp-fzok" id="dpFzOk">Pronto</button></div></div>';
    }
    h += '<div class="dp-kpis"><div class="dp-k"><b>' + dpN(pc, 1) + '%</b><span>plantado</span></div>' +
      '<div class="dp-k"><b>' + dpN(S.plantado_ha) + ' <small>ha</small></b><span>de ' + dpN(S.total_ha) + ' ha</span></div>' +
      '<div class="dp-k"><b>' + nFz + '</b><span>' + (nFz === 1 ? 'fazenda com plantio' : 'fazendas com plantio') + '</span></div>' +
      '<div class="dp-k"><b>' + S.variedades.length + '</b><span>' + (S.variedades.length === 1 ? 'variedade' : 'variedades') + '</span></div></div>';
    h += '<div class="dp-barra"><i style="width:' + Math.min(100, pc).toFixed(1) + '%"></i></div>';
    if (S.fora_ha) h += '<p class="nota">Pastagem e pousio ficam fora da área de plantio: ' + dpN(S.fora_ha) + ' ha.</p>';
    if (S.culturas.length) {
      h += '<div class="dp-chips">' + S.culturas.map(function (c) {
        return '<span class="dp-chip"><i style="background:' + (DP_COR[c.cultura] || DP_COR.outra) + '"></i>' + esc(dpCult(c.cultura)) + ' <b>' + dpN(c.plantado) + '</b> de ' + dpN(c.ha) + ' ha</span>'; }).join('') + '</div>';
    }
    h += DPG.html(DP.g, S);

    var mx = S.variedades.reduce(function (m, v) { return Math.max(m, v.ha); }, 0) || 1;
    // variedades: sempre começa recolhido (abre ao tocar), igual ao "Por fazenda"
    h += '<details class="dp-det" id="dpVar"' + (DP.varAberto ? ' open' : '') + '><summary><h3 class="dp-t">Variedades <span>' + S.variedades.length + (S.variedades.length === 1 ? ' variedade · ' : ' variedades · ') +
      dpN(S.variedades.reduce(function (a, v) { return a + v.ha; }, 0)) + ' ha</span></h3><em></em></summary>';
    h += S.variedades.length ? '<div class="dp-vars">' + S.variedades.map(function (v) {
      return '<div class="dp-v"><div class="dp-vn"><b>' + esc(v.variedade) + '</b><span>' + esc(dpCult(v.cultura)) + ' · ' + v.fazendas + (v.fazendas === 1 ? ' fazenda' : ' fazendas') + '</span></div>' +
        '<div class="dp-vb"><i style="width:' + (v.ha / mx * 100).toFixed(1) + '%;background:' + (DP_COR[v.cultura] || DP_COR.outra) + '"></i></div>' +
        '<div class="dp-vh"><b>' + dpN(v.ha) + ' ha</b><span>plantado ' + dpN(v.plantado) + '</span></div></div>'; }).join('') + '</div>'
      : '<div class="nota">Nenhuma variedade informada nesta safra.</div>';
    h += '</details>';

    // "Por fazenda" fica recolhido (a lista é longa); o painel lembra se a pessoa deixou aberto
    var fzAberto = !!DP.fazAberto;   // ao abrir o painel vem recolhido
    h += '<details class="dp-det" id="dpFaz"' + (fzAberto ? ' open' : '') + '><summary><h3 class="dp-t">Por fazenda <span>' + nFz + (nFz === 1 ? ' fazenda' : ' fazendas') + '</span></h3><em></em></summary>' +
      '<div class="rolagem"><table class="dp-tab"><tr><th>Fazenda</th><th>Andamento</th><th>Período</th><th>Variedades</th></tr>' +
      S.fazendas.map(function (f) {
        var p = f.total_ha ? f.plantado_ha / f.total_ha * 100 : 0;
        return '<tr><td><b>' + esc(f.nome) + '</b><br><span class="peq">' + esc(f.produtor || f.conta) + '</span></td>' +
          '<td><div class="dp-mini"><i style="width:' + Math.min(100, p).toFixed(0) + '%"></i></div><span class="peq">' + dpN(f.plantado_ha) + ' de ' + dpN(f.total_ha) + ' ha · ' + dpN(p) + '%</span></td>' +
          '<td class="peq">' + (f.primeira ? dpData(f.primeira) + ' a ' + dpData(f.ultima) : '—') + '</td>' +
          '<td class="peq">' + (f.variedades.length ? esc(f.variedades.join(', ')) : '—') + '</td></tr>'; }).join('') + '</table></div></details>';
    if (S.sem_lancamento && S.sem_lancamento.length) {
      h += '<p class="nota">Sem plantio lançado nesta safra: ' + S.sem_lancamento.map(function (f) { return esc(f.nome) + ' (' + dpN(f.total_ha) + ' ha)'; }).join(', ') + '.</p>';
    }
    box.innerHTML = h;
    $('#dpSafra').onchange = function () { DP.safra = this.value; DPG.limpar(DP.g); dpPintar(box); };
    // caixa das fazendas: abre a lista para marcar; marcar já atualiza os números (a lista continua aberta)
    var fzBtn = document.getElementById('dpFzBtn');
    if (fzBtn) {
      var ops = document.getElementById('dpFzOps');
      if (ops && DP.fzRolagem) ops.scrollTop = DP.fzRolagem;
      fzBtn.onclick = function () { DP.fzAberto = !DP.fzAberto; dpPintar(box); };
      document.getElementById('dpFzOk').onclick = function () { DP.fzAberto = false; dpPintar(box); };
      var bus = document.getElementById('dpFzBusca');
      if (bus) bus.oninput = function () {
        var q = bus.value.trim().toLowerCase();
        ops.querySelectorAll('label[data-nome]').forEach(function (l) { l.style.display = !q || l.dataset.nome.indexOf(q) >= 0 ? '' : 'none'; });
      };
      ops.querySelectorAll('[data-dpf]').forEach(function (b) { b.onchange = function () {
        var id = b.dataset.dpf;
        if (id === '*') DP.faz = null;
        else if (!DP.faz) DP.faz = [id];
        else if (DP.faz.indexOf(id) >= 0) DP.faz = DP.faz.filter(function (x) { return x !== id; });
        else DP.faz.push(id);
        DP.fzRolagem = ops.scrollTop;
        DPG.limpar(DP.g); dpPintar(box);
        var b2 = document.getElementById('dpFzBusca');
        if (b2 && bus && bus.value) { b2.value = bus.value; b2.oninput(); }
      }; });
    }
    if (!DP.fora) {   // tocar fora da caixa fecha a lista
      DP.fora = true;
      document.addEventListener('click', function (ev) {
        var bx = document.getElementById('dpFzBox');
        if (DP.fzAberto && bx && document.body.contains(ev.target) && !bx.contains(ev.target)) { DP.fzAberto = false; var cx = document.getElementById('caixaPlantio'); if (cx) dpPintar(cx); }
      });
    }
    DPG.ligar(box, DP.g, function () { dpPintar(box); });
    chvPontos();
    var dv = document.getElementById('dpVar');   // lembra só enquanto o painel está aberto (ao abrir de novo vem recolhido)
    if (dv) dv.addEventListener('toggle', function () { DP.varAberto = dv.open; });
    var df = document.getElementById('dpFaz');
    if (df) df.addEventListener('toggle', function () { DP.fazAberto = df.open; });
  }

  async function agroModulos() {
    var box = $('#boxModulos');
    var r;
    try { r = await api('/api/admin/modulos'); }
    catch (e) { box.innerHTML = '<div class="aviso ruim">' + esc(e.message) + '</div>'; return; }
    var h = '<div class="caixa"><h2>Liberar para as demais contas</h2>' +
      '<label class="sw"><input type="checkbox" id="agLib"' + (r.liberado ? ' checked' : '') + '>' +
      '<span><b>' + (r.liberado ? 'Ligado' : 'Desligado') + '</b> — quando ligado, as contas marcadas abaixo passam a ver ' +
      'Plantio dos talhões e Recomendações no app e no relatório do cliente.</span></label>' +
      '<p class="nota">Enquanto estiver desligado, só a conta administradora usa os módulos novos (fase de validação).</p></div>';
    h += '<div class="caixa"><h2>O que cada conta pode acessar</h2>' +
      '<p class="nota" style="margin:-6px 0 10px">Relatório de campo é sempre liberado. As caixas abaixo controlam as abas extras.</p>' +
      '<div class="rolagem"><table><tr><th>Conta</th><th>Plantio</th><th>Recomendações</th></tr>';
    r.contas.forEach(function (c) {
      var fixo = c.admin;
      h += '<tr><td><b>' + esc(c.nome || '—') + '</b>' + (c.admin ? ' <span class="selo adm">admin</span>' : '') +
        '<br><span style="color:var(--fraco);font-size:12px">' + esc(c.email) + '</span></td>' +
        '<td>' + agroCk(c, 'plantio', fixo) + '</td><td>' + agroCk(c, 'recomendacoes', fixo) + '</td></tr>';
    });
    h += '</table></div></div>';
    box.innerHTML = h;
    $('#agLib').onchange = async function () {
      try { await api('/api/admin/modulos', { liberado: this.checked }); agroModulos(); }
      catch (e) { alert(e.message); this.checked = !this.checked; }
    };
    box.querySelectorAll('input[data-mod]').forEach(function (inp) {
      inp.onchange = async function () {
        var linha = inp.closest('tr');
        var p = linha.querySelector('input[data-mod="plantio"]'), rc = linha.querySelector('input[data-mod="recomendacoes"]');
        try {
          await api('/api/admin/modulos', { id: inp.dataset.id, plantio: p.checked, recomendacoes: rc.checked });
        } catch (e) { alert(e.message); inp.checked = !inp.checked; }
      };
    });
  }

  function agroCk(c, mod, fixo) {
    if (fixo) return '<span class="ck fixo"><input type="checkbox" checked disabled> sempre</span>';
    return '<label class="ck"><input type="checkbox" data-mod="' + mod + '" data-id="' + esc(c.id) + '"' +
      (c[mod] ? ' checked' : '') + '> liberar</label>';
  }

(function () {
  "use strict";
  var CULTURAS = [['soja', 'Soja'], ['milho', 'Milho'], ['algodao', 'Algodão'], ['feijao', 'Feijão'], ['sorgo', 'Sorgo'],
    ['pastagem', 'Pastagem'], ['pousio', 'Pousio'], ['outra', 'Outra cultura']];
  var NOME_CULT = {}; CULTURAS.forEach(function (c) { NOME_CULT[c[0]] = c[1]; });
  var OPS = ['Dessecação', 'Adubação de base', 'Adubação de cobertura', 'Plantio', 'Fungicida', 'Inseticida', 'Herbicida pós'];
  var TIPOS = ['Herbicida', 'Fungicida', 'Inseticida', 'Fertilizante', 'Corretivo', 'Adjuvante', 'Semente', 'Outro'];
  var UNIDADES = ['L/ha', 'mL/ha', 'kg/ha', 'g/ha', 't/ha'];
  var MODELOS = {
    'Dessecação pré-plantio': ['Dessecação', [['Glifosato 480', 2, 'L/ha'], ['Óleo mineral', 0.5, 'L/ha']]],
    'Fungicida na soja': ['Fungicida', [['Fungicida duplo mix', 0.4, 'L/ha'], ['Óleo mineral', 0.5, 'L/ha']]],
    'Adubação de base': ['Adubação de base', [['MAP', 200, 'kg/ha'], ['Cloreto de potássio (KCl 60%)', 150, 'kg/ha']]],
    'Inseticida': ['Inseticida', [['Inseticida piretroide', 0.15, 'L/ha']]]
  };
  var PADRAO = [
    ['Glifosato 480', 'Herbicida', 'glifosato 480 g/L', 2, 'L/ha', 0], ['Cletodim 240', 'Herbicida', 'cletodim 240 g/L', 0.4, 'L/ha', 0],
    ['Atrazina 500', 'Herbicida', 'atrazina 500 g/L', 3, 'L/ha', 0], ['Fungicida duplo mix', 'Fungicida', 'estrobilurina + triazol', 0.4, 'L/ha', 14],
    ['Fungicida multissítio', 'Fungicida', 'mancozebe 750 g/kg', 1.5, 'kg/ha', 10], ['Inseticida piretroide', 'Inseticida', 'lambda-cialotrina 50 g/L', 0.15, 'L/ha', 10],
    ['Inseticida neonicotinoide', 'Inseticida', 'imidacloprido + bifentrina', 0.25, 'L/ha', 14], ['Cloreto de potássio (KCl 60%)', 'Fertilizante', '60% K2O', 150, 'kg/ha', 0],
    ['MAP', 'Fertilizante', '52% P2O5 · 11% N', 200, 'kg/ha', 0], ['Superfosfato simples', 'Fertilizante', '18% P2O5 · 12% S', 300, 'kg/ha', 0],
    ['Calcário dolomítico', 'Corretivo', 'PRNT 85%', 2, 't/ha', 0], ['Gesso agrícola', 'Corretivo', '16% Ca · 15% S', 1, 't/ha', 0],
    ['Óleo mineral', 'Adjuvante', 'óleo mineral 760 g/L', 0.5, 'L/ha', 0], ['Semente de soja', 'Semente', 'cultivar a definir', 60, 'kg/ha', 0],
    ['Semente de braquiária', 'Semente', 'B. Marandu · VC 70%', 8, 'kg/ha', 0]
  ];

  /* ---------------- ajudantes ---------------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var p2 = function (n) { return ('0' + n).slice(-2); };
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function fmt(n, d) { return Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: d == null ? 1 : d, maximumFractionDigits: d == null ? 1 : d }); }
  function numBR(v) {
    v = String(v == null ? '' : v).trim(); if (!v) return 0;
    if (v.indexOf(',') >= 0) v = v.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
    var n = parseFloat(v); return isNaN(n) ? 0 : n;
  }
  function dataBR(i) { var p = String(i || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : '—'; }
  function curta(i) { return dataBR(i).slice(0, 5); }
  function addDias(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function difDias(a, b) { return Math.round((new Date(a + 'T12:00:00Z') - new Date(b + 'T12:00:00Z')) / 864e5); }
  function novoId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function cp(o) { return JSON.parse(JSON.stringify(o)); }
  function toast(m) { var e = document.createElement('div'); e.className = 'ag-toast'; e.textContent = m; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 2600); }
  var FEM = /^(Dessecação|Adubação|Outra)/;
  function ordTxt(op, n) { return /^\s*\d+\s*[ºª°]/.test(op || '') ? op : n + (FEM.test(op) ? 'ª ' : 'º ') + op; }
  function unid(u) { return String(u || '').split('/')[0]; }
  function liquido(u) { return /^(L|mL)\//.test(String(u || '')); }
  function volTotal(v, u) { return fmt(v, v < 10 ? 1 : 0) + ' ' + unid(u); }
  function doseTxt(d) { return fmt(d, d < 1 ? 2 : (d % 1 ? 1 : 0)); }
  function tanques(ha, hat, calda) {
    var n = Math.floor(ha / hat + 1e-9), resto = Math.round((ha - n * hat) * 10) / 10;
    var t = n + (n === 1 ? ' tanque cheio' : ' tanques cheios');
    if (resto > 0.05) t += ' + 1 com ' + fmt(resto) + ' ha (' + fmt(resto * calda, 0) + ' L de calda)';
    return t;
  }
  function espDe(c, esp) { return esp || (c === 'soja' ? 50 : c === 'milho' ? 70 : 0); }
  function daeDe(emerg) { if (!emerg) return null; var n = difDias(hoje(), emerg); return n >= 0 ? n : null; }


  /* ---------------- dados em memória + servidor ---------------- */
  var ST = { mod: { plantio: false, recomendacoes: false }, plantio: [], recs: [], produtos: [], fila: [], ult: {} };
  var CAD = { fazendas: [], safras: [], responsaveis: [] };
  function gravar() { /* no painel tudo vive no servidor */ }

  var enviando = false;
  async function descarregar() {
    if (enviando) return; enviando = true;
    try {
      while (ST.fila.length) {
        var it = ST.fila.shift();
        try { await api(it.rota, it.corpo); }
        catch (e) { toast('Não salvou na nuvem: ' + e.message); }
      }
    } finally { enviando = false; }
  }
  function enfileirar(rota, corpo) { ST.fila.push({ rota: rota, corpo: corpo }); return descarregar(); }

  async function atualizarModulos() {
    try { var m = await api('/api/modulos'); ST.mod = { plantio: !!m.plantio, recomendacoes: !!m.recomendacoes }; } catch (e) { /* mantém */ }
    var a = document.getElementById('abaPlantio'), b = document.getElementById('abaRecs');
    if (a) a.style.display = ST.mod.plantio ? '' : 'none';
    if (b) b.style.display = ST.mod.recomendacoes ? '' : 'none';
    var c = document.getElementById('abaCusto'); if (c) c.style.display = (ST.mod.plantio || ST.mod.recomendacoes) ? '' : 'none';
    var mp = document.getElementById('abaMapas'); if (mp) mp.style.display = (ST.mod.plantio || ST.mod.recomendacoes) ? '' : 'none';
    var cl = document.getElementById('abaColheita'); if (cl) cl.style.display = ST.mod.plantio ? '' : 'none';
    var ag = document.getElementById('abaAgenda'); if (ag) ag.style.display = '';   // calendário para todas as contas
    var ab = document.getElementById('abaAcessos'); if (ab) ab.style.display = (ST.mod.plantio || ST.mod.recomendacoes) ? '' : 'none';
  }

  async function baixar() {
    await descarregar();
    if (ST.fila.length) return false;
    try {
      var tudo = await Promise.all([
        api('/api/cadastro'),
        ST.mod.plantio ? api('/api/agro/plantio') : null,
        ST.mod.recomendacoes ? api('/api/agro/recs') : null,
        ST.mod.recomendacoes ? api('/api/agro/produtos') : null,
        ST.mod.recomendacoes ? api('/api/agro/estoque').catch(function () { return null; }) : null
      ]);
      var c = tudo[0] || {};
      CAD = { fazendas: (c.fazendas || []).map(function (f) {
        if (typeof f.talhoes === 'string' && f.talhoes) { try { f.talhoes = JSON.parse(f.talhoes); } catch (e) { f.talhoes = null; } }
        return f; }), safras: c.safras || [], safra_atual: c.safra_atual || '', responsaveis: c.responsaveis || [], produtores: c.produtores || [] };
      if (tudo[1]) ST.plantio = tudo[1].plantio || [];
      if (tudo[2]) ST.recs = tudo[2].recs || [];
      if (tudo[3]) ST.produtos = tudo[3].produtos || [];
      if (tudo[4]) { ST.estoque = tudo[4].estoque || []; ST.grupos = tudo[4].grupos || {}; }
      return true;
    } catch (e) { toast('Não consegui atualizar: ' + e.message); return false; }
  }

  /* ---------------- cadastro (fazendas, safras) ---------------- */
  function cad() { return CAD; }
  function fazendas() { return (cad().fazendas || []).filter(function (f) { return f.talhoes && f.talhoes.features && f.talhoes.features.length; }); }
  function fazDe(id) { return (cad().fazendas || []).filter(function (f) { return f.id === id; })[0]; }
  function safras() { return (cad().safras || []).map(function (s) { return s.nome; }); }
  function talhoesDe(f) {
    if (!f || !f.talhoes || !f.talhoes.features) return [];
    // polígonos com o mesmo nome são um talhão só: uma linha, área somada (o mapa seleciona todos pelo nome)
    var por = {}, out = [];
    f.talhoes.features.forEach(function (ft) {
      var p = ft.properties || {}, nome = String(p.nome || ''); if (!nome) return;
      if (por[nome]) { por[nome].ha = Math.round((por[nome].ha + (Number(p.area_ha) || 0)) * 100) / 100; por[nome].partes++; return; }
      por[nome] = { nome: nome, ha: Number(p.area_ha) || 0, f: ft, partes: 1 }; out.push(por[nome]);
    });
    return out;
  }
  // área usada de um talhão: o talhão inteiro ou, se a recomendação pegar só uma parte, os ha informados
  function haUsada(total, p) { p = Number(p); return p > 0 && p < total ? p : total; }
  function haDe(f, nomes, parte) { var h = 0; talhoesDe(f).forEach(function (t) { if (nomes.indexOf(t.nome) >= 0) h += haUsada(t.ha, parte && parte[t.nome]); }); return Math.round(h * 10) / 10; }
  function produtorDe(f) { return f ? (f.produtor_id || '') : ''; }
  function nomeProd(id) { var p = (cad().produtores || []).filter(function (x) { return x.id === id; })[0]; return p ? p.nome : ''; }
  function fazDoProd(prod) { return fazendas().filter(function (f) { return !prod || produtorDe(f) === prod; }); }
  function opcoesProd(sel) {
    var ids = {}; fazendas().forEach(function (f) { ids[produtorDe(f)] = 1; });
    var l = (cad().produtores || []).filter(function (p) { return ids[p.id]; });
    return '<option value="">Todos os produtores</option>' + l.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(p.nome) + '</option>'; }).join('');
  }
  function opcoesFaz(sel, prod) {
    return fazDoProd(prod).map(function (f) {
      var np = !prod ? nomeProd(produtorDe(f)) : '';
      return '<option value="' + esc(f.id) + '"' + (f.id === sel ? ' selected' : '') + '>' + esc(f.nome) + (np ? ' · ' + esc(np) : '') + '</option>';
    }).join('');
  }
  function campoProd(S) { return '<div class="campo"><label>Produtor</label><select data-c="prod">' + opcoesProd(S.prod) + '</select></div>'; }
  function trocaProd(S, v) {
    S.prod = v; var l = fazDoProd(v);
    if (S.faz !== '*' && !l.some(function (f) { return f.id === S.faz; })) S.faz = l.length ? l[0].id : '';   // "Todas as fazendas" continua
    ST.ult.prod = v; if (S.faz !== '*') ST.ult.faz = S.faz; gravar();
  }
  function opcoesSafra(sel) {
    var l = safras(); if (sel && l.indexOf(sel) < 0) l.unshift(sel);
    if (!l.length) return '<option value="">— sem safra —</option>';
    return l.map(function (s) { return '<option value="' + esc(s) + '"' + (s === sel ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('');
  }
  function fazPadrao() {
    var l = fazendas(); if (!l.length) return '';
    return l.some(function (f) { return f.id === ST.ult.faz; }) ? ST.ult.faz : l[0].id;
  }
  // a última escolhida; senão a safra em andamento
  function safraPadrao() {
    var l = safras(), atual = cad().safra_atual;
    return ST.ult.safra && l.indexOf(ST.ult.safra) >= 0 ? ST.ult.safra : (atual && l.indexOf(atual) >= 0 ? atual : (l[0] || ''));
  }

  /* ---------------- telas (dentro das abas do painel) ---------------- */
  function pintar(el, titulo, sub, acoes, corpo) {
    var topo = (el === tP && !P.ed) || el === tM || (el === tR && (R.view === 'lista' || R.view === 'cal' || R.view === 'estoque'));
    var y = window.pageYOffset;
    el.innerHTML = '<div class="ag-hd">' + (topo ? '' : '<button class="ag-volta" data-a="voltar">←</button>') + '<div class="info"><h1>' + esc(titulo) + '</h1><p>' + esc(sub || '') +
      '</p></div>' + (acoes ? '<div class="acoes">' + acoes + '</div>' : '') + '</div><div class="conteudo">' + corpo + '</div>';
    if (el === tP && P.ed) lapisNome();
    window.scrollTo(0, y);
  }
  // lápis ao lado do nome do talhão: troca o nome em tudo da fazenda (mapa, relatórios, plantio, colheita, recomendações e app)
  function lapisNome() {
    var h = tP.querySelector('.ag-hd h1'), sub = tP.querySelector('.ag-hd .info p'); if (!h) return;
    if (!P.ren) { h.innerHTML = esc(P.nome) + ' <button class="ag-lapis" data-a="renome" title="Editar o nome do talhão">✏️</button>'; return; }
    h.innerHTML = '<span class="ag-ren"><input id="agRenome" maxlength="80" value="' + esc(P.ren.v) + '" aria-label="Nome do talhão">' +
      '<button class="btn" data-a="rensalvar"' + (P.ren.ind ? ' disabled' : '') + '>' + (P.ren.ind ? 'Salvando…' : 'Salvar') + '</button><button class="btn secundario" data-a="rencancel">Cancelar</button></span>';
    if (sub) sub.innerHTML = P.ren.erro ? '<span class="ag-ren-err">⚠ ' + esc(P.ren.erro) + '</span>' :
      'Troca o nome em todo lugar: mapa da fazenda, plantio, colheita, recomendações, relatórios e no app de campo.';
    var inp = h.querySelector('#agRenome');
    inp.oninput = function () { P.ren.v = inp.value; };
    inp.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); renomearTal(); } if (ev.key === 'Escape') { P.ren = null; pintarPlantio(); } };
    if (!P.ren.ind) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {} }
  }
  async function renomearTal() {
    if (!P.ren || P.ren.ind) return;
    var de = P.nome, para = String(P.ren.v || '').trim().replace(/ +/g, ' ');
    if (!para) { P.ren.erro = 'Informe o nome novo do talhão'; pintarPlantio(); return; }
    if (para === de) { P.ren = null; pintarPlantio(); return; }
    if (talhoesDe(fazDe(P.faz)).some(function (t) { return t.nome.toLowerCase() === para.toLowerCase(); })) { P.ren.erro = 'Já existe um talhão "' + para + '" nesta fazenda: escolha outro nome'; pintarPlantio(); return; }
    P.ren.ind = true; P.ren.erro = ''; pintarPlantio();
    try {
      await api('/api/agro/talhao/renomear', { fazenda_id: P.faz, de: de, para: para });
    } catch (e) { if (P.ren) { P.ren.ind = false; P.ren.erro = e.message || 'Não foi possível trocar o nome'; pintarPlantio(); } return; }
    // já troca na tela; depois baixa tudo de novo da nuvem
    var f = fazDe(P.faz);
    if (f && f.talhoes && f.talhoes.features) f.talhoes.features.forEach(function (ft) { var pp = ft.properties || {}; if (String(pp.nome || '') === de) pp.nome = para; });
    ST.plantio.forEach(function (r) { if (r.fazenda_id === P.faz && r.talhao === de) r.talhao = para; });
    P.outros = P.outros.map(function (x) { return x === de ? para : x; });
    P.nome = para; P.ren = null; gravar(); pintarPlantio();
    toast('✔ Talhão renomeado: ' + de + ' → ' + para);
    baixar().then(function (ok) { if (ok) pintarPlantio(); });
  }
  function topoRolagem() { window.scrollTo(0, 0); }

  /* =================== PLANTIO =================== */
  var tP = null, P = { faz: '', safra: '', ed: null, nome: '', outros: [], sel: [] };

  function linhaPlantio(fid, safra, nome) {
    return ST.plantio.filter(function (r) { return r.fazenda_id === fid && (r.safra || '') === (safra || '') && r.talhao === nome; })[0] || null;
  }
  function semTxt(r) { return r.sem_ha ? fmt(r.sem_m, 1) + ' sem/m · ' + fmt(r.sem_ha, 0) + ' sem/ha' : ''; }
  // DAE: cada talhão tem a sua data = emergência dele + DAE. Sem emergência informada, usa o plantio + 5 dias.
  // Calculado na hora a partir do plantio (se a emergência mudar, a data acompanha).
  var EMERG_APOS_PLANTIO = 5;
  function baseDae(fid, safra, t) {
    var p = linhaPlantio(fid, safra, t); if (!p) return '';
    return p.data_emerg || (p.data_plantio ? addDias(p.data_plantio, EMERG_APOS_PLANTIO) : '');
  }
  function datasTal(r) {
    var d = dd(r), n = Number(d.dae) || 0, out = {};
    talDe(r).forEach(function (t) {
      var b = n > 0 ? baseDae(r.fazenda_id, r.safra, t) : '';
      out[t] = b ? addDias(b, n) : ((d.datas && d.datas[t]) || r.data_prevista || '');
    });
    return out;
  }
  function faixaDatas(r, so) {
    var m = datasTal(r), v = (so || talDe(r)).map(function (t) { return m[t]; }).filter(Boolean).sort();
    if (!v.length) return curta(r.data_prevista);
    return v[0] === v[v.length - 1] ? curta(v[0]) : curta(v[0]) + ' a ' + curta(v[v.length - 1]);
  }
  // área de plantio da fazenda nesta safra: todos os talhões menos os marcados como pastagem/pousio,
  // que ficam fora da conta (aparecem à parte)
  var SEM_PLANTIO = { pastagem: 1, pousio: 1 };
  // plantio lançado por dia pela fazenda (r.lanc): soma os hectares; sem lançamentos, data de plantio = talhão todo
  function lancDe(r) { var l = r && r.lanc; if (typeof l === 'string') { try { l = JSON.parse(l || '[]'); } catch (e) { l = []; } } return Array.isArray(l) ? l.filter(function (x) { return x && x.d && Number(x.ha) > 0; }) : []; }
  function haPlantadaDe(r, area) {
    var l = lancDe(r); if (!l.length) return r && r.data_plantio ? area : 0;
    return Math.min(area || Infinity, l.reduce(function (s, x) { return s + Number(x.ha); }, 0));
  }
  function resumoArea(fid, safra, tl) {
    var area = 0, nArea = 0, fora = 0, nomesFora = [], plantado = 0;
    tl.forEach(function (t) {
      var r = linhaPlantio(fid, safra, t.nome);
      if (r && SEM_PLANTIO[r.cultura]) { fora += t.ha; nomesFora.push(t.nome); return; }
      area += t.ha; nArea++;
      if (r && r.cultura) plantado += haPlantadaDe(r, t.ha);
    });
    return '<div class="ag-resumo-ha"><b>Área de plantio: ' + fmt(area) + ' ha</b> · ' + nArea + (nArea === 1 ? ' talhão' : ' talhões') +
      (plantado ? '<br>Plantado: ' + fmt(plantado) + ' ha (' + fmt(area ? plantado / area * 100 : 0) + '%)' : '') +
      (fora ? '<br><span style="color:#6B7B72;font-size:13px">Fora da conta (pastagem/pousio): ' + fmt(fora) + ' ha · ' + esc(nomesFora.join(', ')) + '</span>' : '') + '</div>';
  }

  function mapaPlantio(f, tl) {
    var feitos = tl.filter(function (t) { var r = linhaPlantio(P.faz, P.safra, t.nome); return r && (r.cultura || r.variedade || r.data_plantio); }).map(function (t) { return t.nome; });
    P.sel = P.sel.filter(function (n) { return tl.some(function (t) { return t.nome === n; }); });
    return '<div class="ag-dica">👆 Toque nos talhões do mapa para marcar onde lançar o plantio (pode marcar vários). Mais claro = já informado. Para os talhões pequenos, amplie com + / − ou com dois dedos.</div><div class="ag-mapa">' + mapaSVG(f, P.sel, 'ptog', feitos) + '</div>' +
      '<div class="ag-chips"><button class="ag-chip" data-a="ptodos">Todos</button><button class="ag-chip" data-a="plimpar">Limpar</button></div>' +
      (P.sel.length ? '<button class="btn" data-a="plancar">🌱 Lançar plantio em ' + P.sel.length + ' talhão(ões) · ' + fmt(haDe(f, P.sel)) + ' ha</button>' : '') +
      '<div class="ag-dica">Ou toque num talhão da lista abaixo para lançar só nele.</div>';
  }

  function pintarPlantio() {
    if (P.ed) return pintarEditorPlantio();
    var f = fazDe(P.faz), tl = talhoesDe(f), feitos = 0;
    var cards = tl.map(function (t) {
      var r = linhaPlantio(P.faz, P.safra, t.nome); if (r && (r.cultura || r.variedade || r.data_plantio)) feitos++;
      var d = r ? daeDe(r.data_emerg) : null;
      var ptsC = r ? partesPl(r) : [], vtx = ptsC.length ? ptsC.map(function (x) { return x.variedade + ' ' + fmt(x.ha) + ' ha'; }).join(' + ') : (r ? r.variedade : '');
      var l2 = r ? [vtx, r.data_plantio ? 'plantio ' + curta(r.data_plantio) : '', d !== null ? 'DAE ' + d : (r.data_emerg ? 'ainda não emergiu' : ''), semTxt(r)].filter(Boolean).join(' · ') : '';
      return '<div class="lista-item ag-tal" data-a="edtal" data-v="' + esc(t.nome) + '"><div class="ic">' + (r && r.cultura ? '🌱' : '＋') + '</div><div class="txt"><b>' + esc(t.nome) + '</b><span>' +
        (t.ha ? fmt(t.ha) + ' ha' : '') + (r && r.cultura ? ' · ' + esc(NOME_CULT[r.cultura] || r.cultura) : '') + '</span>' +
        '<span>' + esc(l2 || 'toque para informar o plantio') + '</span></div></div>';
    }).join('');
    pintar(tP, 'Plantio dos talhões', tl.length ? feitos + ' de ' + tl.length + ' talhões informados' : 'sem talhões',
      '', campoProd(P) + '<div class="linha2"><div class="campo"><label>Fazenda</label><select data-c="faz">' + opcoesFaz(P.faz, P.prod) + '</select></div>' +
      '<div class="campo"><label>Safra</label><select data-c="safra">' + opcoesSafra(P.safra) + '</select></div></div>' +
      (tl.length ? resumoArea(P.faz, P.safra, tl) + mapaPlantio(f, tl) + cards : '<div class="aviso">Esta fazenda ainda não tem talhões. Importe o KML em Produtores e fazendas.</div>') +
      '<div class="ag-nota">Cultura, variedade, datas e sementes alimentam o mapa por variedade e a evolução do plantio no relatório do cliente.</div>');
    if (!fazendas().length) $('.conteudo', tP).innerHTML = '<div class="aviso">Nenhuma fazenda com talhões. Importe o KML em Produtores e fazendas.</div>';
  }

  function pintarEditorPlantio() {
    var e = P.ed, t = talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome === P.nome; })[0] || { ha: 0 };
    var esp = espDe(e.cultura, e.espac_cm), d = daeDe(e.data_emerg);
    var vars = {}; ST.plantio.forEach(function (r) { if (r.variedade && (!e.cultura || r.cultura === e.cultura)) vars[r.variedade] = 1; });
    var outros = talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome !== P.nome; }).map(function (x) {
      return '<button class="ag-chip' + (P.outros.indexOf(x.nome) >= 0 ? ' on' : '') + '" data-a="outro" data-v="' + esc(x.nome) + '">' + esc(x.nome) + '</button>';
    }).join('');
    pintar(tP, P.nome, (t.ha ? fmt(t.ha) + ' ha · ' : '') + P.safra, '',
      '<div class="campo"><label>Cultura</label><select data-k="cultura"><option value="">— escolher —</option>' + CULTURAS.map(function (c) {
        return '<option value="' + c[0] + '"' + (c[0] === e.cultura ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select></div>' +
      campoVariedade(e, vars) +
      '<div class="linha2"><div class="campo"><label>Data de plantio</label><input type="date" data-k="data_plantio" value="' + esc(e.data_plantio) + '"></div>' +
      '<div class="campo"><label>Data de emergência</label><input type="date" data-k="data_emerg" value="' + esc(e.data_emerg) + '"></div></div>' +
      '<div class="ag-chips"><span>Emergência:</span><button class="ag-chip" data-a="emerg" data-v="4">plantio + 4 dias</button><button class="ag-chip" data-a="emerg" data-v="5">plantio + 5 dias</button></div>' +
      '<div class="ag-dica" id="agDae">' + daeTxt(e) + '</div>' +
      '<div class="linha2"><div class="campo"><label>Espaçamento (cm)</label><input inputmode="decimal" data-k="espac_cm" value="' + (e.espac_cm ? String(e.espac_cm).replace('.', ',') : '') + '" placeholder="' + (esp || 'ex.: 50') + '"></div><div></div></div>' +
      '<div class="linha2"><div class="campo"><label>Sementes por metro</label><input inputmode="decimal" data-k="sem_m" value="' + (e.sem_m ? String(e.sem_m).replace('.', ',') : '') + '"></div>' +
      '<div class="campo"><label>Sementes por hectare</label><input inputmode="numeric" data-k="sem_ha" value="' + (e.sem_ha ? fmt(e.sem_ha, 0) : '') + '"></div></div>' +
      '<div class="ag-dica" id="agSem">' + semDica(e) + '</div>' +
      partesHtml(e, t) +
      (outros && !(e.extras || []).length ? '<div id="agOutros"' + (Number(e.haMain) > 0 ? ' hidden' : '') + '><h2>Aplicar também aos talhões</h2><div class="ag-chips">' + outros + '</div></div>' : '') +
      '<button class="btn" data-a="salvarplantio">Salvar</button><button class="btn perigo" data-a="limparplantio">Limpar plantio deste talhão</button>');
  }
  // plantio parcial (igual ao app): o talhão dividido em mais de uma variedade, cada uma com a área e a data dela.
  // r.partes = [{variedade, ha, data_plantio}]; a 1ª é a variedade principal do talhão
  function partesPl(r) {
    var l = r && r.partes; if (typeof l === 'string') { try { l = JSON.parse(l || '[]'); } catch (e) { l = []; } }
    return Array.isArray(l) ? l.filter(function (x) { return x && Number(x.ha) > 0; }) : [];
  }
  function nomesVariedade() {
    var v = {}; ST.plantio.forEach(function (r) { if (r.variedade) v[r.variedade] = 1; partesPl(r).forEach(function (x) { if (x.variedade) v[x.variedade] = 1; }); });
    return Object.keys(v).sort(function (a, b) { return a.localeCompare(b, 'pt-BR', { numeric: true }); });
  }
  // plantio parcial com uma variedade só: parte do talhão plantada (o resto fica para plantar)
  function resumoParcial(e, t) {
    var h = Number(e.haMain) || 0;
    if (!h) return 'Sem área: vale o talhão inteiro.';
    if (t.ha && h > t.ha + 0.05) return '<b style="color:#C0392B">passa ' + fmt(h - t.ha) + ' ha da área do talhão (' + fmt(t.ha) + ' ha)</b>';
    return t.ha && h < t.ha - 0.05 ? '🌱 Plantio parcial: ' + fmt(h) + ' de ' + fmt(t.ha) + ' ha · faltam ' + fmt(t.ha - h) + ' ha' : 'Talhão inteiro ✔';
  }
  function resumoPartes(e, t) {
    var ex = e.extras || [], usa = (Number(e.haMain) || 0) + ex.reduce(function (s, x) { return s + (Number(x.ha) || 0); }, 0);
    var sobra = (t.ha || 0) - usa;
    return 'Total: <b>' + fmt(usa) + ' de ' + fmt(t.ha || 0) + ' ha</b>' + (sobra > 0.05 ? ' · ' + fmt(sobra) + ' ha sem variedade' : sobra < -0.05 ? ' · <b style="color:#C0392B">passa ' + fmt(-sobra) + ' ha da área do talhão</b>' : ' ✔');
  }
  function partesHtml(e, t) {
    var ex = e.extras || [];
    if (!ex.length) return '<div class="campo"><label>Área plantada (ha) · vazio = talhão inteiro' + (t.ha ? ' (' + fmt(t.ha) + ' ha)' : '') + '</label><input inputmode="decimal" data-k="haMain" value="' + (e.haMain ? String(e.haMain).replace('.', ',') : '') + '" placeholder="' + (t.ha ? fmt(t.ha) + ' (talhão inteiro)' : 'talhão inteiro') + '"></div>' +
      '<div class="ag-dica" id="agPartes">' + resumoParcial(e, t) + '</div>' +
      '<button class="btn secundario" data-a="pextra">＋ Outra variedade neste talhão</button>';
    var nomes = nomesVariedade();
    return '<h2>Plantio parcial · mais de uma variedade</h2>' +
      '<div class="campo"><label>Área de ' + esc(e.variedade || 'variedade acima') + ' (ha)</label><input inputmode="decimal" data-k="haMain" value="' + (e.haMain ? String(e.haMain).replace('.', ',') : '') + '" placeholder="ex.: 60"></div>' +
      ex.map(function (x, i) {
        return '<div class="ag-parte">' + campoVarExtra(e, x, i) +
          '<div class="linha2"><div class="campo"><label>Área (ha)</label><input inputmode="decimal" data-x="ha" data-i="' + i + '" value="' + (x.ha ? String(x.ha).replace('.', ',') : '') + '"></div>' +
          '<div class="campo"><label>Data de plantio</label><input type="date" data-x="data_plantio" data-i="' + i + '" value="' + esc(x.data_plantio || e.data_plantio) + '"></div></div>' +
          '<div class="linha2"><div class="campo"><label>População · sementes/m</label><input inputmode="decimal" data-x="sem_m" data-i="' + i + '" value="' + (x.sem_m ? String(x.sem_m).replace('.', ',') : '') + '" placeholder="' + (e.sem_m ? String(e.sem_m).replace('.', ',') + ' (igual à de cima)' : 'ex.: 12') + '"></div>' +
          '<div class="campo"><label>Sementes/ha</label><input inputmode="numeric" data-x="sem_ha" data-i="' + i + '" value="' + (x.sem_ha ? fmt(x.sem_ha, 0) : '') + '" placeholder="' + (e.sem_ha ? fmt(e.sem_ha, 0) : '') + '"></div></div>' +
          '<button class="ag-link" data-a="pextradel" data-v="' + i + '">remover esta variedade</button></div>';
      }).join('') +
      '<datalist id="agVarsCat">' + nomes.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
      '<div class="ag-dica" id="agPartes">' + resumoPartes(e, t) + '</div>' +
      '<button class="btn secundario" data-a="pextra">＋ Mais uma variedade</button>';
  }
  /* ----- catálogo de cultivares de soja (empresa → material com GMR), o mesmo do app -----
     Baixado de /api/agro/cultivares (guardado no navegador) + materiais cadastrados pela conta (ciclos com empresa). */
  var LS_CAT = 'agro_cat_painel', CAT = null, IDX = null, CICLOS = [], catPedido = false;
  var FAIXA_TXT = { I: '< 7,9', II: '7,9 a 8,5', III: '> 8,5' }, TEC_FIM = /(ipro|i2x|rr|ce3|ce|e|xtd|tf|rsf)+$/;
  function lerCat() {
    if (!CAT) { try { CAT = JSON.parse(localStorage.getItem(LS_CAT) || 'null'); } catch (e) { CAT = null; } }
    return CAT && CAT.catalogo ? CAT : null;
  }
  function baixarCat() {
    if (catPedido) return Promise.resolve(); catPedido = true;
    return Promise.all([api('/api/agro/cultivares').catch(function () { return null; }), api('/api/agro/ciclos').catch(function () { return null; })]).then(function (r) {
      if (r[0] && r[0].catalogo) { CAT = { versao: r[0].versao, faixa: r[0].faixa || {}, catalogo: r[0].catalogo }; try { localStorage.setItem(LS_CAT, JSON.stringify(CAT)); } catch (e) { /* sem espaço */ } }
      if (r[1] && r[1].ciclos) CICLOS = r[1].ciclos;
      IDX = null;
    });
  }
  function chaveCult(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function empresasCat() {
    var c = lerCat(), m = {}, ordem = [];
    (c ? c.catalogo : []).forEach(function (e) {
      ordem.push(e[0]);
      m[e[0]] = e[2].map(function (it) { return { nome: it[0], gmr: it[1] || 0, faixa: it[1] ? '' : it[2] }; });
    });
    CICLOS.filter(function (p) { return p.empresa; }).forEach(function (p) {
      if (!m[p.empresa]) { m[p.empresa] = []; ordem.push(p.empresa); }
      var k = chaveCult(p.variedade);
      m[p.empresa] = m[p.empresa].filter(function (x) { return chaveCult(x.nome) !== k; });
      m[p.empresa].push({ nome: p.variedade, gmr: Number(p.gmr) || 0, faixa: '' });
    });
    return { ordem: ordem, m: m };
  }
  function acharCult(nome) {
    if (!IDX) {
      IDX = {}; var E = empresasCat();
      var por = function (k, x) { if (k && !IDX[k]) IDX[k] = x; };
      E.ordem.forEach(function (emp) {
        E.m[emp].forEach(function (x) {
          var o = { empresa: emp, nome: x.nome }, k = chaveCult(x.nome), sm = k.replace(/^bmx/, '');
          por(k, o); por(sm, o); por(k.replace(TEC_FIM, ''), o); por(sm.replace(TEC_FIM, ''), o);
        });
      });
    }
    var k = chaveCult(nome).replace(/^brasmax/, 'bmx');
    return k ? (IDX[k] || IDX[k.replace(/^bmx/, '')] || IDX[k.replace(TEC_FIM, '')] || null) : null;
  }
  function gTxt(g) { return Number(g).toFixed(1).replace('.', ','); }
  function opcoesMaterial(emp, E, atual) {
    var at = acharCult(atual), selNome = at && at.empresa === emp ? at.nome : '';
    return E.m[emp].slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }); }).map(function (x) {
      return '<option value="' + esc(x.nome) + '"' + (x.nome === selNome ? ' selected' : '') + '>' + esc(x.nome) + ' · ' + (x.gmr ? 'GMR ' + gTxt(x.gmr) : 'GMR ' + (FAIXA_TXT[x.faixa] || '—')) + '</option>';
    }).join('');
  }
  function opcoesEmpresa(E, emp) {
    return '<option value="">— escolher a empresa —</option>' + E.ordem.map(function (x) {
      return '<option value="' + esc(x) + '"' + (x === emp ? ' selected' : '') + '>' + esc(x) + ' (' + E.m[x].length + ')</option>'; }).join('') +
      '<option value="*"' + (emp === '*' ? ' selected' : '') + '>Outra / digitar o nome</option>';
  }
  // variedade principal: soja escolhe a empresa e depois o material (com GMR); outras culturas ou "Outra": digita
  function campoVariedade(e, vars) {
    var livre = '<input data-k="variedade" list="agVars" value="' + esc(e.variedade) + '" placeholder="Ex.: Cultivar A-7210" autocomplete="off">' +
      '<datalist id="agVars">' + Object.keys(vars).map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist>';
    var E = !e.cultura || e.cultura === 'soja' ? empresasCat() : { ordem: [] };
    if (!E.ordem.length) return '<div class="campo"><label>Variedade / híbrido</label>' + livre + '</div>';
    if (e.empresa == null) { var c0 = acharCult(e.variedade); e.empresa = c0 ? c0.empresa : (e.variedade ? '*' : ''); }
    var h = '<div class="linha2"><div class="campo"><label>Variedade' + (e.cultura ? '' : ' (soja)') + ': empresa</label><select data-k="empresa">' + opcoesEmpresa(E, e.empresa) + '</select></div>';
    if (e.empresa === '*') h += '<div class="campo"><label>Variedade / híbrido</label>' + livre + '</div>';
    else if (e.empresa && E.m[e.empresa]) h += '<div class="campo"><label>Material</label><select data-k="variedade"><option value="">— escolher o material —</option>' + opcoesMaterial(e.empresa, E, e.variedade) + '</select></div>';
    else h += '<div></div>';
    return h + '</div>';
  }
  // outra variedade do talhão (plantio parcial): a mesma escolha empresa → material
  function campoVarExtra(e, x, i) {
    var livre = '<input data-x="variedade" data-i="' + i + '" list="agVarsCat" value="' + esc(x.variedade) + '" placeholder="digite o nome (ex.: NEO 790 IPRO)" autocomplete="off">';
    var E = !e.cultura || e.cultura === 'soja' ? empresasCat() : { ordem: [] };
    if (!E.ordem.length) return '<div class="campo"><label>Outra variedade ' + (i + 1) + '</label>' + livre + '</div>';
    if (x.empresa == null) { var c0 = acharCult(x.variedade); x.empresa = c0 ? c0.empresa : (x.variedade ? '*' : ''); }
    var h = '<div class="linha2"><div class="campo"><label>Outra variedade ' + (i + 1) + ': empresa</label><select data-xemp="' + i + '">' + opcoesEmpresa(E, x.empresa) + '</select></div>';
    if (x.empresa === '*') h += '<div class="campo"><label>Variedade / híbrido</label>' + livre + '</div>';
    else if (x.empresa && E.m[x.empresa]) h += '<div class="campo"><label>Material</label><select data-x="variedade" data-i="' + i + '"><option value="">— escolher o material —</option>' + opcoesMaterial(x.empresa, E, x.variedade) + '</select></div>';
    else h += '<div></div>';
    return h + '</div>';
  }
  function talhaoEd() { return talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome === P.nome; })[0] || { ha: 0 }; }
  function daeTxt(e) { var d = daeDe(e.data_emerg); return d === null ? (e.data_emerg ? 'ainda não emergiu' : 'Informe a data de emergência para contar os dias (DAE).') : 'DAE ' + d + ' · emergiu em ' + curta(e.data_emerg); }
  function semDica(e) { var esp = espDe(e.cultura, e.espac_cm); return e.sem_ha ? '= ' + fmt(e.sem_m, 1) + ' sementes/m a ' + esp + ' cm = ' + fmt(e.sem_ha, 0) + ' sementes/ha' : 'Informe sementes/m ou sementes/ha: a outra é calculada pelo espaçamento (' + (esp ? esp + ' cm' : 'informe o espaçamento') + ').'; }

  function entradaPlantio(inp) {
    var e = P.ed, k = inp.dataset.k; if (!e) return;
    if (k === 'haMain') { e.haMain = numBR(inp.value); var rp = $('#agPartes', tP); if (rp) rp.innerHTML = (e.extras || []).length ? resumoPartes(e, talhaoEd()) : resumoParcial(e, talhaoEd()); var ao = $('#agOutros', tP); if (ao) ao.hidden = Number(e.haMain) > 0; return; }
    if (k === 'empresa') {
      e.empresa = inp.value; var c = acharCult(e.variedade);
      if (e.empresa !== '*' && !(c && c.empresa === e.empresa)) e.variedade = '';
      if (e.empresa && e.empresa !== '*' && !e.cultura) e.cultura = 'soja';
      pintarPlantio(); return;
    }
    if (k === 'cultura' || k === 'variedade') {
      e[k] = inp.value;
      if (k === 'variedade' && inp.tagName === 'SELECT' && inp.value && !e.cultura) { e.cultura = 'soja'; pintarPlantio(); return; }
      if (k === 'variedade' && inp.tagName === 'SELECT') { pintarPlantio(); return; }   // o rótulo "Área de <variedade>" acompanha
      if (k === 'cultura') { e.empresa = null; (e.extras || []).forEach(function (x) { x.empresa = null; }); pintarPlantio(); }
      return;
    }
    if (k === 'data_plantio' || k === 'data_emerg') { e[k] = inp.value; var d = $('#agDae', tP); if (d) d.textContent = daeTxt(e); return; }
    var esp = espDe(e.cultura, e.espac_cm);
    if (k === 'espac_cm') { e.espac_cm = numBR(inp.value); esp = espDe(e.cultura, e.espac_cm); if (e.sem_m && esp) e.sem_ha = Math.round(e.sem_m * 10000 / (esp / 100)); }
    if (k === 'sem_m') { e.sem_m = numBR(inp.value); e.sem_ha = (e.sem_m && esp) ? Math.round(e.sem_m * 10000 / (esp / 100)) : 0; }
    if (k === 'sem_ha') { e.sem_ha = Math.round(numBR(inp.value)); e.sem_m = (e.sem_ha && esp) ? Math.round(e.sem_ha * (esp / 100) / 10000 * 10) / 10 : 0; }
    var a = $('[data-k="sem_m"]', tP), b = $('[data-k="sem_ha"]', tP);
    if (k !== 'sem_m' && a) a.value = e.sem_m ? String(e.sem_m).replace('.', ',') : '';
    if (k !== 'sem_ha' && b) b.value = e.sem_ha ? fmt(e.sem_ha, 0) : '';
    var dc = $('#agSem', tP); if (dc) dc.textContent = semDica(e);
  }

  // talhão salvo inteiro com plantio por dia da fazenda a menos: entra o ajuste do que falta na data de plantio (igual ao servidor)
  function lancInteiro(antP, row, inteiro, nome) {
    var l = lancDe(antP).filter(function (x) { return !x.aj; }), soma = l.reduce(function (s, x) { return s + Number(x.ha); }, 0);
    var tt = talhoesDe(fazDe(P.faz)).filter(function (x) { return x.nome === nome; })[0] || { ha: 0 }, falta = Math.round((tt.ha - soma) * 100) / 100;
    if (inteiro && l.length && row.data_plantio && tt.ha > 0 && falta > 0.05) l = l.concat([{ d: row.data_plantio, ha: falta, por: 'Consultor (talhão inteiro)', aj: 1 }]);
    return l;
  }
  function vazioPlantio(e) { return !e.cultura && !e.variedade && !e.data_plantio && !e.data_emerg && !e.sem_m && !e.sem_ha; }
  function gravarPlantio(limpar) {
    var e = P.ed, enviar = [], ex = limpar ? [] : (e.extras || []);
    var parc = !limpar && !ex.length && Number(e.haMain) > 0;   // uma variedade só em parte do talhão
    var alvo = ex.length || parc ? [P.nome] : [P.nome].concat(P.outros);   // plantio parcial vale só para este talhão
    var partes = [];
    if (parc) {
      var tp = talhaoEd();
      if (!e.cultura) { toast('Escolha a cultura (Soja, Milho…) antes de salvar o plantio'); return; }
      if (tp.ha && Number(e.haMain) > tp.ha + 0.05) { toast('A área plantada (' + fmt(e.haMain) + ' ha) passa dos ' + fmt(tp.ha) + ' ha do talhão'); return; }
      if (!tp.ha || Number(e.haMain) < tp.ha - 0.05) partes = [{ variedade: e.variedade, ha: Number(e.haMain), data_plantio: e.data_plantio }];
    }
    if (ex.length) {
      var tt = talhaoEd();
      if (!e.cultura) { toast('Escolha a cultura (Soja, Milho…) antes de salvar o plantio'); return; }
      if (!e.variedade) { toast('Escolha a variedade principal'); return; }
      if (!(Number(e.haMain) > 0)) { toast('Informe a área (ha) de ' + e.variedade); return; }
      for (var i = 0; i < ex.length; i++) {
        if (!String(ex[i].variedade || '').trim() || !(Number(ex[i].ha) > 0)) { toast('Preencha variedade e área da outra variedade ' + (i + 1)); return; }
      }
      var soma = Number(e.haMain) + ex.reduce(function (s, x) { return s + Number(x.ha); }, 0);
      if (tt.ha && soma > tt.ha + 0.05) { toast('As áreas somam ' + fmt(soma) + ' ha: passa dos ' + fmt(tt.ha) + ' ha do talhão'); return; }
      partes = [{ variedade: e.variedade, ha: Number(e.haMain), data_plantio: e.data_plantio, sem_m: Number(e.sem_m) || 0, sem_ha: Number(e.sem_ha) || 0 }].concat(ex.map(function (x) {
        // população da outra variedade: a dela, ou a mesma da variedade de cima se não preencheu
        return { variedade: String(x.variedade).trim(), ha: Number(x.ha), data_plantio: x.data_plantio || e.data_plantio,
          sem_m: Number(x.sem_m) || Number(e.sem_m) || 0, sem_ha: Number(x.sem_ha) || Number(e.sem_ha) || 0 };
      }));
    }
    alvo.forEach(function (nome) {
      var row = { fazenda_id: P.faz, safra: P.safra, talhao: nome, cultura: limpar ? '' : e.cultura, variedade: limpar ? '' : e.variedade,
        data_plantio: limpar ? '' : e.data_plantio, data_emerg: limpar ? '' : e.data_emerg,
        espac_cm: limpar ? 0 : (e.sem_m ? espDe(e.cultura, e.espac_cm) : (e.espac_cm || 0)), sem_m: limpar ? 0 : e.sem_m, sem_ha: limpar ? 0 : e.sem_ha };
      row.partes = nome === P.nome ? partes : [];
      var antP = linhaPlantio(P.faz, P.safra, nome); if (antP && antP.lanc && !limpar) row.lanc = lancInteiro(antP, row, !row.partes.length, nome);
      ST.plantio = ST.plantio.filter(function (r) { return !(r.fazenda_id === P.faz && (r.safra || '') === (P.safra || '') && r.talhao === nome); });
      if (!vazioPlantio(row)) ST.plantio.push(row);
      enviar.push(row);
    });
    gravar();
    enfileirar('/api/agro/plantio', { fazenda_id: P.faz, safra: P.safra, talhoes: enviar });
    P.sel = []; toast(limpar ? 'Plantio limpo' : 'Plantio salvo' + (alvo.length > 1 ? ' em ' + alvo.length + ' talhões' : ''));
    P.ed = null; P.outros = []; pintarPlantio();
  }

  /* ---------------- Mapas: o mapa de cada fazenda e o nome dos talhões ----------------
     Toque num talhão (no mapa ou na lista) e troque o nome: muda em tudo da fazenda (mapa, relatórios,
     plantio, colheita, recomendações e app de campo). Talhão em partes (mesmo nome): troca em todas. */
  var tM = null, M = { faz: '', prod: '', sel: '', ed: false, v: '', ind: false, erro: '' };
  function abrirMapas() {
    M.faz = M.faz && fazDe(M.faz) ? M.faz : fazPadrao(); M.prod = produtorDe(fazDe(M.faz)); M.sel = ''; M.ed = false; M.erro = '';
    pintarMapas();
    baixar().then(function (ok) { if (ok && !M.ind) pintarMapas(); });
  }
  function pintarMapas() {
    guardarVista();
    var f = fazDe(M.faz), tl = talhoesDe(f), ha = tl.reduce(function (s, t) { return s + (t.ha || 0); }, 0);
    if (M.sel && !tl.some(function (t) { return t.nome === M.sel; })) M.sel = '';
    var t0 = M.sel ? tl.filter(function (t) { return t.nome === M.sel; })[0] : null;
    var info0 = t0 ? (t0.ha ? ' · ' + fmt(t0.ha) + ' ha' : '') + (t0.partes > 1 ? ' · ' + t0.partes + ' partes' : '') : '';
    var card = t0 && !M.ed ? '<div class="mp-card mp-ver" id="mpCard"><div class="mp-lin"><div class="mp-tit" style="margin:0;flex:1">Talhão <b>' + esc(t0.nome) + '</b>' + info0 + '</div>' +
      '<button class="btn secundario" data-a="meditar">✏️ Editar nome</button></div>' +
      '<div class="mp-acoes"><small>Toque em Editar nome para trocar.</small><button class="mp-cancel" data-a="mcancel">Fechar</button></div></div>'
      : t0 ? '<div class="mp-card" id="mpCard"><div class="mp-tit">Nome do talhão <b>' + esc(t0.nome) + '</b>' + info0 + '</div>' +
      '<div class="mp-lin"><input id="mpNome" maxlength="80" value="' + esc(M.v) + '" aria-label="Nome novo do talhão"' + (M.ind ? ' disabled' : '') + '>' +
      '<button class="btn" data-a="msalvar"' + (M.ind ? ' disabled' : '') + '>' + (M.ind ? 'Salvando…' : 'Salvar') + '</button></div>' +
      (M.erro ? '<span class="ag-ren-err">⚠ ' + esc(M.erro) + '</span>' : '') +
      '<div class="mp-acoes"><small>Troca em todo lugar: mapa, plantio, colheita, recomendações, relatórios e app de campo' + (t0.partes > 1 ? ' (todas as partes)' : '') + '.</small><button class="mp-cancel" data-a="mcancel">Cancelar</button></div></div>' : '';
    var lista = tl.map(function (t) {
      return '<div class="lista-item' + (t.nome === M.sel ? ' on' : '') + '" data-a="mtal" data-v="' + esc(t.nome) + '"><div class="ic">🗺️</div><div class="txt"><b>' + esc(t.nome) + '</b><span>' +
        (t.ha ? fmt(t.ha) + ' ha' : '') + (t.partes > 1 ? ' · ' + t.partes + ' partes' : '') + '</span></div><button class="mp-ed" data-a="mlapis" data-v="' + esc(t.nome) + '" title="Editar o nome">✏️</button></div>';
    }).join('');
    pintar(tM, 'Mapas dos talhões', tl.length ? tl.length + (tl.length === 1 ? ' talhão' : ' talhões') + (ha ? ' · ' + fmt(ha) + ' ha' : '') : 'sem talhões', '',
      campoProd(M) + '<div class="campo"><label>Fazenda</label><select data-c="faz">' + opcoesFaz(M.faz, M.prod) + '</select></div>' +
      (tl.length ? '<div class="ag-dica">👆 Toque num talhão do mapa (ou da lista) para ver; para trocar o nome, toque em ✏️ Editar.</div>' + (window.L ? '<div class="mp-sat" id="mpSat"></div>' : '<div class="ag-mapa">' + mapaSVG(f, M.sel ? [M.sel] : [], 'mtal') + '</div>') +
        (M.ed ? '' : '<button class="btn mp-novo" data-a="mnovo">＋ Novo talhão</button>') + card +
        '<div class="mp-lista">' + lista + '</div>' : '<div class="aviso">Esta fazenda ainda não tem talhões. Importe o KML em Produtores e fazendas.</div>'));
    if (!fazendas().length) $('.conteudo', tM).innerHTML = '<div class="aviso">Nenhuma fazenda com talhões. Importe o KML em Produtores e fazendas.</div>';
    montarSat(f);
    var inp = tM.querySelector('#mpNome');
    if (inp) {
      inp.oninput = function () { M.v = inp.value; M.erro = ''; };
      inp.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); mapaRenomear(); } if (ev.key === 'Escape') { M.ed = false; pintarMapas(); } };
    }
  }
  /* satélite de fundo (Leaflet + Esri World Imagery); a vista (centro e zoom) fica guardada por fazenda */
  var SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  var VISTAS = {};
  function guardarVista() {
    if (M.lmap) { try { var c = M.lmap.getCenter(); VISTAS[M.lfaz] = { c: [c.lat, c.lng], z: M.lmap.getZoom() }; M.lmap.remove(); } catch (e) {} M.lmap = null; }
  }
  function camadaTalhoes(mapa, f, opc) {
    opc = opc || {};
    var grupo = L.featureGroup().addTo(mapa), pqs = [], grpL = {};
    ((f && f.talhoes && f.talhoes.features) || []).forEach(function (ft) {
      if (!ft || !ft.geometry) return;
      var nome = String((ft.properties && ft.properties.nome) || ''), on = !opc.fraco && nome && nome === M.sel;
      var lay = L.geoJSON(ft, { style: { color: on ? '#FFD60A' : '#fff', weight: on ? 3 : 1.6, fillColor: on ? '#FFD60A' : '#2ECC71', fillOpacity: opc.fraco ? 0.08 : (on ? 0.35 : 0.16) }, interactive: !opc.fraco });
      lay.eachLayer(function (l) {
        var gpl = nome && grupoParcelas(ft.geometry);   // talhão em parcelas: o nome no meio do conjunto
        var pq = parcelaDe(ft);   // parcela de bloco dividido: só o número, quando couber
        if (gpl) grupo.addLayer(L.tooltip({ permanent: true, direction: 'center', className: 'mp-nome' }).setLatLng([gpl.y, gpl.x]).setContent(esc(nome)));
        else if (pq) { l.bindTooltip(esc(pq.n), { permanent: true, direction: 'center', className: 'mp-nome mp-parc' }); pqs.push(l); var b = l.getBounds(); grpL[pq.de] = grpL[pq.de] ? grpL[pq.de].extend(b) : L.latLngBounds(b.getSouthWest(), b.getNorthEast()); }
        else if (nome) l.bindTooltip(nome, { permanent: true, direction: 'center', className: 'mp-nome' });
        if (!opc.fraco) l.on('click', function () { cliqueMapas('mtal', nome); });
        grupo.addLayer(l);
      });
    });
    var blocos = Object.keys(grpL).map(function (de) { var t = L.tooltip({ permanent: true, direction: 'center', className: 'mp-nome mp-bloco' }).setLatLng(grpL[de].getCenter()).setContent(esc(de)); grupo.addLayer(t); return t; });
    if (pqs.length) numerosParcelas(mapa, pqs, blocos);
    return grupo;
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
  function nomesConformeZoom(mapa, el) { var f = function () { el.classList.toggle('longe', mapa.getZoom() < 13); }; mapa.on('zoomend', f); f(); }
  function montarSat(f) {
    var el = tM.querySelector('#mpSat'); if (!el || !window.L) return;
    var mapa = L.map(el, { zoomControl: true, attributionControl: false, tap: true });
    L.tileLayer(SAT, { maxZoom: 19 }).addTo(mapa);
    var g = camadaTalhoes(mapa, f);
    var v = VISTAS[M.faz];
    if (v) mapa.setView(v.c, v.z); else { try { mapa.fitBounds(g.getBounds(), { padding: [12, 12] }); } catch (e) { mapa.setView([-15.6, -56.1], 5); } }
    nomesConformeZoom(mapa, el);
    M.lmap = mapa; M.lfaz = M.faz;
  }

  /* ---------------- talhão novo: desenhar no mapa (toque nos cantos em cima do satélite) ---------------- */
  var NV = null;
  function areaPts(pts) {
    if (pts.length < 3) return 0;
    var la = pts[0][1] * Math.PI / 180, t = 0;
    for (var i = 0; i < pts.length; i++) { var p = pts[i], q = pts[(i + 1) % pts.length]; t += (p[0] * Math.cos(la) * 111320) * (q[1] * 110540) - (q[0] * Math.cos(la) * 111320) * (p[1] * 110540); }
    return Math.abs(t) / 2 / 10000;
  }
  function sugestaoNome(f) {
    var nomes = talhoesDe(f).map(function (t) { return t.nome; }), best = null;
    nomes.forEach(function (n) {
      var m = /^(.*?)([0-9]+)[A-Za-z]?$/.exec(n); if (!m) return;
      var k = Number(m[2]); if (!best || k > best.k) best = { pre: m[1], k: k, w: m[2].length };
    });
    var cand = best ? best.pre + String(best.k + 1).padStart(best.w, '0') : 'Talhão ' + (nomes.length + 1), i = best ? best.k + 1 : nomes.length + 1;
    var tem = function (x) { return nomes.some(function (n) { return n.toLowerCase() === x.toLowerCase(); }); };
    while (tem(cand)) { i++; cand = best ? best.pre + String(i).padStart(best.w, '0') : 'Talhão ' + i; }
    return cand;
  }
  function abrirNovo() {
    var f = fazDe(M.faz); if (!f) return;
    var ov = document.createElement('div'); ov.className = 'mp-ov';
    ov.innerHTML = '<div class="mp-ov-mapa"></div><div class="mp-ov-barra"></div><div class="mp-ov-base"></div>';
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    var el = ov.querySelector('.mp-ov-mapa');
    var mapa = L.map(el, { zoomControl: true, attributionControl: false, tap: true });
    L.tileLayer(SAT, { maxZoom: 19 }).addTo(mapa);
    var g = camadaTalhoes(mapa, f, { fraco: true });
    if (M.lmap) mapa.setView(M.lmap.getCenter(), Math.max(M.lmap.getZoom(), 14)); else { try { mapa.fitBounds(g.getBounds()); } catch (e) { mapa.setView([-15.6, -56.1], 5); } }
    nomesConformeZoom(mapa, el);
    NV = { ov: ov, mapa: mapa, pts: [], marc: [], f: f,
      linha: L.polyline([], { color: '#FFD60A', weight: 3, dashArray: '6 6' }).addTo(mapa),
      area: L.polygon([], { stroke: false, fillColor: '#FFD60A', fillOpacity: 0.22, interactive: false }).addTo(mapa) };
    mapa.on('click', function (e) { if (NV && !NV.salvando && !NV.nomeando) { addPonto([e.latlng.lng, e.latlng.lat]); } });
    pintarNovo();
  }
  function redesenhar() {
    if (!NV) return;
    var ll = NV.pts.map(function (p) { return [p[1], p[0]]; });
    NV.linha.setLatLngs(ll.length > 2 ? ll.concat([ll[0]]) : ll);
    NV.area.setLatLngs(ll.length > 2 ? ll : []);
  }
  function addPonto(p) {
    NV.pts.push(p);
    var mk = L.marker([p[1], p[0]], { draggable: true, icon: L.divIcon({ className: 'mp-pt', iconSize: [20, 20] }) }).addTo(NV.mapa);
    mk.on('drag', function () { var i = NV.marc.indexOf(mk), q = mk.getLatLng(); if (i >= 0) { NV.pts[i] = [q.lng, q.lat]; redesenhar(); pintarBarra(); } });
    NV.marc.push(mk);
    redesenhar(); pintarNovo();
  }
  function pintarBarra() {
    if (!NV) return;
    var b = NV.ov.querySelector('.mp-ov-barra'), ha = areaPts(NV.pts);
    var esq = '✏️ Desenhando · ' + NV.pts.length + (NV.pts.length === 1 ? ' ponto' : ' pontos');
    b.innerHTML = '<div>' + esq + '</div><div class="ha"><small>Área</small><br><b>' + fmt(ha) + ' ha</b></div>';
  }
  function pintarNovo() {
    if (!NV) return;
    pintarBarra();
    var base = NV.ov.querySelector('.mp-ov-base'), n = NV.pts.length;
    if (NV.nomeando) {
      base.innerHTML = '<h3>Salvar talhão novo</h3><p>Área do contorno: <b style="color:#14301F">' + fmt(areaPts(NV.pts)) + ' ha</b></p>' +
        '<label style="font-size:13px;color:#6B7B72">Nome do talhão</label><input id="mpNovoNome" maxlength="80" value="' + esc(NV.nome) + '">' +
        (NV.erro ? '<small style="color:#C0392B;text-align:left">⚠ ' + esc(NV.erro) + '</small>' : '') +
        '<div class="mp-l2"><button class="btn secundario" data-n="ajustar"' + (NV.salvando ? ' disabled' : '') + '>Voltar e ajustar</button><button class="btn" data-n="salvar"' + (NV.salvando ? ' disabled' : '') + '>' + (NV.salvando ? 'Salvando…' : 'Salvar') + '</button></div>' +
        '<small style="margin:8px 0 0">Entra no mapa da fazenda: plantio, recomendações, relatórios e app de campo.</small>';
      var inp = base.querySelector('#mpNovoNome');
      inp.oninput = function () { NV.nome = inp.value; };
      inp.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); salvarNovo(); } };
      if (!NV.salvando) { inp.focus(); try { inp.select(); } catch (e) {} }
    } else {
      base.innerHTML = '<small>Toque no mapa para marcar cada canto. Arraste um ponto para ajustar.</small>' +
        '<div class="mp-l2"><button class="btn secundario" data-n="desfazer"' + (n ? '' : ' disabled') + '>↶ Desfazer</button><button class="btn verm" data-n="cancelar">Cancelar</button></div>' +
        '<button class="btn ok" data-n="concluir"' + (n >= 3 ? '' : ' disabled') + '>✔ Concluir contorno</button>';
    }
    base.onclick = function (ev) { var b = ev.target.closest('[data-n]'); if (b && !b.disabled) acaoNovo(b.dataset.n); };
  }
  function acaoNovo(a) {
    if (!NV) return;
    if (a === 'desfazer') { NV.pts.pop(); var mk = NV.marc.pop(); if (mk) NV.mapa.removeLayer(mk); redesenhar(); pintarNovo(); return; }
    if (a === 'cancelar') { if (NV.pts.length >= 2 && !confirm('Descartar este contorno?')) return; fecharNovo(); return; }
    if (a === 'concluir') { if (NV.pts.length < 3) return; NV.nomeando = true; NV.nome = NV.nome || sugestaoNome(NV.f); NV.erro = ''; pintarNovo(); return; }
    if (a === 'ajustar') { NV.nomeando = false; NV.erro = ''; pintarNovo(); return; }
    if (a === 'salvar') { salvarNovo(); return; }
  }
  async function salvarNovo() {
    if (!NV || NV.salvando) return;
    var nome = String(NV.nome || '').trim().replace(/ +/g, ' ');
    if (!nome) { NV.erro = 'Informe o nome do talhão'; pintarNovo(); return; }
    if (talhoesDe(NV.f).some(function (t) { return t.nome.toLowerCase() === nome.toLowerCase(); })) { NV.erro = 'Já existe um talhão "' + nome + '" nesta fazenda: escolha outro nome'; pintarNovo(); return; }
    NV.salvando = true; NV.erro = ''; pintarNovo();
    var r;
    try { r = await api('/api/agro/talhao/novo', { fazenda_id: M.faz, nome: nome, pontos: NV.pts, modo: 'mapa' }); }
    catch (e) { if (NV) { NV.salvando = false; NV.erro = e.message || 'Não foi possível salvar'; pintarNovo(); } return; }
    var f = fazDe(M.faz);
    if (f && r && r.talhao) { if (!f.talhoes || !f.talhoes.features) f.talhoes = { type: 'FeatureCollection', features: [] }; f.talhoes.features.push(r.talhao); }
    var b = NV.ov && NV.mapa ? NV.area.getBounds() : null;
    fecharNovo();
    M.sel = nome; M.ed = false;
    if (b && b.isValid && b.isValid()) VISTAS[M.faz] = { c: [b.getCenter().lat, b.getCenter().lng], z: 15 };
    if (M.lmap) { try { M.lmap.remove(); } catch (e) {} M.lmap = null; }
    gravar(); pintarMapas();
    toast('✔ Talhão ' + nome + ' salvo (' + fmt(r && r.talhao ? r.talhao.properties.area_ha : 0) + ' ha)');
    baixar().then(function (ok) { if (ok && !M.ind && !NV) pintarMapas(); });
  }
  function fecharNovo() {
    if (!NV) return;
    try { NV.mapa.remove(); } catch (e) {}
    NV.ov.remove(); document.documentElement.style.overflow = '';
    NV = null;
  }
  function cliqueMapas(a, v) {
    // tocar no talhão só seleciona (mostra o nome); editar só pelo botão ✏️, para não trocar sem querer
    if (a === 'mtal' || a === 'mlapis') {
      if (M.ind) return;
      if (a === 'mtal' && M.sel === v && !M.ed) { M.sel = ''; pintarMapas(); return; }
      if (a === 'mtal' && M.sel === v && M.ed) return;
      M.sel = v; M.ed = a === 'mlapis'; M.v = v; M.erro = ''; pintarMapas();
      var cd = tM.querySelector('#mpCard'); if (cd) { var r = cd.getBoundingClientRect(); if (r.top < 70 || r.bottom > window.innerHeight) cd.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      if (M.ed) { var inp = tM.querySelector('#mpNome'); if (inp) { inp.focus({ preventScroll: true }); try { inp.select(); } catch (e) {} } }
      return;
    }
    if (a === 'meditar') {
      if (!M.sel || M.ind) return;
      M.ed = true; M.v = M.sel; M.erro = ''; pintarMapas();
      var inp2 = tM.querySelector('#mpNome'); if (inp2) { inp2.focus({ preventScroll: true }); try { inp2.select(); } catch (e) {} }
      return;
    }
    if (a === 'mcancel') { M.sel = ''; M.ed = false; M.erro = ''; pintarMapas(); return; }
    if (a === 'mnovo') { abrirNovo(); return; }
    if (a === 'msalvar') { mapaRenomear(); return; }
  }
  function mudancaMapas(sel) {
    if (sel.dataset.c === 'prod') { trocaProd(M, sel.value); M.sel = ''; M.ed = false; pintarMapas(); }
    else if (sel.dataset.c === 'faz') { M.faz = sel.value; M.sel = ''; M.ed = false; ST.ult.faz = M.faz; gravar(); pintarMapas(); }
  }
  async function mapaRenomear() {
    if (!M.sel || M.ind) return;
    var de = M.sel, para = String(M.v || '').trim().replace(/ +/g, ' ');
    if (!para) { M.erro = 'Informe o nome novo do talhão'; pintarMapas(); return; }
    if (para === de) { M.ed = false; pintarMapas(); return; }
    if (talhoesDe(fazDe(M.faz)).some(function (t) { return t.nome.toLowerCase() === para.toLowerCase(); })) { M.erro = 'Já existe um talhão "' + para + '" nesta fazenda: escolha outro nome'; pintarMapas(); return; }
    M.ind = true; M.erro = ''; pintarMapas();
    try {
      await api('/api/agro/talhao/renomear', { fazenda_id: M.faz, de: de, para: para });
    } catch (e) { M.ind = false; M.erro = e.message || 'Não foi possível trocar o nome'; pintarMapas(); return; }
    var f = fazDe(M.faz);
    if (f && f.talhoes && f.talhoes.features) f.talhoes.features.forEach(function (ft) { var pp = ft.properties || {}; if (String(pp.nome || '') === de) pp.nome = para; });
    ST.plantio.forEach(function (r) { if (r.fazenda_id === M.faz && r.talhao === de) r.talhao = para; });
    M.ind = false; M.sel = ''; M.ed = false; gravar(); pintarMapas();
    toast('✔ Talhão renomeado: ' + de + ' → ' + para);
    baixar().then(function (ok) { if (ok && !M.ind) pintarMapas(); });
  }

  function abrirPlantio() {
    if (!ST.mod.plantio) return;
    P.faz = fazPadrao(); P.prod = produtorDe(fazDe(P.faz)); P.safra = safraPadrao(); P.ed = null; P.outros = []; P.sel = [];
    pintarPlantio();
    baixar().then(function (ok) { if (ok && !P.ed) pintarPlantio(); });
    baixarCat().then(function () { if (P.ed) pintarPlantio(); });   // catálogo empresa → material para escolher a variedade
  }

  function cliquePlantio(a, v, alvo) {
    if (a === 'voltar') { if (P.ed) { P.ed = null; P.outros = []; P.ren = null; pintarPlantio(); } return; }
    if (a === 'renome') { P.ren = { v: P.nome, erro: '' }; pintarPlantio(); return; }
    if (a === 'rencancel') { P.ren = null; pintarPlantio(); return; }
    if (a === 'rensalvar') { renomearTal(); return; }
    if (a === 'ptog') { var kp = P.sel.indexOf(v); if (kp >= 0) P.sel.splice(kp, 1); else P.sel.push(v); pintarPlantio(); return; }
    if (a === 'ptodos') { P.sel = talhoesDe(fazDe(P.faz)).map(function (t) { return t.nome; }); pintarPlantio(); return; }
    if (a === 'plimpar') { P.sel = []; pintarPlantio(); return; }
    if (a === 'plancar') { if (!P.sel.length) return; var p0 = P.sel[0], resto = P.sel.slice(1); cliquePlantio('edtal', p0); P.outros = resto; pintarPlantio(); topoRolagem(tP); return; }
    if (a === 'edtal') {
      var r = linhaPlantio(P.faz, P.safra, v);
      P.nome = v; P.outros = []; P.ren = null;
      var pts0 = r ? partesPl(r) : [];
      P.ed = r ? { cultura: r.cultura || '', variedade: r.variedade || '', data_plantio: r.data_plantio || '', data_emerg: r.data_emerg || '', espac_cm: r.espac_cm || 0, sem_m: r.sem_m || 0, sem_ha: r.sem_ha || 0,
          haMain: pts0.length ? Number(pts0[0].ha) : 0, extras: pts0.slice(1).map(function (x) { return { variedade: x.variedade || '', ha: Number(x.ha) || 0, data_plantio: x.data_plantio || '', sem_m: Number(x.sem_m) || 0, sem_ha: Number(x.sem_ha) || 0 }; }) }
        : { cultura: '', variedade: '', data_plantio: '', data_emerg: '', espac_cm: 0, sem_m: 0, sem_ha: 0 };
      pintarPlantio(); topoRolagem(); return;
    }
    if (a === 'pextra') {
      var e0 = P.ed; e0.extras = e0.extras || [];
      if (!e0.extras.length && !e0.haMain) e0.haMain = 0;
      e0.extras.push({ variedade: '', ha: 0, data_plantio: e0.data_plantio || '' });
      pintarPlantio(); return;
    }
    if (a === 'pextradel') { P.ed.extras.splice(Number(v), 1); if (!P.ed.extras.length) P.ed.haMain = 0; pintarPlantio(); return; }
    if (a === 'emerg') {
      if (!P.ed.data_plantio) { toast('Informe primeiro a data de plantio'); return; }
      P.ed.data_emerg = addDias(P.ed.data_plantio, Number(v)); pintarPlantio(); return;
    }
    if (a === 'outro') { var i = P.outros.indexOf(v); if (i >= 0) P.outros.splice(i, 1); else P.outros.push(v); pintarPlantio(); return; }
    if (a === 'salvarplantio') { gravarPlantio(false); return; }
    if (a === 'limparplantio') { if (confirm('Limpar o plantio de ' + P.nome + '?')) gravarPlantio(true); }
  }
  function mudancaPlantio(sel) {
    if (sel.dataset.xemp != null && P.ed && P.ed.extras) {   // outra variedade: troca a empresa
      var xe = P.ed.extras[Number(sel.dataset.xemp)]; if (!xe) return;
      xe.empresa = sel.value; var cx = acharCult(xe.variedade);
      if (xe.empresa !== '*' && !(cx && cx.empresa === xe.empresa)) xe.variedade = '';
      pintarPlantio(); return;
    }
    if (sel.dataset.x === 'variedade' && sel.tagName === 'SELECT' && P.ed && P.ed.extras) {
      var xv = P.ed.extras[Number(sel.dataset.i)]; if (xv) xv.variedade = sel.value; return;
    }
    if (sel.dataset.c === 'prod') { trocaProd(P, sel.value); pintarPlantio(); }
    else if (sel.dataset.c === 'faz') { P.sel = []; P.faz = sel.value; ST.ult.faz = P.faz; gravar(); pintarPlantio(); }
    else if (sel.dataset.c === 'safra') { P.safra = sel.value; ST.ult.safra = P.safra; gravar(); pintarPlantio(); }
    else if (sel.dataset.k) entradaPlantio(sel);
  }

  /* =================== RECOMENDAÇÕES =================== */
  var tR = null, R = { view: 'lista', faz: '', filtro: 'todas', id: null, W: null, cy: 0, cm: 0, sel: '' };
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  function recDe(id) { return ST.recs.filter(function (r) { return r.id === id; })[0]; }
  function dd(r) { r.dados = r.dados || {}; return r.dados; }
  function talDe(r) { return dd(r).tal || []; }
  function feitoDe(r) { return dd(r).feito || {}; }
  function proxDe(r) { return dd(r).prox || {}; }
  function prodsDe(r) { return dd(r).prods || []; }
  function venc(r, t) { var f = feitoDe(r)[t]; return f && Number(dd(r).rep) > 0 ? addDias(f, Number(dd(r).rep)) : null; }
  function stRec(r) {
    var n = talDe(r).filter(function (t) { return feitoDe(r)[t]; }).length;
    return n === 0 ? 'Pendente' : n >= talDe(r).length ? 'Aplicada' : 'Em andamento';
  }
  function selo(s) { return '<span class="badge ' + (s === 'Aplicada' ? 'pub' : s === 'Pendente' ? '' : 'fila') + '">' + s + '</span>'; }
  function situ(data, aviso) {
    var n = difDias(data, hoje());
    if (n < 0) return { k: 'venc', t: 'Vencida há ' + (-n) + ' dia' + (n < -1 ? 's' : '') };
    if (n === 0) return { k: 'hoje', t: 'Vence hoje' };
    if (n <= aviso) return { k: 'perto', t: 'Vence em ' + n + ' dia' + (n > 1 ? 's' : '') };
    return { k: 'ok', t: 'Em ' + n + ' dias' };
  }
  // aplicações da sequência que já foram programadas (e ainda não aplicadas): ficam em "Próximas aplicações" como programadas
  function programadasDe(fid) {
    var out = [], vistos = {};
    ST.recs.forEach(function (r) {
      if (r.fazenda_id !== fid) return;
      var d = dd(r), px = proxDe(r), g = {};
      talDe(r).forEach(function (t) {
        var v = px[t]; if (!v) return;
        var p = typeof v === 'string' ? recDe(v) : null;
        if (!p) {   // programadas antes desta versão: acha a próxima da sequência que tem esse talhão
          p = ST.recs.filter(function (x) { return x.fazenda_id === fid && x.id !== r.id && (Number(dd(x).num) || 1) === (Number(d.num) || 1) + 1 && talDe(x).indexOf(t) >= 0; })[0] || null;
        }
        if (!p || stRec(p) === 'Aplicada') return;
        (g[p.id] = g[p.id] || { p: p, tal: [] }).tal.push(t);
      });
      Object.keys(g).forEach(function (k) { if (vistos[k]) return; vistos[k] = 1; out.push({ d: g[k].p.data_prevista || '', p: g[k].p, tal: talDe(g[k].p) }); });
    });
    return out;
  }
  function alertasDe(fid) {
    var out = [];
    ST.recs.forEach(function (r) {
      if (r.fazenda_id !== fid) return;
      var d = dd(r); if (!(Number(d.rep) > 0) || !((Number(d.num) || 1) < (Number(d.total) || 1))) return;
      var g = {};
      talDe(r).forEach(function (t) { if (feitoDe(r)[t] && !proxDe(r)[t]) { var v = venc(r, t); (g[v] = g[v] || []).push(t); } });
      Object.keys(g).forEach(function (v) { out.push({ d: v, r: r, tal: g[v], sit: situ(v, Number(d.aviso) || 0) }); });
    });
    return out.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  }

  /* ----- lista ----- */
  function pintarRecs() {
    var v = R.view;
    if (v === 'det') return pintarOrdem();
    if (v === 'wiz') return pintarWiz();
    if (v === 'copiar') return pintarCopiar();
    if (v === 'prods') return pintarCatalogo();
    // "Todas as fazendas" vale na lista e no calendário; o estoque usa a primeira fazenda do produtor
    if (R.faz === '*' && v === 'estoque') { R.faz = (fazDoProd(R.prod)[0] || {}).id || ''; R.eraTodas = true; }
    else if (R.eraTodas && v !== 'estoque') { R.faz = '*'; R.eraTodas = false; }
    if (v === 'cal') return pintarCalendario();
    if (v === 'estoque') return pintarEstoque();
    var todas = R.faz === '*', ids = todas ? fazDoProd(R.prod).map(function (x) { return x.id; }) : [R.faz];
    var f = todas ? null : fazDe(R.faz);
    var nomeF = function (id) { var x = fazDe(id); return todas && x ? '<i class="ag-faz">' + esc(x.nome) + '</i> · ' : ''; };
    var lista = ST.recs.filter(function (r) { return ids.indexOf(r.fazenda_id) >= 0; }).filter(filtroOk).sort(function (a, b) { return (b.data_prevista || '') < (a.data_prevista || '') ? -1 : 1; });
    var pr = [].concat.apply([], ids.map(function (fid) { return programadasDe(fid).map(function (e) { e.fid = fid; return e; }); })).map(function (e) {
      var d = dd(e.p), tt = Number(d.rep) > 0 || Number(d.num) > 1 ? ordTxt(e.p.operacao, Number(d.num) || 1) : e.p.operacao;
      return { d: e.d, h: '<div class="ag-alerta" style="border-left-color:#3B78C3"><div class="ag-ai">📅</div><div class="ag-ac"><b>' + esc(tt) + '</b> <span class="badge" style="background:#E3EEFA;color:#1F4E86">✓ Programada</span>' +
        '<span>' + nomeF(e.fid) + curta(e.d) + ' · ' + esc(e.tal.join(', ')) + ' · ' + fmt(haDe(fazDe(e.fid), e.tal, d.parte)) + ' ha</span></div>' +
        '<button class="ag-peq" data-a="abrirrec" data-v="' + esc(e.p.id) + '">Ver</button></div>' };
    });
    var alL = [].concat.apply([], ids.map(function (fid) { return alertasDe(fid).map(function (e) { e.fid = fid; return e; }); }));
    var al = alL.map(function (e) {
      var d = dd(e.r), ic = e.sit.k === 'ok' ? '🟢' : e.sit.k === 'perto' ? '🟡' : '🔴';
      return '<div class="ag-alerta ' + e.sit.k + '"><div class="ag-ai">' + ic + '</div><div class="ag-ac"><b>' + esc(ordTxt(e.r.operacao, (Number(d.num) || 1) + 1)) + '</b> <span class="badge">' + esc(e.sit.t) + '</span>' +
        '<span>' + nomeF(e.fid) + curta(e.d) + ' · ' + esc(e.tal.join(', ')) + ' · ' + fmt(haDe(fazDe(e.fid), e.tal, dd(e.r).parte)) + ' ha</span></div>' +
        '<button class="ag-peq" data-a="prog" data-v="' + esc(e.r.id) + '|' + e.d + '">Programar</button></div>';
    });
    al = al.map(function (h, i) { return { d: alL[i].d, h: h }; }).concat(pr)
      .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }).map(function (x) { return x.h; }).join('');
    var cards = lista.map(function (r) {
      var d = dd(r), fr = fazDe(r.fazenda_id), ha = haDe(fr, talDe(r), d.parte), pf = haDe(fr, talDe(r).filter(function (t) { return feitoDe(r)[t]; }), d.parte), pc = ha ? Math.round(pf / ha * 100) : 0;
      return '<div class="lista-item ag-rec" data-a="abrirrec" data-v="' + esc(r.id) + '"><div class="ic">📋</div><div class="txt"><b>' + esc(Number(d.rep) > 0 ? ordTxt(r.operacao, Number(d.num) || 1) : r.operacao) + '</b>' +
        '<span>' + nomeF(r.fazenda_id) + faixaDatas(r) + ' · ' + talDe(r).length + ' talhão(ões) · ' + fmt(ha) + ' ha</span>' +
        '<span>' + esc(prodsDe(r).map(function (p) { return p[0]; }).join(' + ') || 'sem produtos') + '</span>' +
        '<div class="ag-barra"><i style="width:' + pc + '%"></i></div></div>' + selo(stRec(r)) + '</div>';
    }).join('');
    var filtros = chipsFiltro();
    pintar(tR, 'Recomendações', todas ? 'Todas as fazendas (' + ids.length + ')' : f ? f.nome : '—', '<button class="btn-mini" data-a="catalogo">🧪 Produtos</button>',
      abasRec('lista') + campoProd(R) + '<div class="campo"><label>Fazenda</label><select data-c="faz"><option value="*"' + (todas ? ' selected' : '') + '>Todas as fazendas</option>' + opcoesFaz(R.faz, R.prod) + '</select></div>' +
      '<button class="btn" data-a="nova">+ Nova recomendação</button>' +
      (al ? '<h2>Próximas aplicações</h2>' + al : '') +
      '<div class="ag-chips" style="margin-top:14px">' + filtros + '</div>' +
      (cards || '<div class="aviso" style="margin-top:10px">Nenhuma recomendação aqui ainda.</div>'));
    if (!fazendas().length) $('.conteudo', tR).innerHTML = '<div class="aviso">Nenhuma fazenda com talhões. Importe o KML em Produtores e fazendas.</div>';
  }

  function abrirRecs() {
    if (!ST.mod.recomendacoes) return;
    R.faz = fazPadrao(); R.prod = produtorDe(fazDe(R.faz)); R.view = 'lista'; R.filtro = 'todas'; R.W = null;
    pintarRecs();
    baixar().then(function (ok) { if (ok && R.view === 'lista') pintarRecs(); });
  }


  /* ----- calendário ----- */
  function abasRec(at) {
    return '<div class="ag-abas"><button class="' + (at === 'lista' ? 'on' : '') + '" data-a="aba" data-v="lista">📋 Lista</button><button class="' + (at === 'cal' ? 'on' : '') + '" data-a="aba" data-v="cal">📅 Calendário</button>' +
      '<button class="' + (at === 'estoque' ? 'on' : '') + '" data-a="aba" data-v="estoque">📦 Estoque</button></div>';
  }
  /* ----- estoque de produtos da fazenda -----
     Entradas (compras) são lançadas aqui. A baixa sai sozinha das recomendações: o que foi marcado como
     aplicado sai do estoque; o que está recomendado e ainda não aplicado aparece como "a aplicar". */
  function baseUnidade(u) {
    var x = String(u || '').split('/')[0].trim();
    return x === 'mL' ? ['L', 0.001] : x === 'g' ? ['kg', 0.001] : x === 't' ? ['kg', 1000] : x === 'kg' ? ['kg', 1] : ['L', 1];
  }
  function chaveProd(n) { return String(n || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function brl(v) { return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  // estoque compartilhado (compra geral do produtor): as fazendas do grupo usam um estoque só
  function grupoIds(fid) { return (ST.grupos && ST.grupos[fid]) || [fid]; }
  function saldoFaz(fid) {
    var ids = grupoIds(fid), tls = {}, m = {};
    var tlDe = function (id) { return tls[id] || (tls[id] = talhoesDe(fazDe(id))); };
    var item = function (nome, un) { var k = chaveProd(nome) + '|' + un; return m[k] || (m[k] = { nome: nome, un: un, ent: 0, val: 0, qv: 0, apl: 0, prev: 0 }); };
    (ST.estoque || []).forEach(function (e) {
      if (ids.indexOf(e.fazenda_id) < 0) return;
      var x = item(e.produto, e.unidade || 'L'); x.ent += Number(e.qtd) || 0;
      if (Number(e.qtd) > 0 && Number(e.valor) > 0) { x.val += Number(e.valor); x.qv += Number(e.qtd); }
    });
    ST.recs.forEach(function (r) {
      if (ids.indexOf(r.fazenda_id) < 0) return;
      var d = dd(r), tl = tlDe(r.fazenda_id);
      talDe(r).forEach(function (t) {
        var tt = tl.filter(function (x) { return x.nome === t; })[0]; if (!tt) return;
        var ha = haUsada(tt.ha, d.parte && d.parte[t]), hf = haFeitaDe(d, t, ha);
        prodsDe(r).forEach(function (p) {
          if (!p[0]) return;
          var b = baseUnidade(p[2]), x = item(p[0], b[0]), dose = (Number(p[1]) || 0) * b[1];
          x.apl += dose * hf; x.prev += dose * (ha - hf);
        });
      });
    });
    return Object.keys(m).map(function (k) { var x = m[k]; x.custo = x.qv ? x.val / x.qv : 0; x.saldo = x.ent - x.apl; x.sobra = x.saldo - x.prev; return x; })
      .sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
  }
  function qtdTxt(q, un) { return fmt(q, Math.abs(q) < 100 ? 1 : 0) + ' ' + un; }
  // dados do estoque para o PDF/planilha (mesma conta da tela)
  function dadosEstoque(fid) {
    var f = fazDe(fid), l = saldoFaz(fid), valor = 0, gasto = 0, gIds = grupoIds(fid);
    l.forEach(function (x) { valor += Math.max(0, x.saldo) * x.custo; gasto += x.apl * x.custo; });
    var ents = (ST.estoque || []).filter(function (e) { return gIds.indexOf(e.fazenda_id) >= 0; }).slice().sort(function (a, b) { return (b.data || '') < (a.data || '') ? -1 : 1; });
    return { fazenda: f ? f.nome : '', compartilhado: gIds.map(function (id) { var x = fazDe(id); return x ? x.nome : ''; }).filter(Boolean), itens: l, valor: valor, gasto: gasto, entradas: ents };
  }
  function pintarEstoque() {
    var f = fazDe(R.faz), l = saldoFaz(R.faz), valor = 0, gasto = 0;
    var cards = l.map(function (x) {
      valor += Math.max(0, x.saldo) * x.custo; gasto += x.apl * x.custo;
      var falta = x.sobra < -0.0001;
      return '<div class="ag-est' + (falta ? ' falta' : '') + '" data-a="prodest" data-v="' + esc(x.nome) + '|' + x.un + '">' +
        '<div class="ag-est-top"><b>' + esc(x.nome) + '</b><em' + (x.saldo < 0 ? ' class="neg"' : '') + '>' + qtdTxt(x.saldo, x.un) + '</em></div>' +
        '<div class="ag-est-l"><span>Entradas ' + qtdTxt(x.ent, x.un) + '</span><span>Aplicado ' + qtdTxt(x.apl, x.un) + '</span><span>A aplicar ' + qtdTxt(x.prev, x.un) + '</span></div>' +
        '<div class="ag-est-l"><span class="' + (falta ? 'neg' : '') + '">' + (falta ? '⚠️ Faltam ' + qtdTxt(-x.sobra, x.un) + ' para as recomendações' : 'Sobra depois das recomendações: ' + qtdTxt(x.sobra, x.un)) + '</span>' +
        '<span>' + (x.custo ? brl(x.custo) + '/' + x.un : 'sem preço') + '</span></div></div>';
    }).join('');
    var gIds = grupoIds(R.faz), comp = gIds.length > 1 ? gIds.map(function (id) { var x = fazDe(id); return x ? x.nome : ''; }).filter(Boolean) : [];
    var hist = (ST.estoque || []).filter(function (e) { return gIds.indexOf(e.fazenda_id) >= 0; }).slice().sort(function (a, b) { return (b.data || '') < (a.data || '') ? -1 : 1; }).map(function (e) {
      return '<div class="lista-item" data-a="editent" data-v="' + esc(e.id) + '"><div class="txt"><b>' + esc(e.produto) + '</b><span>' + dataBR(e.data) + (e.obs ? ' · ' + esc(e.obs) : '') + '</span></div>' +
        '<span class="badge">' + (Number(e.qtd) < 0 ? '' : '+') + qtdTxt(Number(e.qtd) || 0, e.unidade || 'L') + (Number(e.valor) ? ' · ' + (e.moeda === 'USD' ? '<span class="ag-usd">US$ ' + fmt(Number(e.valor_moeda) || 0, 2) + '</span> · ' : '') + brl(e.valor) : '') + '</span></div>';
    }).join('');
    pintar(tR, 'Estoque', f ? f.nome : '—', '',
      abasRec('estoque') + campoProd(R) + '<div class="campo"><label>Fazenda</label><select data-c="faz">' + opcoesFaz(R.faz, R.prod) + '</select></div>' +
      (comp.length ? '<div class="ag-dica">Estoque compartilhado: ' + esc(comp.join(', ')) + '. A compra é geral e as recomendações de todas dão baixa nele.</div>' : '') +
      '<button class="btn" data-a="entrada">+ Entrada de produto</button>' +
      (l.length ? '<div class="ag-resumo-ha ag-res-exp"><button class="ag-exp" data-a="expest" title="Exportar em PDF ou planilha" aria-label="Exportar estoque">⤓<small>Exportar</small></button>Valor em estoque: <b>' + brl(valor) + '</b><br>Gasto em produtos aplicados: <b>' + brl(gasto) + '</b></div>' + cards
        : '<div class="aviso" style="margin-top:10px">Nenhum produto ainda. Lance as entradas (compras) desta fazenda; as recomendações aplicadas dão baixa sozinhas.</div>') +
      (hist ? '<h2>Entradas lançadas</h2>' + hist : '') +
      '<div class="ag-nota">A baixa é automática: ao marcar uma recomendação como aplicada, dose × área sai do estoque. Desmarcar devolve. O preço médio das entradas vira o custo usado no comparativo do painel.</div>');
  }
  // toque no produto do estoque: trocar o nome (em todas as entradas dele), excluir o produto (todas as
  // entradas), abrir uma entrada para corrigir ou lançar outra. Vale para o estoque da fazenda (ou do grupo).
  function modalProdEstoque(v) {
    var i0 = String(v || '').lastIndexOf('|'), nome0 = v.slice(0, i0), un = v.slice(i0 + 1) || 'L', gIds = grupoIds(R.faz);
    var ents = (ST.estoque || []).filter(function (e) { return gIds.indexOf(e.fazenda_id) >= 0 && chaveProd(e.produto) === chaveProd(nome0) && (e.unidade || 'L') === un; })
      .sort(function (a, b) { return (b.data || '') < (a.data || '') ? -1 : 1; });
    var sd = saldoFaz(R.faz).filter(function (x) { return chaveProd(x.nome) === chaveProd(nome0) && x.un === un; })[0] || { apl: 0, prev: 0, ent: 0 };
    var emRec = sd.apl > 0.0001 || sd.prev > 0.0001;
    var nomes = {}; ST.produtos.forEach(function (x) { nomes[x.nome] = 1; }); saldoFaz(R.faz).forEach(function (x) { nomes[x.nome] = 1; });
    var ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>' + esc(nome0) + '</h3>' +
      (ents.length
        ? '<div class="campo"><label>Nome do produto</label><input id="peNome" list="peLista" value="' + esc(nome0) + '" autocomplete="off">' +
          '<datalist id="peLista">' + Object.keys(nomes).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist></div>' +
          '<div class="ag-dica">O nome muda em ' + (ents.length === 1 ? 'a entrada' : 'todas as ' + ents.length + ' entradas') + ' deste produto. Para a baixa automática, use o mesmo nome da recomendação.</div>' +
          '<button class="btn" data-m="nome">Salvar o nome</button>' +
          '<div style="font-weight:700;font-size:14px;margin:16px 0 4px">Entradas deste produto</div>' + ents.map(function (e) {
            return '<div class="lista-item" data-m="ent" data-id="' + esc(e.id) + '"><div class="txt"><b>' + dataBR(e.data) + '</b><span>' + (e.obs ? esc(e.obs) : 'toque para corrigir') + '</span></div>' +
              '<span class="badge">' + (Number(e.qtd) < 0 ? '' : '+') + qtdTxt(Number(e.qtd) || 0, e.unidade || 'L') + (Number(e.valor) ? ' · ' + brl(e.valor) : '') + '</span></div>'; }).join('')
        : '<div class="ag-dica">Este produto não tem entrada lançada: ele aparece porque está em recomendações. Para ele sair da lista, corrija o nome na recomendação.</div>') +
      '<button class="btn secundario" data-m="nova">+ Nova entrada deste produto</button>' +
      (ents.length ? '<button class="btn perigo" data-m="del">Excluir produto do estoque</button>' : '') +
      '<button class="btn secundario" data-m="no">Fechar</button></div>';
    document.body.appendChild(ov);
    ov.onclick = function (ev) {
      var alvo = ev.target.closest ? ev.target.closest('[data-m]') : null, m = alvo && alvo.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m === 'nova') { ov.remove(); modalEntrada(null, v); return; }
      if (m === 'ent') { var e1 = ents.filter(function (x) { return x.id === alvo.dataset.id; })[0]; ov.remove(); if (e1) modalEntrada(e1, null); return; }
      if (m === 'nome') {
        var novo = $('#peNome', ov).value.trim().replace(/\s+/g, ' ');
        if (!novo) { toast('Informe o nome do produto'); return; }
        if (novo === nome0) { ov.remove(); return; }
        var jaTem = chaveProd(novo) !== chaveProd(nome0) && (ST.estoque || []).some(function (e) { return gIds.indexOf(e.fazenda_id) >= 0 && chaveProd(e.produto) === chaveProd(novo) && (e.unidade || 'L') === un; });
        if (jaTem && !confirm('Já existe "' + novo + '" no estoque. Juntar as entradas de "' + nome0 + '" com ele?')) return;
        ents.forEach(function (e) { e.produto = novo; enfileirar('/api/agro/estoque', { id: e.id, fazenda_id: e.fazenda_id, produto: novo, unidade: e.unidade || 'L', qtd: Number(e.qtd) || 0, valor: Number(e.valor) || 0, data: e.data || hoje(), obs: e.obs || '', moeda: e.moeda === 'USD' ? 'USD' : 'BRL', valor_moeda: e.moeda === 'USD' ? Number(e.valor_moeda) || 0 : Number(e.valor) || 0, cambio: Number(e.cambio) || 0 }); });
        gravar(); ov.remove(); pintarRecs();
        toast(emRec ? 'Nome trocado nas entradas. As recomendações continuam com "' + nome0 + '"' : 'Nome do produto atualizado');
        return;
      }
      if (m === 'del') {
        var tot = ents.reduce(function (s, e) { return s + (Number(e.qtd) || 0); }, 0);
        if (!confirm('Excluir "' + nome0 + '" do estoque?\n\n' + (ents.length === 1 ? 'A entrada lançada' : 'As ' + ents.length + ' entradas lançadas') + ' (' + qtdTxt(tot, un) + ') ' + (ents.length === 1 ? 'será apagada' : 'serão apagadas') + '.' +
          (emRec ? '\n\nEle está em recomendações: continua na lista, sem estoque.' : ''))) return;
        var ids = {}; ents.forEach(function (e) { ids[e.id] = 1; });
        ST.estoque = ST.estoque.filter(function (x) { return !ids[x.id]; });
        ents.forEach(function (e) { enfileirar('/api/agro/estoque/apagar', { id: e.id }); });
        gravar(); ov.remove(); pintarRecs(); toast('Produto excluído do estoque');
      }
    };
  }
  var DOLAR_HOJE = 0;   // dólar do dia (preenche a entrada em dólar)
  function modalEntrada(e, pre) {
    var novo = !e, p0 = pre ? pre.split('|') : [];
    var cat = p0[0] ? prodCat(p0[0]) : null;
    e = e || { id: novoId('es'), fazenda_id: R.faz, produto: p0[0] || '', unidade: p0[1] || (cat ? baseUnidade(cat.unidade)[0] : 'L'), qtd: 0, valor: 0, data: hoje(), obs: '' };
    var nomes = {}; ST.produtos.forEach(function (x) { nomes[x.nome] = 1; }); saldoFaz(R.faz).forEach(function (x) { nomes[x.nome] = 1; });
    var moeda = e.moeda === 'USD' ? 'USD' : 'BRL', vIni = moeda === 'USD' ? Number(e.valor_moeda) || 0 : Number(e.valor) || 0;
    var ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>' + (novo ? 'Entrada de produto' : 'Editar entrada') + '</h3>' +
      '<div class="campo"><label>Produto</label><input id="enProd" list="enLista" value="' + esc(e.produto) + '" placeholder="Nome igual ao da recomendação" autocomplete="off">' +
      '<datalist id="enLista">' + Object.keys(nomes).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist></div>' +
      '<div class="linha2"><div class="campo"><label>Quantidade</label><input id="enQtd" inputmode="decimal" value="' + (e.qtd ? String(e.qtd).replace('.', ',') : '') + '" placeholder="ex.: 200"></div>' +
      '<div class="campo"><label>Unidade</label><select id="enUn"><option' + (e.unidade === 'L' ? ' selected' : '') + '>L</option><option' + (e.unidade === 'kg' ? ' selected' : '') + '>kg</option></select></div></div>' +
      '<div class="campo"><label>Moeda do valor</label><div class="ag-moeda"><button type="button" data-moeda="BRL">R$ Real</button><button type="button" data-moeda="USD">US$ Dólar</button></div></div>' +
      '<div class="linha2"><div class="campo"><label id="enPuL">Preço por unidade (R$)</label><input id="enPu" inputmode="decimal" value="' + (e.qtd && vIni ? fmt(vIni / e.qtd, 2) : '') + '"></div>' +
      '<div class="campo"><label id="enValL">Valor total (R$)</label><input id="enVal" inputmode="decimal" value="' + (vIni ? fmt(vIni, 2) : '') + '"></div></div>' +
      '<div id="enCambBox"><div class="linha2"><div class="campo"><label>Dólar do dia (R$)</label><input id="enCam" inputmode="decimal" value="' + (Number(e.cambio) ? String(e.cambio).replace('.', ',') : DOLAR_HOJE ? String(DOLAR_HOJE).replace('.', ',') : '') + '" placeholder="ex.: 5,89"></div><div></div></div>' +
      '<div class="ag-conv" id="enConv"></div></div>' +
      '<div class="linha2"><div class="campo"><label>Data</label><input type="date" id="enData" value="' + esc(e.data || hoje()) + '"></div>' +
      '<div class="campo"><label>Obs. (nota, fornecedor)</label><input id="enObs" value="' + esc(e.obs || '') + '"></div></div>' +
      '<div class="ag-dica">Para corrigir o estoque (perda, contagem), lance quantidade negativa.</div>' +
      '<button class="btn" data-m="ok">Salvar</button>' + (novo ? '' : '<button class="btn perigo" data-m="del">Excluir entrada</button>') + '<button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    var q = $('#enQtd', ov), pu = $('#enPu', ov), vt = $('#enVal', ov), cam = $('#enCam', ov);
    // em dólar: mostra o valor convertido em reais pelo dólar informado (fica guardado na entrada)
    var conv = function () {
      if (moeda !== 'USD') return;
      var v = numBR(vt.value), c = numBR(cam.value);
      $('#enConv', ov).innerHTML = v && c ? '= <b>' + brl(v * c) + '</b> em reais (US$ ' + fmt(v, 2) + ' × ' + String(c).replace('.', ',') + ')' : 'Informe o valor em dólar e o dólar do dia';
    };
    var modo = function () {
      ov.querySelectorAll('[data-moeda]').forEach(function (b) { b.classList.toggle('on', b.dataset.moeda === moeda); });
      var sm = moeda === 'USD' ? 'US$' : 'R$';
      $('#enPuL', ov).textContent = 'Preço por unidade (' + sm + ')'; $('#enValL', ov).textContent = 'Valor total (' + sm + ')';
      $('#enCambBox', ov).hidden = moeda !== 'USD'; conv();
    };
    ov.querySelectorAll('[data-moeda]').forEach(function (b) { b.onclick = function () { moeda = b.dataset.moeda; modo(); }; });
    var liga = function () { var n = numBR(q.value), u = numBR(pu.value); if (n && u) vt.value = fmt(n * u, 2); conv(); };
    q.addEventListener('input', liga); pu.addEventListener('input', liga); cam.addEventListener('input', conv);
    vt.addEventListener('input', function () { var n = numBR(q.value), v = numBR(vt.value); if (n && v) pu.value = fmt(v / n, 2); conv(); });
    modo();
    if (!Number(e.cambio)) api('/api/agro/dolar').then(function (r) {
      if (r && r.preco) { DOLAR_HOJE = Math.round(r.preco * 10000) / 10000; if (!cam.value) { cam.value = String(DOLAR_HOJE).replace('.', ','); conv(); } }
    }).catch(function () {});
    $('#enProd', ov).addEventListener('change', function () { var c = prodCat(this.value.trim()); if (c) $('#enUn', ov).value = baseUnidade(c.unidade)[0]; });
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m === 'del') {
        if (!confirm('Excluir esta entrada do estoque?')) return;
        ST.estoque = ST.estoque.filter(function (x) { return x.id !== e.id; }); gravar(); enfileirar('/api/agro/estoque/apagar', { id: e.id }); ov.remove(); pintarRecs(); return;
      }
      if (m !== 'ok') return;
      var nome = $('#enProd', ov).value.trim(), qtd = numBR(q.value);
      if (!nome) { toast('Informe o produto'); return; }
      if (!qtd) { toast('Informe a quantidade'); return; }
      var vDig = Math.max(0, numBR(vt.value)), cDig = numBR(cam.value);
      if (moeda === 'USD' && vDig && !(cDig > 0)) { toast('Informe o dólar do dia para converter em reais'); return; }
      var mov = { id: e.id, fazenda_id: e.fazenda_id || R.faz, produto: nome, unidade: $('#enUn', ov).value, qtd: qtd, data: $('#enData', ov).value || hoje(), obs: $('#enObs', ov).value.trim(),
        moeda: moeda, valor_moeda: vDig, cambio: moeda === 'USD' ? cDig : 0, valor: moeda === 'USD' ? Math.round(vDig * cDig * 100) / 100 : vDig };
      ST.estoque = ST.estoque || [];
      var i = ST.estoque.findIndex(function (x) { return x.id === mov.id; });
      if (i >= 0) ST.estoque[i] = mov; else ST.estoque.push(mov);
      gravar(); enfileirar('/api/agro/estoque', mov); ov.remove(); pintarRecs();
      toast(novo ? 'Entrada lançada no estoque' : 'Entrada atualizada');
    };
  }

  // filtro de situação (Todas / Pendentes / Em andamento / Aplicadas), o mesmo na lista e no calendário
  function filtroOk(r) {
    var s = stRec(r), q = R.filtro || 'todas';
    return q === 'todas' || (q === 'pend' && s === 'Pendente') || (q === 'and' && s === 'Em andamento') || (q === 'apl' && s === 'Aplicada');
  }
  function chipsFiltro() {
    return [['todas', 'Todas'], ['pend', 'Pendentes'], ['and', 'Em andamento'], ['apl', 'Aplicadas']].map(function (x) {
      return '<button class="ag-chip' + ((R.filtro || 'todas') === x[0] ? ' on' : '') + '" data-a="filtro" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('');
  }
  function eventosDe(fid) {
    var ev = [], ids = fid === '*' ? fazDoProd(R.prod).map(function (x) { return x.id; }) : [fid];
    ST.recs.forEach(function (r) {
      if (ids.indexOf(r.fazenda_id) < 0 || !filtroOk(r)) return;
      var d = dd(r), pend = talDe(r).filter(function (t) { return !feitoDe(r)[t]; });
      var dt = datasTal(r), gp = {};
      pend.forEach(function (t) { if (dt[t]) (gp[dt[t]] = gp[dt[t]] || []).push(t); });
      Object.keys(gp).forEach(function (dia) { ev.push({ d: dia, k: 'prev', r: r, tal: gp[dia], txt: r.operacao + ' prevista' }); });
      var g = {}; talDe(r).forEach(function (t) { if (feitoDe(r)[t]) (g[feitoDe(r)[t]] = g[feitoDe(r)[t]] || []).push(t); });
      Object.keys(g).forEach(function (dia) { ev.push({ d: dia, k: 'apl', r: r, tal: g[dia], txt: r.operacao + ' aplicada' }); });
      if (Number(d.rep) > 0 && (Number(d.num) || 1) < (Number(d.total) || 1)) {
        var gg = {}; talDe(r).forEach(function (t) { if (feitoDe(r)[t] && !proxDe(r)[t]) { var v = venc(r, t); (gg[v] = gg[v] || []).push(t); } });
        Object.keys(gg).forEach(function (dia) { var st = situ(dia, Number(d.aviso) || 0); ev.push({ d: dia, k: 'prox-' + st.k, r: r, tal: gg[dia], sit: st, txt: ordTxt(r.operacao, (Number(d.num) || 1) + 1) }); });
      }
    });
    return ev;
  }
  function corEv(e) { return e.k === 'prev' ? 'prev' : e.k === 'apl' ? 'apl' : (e.sit.k === 'venc' || e.sit.k === 'hoje') ? 'venc' : e.sit.k === 'perto' ? 'perto' : 'ok'; }
  // pulverizador (o mesmo ícone do app e do portal), na cor da situação
  var ICO_PULV = '<svg class="ag-ico pulv" viewBox="0 0 64 30" aria-hidden="true"><g fill="#38B6E8"><path d="M3.5 16 l-1.6 4.2 h3.2z M9.5 16 l-1.6 4.2 h3.2z M15.5 16 l-1.6 4.2 h3.2z M21 16 l-1.6 4.2 h3.2z M43 16 l-1.6 4.2 h3.2z M48.5 16 l-1.6 4.2 h3.2z M54.5 16 l-1.6 4.2 h3.2z M60.5 16 l-1.6 4.2 h3.2z"/></g><g stroke="currentColor" stroke-linecap="round" fill="none"><path d="M1.5 11.2 H24 M40 11.2 H62.5" stroke-width="1.6"/><path d="M2 15 H24 M40 15 H62" stroke-width="1.8"/><path d="M2 15 L5 11.2 L8 15 L11 11.2 L14 15 L17 11.2 L20 15 L23 11.2 M41 11.2 L44 15 L47 11.2 L50 15 L53 11.2 L56 15 L59 11.2 L62 15" stroke-width="1"/></g><g fill="#1F2A22"><rect x="2.8" y="15" width="1.4" height="1.4"/><rect x="8.8" y="15" width="1.4" height="1.4"/><rect x="14.8" y="15" width="1.4" height="1.4"/><rect x="20.3" y="15" width="1.4" height="1.4"/><rect x="42.3" y="15" width="1.4" height="1.4"/><rect x="47.8" y="15" width="1.4" height="1.4"/><rect x="53.8" y="15" width="1.4" height="1.4"/><rect x="59.8" y="15" width="1.4" height="1.4"/></g><rect x="23.2" y="15.5" width="4.4" height="13" rx="1.6" fill="#222"/><rect x="36.4" y="15.5" width="4.4" height="13" rx="1.6" fill="#222"/><rect x="25" y="14" width="14" height="4.2" rx="1" fill="currentColor"/><path d="M24.5 6.2 Q24.5 3.4 27.3 3.4 H36.7 Q39.5 3.4 39.5 6.2 V15 H24.5 Z" fill="currentColor"/><rect x="26.6" y="6" width="10.8" height="5.6" rx="1" fill="#24312A"/><path d="M27.6 7 h3 l-1.8 3.6 h-1.2z" fill="#fff" opacity=".35"/><rect x="30.8" y="1.6" width="2.4" height="1.8" rx=".6" fill="#F5B400"/><rect x="22.4" y="7.2" width="1.6" height="2.6" rx=".5" fill="#1F2A22"/><rect x="40" y="7.2" width="1.6" height="2.6" rx=".5" fill="#1F2A22"/></svg>';
  var PESO_C = { venc: 5, hoje: 5, perto: 4, prev: 3, ok: 2, apl: 1 };
  function pintarCalendario() {
    var todas = R.faz === '*', f = todas ? null : fazDe(R.faz), ev = eventosDe(R.faz), h = abasRec('cal');
    if (!R.cy) { var t0 = new Date(); R.cy = t0.getFullYear(); R.cm = t0.getMonth(); R.sel = hoje(); }
    var ini = new Date(Date.UTC(R.cy, R.cm, 1)).getUTCDay(), nd = new Date(Date.UTC(R.cy, R.cm + 1, 0)).getUTCDate(), g = '';
    ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].forEach(function (x) { g += '<div class="ag-dow">' + x + '</div>'; });
    for (var i = 0; i < ini; i++) g += '<div></div>';
    for (var d = 1; d <= nd; d++) {
      var iso = R.cy + '-' + p2(R.cm + 1) + '-' + p2(d), es = ev.filter(function (e) { return e.d === iso; });
      g += '<button class="ag-dia' + (iso === hoje() ? ' hoje' : '') + (iso === R.sel ? ' sel' : '') + '" data-a="calsel" data-v="' + iso + '"><span>' + d + '</span><i>' +
        (es.length ? '<span class="c-' + es.map(corEv).sort(function (a, b) { return (PESO_C[b] || 0) - (PESO_C[a] || 0); })[0] + '">' + ICO_PULV + '</span>' : '') + '</i></button>';
    }
    h += campoProd(R) + '<div class="campo"><label>Fazenda</label><select data-c="faz"><option value="*"' + (todas ? ' selected' : '') + '>Todas as fazendas</option>' + opcoesFaz(R.faz, R.prod) + '</select></div>' +
      '<div class="ag-chips">' + chipsFiltro() + '</div>' +
      '<div class="ag-calhead"><button data-a="calmes" data-v="-1">‹</button><b>' + MESES[R.cm].charAt(0).toUpperCase() + MESES[R.cm].slice(1) + ' de ' + R.cy + '</b><button data-a="calmes" data-v="1">›</button></div>' +
      '<div class="ag-grade">' + g + '</div>' +
      '<div class="ag-leg">' + [['prev', 'prevista'], ['apl', 'aplicada'], ['perto', 'próxima (perto)'], ['venc', 'vencida'], ['ok', 'próxima']].map(function (x) { return '<span class="c-' + x[0] + '">' + ICO_PULV + x[1] + '</span>'; }).join('') + '</div>';
    var ds = ev.filter(function (e) { return e.d === R.sel; });
    h += '<h2>' + dataBR(R.sel) + (R.sel === hoje() ? ' (hoje)' : '') + '</h2>' + (ds.length ? ds.map(function (e) {
      return '<div class="ag-alerta c-' + corEv(e) + '" data-a="abrirrec" data-v="' + esc(e.r.id) + '"><div class="ag-ai c-' + corEv(e) + '">' + ICO_PULV + '</div><div class="ag-ac"><b>' + esc(e.txt) + '</b>' + (e.sit ? ' <span class="badge">' + esc(e.sit.t) + '</span>' : '') +
        '<span>' + (todas && fazDe(e.r.fazenda_id) ? '<i class="ag-faz">' + esc(fazDe(e.r.fazenda_id).nome) + '</i> · ' : '') + esc(e.tal.join(', ')) + ' · ' + fmt(haDe(fazDe(e.r.fazenda_id), e.tal, dd(e.r).parte)) + ' ha</span></div>' +
        (e.k.indexOf('prox-') === 0 ? '<button class="ag-peq" data-a="prog" data-v="' + esc(e.r.id) + '|' + e.d + '">Programar</button>' : '') + '</div>';
    }).join('') : '<div class="ag-dica">Nada neste dia.</div>');
    pintar(tR, 'Calendário', todas ? 'Todas as fazendas (' + fazDoProd(R.prod).length + ')' : f ? f.nome : '—', '', h);
  }

  /* ----- ordem de campo ----- */
  function pintarOrdem() {
    var r = recDe(R.id); if (!r) { R.view = 'lista'; return pintarRecs(); }
    var f = fazDe(r.fazenda_id), d = dd(r), ha = haDe(f, talDe(r), d.parte), pf = haDe(f, talDe(r).filter(function (t) { return feitoDe(r)[t]; }), d.parte), pc = ha ? Math.round(pf / ha * 100) : 0;
    var prods = prodsDe(r), liq = prods.some(function (p) { return liquido(p[2]); }), hat = d.calda ? d.tanque / d.calda : 0;
    var tl = talhoesDe(f), h = '<div class="ag-capa"><small>' + esc(f ? f.nome : '') + ' · prevista ' + faixaDatas(r) + '</small><h3>' +
      esc(Number(d.rep) > 0 ? ordTxt(r.operacao, Number(d.num) || 1) : r.operacao) + '</h3><div class="ag-barra b"><i style="width:' + pc + '%"></i></div><small>' + fmt(pf) + ' de ' + fmt(ha) + ' ha · ' + pc + '%</small></div>';
    if (d.obs) h += '<div class="ag-nota aviso-obs">⚠️ ' + esc(d.obs) + '</div>';
    if (d.resp) h += '<div class="ag-nota">Quem aplica: <b>' + esc(d.resp) + '</b></div>';
    h += '<div class="ag-sec"><b>Ordem de mistura</b>' + prods.map(function (p, i) {
      return '<div class="ag-mix"><b class="ag-ord">' + (i + 1) + '</b><span>' + esc(p[0]) + '</span><em>' + doseTxt(p[1]) + ' ' + esc(p[2]) + '</em></div>'; }).join('') + '</div>';
    if (liq && hat) h += '<div class="ag-sec azul"><b>💧 Por tanque de ' + fmt(d.tanque, 0) + ' L (' + fmt(hat, 0) + ' ha)</b><small>Calda ' + fmt(d.calda, 0) + ' L/ha · ' + tanques(ha, hat, d.calda) + '</small>' +
      prods.filter(function (p) { return p[0]; }).map(function (p) {
        return '<div class="ag-mix"><span>' + esc(p[0]) + '</span><em>' + fmt(p[1] * hat, p[1] * hat < 10 ? 2 : 1) + ' ' + esc(unid(p[2])) + '</em></div>'; }).join('') + '</div>';
    h += '<h2>Talhões</h2>';
    var pend = 0;
    talDe(r).forEach(function (nome) {
      var t = tl.filter(function (x) { return x.nome === nome; })[0] || { ha: 0 }, ok = feitoDe(r)[nome], hu = haUsada(t.ha, d.parte && d.parte[nome]); if (!ok) pend++;
      h += '<div class="ag-talc' + (ok ? ' ok' : '') + '"><div class="ag-tt"><b>' + esc(nome) + '</b><span>' + fmt(hu) + (hu < t.ha ? ' de ' + fmt(t.ha) : '') + ' ha' +
        (!ok && Number(d.dae) > 0 && datasTal(r)[nome] ? ' · 📅 ' + curta(datasTal(r)[nome]) : '') + '</span></div><div class="ag-tp">' +
        prods.map(function (p) { return '<div><span>' + esc(p[0]) + '</span><b>' + volTotal(p[1] * hu, p[2]) + '</b></div>'; }).join('') + '</div>' +
        (ok ? '<div class="ag-feito">✔ Aplicado em ' + curta(ok) + (d.feitoPor && d.feitoPor[nome] ? ' por ' + esc(d.feitoPor[nome]) : '') + regTalhao(d, nome) + (venc(r, nome) && (Number(d.num) || 1) < (Number(d.total) || 1) ? ' · 📅 próxima ' + curta(venc(r, nome)) : '') +
          ' <button class="ag-link" data-a="desfazer" data-v="' + esc(nome) + '">desfazer</button></div>'
          : parcTxt(d, nome, hu) + '<button class="btn" data-a="aplicar" data-v="' + esc(nome) + '">Marcar como aplicado</button>') + '</div>';
    });
    if (pend > 1) h += '<button class="btn secundario" data-a="aplicar" data-v="*">Marcar todos os pendentes como aplicados</button>';
    h += '<h2>Volume total</h2><div class="ag-sec"><small>' + fmt(ha) + ' ha · ' + talDe(r).length + ' talhão(ões)</small>' +
      prods.map(function (p) { return '<div class="ag-mix"><span>' + esc(p[0]) + '</span><em>' + volTotal(p[1] * ha, p[2]) + '</em></div>'; }).join('') +
      (liq && hat ? '<div class="ag-mix"><span>💧 Calda total (' + fmt(d.calda, 0) + ' L/ha)</span><em>' + fmt(ha * d.calda, 0) + ' L</em></div><small>' + tanques(ha, hat, d.calda) + '</small>' : '') + '</div>';
    var prox = alertasDe(r.fazenda_id).filter(function (e) { return e.r.id === r.id; });
    prox.forEach(function (e) {
      h += '<button class="btn secundario" data-a="prog" data-v="' + esc(r.id) + '|' + e.d + '">+ Programar ' + esc(ordTxt(r.operacao, (Number(d.num) || 1) + 1)) + ' (' + curta(e.d) + ' · ' + esc(e.tal.join(', ')) + ')</button>';
    });
    h += '<label class="ag-sw"><input type="checkbox" data-a="mostrar"' + (r.mostrar ? ' checked' : '') + '> Mostrar no relatório do cliente <small style="color:#6B7B72;font-weight:400">(no app da fazenda e do operador aparece sempre)</small></label>' +
      (r.mostrar ? '<label class="ag-sw ag-sw2"><input type="checkbox" data-a="aplicrel"' + (dd(r).aplicRel ? ' checked' : '') + '> Mostrar também depois de aplicada <small style="color:#6B7B72;font-weight:400">(sem marcar, a aplicação concluída sai do relatório)</small></label>' : '') +
      '<button class="btn secundario" data-a="copiarrec">📋 Copiar para outra fazenda</button>' +
      '<button class="btn secundario" data-a="editarrec">Editar recomendação</button><button class="btn perigo" data-a="excluirrec">Excluir recomendação</button>';
    pintar(tR, 'Ordem de campo', f ? f.nome : '', '', h);
  }

  function salvarRecLocal(r) {
    var i = ST.recs.findIndex(function (x) { return x.id === r.id; });
    if (i >= 0) ST.recs[i] = r; else ST.recs.unshift(r);
    gravar();
    enfileirar('/api/agro/rec', { id: r.id, fazenda_id: r.fazenda_id, safra: r.safra, operacao: r.operacao, data_prevista: r.data_prevista, mostrar: r.mostrar, dados: r.dados });
  }

  // registro de campo do operador (portal) para um talhão: horário, clima, observação e fotos
  // aplicação parcial lançada pelo operador no portal (d.parcial[talhão] = [{d, ha, por}])
  function parcDe(d, nome) { var l = d.parcial && d.parcial[nome]; return Array.isArray(l) ? l.filter(function (x) { return x && Number(x.ha) > 0; }) : []; }
  function haFeitaDe(d, nome, hu) { return d.feito && d.feito[nome] ? hu : Math.min(hu, parcDe(d, nome).reduce(function (s, x) { return s + Number(x.ha); }, 0)); }
  function parcTxt(d, nome, hu) {
    var l = parcDe(d, nome); if (!l.length) return '';
    var f = haFeitaDe(d, nome, hu);
    return '<div class="ag-feito" style="color:#9A6400">◐ Parcial: ' + fmt(f) + ' de ' + fmt(hu) + ' ha · faltam ' + fmt(Math.max(0, hu - f)) + ' ha<br>' +
      l.map(function (x) { return curta(x.d) + ' · ' + fmt(x.ha) + ' ha' + (x.por ? ' por ' + esc(x.por) : ''); }).join('<br>') + '</div>';
  }
  function regTalhao(d, nome) {
    var g = (d.aplicReg || []).filter(function (x) { return (x.talhoes || []).indexOf(nome) >= 0; }).pop();
    if (!g) return '';
    var n1 = function (v) { return String(Math.round(Number(v) * 10) / 10).replace('.', ','); };
    var l = [g.inicio ? g.inicio + (g.fim ? '–' + g.fim : '') : '', g.vento != null ? 'vento ' + n1(g.vento) + ' km/h' : '', g.temp != null ? n1(g.temp) + ' °C' : '', g.umid != null ? n1(g.umid) + '% umid.' : ''].filter(Boolean);
    return '<div class="ag-reg">' + (l.length ? esc(l.join(' · ')) : '') + (g.obs ? '<br>“' + esc(g.obs) + '”' : '') +
      ((g.fotos || []).length ? '<div class="ag-regf">' + g.fotos.map(function (k) { var u = '/img/' + encodeURIComponent(k); return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" loading="lazy" alt=""></a>'; }).join('') + '</div>' : '') + '</div>';
  }
  function modalAplicar(alvo) {
    var r = recDe(R.id), ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>Marcar como aplicado</h3><p class="ag-dica">' + esc(r.operacao) + ' · ' + (alvo === '*' ? 'todos os talhões pendentes' : esc(alvo)) + '</p>' +
      '<div class="campo"><label>Data da aplicação</label><input type="date" id="agDataApl" value="' + hoje() + '"></div>' +
      '<button class="btn" data-m="ok">Confirmar</button><button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m !== 'ok') return;
      var data = $('#agDataApl', ov).value; if (!data) { toast('Informe a data'); return; }
      var d = dd(r); d.feito = d.feito || {};
      (alvo === '*' ? talDe(r).filter(function (t) { return !d.feito[t]; }) : [alvo]).forEach(function (t) {
        d.feito[t] = data;
        if (d.feitoPor) delete d.feitoPor[t];        // marcado pelo consultor
        if (d.feitoPorId) delete d.feitoPorId[t];
      });
      ov.remove(); salvarRecLocal(r); pintarOrdem();
      toast('✔ Aplicação registrada · ' + stRec(r));
    };
  }

  /* ----- copiar uma recomendação para outra fazenda: produtos, doses e calda vão prontos; só escolhe os talhões ----- */
  function pintarCopiar() {
    var r = recDe(R.id); if (!r) { R.view = 'lista'; return pintarRecs(); }
    var d = dd(r), f = fazDe(r.fazenda_id), lf = fazendas();
    if (!R.copFaz || !fazDe(R.copFaz)) R.copFaz = (lf.filter(function (x) { return x.id !== r.fazenda_id; })[0] || lf[0] || {}).id || '';
    var h = '<div class="ag-sec"><b>' + esc(Number(d.rep) > 0 ? ordTxt(r.operacao, Number(d.num) || 1) : r.operacao) + '</b><small>de ' + esc(f ? f.nome : '') + '</small>' +
      prodsDe(r).filter(function (x) { return x[0]; }).map(function (x, i) { return '<small>' + (i + 1) + '. ' + esc(x[0]) + ' · ' + doseTxt(x[1]) + ' ' + esc(x[2]) + '</small>'; }).join('') +
      (d.calda ? '<small>💧 Calda ' + fmt(d.calda, 0) + ' L/ha · tanque ' + fmt(d.tanque || 0, 0) + ' L</small>' : '') + '</div>' +
      '<div class="campo"><label>Copiar para a fazenda</label><select data-c="copfaz">' + lf.map(function (x) {
        var np = nomeProd(produtorDe(x));
        return '<option value="' + esc(x.id) + '"' + (x.id === R.copFaz ? ' selected' : '') + '>' + esc(x.nome) + (np ? ' · ' + esc(np) : '') + (x.id === r.fazenda_id ? ' (mesma fazenda)' : '') + '</option>'; }).join('') + '</select></div>' +
      '<div class="ag-dica">Produtos, doses, calda e observação já vão preenchidos. Na próxima tela você só escolhe os talhões; dá para mudar o resto antes de salvar.</div>' +
      '<button class="btn" data-a="copiarok">Escolher os talhões →</button>';
    pintar(tR, 'Copiar recomendação', f ? f.nome : '', '', h);
  }
  function wCopia(r, fid) {
    var d = dd(r), W = novoW(fid);
    W.copia = true; W.safra = r.safra || W.safra; W.op = r.operacao; W.prods = cp(prodsDe(r)); W.calda = d.calda || 100; W.tanque = d.tanque || 3000;
    W.dae = d.dae || 0; W.data = r.data_prevista && r.data_prevista >= hoje() ? r.data_prevista : hoje(); W.resp = d.resp || ''; W.obs = d.obs || ''; W.mostrar = !!r.mostrar; W.aplicRel = !!d.aplicRel;
    W.rep = Number(d.rep) || 0; W.total = Number(d.total) || 1; W.aviso = d.aviso == null ? 3 : Number(d.aviso); W.repMan = true; W.num = Number(d.num) || 1;
    return W;
  }

  /* ----- assistente (Onde · O quê · Quando) ----- */
  /* copiar produtos e doses de outra aplicação: uma caixa só no passo "O quê" (talhões, data e intervalo continuam os desta) */
  function nomeRecCop(r) { return Number(dd(r).rep) > 0 ? ordTxt(r.operacao, Number(dd(r).num) || 1) : r.operacao; }
  function blocoCopiarProds(W) {
    var l = ST.recs.filter(function (r) { return r.id !== W.id && prodsDe(r).some(function (p) { return p && p[0]; }); });
    if (!l.length) return '';
    l.sort(function (a, b) { return String(b.data_prevista || '') < String(a.data_prevista || '') ? -1 : String(b.data_prevista || '') > String(a.data_prevista || '') ? 1 : 0; });
    var porFaz = {}, ordem = [W.faz];
    l.forEach(function (r) { if (!porFaz[r.fazenda_id]) { porFaz[r.fazenda_id] = []; if (r.fazenda_id !== W.faz) ordem.push(r.fazenda_id); } porFaz[r.fazenda_id].push(r); });
    var opts = ordem.filter(function (id) { return porFaz[id]; }).map(function (id) {
      var f = fazDe(id);
      return '<optgroup label="' + esc(f ? f.nome : 'Outra fazenda') + '">' + porFaz[id].slice(0, 15).map(function (r) {
        return '<option value="' + esc(r.id) + '">' + esc(nomeRecCop(r)) + ' · ' + curta(r.data_prevista || '') + ' · ' + esc(talDe(r).slice(0, 3).join(', ') + (talDe(r).length > 3 ? '…' : '')) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
    return '<div class="campo ag-copiar"><label>📋 Copiar produtos e doses de outra aplicação</label><select data-w="copprod"><option value="">Escolher aplicação…</option>' + opts + '</select></div>';
  }
  function novoW(fid) {
    return { passo: 1, id: null, faz: fid, safra: safraPadrao(), tal: [], op: '', prods: [], calda: 100, tanque: 3000, data: hoje(), resp: '', obs: '', mostrar: true,
      rep: 0, total: 1, aviso: 3, repMan: false, num: 1, origem: null, feito: {}, prox: {}, modelo: '', parte: {} };
  }
  function wDeRec(r) {
    var d = dd(r);
    return { passo: 1, id: r.id, faz: r.fazenda_id, safra: r.safra || '', tal: talDe(r).slice(), op: r.operacao, prods: cp(prodsDe(r)), calda: d.calda || 100, tanque: d.tanque || 3000, dae: d.dae || 0,
      data: r.data_prevista || hoje(), resp: d.resp || '', obs: d.obs || '', mostrar: !!r.mostrar, aplicRel: !!d.aplicRel, rep: Number(d.rep) || 0, total: Number(d.total) || 1, aviso: d.aviso == null ? 3 : Number(d.aviso),
      repMan: true, num: Number(d.num) || 1, origem: null, feito: cp(feitoDe(r)), prox: cp(proxDe(r)), modelo: '', parte: cp(d.parte || {}) };
  }
  function prodCat(nome) { return ST.produtos.filter(function (p) { return p.nome === nome; })[0]; }

  /* ---------------- zoom nos mapas de seleção: botões + / −, pinça e arrastar ---------------- */
  var ZW = 1000, MZ = { k: 1, x: 0, y: 0, id: '' }, zFeito = false, zGest = null, zSupr = 0;
  function zoomDe(id) { if (MZ.id !== id) MZ = { k: 1, x: 0, y: 0, id: id }; return MZ; }
  function zAplica(svg) {
    var z = MZ, H = Number(svg.getAttribute('data-h')) || 600, vw = ZW / z.k, vh = H / z.k;
    z.x = Math.max(0, Math.min(ZW - vw, z.x)); z.y = Math.max(0, Math.min(H - vh, z.y));
    svg.setAttribute('viewBox', z.x.toFixed(1) + ' ' + z.y.toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1));
    svg.style.setProperty('--zk', z.k.toFixed(2));
    svg.style.touchAction = z.k > 1 ? 'none' : 'pan-y';
    zRotulos(svg);
  }
  // posição de um ponto da tela dentro da área visível do mapa (0 a 1) e escala em px por unidade
  function zPonto(svg, cx, cy) {
    var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, s = Math.min(r.width / vb.width, r.height / vb.height) || 1;
    var ox = (r.width - vb.width * s) / 2, oy = (r.height - vb.height * s) / 2;
    return { fx: Math.max(0, Math.min(1, ((cx - r.left - ox) / s) / vb.width)), fy: Math.max(0, Math.min(1, ((cy - r.top - oy) / s) / vb.height)), s: s };
  }
  function zZoom(svg, k2, fx, fy) {
    var z = MZ, H = Number(svg.getAttribute('data-h')) || 600, vw = ZW / z.k, vh = H / z.k;
    k2 = Math.max(1, Math.min(10, k2));
    var px = z.x + vw * fx, py = z.y + vh * fy;
    z.k = k2; z.x = px - (ZW / k2) * fx; z.y = py - (H / k2) * fy;
    zAplica(svg);
  }
  function zoomIniciar() {
    if (zFeito) return; zFeito = true;
    var st = document.createElement('style');
    st.textContent = '.ag-zw{position:relative}.ag-zb{position:absolute;right:6px;top:6px;display:flex;flex-direction:column;gap:6px}' +
      '.ag-zb button{width:40px;height:40px;border-radius:10px;border:1px solid #cfd8d2;background:rgba(255,255,255,.96);font-size:21px;font-weight:700;line-height:1;color:#146034;box-shadow:0 1px 4px rgba(0,0,0,.18);padding:0;cursor:pointer}' +
      '.ag-mapa svg{touch-action:pan-y;user-select:none;-webkit-user-select:none}.ag-mapa .ag-poly{stroke-width:calc(3px / var(--zk,1))}.ag-mapa .ag-poly.on{stroke-width:calc(4px / var(--zk,1))}' +
      '.ag-mapa text{font-size:calc(24px * (0.6 + 0.4 * var(--zk,1)) / var(--zk,1));stroke-width:calc(4px / var(--zk,1))}';
    document.head.appendChild(st);
    var svgDe = function (n) { return n && n.closest ? n.closest('.ag-zw') && n.closest('.ag-zw').querySelector('svg') : null; };
    document.addEventListener('click', function (ev) {
      if (Date.now() - zSupr < 450 && ev.target.closest && ev.target.closest('.ag-zw')) { ev.stopPropagation(); ev.preventDefault(); return; }
      var b = ev.target.closest ? ev.target.closest('[data-z]') : null; if (!b) return;
      var svg = svgDe(b); if (!svg) return; ev.stopPropagation(); ev.preventDefault();
      var a = b.getAttribute('data-z');
      if (a === 'reset') zZoom(svg, 1, 0.5, 0.5); else zZoom(svg, MZ.k * (a === 'in' ? 1.7 : 1 / 1.7), 0.5, 0.5);
    }, true);
    var dist = function (t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); };
    document.addEventListener('touchstart', function (ev) {
      var svg = ev.target.closest ? ev.target.closest('.ag-zw svg') : null; if (!svg) { zGest = null; return; }
      var t = ev.touches;
      if (t.length === 2) {
        var m = zPonto(svg, (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2), H = Number(svg.getAttribute('data-h')) || 600;
        zGest = { svg: svg, tipo: 'pinca', d0: dist(t), k0: MZ.k, px: MZ.x + (ZW / MZ.k) * m.fx, py: MZ.y + (H / MZ.k) * m.fy, mov: true };
      } else if (t.length === 1) {
        zGest = { svg: svg, tipo: 'arrasta', sx: t[0].clientX, sy: t[0].clientY, x0: MZ.x, y0: MZ.y, mov: false };
      }
    }, { passive: true });
    document.addEventListener('touchmove', function (ev) {
      var g = zGest; if (!g) return; var t = ev.touches, H = Number(g.svg.getAttribute('data-h')) || 600;
      if (g.tipo === 'pinca' && t.length === 2) {
        ev.preventDefault();
        var m = zPonto(g.svg, (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2);
        var k2 = Math.max(1, Math.min(10, g.k0 * dist(t) / (g.d0 || 1)));
        MZ.k = k2; MZ.x = g.px - (ZW / k2) * m.fx; MZ.y = g.py - (H / k2) * m.fy; zAplica(g.svg);
      } else if (g.tipo === 'arrasta' && t.length === 1) {
        var dx = t[0].clientX - g.sx, dy = t[0].clientY - g.sy;
        if (Math.abs(dx) + Math.abs(dy) > 8) g.mov = true;
        if (MZ.k > 1 && g.mov) {
          ev.preventDefault();
          var s = zPonto(g.svg, 0, 0).s;
          MZ.x = g.x0 - dx / s; MZ.y = g.y0 - dy / s; zAplica(g.svg);
        }
      }
    }, { passive: false });
    var fim = function (ev) { if (zGest && zGest.mov && MZ.k > 1) zSupr = Date.now(); if (!ev.touches || !ev.touches.length) zGest = null; };
    document.addEventListener('touchend', fim, { passive: true }); document.addEventListener('touchcancel', fim, { passive: true });
    // computador: roda do mouse amplia, arrastar move
    document.addEventListener('wheel', function (ev) {
      var svg = ev.target.closest ? ev.target.closest('.ag-zw svg') : null; if (!svg) return;
      ev.preventDefault(); var m = zPonto(svg, ev.clientX, ev.clientY); zZoom(svg, MZ.k * (ev.deltaY < 0 ? 1.25 : 0.8), m.fx, m.fy);
    }, { passive: false });
    var mouse = null;
    document.addEventListener('mousedown', function (ev) {
      var svg = ev.target.closest ? ev.target.closest('.ag-zw svg') : null; if (!svg || MZ.k <= 1) return;
      mouse = { svg: svg, sx: ev.clientX, sy: ev.clientY, x0: MZ.x, y0: MZ.y, mov: false };
    });
    document.addEventListener('mousemove', function (ev) {
      if (!mouse) return; var dx = ev.clientX - mouse.sx, dy = ev.clientY - mouse.sy;
      if (Math.abs(dx) + Math.abs(dy) > 5) mouse.mov = true;
      if (mouse.mov) { var s = zPonto(mouse.svg, 0, 0).s; MZ.x = mouse.x0 - dx / s; MZ.y = mouse.y0 - dy / s; zAplica(mouse.svg); }
    });
    document.addEventListener('mouseup', function () { if (mouse && mouse.mov) zSupr = Date.now(); mouse = null; });
  }

  // maior parte do talhão no desenho: centro pela área, largura e altura da caixa e área (em unidades do mapa)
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
  // talhão que é parcela de um bloco dividido (VITRINE-01…): número curto e nome do bloco
  function parcelaDe(ft) { var p = ft && ft.properties; return p && p.parcela_de && p.parcela ? { de: String(p.parcela_de), n: String(p.parcela) } : null; }
  function juntarGrupo(grp, de, g, px, py) {
    var G = grp[de] || (grp[de] = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
    (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : (g.coordinates || [])).forEach(function (rings) {
      ((rings && rings[0]) || []).forEach(function (q) { var x = px(q[0]), y = py(q[1]); G.x0 = Math.min(G.x0, x); G.x1 = Math.max(G.x1, x); G.y0 = Math.min(G.y0, y); G.y1 = Math.max(G.y1, y); });
    });
  }
  // um nome por bloco dividido, no meio do conjunto (entra antes dos números por ser maior)
  function rotulosGrupo(grp, rl) {
    Object.keys(grp).forEach(function (de) {
      var G = grp[de]; if (!(G.x1 > G.x0)) return;
      rl.push({ x: (G.x0 + G.x1) / 2, y: (G.y0 + G.y1) / 2, bw: G.x1 - G.x0, bh: G.y1 - G.y0, a: (G.x1 - G.x0) * (G.y1 - G.y0) * 0.6, on: false, t: de, grupo: 1 });
    });
  }
  function medidaParte(g, px, py) {
    var gp = grupoParcelas(g);
    if (gp) { var gx0 = px(gp.x0), gx1 = px(gp.x1), gy0 = py(gp.y0), gy1 = py(gp.y1); return { x: px(gp.x), y: py(gp.y), bw: Math.abs(gx1 - gx0), bh: Math.abs(gy1 - gy0), a: Math.abs((gx1 - gx0) * (gy1 - gy0)) * 0.6 }; }
    var polys = !g ? [] : g.type === 'Polygon' ? [g.coordinates] : (g.coordinates || []), m = null;
    polys.forEach(function (rings) {
      var r = rings && rings[0]; if (!r || r.length < 3) return;
      var q = r.map(function (p) { return [px(p[0]), py(p[1])]; }), a = 0, cx = 0, cy = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (var i = 0, j = q.length - 1; i < q.length; j = i++) {
        var f = q[j][0] * q[i][1] - q[i][0] * q[j][1]; a += f; cx += (q[j][0] + q[i][0]) * f; cy += (q[j][1] + q[i][1]) * f;
        x0 = Math.min(x0, q[i][0]); x1 = Math.max(x1, q[i][0]); y0 = Math.min(y0, q[i][1]); y1 = Math.max(y1, q[i][1]);
      }
      var ar = Math.abs(a / 2), x = Math.abs(a) < 1e-9 ? (x0 + x1) / 2 : cx / (3 * a), y = Math.abs(a) < 1e-9 ? (y0 + y1) / 2 : cy / (3 * a);
      if (!m || ar > m.a) m = { x: x, y: y, bw: x1 - x0, bh: y1 - y0, a: ar };
    });
    return m;
  }
  // quais nomes aparecem neste zoom: só os que cabem no talhão e sem encostar em outro (ampliando, aparecem mais).
  // Talhão marcado (✔) sempre tenta aparecer. Devolve o tamanho da letra de cada um (0 = escondido).
  // s = pixels da tela por unidade do mapa: o nome só aparece se ficar legível (letra de 7 px ou mais na tela)
  function rotZoom(L, k, vb, s) {
    var f = 24 * (0.6 + 0.4 * k) / k, out = [], postos = [], ord = L.map(function (x, i) { return i; });
    var minimo = Math.min(7 / (s || 0.7), f * 0.8);
    ord.sort(function (a, b) { return (L[b].on ? 1 : 0) - (L[a].on ? 1 : 0) || L[b].a - L[a].a; });
    ord.forEach(function (i) {
      var R = L[i], n = Math.max(1, R.t.length), fs = Math.min(f, R.bw * 0.85 / (0.6 * n)), ok = fs >= minimo && fs * 1.05 <= R.bh;   // 85% da largura: folga entre vizinhos
      if (!ok && R.on) { fs = f * 0.7; ok = true; }
      if (!ok) { out[i] = 0; return; }
      var w = 0.6 * fs * n, h = fs * 1.05;
      if (R.x + w / 2 < vb.x || R.x - w / 2 > vb.x + vb.w || R.y + h / 2 < vb.y || R.y - h / 2 > vb.y + vb.h) { out[i] = fs; return; }   // fora da vista
      for (var j = 0; j < postos.length; j++) { var P = postos[j]; if (Math.abs(P.x - R.x) * 2 < P.w + w && Math.abs(P.y - R.y) * 2 < P.h + h) { out[i] = 0; return; } }
      postos.push({ x: R.x, y: R.y, w: w, h: h }); out[i] = fs;
    });
    return out;
  }
  function estiloRot(fs) { return fs ? 'font-size:' + fs.toFixed(1) + 'px;stroke-width:' + Math.max(0.6, fs * 0.17).toFixed(1) + 'px' : 'display:none'; }
  // depois de ampliar, reduzir ou arrastar: refaz quais nomes cabem
  function zRotulos(svg) {
    var ts = svg.querySelectorAll('text[data-bw]'), vb = svg.viewBox.baseVal; if (!ts.length || !vb) return;
    var L = [].map.call(ts, function (t) { return { x: Number(t.getAttribute('x')), y: Number(t.getAttribute('y')), bw: Number(t.getAttribute('data-bw')), bh: Number(t.getAttribute('data-bh')), a: Number(t.getAttribute('data-ar')), on: t.hasAttribute('data-on'), t: t.textContent }; });
    var lg = svg.getBoundingClientRect().width;
    var v = rotZoom(L, MZ.k, { x: vb.x, y: vb.y, w: vb.width, h: vb.height }, lg > 0 ? lg / vb.width : 0);
    [].forEach.call(ts, function (t, i) { t.setAttribute('style', estiloRot(v[i])); });
  }
  function mapaSVG(f, sel, act, feitos) {
    var feats = (f && f.talhoes && f.talhoes.features) || [], minX = 180, minY = 90, maxX = -180, maxY = -90;
    var each = function (ft, cb) { var g = ft.geometry; if (!g) return; (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(cb); };
    feats.forEach(function (ft) { each(ft, function (rings) { rings.forEach(function (rg) { rg.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }); }); }); });
    if (maxX < minX) return '';
    var dx = (maxX - minX) || 0.001, dy = (maxY - minY) || 0.001; minX -= dx * 0.03; maxX += dx * 0.03; minY -= dy * 0.03; maxY += dy * 0.03;
    var Wd = 1000, H = Math.max(300, Math.round(Wd * ((maxY - minY) / (maxX - minX)) * Math.cos((minY + maxY) / 2 * Math.PI / 180)));
    var px = function (l) { return (l - minX) / (maxX - minX) * Wd; }, py = function (l) { return H - (l - minY) / (maxY - minY) * H; };
    var z = zoomDe((f && f.id) || ''), zvw = Wd / z.k, zvh = H / z.k;
    z.x = Math.max(0, Math.min(Wd - zvw, z.x)); z.y = Math.max(0, Math.min(H - zvh, z.y));
    var rl = [], grp = {};
    var s = '<div class="ag-zw"><svg viewBox="' + z.x.toFixed(1) + ' ' + z.y.toFixed(1) + ' ' + zvw.toFixed(1) + ' ' + zvh.toFixed(1) + '" data-h="' + H + '" style="--zk:' + z.k.toFixed(2) + (z.k > 1 ? ';touch-action:none' : '') + '"><rect width="' + Wd + '" height="' + H + '" fill="#F1F4F2"/>', txt = '';
    feats.forEach(function (ft) {
      var nome = (ft.properties && ft.properties.nome) || '', on = sel.indexOf(nome) >= 0, d = '', cx = 0, cy = 0, n = 0;
      each(ft, function (rings) {
        d += rings.map(function (rg, ri) { if (ri === 0) rg.forEach(function (q) { cx += px(q[0]); cy += py(q[1]); n++; }); return 'M' + rg.map(function (q) { return px(q[0]).toFixed(1) + ',' + py(q[1]).toFixed(1); }).join('L') + 'Z'; }).join(' ');
      });
      s += '<path class="ag-poly' + (on ? ' on' : '') + (feitos && feitos.indexOf(nome) >= 0 ? ' feito' : '') + '" data-a="' + (act || 'wtog') + '" data-v="' + esc(nome) + '" d="' + d + '"/>';
      var md = nome ? medidaParte(ft.geometry, px, py) : null;   // nome no centro da maior parte do talhão
      var pq = parcelaDe(ft);   // parcela de um bloco dividido: só o número (o nome do bloco vai uma vez no meio)
      if (pq) juntarGrupo(grp, pq.de, ft.geometry, px, py);
      if (md) rl.push({ x: md.x, y: md.y, bw: md.bw, bh: md.bh, a: md.a, on: on, t: (on ? '✔ ' : '') + (pq ? pq.n : nome) });
    });
    rotulosGrupo(grp, rl);
    // largura do mapa na tela ainda não existe (o desenho vai entrar agora): estima pela janela
    var vis = rotZoom(rl, z.k, { x: z.x, y: z.y, w: zvw, h: zvh }, Math.max(280, Math.min(window.innerWidth - 40, 900)) / zvw);
    rl.forEach(function (L, i) {
      txt += '<text x="' + L.x.toFixed(1) + '" y="' + L.y.toFixed(1) + '" text-anchor="middle" dominant-baseline="central" data-bw="' + L.bw.toFixed(1) + '" data-bh="' + L.bh.toFixed(1) + '" data-ar="' + L.a.toFixed(0) + '"' +
        (L.on ? ' data-on="1"' : '') + ' style="' + estiloRot(vis[i]) + '">' + esc(L.t) + '</text>';
    });
    return s + txt + '</svg><div class="ag-zb"><button type="button" data-z="in" title="Ampliar">+</button><button type="button" data-z="out" title="Reduzir">−</button><button type="button" data-z="reset" title="Mapa inteiro">⤢</button></div></div>';
  }

  // outras recomendações (mesma fazenda e safra) que pegam só uma parte deste talhão
  function outrasParte(W, n) {
    return ST.recs.filter(function (r) { return r.id !== W.id && r.fazenda_id === W.faz && (r.safra || '') === (W.safra || '') && talDe(r).indexOf(n) >= 0 && dd(r).parte && dd(r).parte[n]; })
      .map(function (r) { return { op: r.operacao, ha: Number(dd(r).parte[n]) || 0 }; });
  }
  function parteLimpa(W) { var o = {}; (W.tal || []).forEach(function (n) { if (W.parte && W.parte[n]) o[n] = W.parte[n]; }); return o; }
  function blocoParte(W, f) {
    if (!W.tal.length) return '';
    var tl = talhoesDe(f);
    return '<div class="ag-sec"><b>Área em cada talhão</b><small>Deixe em branco para o talhão inteiro. Se a aplicação for só em parte, digite os ha; depois faça outra recomendação para o restante.</small>' +
      W.tal.map(function (n) {
        var t = tl.filter(function (x) { return x.nome === n; })[0] || { ha: 0 }, outras = outrasParte(W, n);
        var resta = Math.round((t.ha - outras.reduce(function (s, o) { return s + o.ha; }, 0)) * 10) / 10;
        return '<div class="linha2" style="align-items:end;margin-top:8px"><div class="campo"><label>' + esc(n) + ' · ' + fmt(t.ha) + ' ha</label><input inputmode="decimal" data-w="parte" data-t="' + esc(n) +
          '" placeholder="' + fmt(t.ha) + '" value="' + (W.parte && W.parte[n] ? String(W.parte[n]).replace('.', ',') : '') + '"></div>' +
          (outras.length && resta > 0 && resta < t.ha ? '<button class="ag-chip" data-a="wresto" data-v="' + esc(n) + '">Usar o restante (' + fmt(resta) + ' ha)</button>' : '') + '</div>' +
          outras.map(function (o) { return '<small>Já em outra recomendação: ' + esc(o.op) + ' · ' + fmt(o.ha) + ' ha</small>'; }).join('');
      }).join('') + '</div>';
  }

  function pintarWiz() {
    var W = R.W, f = fazDe(W.faz), ha = haDe(f, W.tal, W.parte), h = '';
    var passos = ['Onde', 'O quê', 'Quando'].map(function (n, i) { return '<div class="ag-passo' + (W.passo === i + 1 ? ' on' : '') + (W.passo > i + 1 ? ' ok' : '') + '"><b>' + (W.passo > i + 1 ? '✔' : i + 1) + '</b>' + n + '</div>'; }).join('');
    h += '<div class="ag-passos">' + passos + '</div>';
    if (W.passo === 1) {
      var culturas = {}; ST.plantio.forEach(function (r) { if (r.fazenda_id === W.faz && (r.safra || '') === (W.safra || '') && r.cultura) culturas[r.cultura] = 1; });
      h += '<div class="campo"><label>Fazenda</label><select data-w="faz">' + opcoesFaz(W.faz) + '</select></div>' +
        '<div class="ag-dica">👆 Toque nos talhões do mapa para marcar onde vai a aplicação.</div><div class="ag-mapa">' + mapaSVG(f, W.tal) + '</div>' +
        '<div class="ag-chips"><button class="ag-chip" data-a="wtodos">Todos</button>' + Object.keys(culturas).map(function (k) {
          return '<button class="ag-chip" data-a="wcult" data-v="' + k + '">Só ' + esc((NOME_CULT[k] || k).toLowerCase()) + '</button>'; }).join('') + '<button class="ag-chip" data-a="wlimpar">Limpar</button></div>' +
        '<div class="ag-resumo-ha"><b>' + W.tal.length + '</b> talhão(ões) · <b>' + fmt(ha) + '</b> ha</div>' + blocoParte(W, f);
    } else if (W.passo === 2) {
      if (W.origem) { var ro = recDe(W.origem.id); h += '<div class="ag-seq">🔁 <b>' + esc(ordTxt(W.op, W.num)) + '</b> em ' + esc(W.tal.join(', ')) + ', data prevista <b>' + curta(W.data) + '</b> (intervalo de ' + W.rep + ' dias). A anterior foi com <b>' + esc(prodsDe(ro).map(function (p) { return p[0]; }).join(' + ')) + '</b>. Escolha os produtos desta: podem ser outros, só a data segue o intervalo.</div>'; }
      if (!ST.produtos.length) h += '<div class="ag-sec"><b>Seu catálogo de produtos está vazio</b><small>Carregue uma lista inicial (herbicidas, fungicidas, adubos…) e ajuste depois.</small><button class="btn secundario" data-a="padrao">Carregar lista inicial</button></div>';
      h += blocoCopiarProds(W);
      h += '<label class="ag-l">Comece por um modelo pronto (você ajusta depois)</label><div class="ag-chips">' + Object.keys(MODELOS).map(function (m) {
        return '<button class="ag-chip' + (W.modelo === m ? ' on' : '') + '" data-a="wmodelo" data-v="' + esc(m) + '">' + esc(m) + '</button>'; }).join('') + '<button class="ag-chip" data-a="wbranco">Em branco</button></div>';
      h += W.prods.map(function (p, i) {
        var tem = ST.produtos.some(function (x) { return x.nome === p[0]; });
        var opts = TIPOS.map(function (tp) {
          var l = ST.produtos.filter(function (x) { return (x.tipo || 'Outro') === tp; }); if (!l.length) return '';
          return '<optgroup label="' + tp + '">' + l.map(function (x) { return '<option value="' + esc(x.nome) + '"' + (x.nome === p[0] ? ' selected' : '') + '>' + esc(x.nome) + '</option>'; }).join('') + '</optgroup>';
        }).join('') + (p[0] && !tem ? '<option value="' + esc(p[0]) + '" selected>' + esc(p[0]) + '</option>' : '');
        return '<div class="ag-prod"><div class="ag-pt"><b class="ag-ord">' + (i + 1) + '</b><select data-w="prod" data-i="' + i + '"><option value="">Escolher produto…</option>' + opts + '</select>' +
          '<div class="ag-mv"><button data-a="wmover" data-v="' + i + '|-1">↑</button><button data-a="wmover" data-v="' + i + '|1">↓</button><button data-a="wdel" data-v="' + i + '">✕</button></div></div>' +
          '<div class="ag-dose"><button data-a="wdose" data-v="' + i + '|-1">−</button><input inputmode="decimal" data-w="dose" data-i="' + i + '" value="' + String(p[1]).replace('.', ',') + '">' +
          '<select data-w="un" data-i="' + i + '">' + UNIDADES.map(function (u) { return '<option' + (u === p[2] ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select>' +
          '<button data-a="wdose" data-v="' + i + '|1">+</button><div class="ag-tot">' + (ha ? 'total <b>' + volTotal(p[1] * ha, p[2]) + '</b>' : '—') + '</div></div></div>';
      }).join('');
      h += '<div class="ag-duas"><button class="btn secundario" data-a="waddprod">+ Adicionar produto</button><button class="btn secundario" data-a="novoprod">Cadastrar produto novo</button></div>';
      if (W.prods.some(function (p) { return liquido(p[2]); })) {
        var hat = W.tanque / (W.calda || 1);
        h += '<div class="ag-sec azul"><b>💧 Calda</b><div class="linha2" style="margin-top:6px"><div class="campo"><label>Vazão (L/ha)</label><input inputmode="numeric" data-w="calda" value="' + W.calda + '"></div>' +
          '<div class="campo"><label>Tanque do pulverizador (L)</label><input inputmode="numeric" data-w="tanque" value="' + W.tanque + '"></div></div>' +
          '<div class="ag-chips">' + [2000, 2500, 3000, 4000].map(function (v) { return '<button class="ag-chip' + (Number(W.tanque) === v ? ' on' : '') + '" data-a="wtanque" data-v="' + v + '">Jacto ' + v.toLocaleString('pt-BR') + ' L</button>'; }).join('') + '</div>' +
          '<small>Cada tanque cobre <b>' + fmt(hat, 0) + ' ha</b>' + (ha ? ' · ' + tanques(ha, hat, W.calda) : '') + '. Por tanque cheio, na ordem de mistura:</small>' +
          W.prods.filter(function (p) { return p[0]; }).map(function (p, i) { return '<div class="ag-mix"><span>' + (i + 1) + '. ' + esc(p[0]) + '</span><em>' + fmt(p[1] * hat, p[1] * hat < 10 ? 2 : 1) + ' ' + esc(unid(p[2])) + '</em></div>'; }).join('') + '</div>';
      }
    } else {
      var livre = !!W.opLivre || (!!W.op && OPS.indexOf(W.op) < 0);
      var op = W.op || 'Dessecação', resps = (cad().responsaveis || []).map(function (x) { return x.nome; });
      if (W.resp && resps.indexOf(W.resp) < 0) resps.unshift(W.resp);
      h += '<div class="linha2"><div class="campo"><label>Operação</label><select data-w="op">' + OPS.map(function (o) { return '<option' + (!livre && o === op ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '<option value="__outra"' + (livre ? ' selected' : '') + '>✏️ Escrever outra…</option></select>' + (livre ? '<input data-w="oplivre" placeholder="Digite a operação (ex.: Dessecação pré-plantio)" value="' + esc(W.op) + '" style="margin-top:6px">' : '') + '</div>' +
        '<div class="campo"><label>Data prevista</label><input type="date" data-w="data" value="' + esc(W.data) + '"></div></div>' +
        '<div class="campo"><label>Ou programar por DAE (dias após a emergência)</label><input inputmode="numeric" data-w="dae" placeholder="Ex.: 25" value="' + (W.dae || '') + '"></div>' +
        '<div class="ag-chips">' + [15, 20, 25, 30, 35, 40, 45, 50].map(function (v) { return '<button class="ag-chip' + (W.dae === v ? ' on' : '') + '" data-a="wdae" data-v="' + v + '">DAE ' + v + '</button>'; }).join('') + '</div>' +
        (W.dae && W.daeMsg ? '<div class="ag-dica">📆 ' + esc(W.daeMsg) + '</div>' : '') +
        '<div class="linha2"><div class="campo"><label>Quem aplica</label><select data-w="resp"><option value="">—</option>' + resps.map(function (n) { return '<option' + (n === W.resp ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label>Safra</label><select data-w="safra">' + opcoesSafra(W.safra) + '</select></div></div>' +
        '<div class="ag-rep"><label class="ag-sw"><input type="checkbox" data-w="repon"' + (W.rep > 0 ? ' checked' : '') + '> 🔁 Faz parte de uma sequência (1º, 2º, 3º fungicida…)</label>' +
        (W.rep > 0 ? '<div class="ag-g3"><div class="campo"><label>Próxima em (dias)</label><input inputmode="numeric" data-w="rep" value="' + W.rep + '"></div><div class="campo"><label>Nº de aplicações</label><input inputmode="numeric" data-w="total" value="' + W.total + '"></div><div class="campo"><label>Avisar (dias antes)</label><input inputmode="numeric" data-w="aviso" value="' + W.aviso + '"></div></div>' +
          '<div class="ag-dica">⏱ A contagem começa quando você marcar “aplicada”. Ex.: aplicou em ' + curta(W.data) + ' → a próxima (podem ser outros produtos) vence em <b>' + curta(addDias(W.data, W.rep)) + '</b>, e o alerta aparece aqui e no relatório do cliente ' + W.aviso + ' dia(s) antes.</div>' : '') + '</div>' +
        '<div class="campo"><label>Observação para a aplicação</label><textarea rows="2" data-w="obs" placeholder="Ex.: aplicar com vento abaixo de 10 km/h">' + esc(W.obs) + '</textarea></div>' +
        '<label class="ag-sw"><input type="checkbox" data-w="mostrar"' + (W.mostrar ? ' checked' : '') + '> Mostrar no relatório do cliente <small style="color:#6B7B72;font-weight:400">(no app da fazenda e do operador aparece sempre)</small></label>' +
        (W.mostrar ? '<label class="ag-sw ag-sw2"><input type="checkbox" data-w="aplicrel"' + (W.aplicRel ? ' checked' : '') + '> Mostrar também depois de aplicada <small style="color:#6B7B72;font-weight:400">(sem marcar, a aplicação concluída sai do relatório)</small></label>' : '') +
        '<div class="ag-sec"><b>Resumo</b><small>' + esc(op) + ' · ' + esc(f ? f.nome : '') + '</small>' +
        (W.rep > 0 ? '<small>🔁 ' + esc(ordTxt(op, W.num)) + ' de ' + W.total + ' · próxima ' + W.rep + ' dias depois · avisa ' + W.aviso + ' dia(s) antes</small>' : '') +
        '<small>' + esc(W.tal.join(', ')) + ' · <b>' + fmt(ha) + ' ha</b></small>' +
        W.prods.filter(function (p) { return p[0]; }).map(function (p, i) { return '<small>' + (i + 1) + '. ' + esc(p[0]) + ' · ' + doseTxt(p[1]) + ' ' + esc(p[2]) + ' → <b>' + volTotal(p[1] * ha, p[2]) + '</b></small>'; }).join('') + '</div>';
    }
    h += '<div class="ag-rodape">' + (W.passo > 1 ? '<button class="btn secundario" data-a="wvoltar">← Voltar</button>' : '') +
      (W.passo < 3 ? '<button class="btn" data-a="wprox">Continuar →</button>' : '<button class="btn" data-a="wsalvar">' + (W.id ? 'Salvar alterações' : 'Salvar recomendação') + '</button>') + '</div>';
    pintar(tR, W.origem ? 'Programar ' + ordTxt(W.op, W.num) : (W.id ? 'Editar recomendação' : W.copia ? 'Copiar recomendação' : 'Nova recomendação'), 'Passo ' + W.passo + ' de 3', '', h);
  }

  function wProx() {
    var W = R.W;
    if (W.passo === 1 && !W.tal.length) { toast('Toque em pelo menos um talhão do mapa'); return; }
    if (W.passo === 2 && !W.prods.filter(function (p) { return p[0]; }).length) { toast('Escolha ao menos um produto'); return; }
    W.passo++;
    if (W.passo === 3 && !W.repMan) {
      var iv = 0; W.prods.forEach(function (p) { var c = prodCat(p[0]); if (c && Number(c.intervalo_dias) > iv) iv = Number(c.intervalo_dias); });
      W.rep = iv; W.total = iv ? 3 : 1;
    }
    pintarWiz(); topoRolagem();
  }

  function wSalvar() {
    var W = R.W;
    if (!W.tal.length) { toast('Escolha os talhões'); return; }
    var prods = W.prods.filter(function (p) { return p[0]; }).map(function (p) { return [p[0], p[1], p[2]]; });
    if (!prods.length) { toast('Escolha ao menos um produto'); return; }
    var antes = W.id ? recDe(W.id) : null;
    var r = {
      id: W.id || novoId('rc'), fazenda_id: W.faz, safra: W.safra || '', operacao: W.op || 'Dessecação', data_prevista: W.data, mostrar: !!W.mostrar,
      dados: { tal: W.tal.slice(), dae: W.dae || 0, prods: prods, calda: W.calda, tanque: W.tanque, resp: W.resp, obs: W.obs, rep: W.rep, num: W.num || 1, total: W.total, aviso: W.aviso,
        feito: antes ? cp(feitoDe(antes)) : {}, prox: antes ? cp(proxDe(antes)) : {}, parte: parteLimpa(W), aplicRel: !!W.aplicRel }
    };
    if (antes) { Object.keys(r.dados.feito).forEach(function (t) { if (r.dados.tal.indexOf(t) < 0) delete r.dados.feito[t]; }); }
    if (W.origem) {
      var o = recDe(W.origem.id);
      if (o) { var od = dd(o); od.prox = od.prox || {}; W.origem.tal.forEach(function (t) { od.prox[t] = r.id; }); salvarRecLocal(o); }
    }
    if (r.dados.dae > 0) { r.dados.datas = datasTal(r); } else delete r.dados.datas;
    salvarRecLocal(r);
    if (R.faz !== r.fazenda_id) { R.faz = r.fazenda_id; R.prod = ''; ST.ult.faz = R.faz; }   // cópia para outra fazenda: a lista vai junto
    ST.ult.safra = r.safra; gravar();
    R.W = null; R.id = r.id; R.view = 'det'; pintarRecs(); topoRolagem();
    toast('Recomendação salva');
  }

  function aplicaDae(n) {
    var W = R.W;
    if (!(n > 0)) { W.dae = 0; return; }
    W.dae = n;
    // uma data para cada talhão, pela emergência dele (ou plantio + 5 dias)
    var lista = W.tal.map(function (t) {
      var p = linhaPlantio(W.faz, W.safra, t), b = baseDae(W.faz, W.safra, t);
      return b ? { t: t, d: addDias(b, n), est: !(p && p.data_emerg) } : { t: t, d: '' };
    });
    var com = lista.filter(function (x) { return x.d; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    if (!com.length) { W.daeMsg = 'Nenhum talhão escolhido tem data de plantio ou emergência. Informe em 🌱 Plantio.'; pintarWiz(); return; }
    W.data = com[0].d;   // a primeira: ordena a lista e serve para talhão sem plantio
    var sem = lista.filter(function (x) { return !x.d; }).map(function (x) { return x.t; });
    W.daeMsg = 'DAE ' + n + ', uma data por talhão: ' + com.map(function (x) { return x.t + ' ' + curta(x.d) + (x.est ? '*' : ''); }).join(' · ') +
      (com.some(function (x) { return x.est; }) ? '. * sem emergência informada: plantio + ' + EMERG_APOS_PLANTIO + ' dias' : '') +
      (sem.length ? '. Sem plantio (fica ' + curta(W.data) + '): ' + sem.join(', ') : '') + '.';
    pintarWiz();
  }
  function entradaWiz(el) {
    var W = R.W, w = el.dataset.w, i = Number(el.dataset.i);
    if (w === 'faz') { W.faz = el.value; W.tal = []; ST.ult.faz = W.faz; gravar(); pintarWiz(); return; }
    if (w === 'copprod') {
      var rc = recDe(el.value); if (!rc) return;
      W.prods = cp(prodsDe(rc)).filter(function (p) { return p && p[0]; }); W.calda = dd(rc).calda || W.calda; W.tanque = dd(rc).tanque || W.tanque; W.modelo = '';
      pintarWiz(); toast('Copiado de ' + nomeRecCop(rc) + ': ' + W.prods.map(function (p) { return p[0]; }).join(' + ')); return;
    }
    if (w === 'prod') {
      var c = prodCat(el.value); W.prods[i][0] = el.value;
      if (c) { W.prods[i][1] = Number(c.dose) || 0; W.prods[i][2] = c.unidade || 'L/ha'; }
      pintarWiz(); return;
    }
    if (w === 'parte') {
      var tn = el.dataset.t, hv = numBR(el.value), tt = talhoesDe(fazDe(W.faz)).filter(function (x) { return x.nome === tn; })[0] || { ha: 0 };
      W.parte = W.parte || {};
      if (hv > 0 && hv < tt.ha) W.parte[tn] = Math.round(hv * 10) / 10; else delete W.parte[tn];
      pintarWiz(); return;
    }
    if (w === 'dose') { W.prods[i][1] = numBR(el.value); pintarWiz(); return; }
    if (w === 'un') { W.prods[i][2] = el.value; pintarWiz(); return; }
    if (w === 'calda') { W.calda = numBR(el.value) || 100; pintarWiz(); return; }
    if (w === 'tanque') { W.tanque = numBR(el.value) || 3000; pintarWiz(); return; }
    if (w === 'op') { if (el.value === '__outra') { W.opLivre = true; W.op = ''; pintarWiz(); var xo = document.querySelector('[data-w="oplivre"]'); if (xo) xo.focus(); return; } W.opLivre = false; W.op = el.value; return; }
    if (w === 'oplivre') { W.op = el.value; return; }
    if (w === 'dae') { aplicaDae(parseInt(el.value, 10)); return; }
    if (w === 'data') { var tinhaDae = W.dae; W.dae = 0; W.data = el.value; if (W.rep > 0 || tinhaDae) pintarWiz(); return; }
    if (w === 'resp') { W.resp = el.value; return; }
    if (w === 'safra') { W.safra = el.value; return; }
    if (w === 'obs') { W.obs = el.value; return; }
    if (w === 'mostrar') { W.mostrar = el.checked; pintarWiz(); return; }
    if (w === 'aplicrel') { W.aplicRel = el.checked; return; }
    if (w === 'repon') { W.repMan = true; W.rep = el.checked ? (W.rep || 14) : 0; W.total = el.checked ? Math.max(W.total, 2) : 1; pintarWiz(); return; }
    if (w === 'rep' || w === 'total' || w === 'aviso') {
      W.repMan = true; var v = parseInt(el.value, 10) || 0;
      W[w] = Math.max(w === 'aviso' ? 0 : 1, v); if (w === 'total' && W.total < 2) W.total = 2; pintarWiz();
    }
  }

  function cliqueWiz(a, v) {
    var W = R.W, p;
    if (a === 'wtog') { var k = W.tal.indexOf(v); if (k >= 0) W.tal.splice(k, 1); else W.tal.push(v); pintarWiz(); return true; }
    if (a === 'wtodos') { W.tal = talhoesDe(fazDe(W.faz)).map(function (t) { return t.nome; }); pintarWiz(); return true; }
    if (a === 'wlimpar') { W.tal = []; pintarWiz(); return true; }
    if (a === 'wresto') {
      var tw = talhoesDe(fazDe(W.faz)).filter(function (x) { return x.nome === v; })[0] || { ha: 0 };
      var jaw = outrasParte(W, v).reduce(function (s, o) { return s + o.ha; }, 0), rw = Math.round((tw.ha - jaw) * 10) / 10;
      W.parte = W.parte || {}; if (rw > 0 && rw < tw.ha) W.parte[v] = rw; else delete W.parte[v];
      pintarWiz(); return true;
    }
    if (a === 'wcult') {
      var nomes = ST.plantio.filter(function (r) { return r.fazenda_id === W.faz && (r.safra || '') === (W.safra || '') && r.cultura === v; }).map(function (r) { return r.talhao; });
      W.tal = talhoesDe(fazDe(W.faz)).map(function (t) { return t.nome; }).filter(function (n) { return nomes.indexOf(n) >= 0; }); pintarWiz(); return true;
    }
    if (a === 'wdae') { aplicaDae(Number(v)); return true; }
    if (a === 'wmodelo') { var m = MODELOS[v]; W.modelo = v; W.opLivre = false; W.op = m[0]; W.prods = cp(m[1]); pintarWiz(); return true; }
    if (a === 'wbranco') { W.modelo = ''; W.prods = []; pintarWiz(); return true; }
    if (a === 'waddprod') { W.prods.push(['', 1, 'L/ha']); pintarWiz(); return true; }
    if (a === 'wdel') { W.prods.splice(Number(v), 1); pintarWiz(); return true; }
    if (a === 'wmover') { p = v.split('|'); var i = Number(p[0]), j = i + Number(p[1]); if (j >= 0 && j < W.prods.length) { var x = W.prods[i]; W.prods[i] = W.prods[j]; W.prods[j] = x; pintarWiz(); } return true; }
    if (a === 'wdose') {
      p = v.split('|'); var q = W.prods[Number(p[0])], passo = q[1] >= 50 ? 10 : q[1] >= 5 ? 0.5 : q[1] >= 1 ? 0.1 : 0.05;
      q[1] = Math.max(0, Math.round((q[1] + Number(p[1]) * passo) * 100) / 100); pintarWiz(); return true;
    }
    if (a === 'wtanque') { W.tanque = Number(v); pintarWiz(); return true; }
    if (a === 'wprox') { wProx(); return true; }
    if (a === 'wvoltar') { W.passo--; pintarWiz(); topoRolagem(); return true; }
    if (a === 'wsalvar') { wSalvar(); return true; }
    if (a === 'padrao') { carregarPadrao().then(pintarWiz); return true; }
    if (a === 'novoprod') { modalProduto(null, function (pr) { W.prods.push([pr.nome, Number(pr.dose) || 1, pr.unidade || 'L/ha']); pintarWiz(); }); return true; }
    return false;
  }

  /* ----- catálogo de produtos ----- */
  async function carregarPadrao() {
    var ja = {}; ST.produtos.forEach(function (p) { ja[p.nome] = 1; });
    PADRAO.forEach(function (x) {
      if (ja[x[0]]) return;
      var pr = { id: novoId('pr'), nome: x[0], tipo: x[1], ingrediente: x[2], dose: x[3], unidade: x[4], intervalo_dias: x[5] };
      ST.produtos.push(pr); ST.fila.push({ rota: '/api/agro/produto', corpo: pr });
    });
    gravar(); if (navigator.onLine) await descarregar();
    toast('Lista inicial carregada');
  }

  function pintarCatalogo() {
    var h = '<button class="btn" data-a="pnovo">+ Novo produto</button>';
    if (!ST.produtos.length) h += '<div class="aviso" style="margin-top:10px">Catálogo vazio.</div><button class="btn secundario" data-a="padrao">Carregar lista inicial</button>';
    TIPOS.forEach(function (tp) {
      var l = ST.produtos.filter(function (p) { return (p.tipo || 'Outro') === tp; }); if (!l.length) return;
      h += '<h2>' + tp + '</h2>' + l.map(function (p) {
        return '<div class="lista-item" data-a="pedit" data-v="' + esc(p.id) + '"><div class="txt"><b>' + esc(p.nome) + '</b><span>' + esc(p.ingrediente || '') + '</span></div>' +
          '<span class="badge">' + doseTxt(Number(p.dose) || 0) + ' ' + esc(p.unidade) + (Number(p.intervalo_dias) ? ' · ' + p.intervalo_dias + ' d' : '') + '</span></div>';
      }).join('');
    });
    pintar(tR, 'Produtos', ST.produtos.length + ' no catálogo', '', h);
  }

  function modalProduto(p, depois) {
    var novo = !p; p = p || { id: novoId('pr'), nome: '', tipo: 'Fungicida', ingrediente: '', dose: 1, unidade: 'L/ha', intervalo_dias: 0 };
    var ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>' + (novo ? 'Novo produto' : 'Editar produto') + '</h3>' +
      '<div class="campo"><label>Nome</label><input id="pdNome" value="' + esc(p.nome) + '" placeholder="Ex.: Fungicida duplo mix"></div>' +
      '<div class="linha2"><div class="campo"><label>Tipo</label><select id="pdTipo">' + TIPOS.map(function (t) { return '<option' + (t === p.tipo ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label>Unidade</label><select id="pdUn">' + UNIDADES.map(function (u) { return '<option' + (u === p.unidade ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="campo"><label>Ingrediente ativo</label><input id="pdIng" value="' + esc(p.ingrediente) + '"></div>' +
      '<div class="linha2"><div class="campo"><label>Dose padrão</label><input id="pdDose" inputmode="decimal" value="' + String(p.dose).replace('.', ',') + '"></div>' +
      '<div class="campo"><label>Intervalo (dias)</label><input id="pdInt" inputmode="numeric" value="' + (Number(p.intervalo_dias) || '') + '" placeholder="só p/ sequências"></div></div>' +
      '<button class="btn" data-m="ok">Salvar</button>' + (novo ? '' : '<button class="btn perigo" data-m="del">Excluir produto</button>') + '<button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m === 'del') {
        if (!confirm('Excluir este produto do catálogo?')) return;
        ST.produtos = ST.produtos.filter(function (x) { return x.id !== p.id; }); gravar(); enfileirar('/api/agro/produto/apagar', { id: p.id }); ov.remove(); pintarRecs(); return;
      }
      if (m !== 'ok') return;
      var nome = $('#pdNome', ov).value.trim(); if (!nome) { toast('Informe o nome'); return; }
      var pr = { id: p.id, nome: nome, tipo: $('#pdTipo', ov).value, ingrediente: $('#pdIng', ov).value.trim(), dose: numBR($('#pdDose', ov).value), unidade: $('#pdUn', ov).value, intervalo_dias: Math.round(numBR($('#pdInt', ov).value)) };
      var i = ST.produtos.findIndex(function (x) { return x.id === p.id; });
      if (i >= 0) ST.produtos[i] = pr; else ST.produtos.push(pr);
      gravar(); enfileirar('/api/agro/produto', pr); ov.remove();
      if (depois) depois(pr); else pintarRecs();
    };
  }

  /* ----- cliques das recomendações ----- */
  function cliqueRecs(a, v, alvo) {
    if (R.view === 'wiz' && cliqueWiz(a, v)) return;
    if (a === 'voltar') {
      if (R.view === 'wiz') {
        if (!confirm('Descartar esta recomendação?')) return;
        R.view = R.W && (R.W.id || R.W.copia) ? 'det' : 'lista'; R.W = null; pintarRecs(); return;
      }
      if (R.view === 'copiar') { R.view = 'det'; pintarRecs(); return; }
      if (R.view === 'det' || R.view === 'prods' || R.view === 'cal') { R.view = (R.view === 'det' && R.de === 'cal') ? 'cal' : 'lista'; R.de = ''; pintarRecs(); return; }
      return;
    }
    if (a === 'aba') { R.view = v; pintarRecs(); topoRolagem(); return; }
    // estoque: entrada de produto, produto (nome, excluir, entradas) e editar uma entrada
    if (a === 'entrada') { modalEntrada(null, null); return; }
    if (a === 'expest') {   // exportar o estoque (PDF ou planilha)
      if (!window.PlanoPDF || !window.PlanoPDF.exportarEstoque) { toast('Gerador de PDF ainda carregando, tente de novo'); return; }
      var de = dadosEstoque(R.faz);
      (AG.logo ? Promise.resolve() : agPerfil().catch(function () {})).then(function () { de.logo = AG.logo; de.empresa = AG.emp && AG.emp.empresa; PlanoPDF.exportarEstoque(de, toast); });
      return;
    }
    if (a === 'prodest') { modalProdEstoque(v); return; }
    if (a === 'editent') { modalEntrada((ST.estoque || []).filter(function (x) { return x.id === v; })[0], null); return; }
    if (a === 'calsel') { R.sel = v; pintarCalendario(); return; }
    if (a === 'calmes') { R.cm += Number(v); if (R.cm < 0) { R.cm = 11; R.cy--; } if (R.cm > 11) { R.cm = 0; R.cy++; } pintarCalendario(); return; }
    if (a === 'filtro') { R.filtro = v; pintarRecs(); return; }
    if (a === 'nova') { R.W = novoW(R.faz === '*' ? (fazDoProd(R.prod)[0] || {}).id || '' : R.faz); R.view = 'wiz'; pintarRecs(); topoRolagem(); return; }
    if (a === 'abrirrec') { R.de = R.view; R.id = v; R.view = 'det'; pintarRecs(); topoRolagem(); return; }
    if (a === 'catalogo') { R.view = 'prods'; pintarRecs(); return; }
    if (a === 'padrao') { carregarPadrao().then(pintarRecs); return; }
    if (a === 'pnovo') { modalProduto(null, null); return; }
    if (a === 'pedit') { modalProduto(ST.produtos.filter(function (x) { return x.id === v; })[0], null); return; }
    if (a === 'aplicar') { modalAplicar(v); return; }
    if (a === 'desfazer') {
      // aplicado pelo operador (portal): guarda qual marca foi desfeita, senão ela voltaria do servidor
      var r = recDe(R.id), dx = dd(r);
      if (dx.feitoPorId && dx.feitoPorId[v]) { dx.desfeitos = (dx.desfeitos && !Array.isArray(dx.desfeitos)) ? dx.desfeitos : {}; dx.desfeitos[v] = dx.feitoPorId[v]; delete dx.feitoPorId[v]; }
      if (dx.feitoPor) delete dx.feitoPor[v];
      delete dx.feito[v]; salvarRecLocal(r); pintarOrdem(); return;
    }
    if (a === 'editarrec') { R.W = wDeRec(recDe(R.id)); R.view = 'wiz'; pintarRecs(); topoRolagem(); return; }
    if (a === 'copiarrec') { R.copFaz = ''; R.view = 'copiar'; pintarRecs(); topoRolagem(); return; }
    if (a === 'copiarok') {
      var rc = recDe(R.id); if (!rc || !R.copFaz) return;
      R.W = wCopia(rc, R.copFaz); R.view = 'wiz'; pintarRecs(); topoRolagem(); return;
    }
    if (a === 'excluirrec') {
      if (!confirm('Excluir esta recomendação? Isso também tira do relatório do cliente.')) return;
      var id = R.id; ST.recs = ST.recs.filter(function (x) { return x.id !== id; }); gravar(); enfileirar('/api/agro/rec/apagar', { id: id });
      R.view = 'lista'; pintarRecs(); return;
    }
    if (a === 'prog') {
      var pr = v.split('|'), o = recDe(pr[0]); if (!o) return;
      var od = dd(o), tl = talDe(o).filter(function (t) { return feitoDe(o)[t] && !proxDe(o)[t] && venc(o, t) === pr[1]; });
      var W = novoW(o.fazenda_id);
      W.safra = o.safra || W.safra; W.tal = tl.slice(); W.op = o.operacao; W.data = pr[1] < hoje() ? hoje() : pr[1]; W.rep = Number(od.rep) || 0; W.total = Number(od.total) || 1;
      W.aviso = od.aviso == null ? 3 : Number(od.aviso); W.repMan = true; W.num = (Number(od.num) || 1) + 1; W.calda = od.calda || 100; W.tanque = od.tanque || 3000;
      W.resp = od.resp || ''; W.mostrar = !!o.mostrar; W.origem = { id: o.id, tal: tl.slice() }; W.passo = 2;
      W.parte = {}; tl.forEach(function (n) { if (od.parte && od.parte[n]) W.parte[n] = od.parte[n]; });
      R.W = W; R.view = 'wiz'; pintarRecs(); topoRolagem();
    }
  }
  function mudancaRecs(el) {
    if (R.view === 'wiz' && el.dataset.w) { entradaWiz(el); return; }
    if (el.dataset.c === 'prod') { trocaProd(R, el.value); pintarRecs(); return; }
    if (el.dataset.c === 'faz') { R.faz = el.value; R.eraTodas = false; if (R.faz !== '*') { ST.ult.faz = R.faz; gravar(); } pintarRecs(); return; }
    if (el.dataset.c === 'copfaz') { R.copFaz = el.value; return; }
    if (el.dataset.a === 'mostrar') { var r = recDe(R.id); r.mostrar = el.checked; salvarRecLocal(r); toast(el.checked ? 'Vai aparecer no relatório do cliente' : 'Escondida do relatório do cliente'); pintarRecs(); }
    if (el.dataset.a === 'aplicrel') { var ra = recDe(R.id), da = dd(ra); da.aplicRel = el.checked; salvarRecLocal(ra); toast(el.checked ? 'Depois de aplicada, continua no relatório do cliente' : 'Depois de aplicada, sai do relatório do cliente'); }
  }


  /* ---------------- aviso de novidade no painel ---------------- */
  function nvA() { var o = {}; try { o = JSON.parse(localStorage.getItem('agro_novo_adm') || '{}'); } catch (e) { o = {}; } return o; }
  function tagsNovo() {
    var o = nvA();
    [['abaPlantio', 'plantio'], ['abaRecs', 'recs'], ['abaModulos', 'modulos']].forEach(function (x) {
      var b = document.getElementById(x[0]); if (b) b.classList.toggle('ag-nova-aba', !o[x[1]]);
    });
  }
  function marcaNvA(k) { var o = nvA(); if (!o[k]) { o[k] = true; try { localStorage.setItem('agro_novo_adm', JSON.stringify(o)); } catch (e) { /* sem espaço */ } } tagsNovo(); }
  function avisoNovoAdm() {
    tagsNovo();
    var o = nvA(); if (o.aviso || document.getElementById('agNovo')) return;
    var d = document.createElement('div'); d.id = 'agNovo'; d.className = 'ag-novo';
    d.innerHTML = '<div class="ag-novo-card"><div class="ag-novo-ic">🌱</div><h3>Novidade no painel!</h3>' +
      '<p>Duas abas novas: <b>Plantio</b> (cultura, variedade, datas e sementes de cada talhão) e <b>Recomendações</b> (lista, calendário e catálogo de produtos).</p>' +
      '<p class="ag-novo-como">Em <b>Módulos</b> você escolhe quais contas enxergam cada uma. No app de campo elas aparecem em <b>🗺️ Mapa</b>.</p>' +
      '<button class="btn" id="agNovoOk">Entendi</button></div>';
    document.body.appendChild(d);
    document.getElementById('agNovoOk').onclick = function () { o.aviso = true; try { localStorage.setItem('agro_novo_adm', JSON.stringify(o)); } catch (e) { /* sem espaço */ } d.remove(); };
  }

  /* ---------------- custo × produção ----------------
     Gasto = produtos das recomendações marcadas como aplicadas (dose × área) × preço médio das entradas
     do estoque daquela fazenda. Produção = sacas/ha lançadas na colheita do app. */
  var CP = { safra: '', dados: null };
  var CP_CULT = { soja: 'Soja', milho: 'Milho', algodao: 'Algodão', feijao: 'Feijão', sorgo: 'Sorgo', trigo: 'Trigo', outra: 'Outra' };
  function cpBRL(v) { return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function cpN(v, d) { return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function cpPrecos() { try { return JSON.parse(localStorage.getItem('vsl-preco-saca') || '{}') || {}; } catch (e) { return {}; } }
  function cpNum(s) { var n = Number(String(s || '').replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : 0; }
  async function agroCusto() {
    var box = document.getElementById('agCusto'); if (!box) return;
    try { CP.dados = await api('/api/agro/comparativo' + (CP.safra ? '?safra=' + encodeURIComponent(CP.safra) : '')); CP.safra = CP.dados.safra || ''; }
    catch (e) { box.innerHTML = '<div class="aviso">Não foi possível carregar: ' + esc(e.message) + '</div>'; return; }
    pintarCusto();
  }
  function pintarCusto() {
    var box = document.getElementById('agCusto'), D = CP.dados || { fazendas: [], safras: [] }, pr = cpPrecos();
    var culturas = {};
    D.fazendas.forEach(function (f) { f.talhoes.forEach(function (t) { if (t.cultura) culturas[t.cultura] = 1; }); });
    var h = '<div class="cp-topo"><div><label>Safra</label><select id="cpSafra">' + (D.safras.length ? D.safras : [CP.safra]).map(function (s) {
      return '<option' + (s === CP.safra ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      Object.keys(culturas).filter(function (c) { return c !== 'pastagem' && c !== 'pousio'; }).map(function (c) {
        return '<div><label>Preço da saca · ' + esc(CP_CULT[c] || c) + '</label><input data-preco="' + esc(c) + '" inputmode="decimal" placeholder="R$" value="' + (pr[c] ? String(pr[c]).replace('.', ',') : '') + '"></div>';
      }).join('') + '</div>' +
      '<p class="nota" style="margin:-4px 0 12px">Gasto = produtos das recomendações já aplicadas (dose × área) × preço médio das entradas do estoque de cada fazenda. ' +
      'Produção = sacas/ha de cada talhão na aba 🌾 Colheita (cargas do romaneio ou a média digitada; o gerente também lança no app da fazenda). Com o preço da saca, aparece o custo em sacas e o resultado.</p>';
    if (!D.fazendas.length) h += '<div class="aviso">Nada para comparar nesta safra ainda: marque recomendações como aplicadas, lance entradas no estoque e a colheita dos talhões.</div>';
    D.fazendas.forEach(function (f) {
      var tot = { ha: 0, custo: 0, sc: 0, haCol: 0, rec: 0, haRec: 0 };
      var maxCha = Math.max.apply(null, f.talhoes.map(function (t) { return t.custo_ha || 0; }).concat([1]));
      var linhas = f.talhoes.map(function (t) {
        var p = pr[t.cultura] || 0, cs = p && t.custo_ha ? t.custo_ha / p : 0, res = p && t.sc_ha ? t.sc_ha * p - t.custo_ha : null;
        tot.ha += t.ha; tot.custo += t.custo;
        if (t.sc_ha) { tot.sc += t.producao_sc; tot.haCol += t.ha; }
        if (res !== null) { tot.rec += t.producao_sc * p; tot.haRec += t.ha; }
        return '<tr><td><b>' + esc(t.nome) + '</b></td><td style="text-align:left">' + esc(CP_CULT[t.cultura] || t.cultura || '—') + '</td><td>' + cpN(t.ha, 1) + '</td>' +
          '<td>' + (t.aplicacoes || '—') + '</td><td>' + (t.custo ? cpBRL(t.custo) : '<span class="cp-sem">—</span>') + '</td>' +
          '<td>' + (t.custo_ha ? cpBRL(t.custo_ha) : '<span class="cp-sem">—</span>') + '</td>' +
          '<td><div class="cp-barra"><i style="width:' + Math.round((t.custo_ha || 0) / maxCha * 100) + '%"></i></div></td>' +
          '<td>' + (t.sc_ha ? cpN(t.sc_ha, 1) : '<span class="cp-sem">—</span>') + '</td><td>' + (t.sc_ha ? cpN(t.producao_sc) : '<span class="cp-sem">—</span>') + '</td>' +
          '<td>' + (cs ? cpN(cs, 1) + ' sc' : '<span class="cp-sem">—</span>') + '</td>' +
          '<td>' + (res === null ? '<span class="cp-sem">—</span>' : '<span class="' + (res >= 0 ? 'cp-pos' : 'cp-neg') + '">' + cpBRL(res) + '</span>') + '</td></tr>';
      }).join('');
      var chaMed = tot.ha ? tot.custo / tot.ha : 0, scMed = tot.haCol ? tot.sc / tot.haCol : 0;
      var custoColhido = 0; f.talhoes.forEach(function (t) { if (t.sc_ha && pr[t.cultura]) custoColhido += t.custo; });
      var resTot = tot.haRec ? tot.rec - custoColhido : null;
      h += '<div class="cp-faz"><h3>' + esc(f.nome) + '</h3><div class="sub">' + esc([f.produtor, f.conta].filter(Boolean).join(' · ')) + '</div>' +
        '<div class="cp-kpis"><div><b>' + cpBRL(tot.custo) + '</b><span>gasto em produtos</span></div><div><b>' + cpBRL(chaMed) + '</b><span>custo médio por ha</span></div>' +
        '<div><b>' + (scMed ? cpN(scMed, 1) + ' sc/ha' : '—') + '</b><span>produtividade média' + (tot.haCol ? ' (' + cpN(tot.haCol, 1) + ' ha colhidos)' : '') + '</span></div>' +
        '<div><b>' + (tot.sc ? cpN(tot.sc) + ' sc' : '—') + '</b><span>produção total</span></div>' +
        (resTot === null ? '' : '<div><b class="' + (resTot >= 0 ? 'cp-pos' : 'cp-neg') + '">' + cpBRL(resTot) + '</b><span>receita − gasto (talhões colhidos)</span></div>') + '</div>' +
        '<table><tr><th>Talhão</th><th style="text-align:left">Cultura</th><th>Área (ha)</th><th>Aplicações</th><th>Gasto</th><th>Gasto/ha</th><th></th><th>sc/ha</th><th>Produção (sc)</th><th>Custo em sc/ha</th><th>Resultado/ha</th></tr>' +
        linhas + '<tr class="tot"><td>Total</td><td></td><td>' + cpN(tot.ha, 1) + '</td><td></td><td>' + cpBRL(tot.custo) + '</td><td>' + cpBRL(chaMed) + '</td><td></td>' +
        '<td>' + (scMed ? cpN(scMed, 1) : '—') + '</td><td>' + (tot.sc ? cpN(tot.sc) : '—') + '</td><td></td><td></td></tr></table>' +
        (f.sem_preco.length ? '<div class="cp-aviso">Sem preço no estoque desta fazenda (o gasto deles não entrou): <b>' + esc(f.sem_preco.join(', ')) + '</b>. Lance uma entrada com valor no app (Recomendações → 📦 Estoque).</div>' : '') +
        '</div>';
    });
    box.innerHTML = h;
    var sel = document.getElementById('cpSafra'); if (sel) sel.onchange = function () { CP.safra = sel.value; agroCusto(); };
    box.querySelectorAll('[data-preco]').forEach(function (inp) {
      inp.onchange = function () { var o = cpPrecos(); var v = cpNum(inp.value); if (v) o[inp.dataset.preco] = v; else delete o[inp.dataset.preco]; try { localStorage.setItem('vsl-preco-saca', JSON.stringify(o)); } catch (e) {} pintarCusto(); };
    });
  }

  /* ---------------- 🌾 Colheita: cargas do dia (romaneio) por talhão, o mesmo que o gerente lança no app da fazenda ---------------- */
  var CL = { prod: '', faz: '', safra: '', dados: null, chave: '', aberto: '', erro: '' };
  function clPadrao(b, u, i) { var kg = b || 0; if (u > 14) kg = kg * (100 - u) / 86; if (i > 1) kg = kg * (1 - (i - 1) / 100); return Math.max(0, kg); }
  function clKg(v) { return fmt(Math.round(v), 0) + ' kg'; }
  async function agroColheita() {
    var box = document.getElementById('agColheita'); if (!box) return;
    if (!CL.faz || !fazDe(CL.faz)) { CL.faz = fazPadrao(); CL.prod = produtorDe(fazDe(CL.faz)); }
    if (!CL.safra) CL.safra = safraPadrao();
    if (!CL.faz) { box.innerHTML = '<div class="aviso">Nenhuma fazenda com talhões. Importe o KML em Produtores e fazendas.</div>'; return; }
    var k = CL.faz + '|' + CL.safra;
    if (CL.chave !== k) { CL.dados = null; CL.aberto = ''; pintarColheita(); }
    try { var r = await api('/api/agro/romaneio?fazenda_id=' + encodeURIComponent(CL.faz) + '&safra=' + encodeURIComponent(CL.safra || '')); CL.dados = r; CL.erro = ''; if (!CL.safra) CL.safra = r.safra || ''; CL.chave = CL.faz + '|' + CL.safra; }
    catch (e) { CL.erro = e.message; CL.chave = k; }
    pintarColheita();
  }
  function clTalhoes() {
    var f = fazDe(CL.faz), D = CL.dados || { romaneios: [], colheita: [] }, col = {}, T = {}, out = [];
    (D.colheita || []).forEach(function (c) { if (Number(c.sc_ha) > 0) col[c.talhao] = c; });
    talhoesDe(f).forEach(function (t) { T[t.nome] = { nome: t.nome, ha: t.ha || 0, cargas: [], bruto: 0, liq: 0, um: 0, col: col[t.nome] || null }; out.push(T[t.nome]); });
    (D.romaneios || []).forEach(function (c) { var t = T[c.talhao]; if (!t) return; t.cargas.push(c); t.bruto += c.bruto; t.liq += c.liquido; t.um += c.umidade * c.bruto; });
    return out.sort(function (a, b) { return String(a.nome).localeCompare(String(b.nome), 'pt-BR', { numeric: true }); });
  }
  function pintarColheita() {
    var box = document.getElementById('agColheita'); if (!box) return;
    var L = clTalhoes(), haTot = 0, haCol = 0, scCol = 0, liq = 0, bruto = 0, extra = 0, nCol = 0, nCg = 0, umP = 0;
    L.forEach(function (t) {
      haTot += t.ha; liq += t.liq; bruto += t.bruto; umP += t.um; nCg += t.cargas.length;
      if (t.col) { nCol++; haCol += t.ha; scCol += Number(t.col.sc_ha) * t.ha; if (!t.cargas.length) extra += Number(t.col.sc_ha) * t.ha; }
    });
    var h = '<div class="ag-hd"><div class="info"><h1>Colheita dos talhões</h1><p>' + (L.length ? nCol + ' de ' + L.length + ' talhões colhidos' : '') + '</p></div></div>' +
      '<div class="cp-topo"><div><label>Produtor</label><select id="clProd">' + opcoesProd(CL.prod) + '</select></div>' +
      '<div><label>Fazenda</label><select id="clFaz">' + opcoesFaz(CL.faz, CL.prod) + '</select></div>' +
      '<div><label>Safra</label><select id="clSafra">' + opcoesSafra(CL.safra) + '</select></div></div>';
    if (CL.erro) h += '<div class="aviso">Não foi possível carregar: ' + esc(CL.erro) + '</div>';
    else if (!CL.dados) h += '<div class="aviso">Carregando…</div>';
    else {
      h += '<div class="cp-faz"><div class="cp-kpis"><div><b>' + (haCol ? fmt(scCol / haCol, 1) + ' sc/ha' : '—') + '</b><span>média líquida (talhões colhidos)</span></div>' +
        '<div><b>' + fmt(liq / 60 + extra, 0) + ' sc</b><span>líquido</span></div>' +
        '<div><b>' + clKg(bruto) + '</b><span>bruto</span></div>' +
        '<div><b>' + (bruto ? fmt((1 - liq / bruto) * 100, 1) + '%' : '—') + '</b><span>desconto médio</span></div>' +
        '<div><b>' + (haTot ? fmt(haCol / haTot * 100, 0) + '%' : '—') + '</b><span>da área colhida (' + fmt(haCol, 1) + ' de ' + fmt(haTot, 1) + ' ha)</span></div></div>' +
        '<table class="cl-tab"><tr><th>Talhão</th><th>Área</th><th style="text-align:left">Situação</th><th>Cargas</th><th>Bruto (kg)</th><th>Umid. méd.</th><th>Desconto</th><th>Líquido (sc)</th><th>sc/ha</th><th></th></tr>' +
        L.map(function (t) {
          var sit = t.col ? '<span class="cl-ok">colhido ' + curta(t.col.data) + '</span>' : t.cargas.length ? '<span class="cl-and">colhendo</span>' : '<span class="cp-sem">—</span>';
          var lin = '<tr class="cl-lin' + (CL.aberto === t.nome ? ' on' : '') + '" data-cl="abrir" data-v="' + esc(t.nome) + '"><td><b>' + esc(t.nome) + '</b></td><td>' + fmt(t.ha, 1) + '</td><td style="text-align:left">' + sit + '</td>' +
            '<td>' + (t.cargas.length || '—') + '</td><td>' + (t.bruto ? fmt(t.bruto, 0) : '—') + '</td><td>' + (t.bruto ? fmt(t.um / t.bruto, 1) + '%' : '—') + '</td>' +
            '<td>' + (t.bruto ? fmt((1 - t.liq / t.bruto) * 100, 1) + '%' : '—') + '</td><td>' + (t.liq ? fmt(t.liq / 60, 0) : t.col ? fmt(t.col.sc_ha * t.ha, 0) : '—') + '</td>' +
            '<td><b>' + (t.col ? fmt(t.col.sc_ha, 1) : '—') + '</b></td><td><button class="cl-mais" data-cl="carga" data-v="' + esc(t.nome) + '" title="Lançar carga">🚛＋</button></td></tr>';
          if (CL.aberto !== t.nome) return lin;
          var cg = t.cargas.slice().reverse().map(function (c) {
            var d = c.bruto ? (1 - c.liquido / c.bruto) * 100 : 0;
            return '<div class="cl-cg"><div><b>' + curta(c.data) + (c.placa ? ' · ' + esc(c.placa) : '') + (c.destino ? ' · ' + esc(c.destino) : '') + (c.numero ? ' · nº ' + esc(c.numero) : '') + '</b>' +
              '<small>' + clKg(c.bruto) + ' → ' + clKg(c.liquido) + ' · ' + fmt(c.liquido / 60, 1) + ' sc · ' + (c.modo === 'armazem' ? 'desc. armazém ' : 'regra padrão ') + fmt(d, 1) + '% · umid. ' + fmt(c.umidade, 1) + '%' +
              (c.impureza ? ' · imp. ' + fmt(c.impureza, 1) + '%' : '') + (c.por ? ' · ' + esc(c.por) : '') + '</small></div><button class="cl-del" data-cl="apagar" data-v="' + esc(c.id) + '">apagar</button></div>';
          }).join('');
          return lin + '<tr class="cl-det"><td colspan="10">' + (cg || '<div class="cp-sem" style="padding:4px 0">Nenhuma carga lançada neste talhão.</div>') +
            '<div class="cl-acoes">' + (t.col ? (t.col.fonte === 'romaneio' ? '<button class="btn secundario" data-cl="reabrir" data-v="' + esc(t.nome) + '">Reabrir talhão</button>' : '')
              : t.cargas.length ? '<button class="btn" data-cl="fechar" data-v="' + esc(t.nome) + '">✔ Terminar a colheita do talhão</button>' : '') +
            '<span class="cl-man">ou só a média: <input id="clMan" inputmode="decimal" placeholder="sc/ha" value="' + (t.col && t.col.fonte !== 'romaneio' ? String(t.col.sc_ha).replace('.', ',') : '') + '"><button class="btn secundario" data-cl="manual" data-v="' + esc(t.nome) + '">Salvar sc/ha</button></span></div></td></tr>';
        }).join('') +
        '<tr class="tot"><td>Total</td><td>' + fmt(haTot, 1) + '</td><td></td><td>' + (nCg || '—') + '</td><td>' + (bruto ? fmt(bruto, 0) : '—') + '</td><td>' + (bruto ? fmt(umP / bruto, 1) + '%' : '—') + '</td>' +
        '<td>' + (bruto ? fmt((1 - liq / bruto) * 100, 1) + '%' : '—') + '</td><td>' + (liq || extra ? fmt(liq / 60 + extra, 0) : '—') + '</td><td>' + (haCol ? fmt(scCol / haCol, 1) : '—') + '</td><td></td></tr></table></div>' +
        '<p class="nota">🚛＋ lança uma carga (o mesmo formulário do gerente no app da fazenda). Toque no talhão para ver as cargas, apagar, terminar a colheita ou digitar só a média de sc/ha. ' +
        'Ao terminar, a soma do líquido vira a produtividade do talhão no Custo × produção e no relatório.</p>';
    }
    box.innerHTML = h;
    var sp = document.getElementById('clProd'); if (sp) sp.onchange = function () { trocaProd(CL, sp.value); agroColheita(); };
    var sf = document.getElementById('clFaz'); if (sf) sf.onchange = function () { CL.faz = sf.value; ST.ult.faz = CL.faz; agroColheita(); };
    var ss = document.getElementById('clSafra'); if (ss) ss.onchange = function () { CL.safra = ss.value; agroColheita(); };
    box.onclick = function (ev) {
      var n = ev.target.closest('[data-cl]'); if (!n || n.tagName === 'INPUT') return;
      var a = n.dataset.cl, v = n.dataset.v;
      if (a === 'abrir') { if (ev.target.closest('.cl-det')) return; CL.aberto = CL.aberto === v ? '' : v; pintarColheita(); return; }
      ev.stopPropagation();
      if (a === 'carga') modalCarga(v);
      else if (a === 'apagar') { if (confirm('Apagar esta carga?')) clEnviar('/apagar', { id: v }, 'Carga apagada'); }
      else if (a === 'fechar') { if (confirm('Terminar a colheita do ' + v + '? A soma das cargas vira a produtividade (sc/ha).')) clEnviar('/fechar', { talhao: v, fechar: true }, function (r) { return '✔ ' + v + ' · ' + fmt(r && r.sc_ha, 1) + ' sc/ha'; }); }
      else if (a === 'reabrir') clEnviar('/fechar', { talhao: v, fechar: false }, 'Talhão reaberto');
      else if (a === 'manual') {
        var sc = numBR((document.getElementById('clMan') || {}).value);
        api('/api/agro/colheita', { fazenda_id: CL.faz, safra: CL.safra, talhoes: [{ talhao: v, sc_ha: sc, data: hoje() }] })
          .then(function () { toast(sc ? '✔ ' + v + ' · ' + fmt(sc, 1) + ' sc/ha' : 'Colheita do ' + v + ' tirada'); agroColheita(); }, function (e) { toast(e.message); });
      }
    };
  }
  async function clEnviar(rota, corpo, msg) {
    var r = null;
    try { r = await api('/api/agro/romaneio' + rota, Object.assign({ fazenda_id: CL.faz, safra: CL.safra }, corpo)); }
    catch (e) { toast(e.message); return null; }
    if (msg) toast(typeof msg === 'function' ? msg(r) : msg);
    await agroColheita();
    return r;
  }
  function modalCarga(talIni) {
    var f = fazDe(CL.faz), D = CL.dados || {}, dest = D.destinos || [], ult = (D.romaneios || []).slice(-1)[0];
    var st = { modo: 'padrao', reg: novoId('r') };
    var ov = document.createElement('div'); ov.className = 'ag-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>🚛 Lançar carga</h3><div class="ag-dica" style="margin-top:-4px">' + esc(f ? f.nome : '') + ' · Safra ' + esc(CL.safra) + '</div>' +
      '<div class="linha2"><div class="campo"><label>Data</label><input type="date" id="cgData" value="' + hoje() + '"></div>' +
      '<div class="campo"><label>Talhão</label><select id="cgTal">' + talhoesDe(f).map(function (t) { return '<option' + (t.nome === talIni ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="ag-g3" style="margin-top:0"><div class="campo"><label>Placa</label><input id="cgPlaca" placeholder="QBX-4C21"></div>' +
      '<div class="campo"><label>Nº romaneio</label><input id="cgNum" inputmode="numeric"></div>' +
      '<div class="campo"><label>Destino</label><input id="cgDest" list="cgDestL" value="' + esc((ult && ult.destino) || '') + '"></div></div>' +
      '<datalist id="cgDestL">' + dest.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
      '<div class="campo"><label>Peso bruto (kg)</label><input id="cgBruto" inputmode="decimal" placeholder="ex.: 38540"></div>' +
      '<div class="linha2"><div class="campo"><label>Umidade (%)</label><input id="cgUmid" inputmode="decimal" placeholder="ex.: 16,8"></div>' +
      '<div class="campo"><label>Impureza (%)</label><input id="cgImp" inputmode="decimal" placeholder="ex.: 1,6"></div></div>' +
      '<div class="campo"><label>Desconto</label><div class="ag-moeda"><button type="button" data-cm="padrao" class="on">Regra padrão</button><button type="button" data-cm="armazem">Líquido do armazém</button></div></div>' +
      '<div class="campo" id="cgLiqBox" hidden><label>Peso líquido do romaneio (kg)</label><input id="cgLiq" inputmode="decimal"></div>' +
      '<div class="cl-calc" id="cgCalc"></div>' +
      '<button class="btn" data-m="ok">✔ Salvar carga</button><button class="btn secundario" data-m="outra">Salvar e lançar outra</button><button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    var q = function (s) { return $(s, ov); };
    function vals() { return { b: numBR(q('#cgBruto').value), u: numBR(q('#cgUmid').value), i: numBR(q('#cgImp').value), l: numBR(q('#cgLiq').value) }; }
    function calc() {
      var x = vals(), el = q('#cgCalc');
      if (!(x.b > 0)) { el.innerHTML = ''; return; }
      var seco = x.u > 14 ? x.b * (100 - x.u) / 86 : x.b, pad = clPadrao(x.b, x.u, x.i);
      var lin = function (a, b, c) { return '<div class="' + (c || '') + '"><span>' + a + '</span><b>' + b + '</b></div>'; };
      var h = lin('Peso bruto', clKg(x.b));
      if (st.modo === 'padrao') {
        if (x.u > 14) h += lin('Umidade ' + fmt(x.u, 1) + '% (padrão 14%)', '− ' + clKg(x.b - seco));
        if (x.i > 1) h += lin('Impureza ' + fmt(x.i, 1) + '% (padrão 1%)', '− ' + clKg(seco - pad));
        h += lin('Líquido', clKg(pad) + ' · ' + fmt(pad / 60, 1) + ' sc', 'tot') + lin('Desconto total', clKg(x.b - pad) + ' (' + fmt((1 - pad / x.b) * 100, 1) + '%)');
      } else if (x.l > 0) {
        h += lin('Desconto do armazém', '− ' + clKg(x.b - x.l) + ' (' + fmt((1 - x.l / x.b) * 100, 1) + '%)') + lin('Líquido', clKg(x.l) + ' · ' + fmt(x.l / 60, 1) + ' sc', 'tot') + lin('Pela regra padrão seria', clKg(pad));
        if (x.l > x.b) h += '<div class="cl-alerta">O líquido não pode ser maior que o peso bruto.</div>';
        else if (pad - x.l >= 1) h += '<div class="cl-alerta">⚠️ O armazém descontou ' + clKg(pad - x.l) + ' (' + fmt((pad - x.l) / 60, 1) + ' sc) a mais que a regra padrão nesta carga.</div>';
      }
      el.innerHTML = h;
    }
    ['#cgBruto', '#cgUmid', '#cgImp', '#cgLiq'].forEach(function (s) { q(s).addEventListener('input', calc); });
    ov.querySelectorAll('[data-cm]').forEach(function (b) { b.onclick = function () {
      st.modo = b.dataset.cm; ov.querySelectorAll('[data-cm]').forEach(function (o) { o.classList.toggle('on', o === b); });
      q('#cgLiqBox').hidden = st.modo !== 'armazem'; calc();
    }; });
    async function salvar(outra) {
      var x = vals(), t = q('#cgTal').value;
      if (!(x.b >= 100)) { q('#cgBruto').focus(); toast('Informe o peso bruto em kg'); return; }
      if (st.modo === 'armazem' && !(x.l > 0 && x.l <= x.b)) { q('#cgLiq').focus(); toast('Informe o líquido do romaneio (até o peso bruto)'); return; }
      ov.querySelectorAll('.btn').forEach(function (b) { b.disabled = true; });
      var r = await clEnviar('', { talhao: t, data: q('#cgData').value, placa: q('#cgPlaca').value, numero: q('#cgNum').value, destino: q('#cgDest').value,
        bruto: x.b, umidade: x.u, impureza: x.i, modo: st.modo, liquido: st.modo === 'armazem' ? x.l : '', reg_id: st.reg },
        function (r) { return '✔ Carga lançada: ' + t + ' · ' + fmt((r && r.liquido) / 60, 1) + ' sc'; });
      ov.querySelectorAll('.btn').forEach(function (b) { b.disabled = false; });
      if (!r) return;
      if (!outra) { ov.remove(); return; }
      st.reg = novoId('r');
      ['#cgPlaca', '#cgNum', '#cgBruto', '#cgUmid', '#cgImp', '#cgLiq'].forEach(function (s) { q(s).value = ''; });
      calc(); q('#cgBruto').focus();
    }
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) ov.remove();
      else if (m === 'ok') salvar(false);
      else if (m === 'outra') salvar(true);
    };
  }

  /* ---------------- acessos da fazenda e do operador (amvs.ia.br/portal) ---------------- */
  var ACS = [];
  var TIPO_AC = { fazenda: 'Fazenda (acompanha)', operador: 'Operador / encarregado' };
  async function agroAcessos() {
    var box = document.getElementById('agAcessos'); if (!box) return;
    try { ACS = (await api('/api/acessos')).acessos || []; } catch (e) { box.innerHTML = '<div class="aviso">' + esc(e.message) + '</div>'; return; }
    if (!CAD.fazendas.length) { try { await baixar(); } catch (e) {} }
    pintarAcessos();
  }
  function nomeFaz(id) { var f = CAD.fazendas.filter(function (x) { return x.id === id; })[0]; return f ? f.nome : '?'; }
  function linkPortal() { return location.origin + '/portal'; }
  function pintarAcessos() {
    var box = document.getElementById('agAcessos');
    var h = '<div class="ac-topo">Crie um login para a <b>fazenda</b> (o produtor ou gerente acompanha aplicações, mapas de área e variedade, evolução do plantio, estoque e custo por talhão) ' +
      'ou para o <b>operador do pulverizador / encarregado</b> (vê as aplicações e marca o que aplicou — aparece na hora no app como aplicado). ' +
      'Eles entram em <a href="' + esc(linkPortal()) + '" target="_blank">' + esc(linkPortal().replace(/^https?:\/\//, '')) + '</a>.</div>' +
      '<button class="btn" id="acNovo" style="max-width:260px">+ Novo acesso</button><div style="height:10px"></div>';
    if (!ACS.length) h += '<div class="aviso">Nenhum acesso criado ainda.</div>';
    else h += '<div class="ac-lista"><table><tr><th>Nome</th><th>Login</th><th>Tipo</th><th>Fazendas</th><th>Último acesso</th><th></th></tr>' + ACS.map(function (a) {
      return '<tr' + (a.ativo ? '' : ' style="opacity:.5"') + '><td><b>' + esc(a.nome || '—') + '</b>' + (a.ativo ? '' : '<br><span class="peq">desativado</span>') + '</td><td>' + esc(a.login) + '</td>' +
        '<td><span class="ac-tipo' + (a.papel === 'operador' ? ' op' : '') + '">' + esc(TIPO_AC[a.papel] || a.papel) + '</span></td>' +
        '<td>' + a.fazendas.map(function (id) { return esc(nomeFaz(id)); }).join('<br>') + '</td>' +
        '<td>' + (a.ultimo_acesso ? esc(new Date(a.ultimo_acesso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })) : '<span class="peq">nunca entrou</span>') + '</td>' +
        '<td style="white-space:nowrap"><button class="selo" data-acedit="' + esc(a.id) + '">editar</button> <button class="selo" data-aczap="' + esc(a.id) + '">WhatsApp</button></td></tr>';
    }).join('') + '</table></div>';
    box.innerHTML = h;
    document.getElementById('acNovo').onclick = function () { modalAcesso(null); };
    box.querySelectorAll('[data-acedit]').forEach(function (b) { b.onclick = function () { modalAcesso(ACS.filter(function (x) { return x.id === b.dataset.acedit; })[0]); }; });
    box.querySelectorAll('[data-aczap]').forEach(function (b) { b.onclick = function () { zapAcesso(ACS.filter(function (x) { return x.id === b.dataset.aczap; })[0], ''); }; });
  }
  function zapAcesso(a, senha) {
    var t = 'Olá' + (a.nome ? ', ' + a.nome : '') + '! Seu acesso ao AMVS ' + (a.papel === 'operador' ? 'para ver e marcar as aplicações' : 'para acompanhar a fazenda') + ':\n' +
      linkPortal() + '\nLogin: ' + a.login + (senha ? '\nSenha: ' + senha : '\n(senha: a que combinamos)') + '\n\nDica: no celular, adicione à tela de início para abrir como app.';
    window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
  }
  function modalAcesso(a) {
    var novo = !a; a = a || { nome: '', login: '', papel: 'fazenda', fazendas: [], ativo: true };
    var veu = document.createElement('div'); veu.className = 'veu';
    var cx = document.createElement('div'); cx.className = 'modal';
    var fz = CAD.fazendas.slice().sort(function (x, y) { return x.nome.localeCompare(y.nome, 'pt-BR'); });
    cx.innerHTML = '<h2 style="margin:0 0 12px">' + (novo ? 'Novo acesso' : 'Editar acesso') + '</h2>' +
      '<div class="campo"><label>Tipo</label><select id="acTipo"><option value="fazenda"' + (a.papel === 'fazenda' ? ' selected' : '') + '>Fazenda — acompanha (produtor / gerente)</option>' +
        '<option value="operador"' + (a.papel === 'operador' ? ' selected' : '') + '>Operador do pulverizador / encarregado — marca aplicações</option></select></div>' +
      '<div class="campo"><label>Nome</label><input id="acNome" value="' + esc(a.nome) + '" placeholder="ex.: João (operador) ou Fazenda Catarinense"></div>' +
      '<div class="campo"><label>Login</label><input id="acLogin" value="' + esc(a.login) + '" autocapitalize="none" placeholder="ex.: joao.catarinense"></div>' +
      '<div class="campo"><label>' + (novo ? 'Senha' : 'Nova senha (deixe em branco para manter)') + '</label><input id="acSenha" type="text" autocomplete="off" placeholder="mínimo 6 caracteres"></div>' +
      '<label class="marcar"><input type="checkbox" id="acGerar"> Gerar uma senha</label>' +
      '<div class="campo" style="margin-top:10px"><label>Fazendas liberadas</label></div><div class="ac-fz">' + (fz.length ? fz.map(function (f) {
        return '<label><input type="checkbox" value="' + esc(f.id) + '"' + (a.fazendas.indexOf(f.id) >= 0 ? ' checked' : '') + '> ' + esc(f.nome) + '</label>'; }).join('') : '<span class="peq">Nenhuma fazenda cadastrada.</span>') + '</div>' +
      (novo ? '' : '<label class="marcar"><input type="checkbox" id="acAtivo"' + (a.ativo ? ' checked' : '') + '> Acesso ativo</label>') +
      '<div id="acMsg" style="color:#C62828;font-size:13px;min-height:18px;margin:6px 0"></div>' +
      '<button class="btn" id="acOk">Salvar</button>' + (novo ? '' : '<button class="btn sec" id="acDel" style="color:#C62828;border-color:#C62828">Excluir acesso</button>') +
      '<button class="btn sec" id="acCancel">Cancelar</button>';
    veu.appendChild(cx); document.body.appendChild(veu);
    var sair = function () { veu.remove(); };
    veu.onclick = function (e) { if (e.target === veu) sair(); };
    cx.querySelector('#acCancel').onclick = sair;
    cx.querySelector('#acGerar').onchange = function () {
      if (!this.checked) return;
      var al = 'abcdefghjkmnpqrstuvwxyz23456789', s = '';
      for (var i = 0; i < 8; i++) s += al[Math.floor(Math.random() * al.length)];
      cx.querySelector('#acSenha').value = s;
    };
    if (!novo) cx.querySelector('#acDel').onclick = async function () {
      if (!confirm('Excluir o acesso ' + a.login + '? A pessoa não entra mais.')) return;
      try { await api('/api/acessos/apagar', { id: a.id }); sair(); agroAcessos(); } catch (e) { cx.querySelector('#acMsg').textContent = e.message; }
    };
    cx.querySelector('#acOk').onclick = async function () {
      var b = this, senha = cx.querySelector('#acSenha').value.trim();
      var corpo = { id: novo ? undefined : a.id, nome: cx.querySelector('#acNome').value.trim(), login: cx.querySelector('#acLogin').value.trim(),
        senha: senha, papel: cx.querySelector('#acTipo').value,
        fazendas: Array.prototype.slice.call(cx.querySelectorAll('.ac-fz input:checked')).map(function (i) { return i.value; }),
        ativo: novo ? true : cx.querySelector('#acAtivo').checked };
      b.disabled = true;
      try {
        await api('/api/acessos/salvar', corpo); sair(); await agroAcessos();
        if (senha && confirm('Acesso salvo. Enviar o link, o login e a senha pelo WhatsApp?')) zapAcesso(corpo, senha);
      } catch (e) { cx.querySelector('#acMsg').textContent = e.message; b.disabled = false; }
    };
  }

  /* =================== CALENDÁRIO (aba própria): visitas, lembretes e aplicações da conta =================== */
  // mesma agenda do app (tabela lembretes_agro): o que muda aqui aparece no celular e vice-versa
  var tA = null, AG = { lemb: [], colh: [], feitas: [], ev: [], cy: 0, cm: 0, sel: '', modo: 'mes', faz: '*', resp: '*', ver: { lemb: true, feitas: true, apl: true, colh: true }, logo: null, emp: {}, ultResp: '' };
  try { var vv = JSON.parse(localStorage.getItem('agc-ver') || 'null'); if (vv) AG.ver = { lemb: vv.lemb !== false, feitas: vv.feitas !== false, apl: vv.apl !== false, colh: vv.colh !== false }; } catch (e) { /* padrão: tudo */ }
  var AI_VIS = '<svg class="ai vis" viewBox="0 0 40 26" aria-hidden="true"><path d="M3 15 V11.5 Q3 10 4.5 10 H17 L21 4.5 Q21.8 3.5 23 3.5 H30 Q31.5 3.5 32.2 4.8 L35.5 10 Q37.5 10.4 37.5 12.5 V17.5 Q37.5 19 36 19 H4.5 Q3 19 3 17.5 Z" fill="currentColor"/><path d="M22.4 5.6 H29.6 L32.4 10 H19.6 Z" fill="#E8F1FB"/><rect x="5" y="11.6" width="12" height="1.6" rx=".8" fill="#fff" opacity=".55"/><circle cx="10.5" cy="19.5" r="4.6" fill="#222"/><circle cx="10.5" cy="19.5" r="2" fill="#CFCFCF"/><circle cx="29.5" cy="19.5" r="4.6" fill="#222"/><circle cx="29.5" cy="19.5" r="2" fill="#CFCFCF"/><rect x="34.6" y="12.2" width="2.6" height="2" rx=".6" fill="#FFD54A"/></svg>';
  var AI_LEM = '<svg class="ai lem" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4.2L4.3 16.4A1 1 0 0 0 5.2 18h13.6a1 1 0 0 0 .9-1.6L18 13.2V9a6 6 0 0 0-6-6z" fill="currentColor"/><path d="M9.5 19.5a2.5 2.5 0 0 0 5 0z" fill="currentColor"/></svg>';
  var AI_PULV = '<svg class="ai pulv" viewBox="0 0 64 30" aria-hidden="true"><g fill="#38B6E8"><path d="M3.5 16 l-1.6 4.2 h3.2z M9.5 16 l-1.6 4.2 h3.2z M15.5 16 l-1.6 4.2 h3.2z M21 16 l-1.6 4.2 h3.2z M43 16 l-1.6 4.2 h3.2z M48.5 16 l-1.6 4.2 h3.2z M54.5 16 l-1.6 4.2 h3.2z M60.5 16 l-1.6 4.2 h3.2z"/></g><g stroke="currentColor" stroke-linecap="round" fill="none"><path d="M1.5 11.2 H24 M40 11.2 H62.5" stroke-width="1.6"/><path d="M2 15 H24 M40 15 H62" stroke-width="1.8"/><path d="M2 15 L5 11.2 L8 15 L11 11.2 L14 15 L17 11.2 L20 15 L23 11.2 M41 11.2 L44 15 L47 11.2 L50 15 L53 11.2 L56 15 L59 11.2 L62 15" stroke-width="1"/></g><g fill="#1F2A22"><rect x="2.8" y="15" width="1.4" height="1.4"/><rect x="8.8" y="15" width="1.4" height="1.4"/><rect x="14.8" y="15" width="1.4" height="1.4"/><rect x="20.3" y="15" width="1.4" height="1.4"/><rect x="42.3" y="15" width="1.4" height="1.4"/><rect x="47.8" y="15" width="1.4" height="1.4"/><rect x="53.8" y="15" width="1.4" height="1.4"/><rect x="59.8" y="15" width="1.4" height="1.4"/></g><rect x="23.2" y="15.5" width="4.4" height="13" rx="1.6" fill="#222"/><rect x="36.4" y="15.5" width="4.4" height="13" rx="1.6" fill="#222"/><rect x="25" y="14" width="14" height="4.2" rx="1" fill="currentColor"/><path d="M24.5 6.2 Q24.5 3.4 27.3 3.4 H36.7 Q39.5 3.4 39.5 6.2 V15 H24.5 Z" fill="currentColor"/><rect x="26.6" y="6" width="10.8" height="5.6" rx="1" fill="#24312A"/><path d="M27.6 7 h3 l-1.8 3.6 h-1.2z" fill="#fff" opacity=".35"/><rect x="30.8" y="1.6" width="2.4" height="1.8" rx=".6" fill="#F5B400"/><rect x="22.4" y="7.2" width="1.6" height="2.6" rx=".5" fill="#1F2A22"/><rect x="40" y="7.2" width="1.6" height="2.6" rx=".5" fill="#1F2A22"/></svg>';
  var AI_COLH = '<svg class="ai colh" viewBox="0 0 72 40" aria-hidden="true"><g stroke="#B8962E" stroke-width="1.2" stroke-linecap="round"><path d="M60.5 38.5 v-1.8 M63.5 38.5 v-1.5 M66.5 38.5 v-1.9 M69.5 38.5 v-1.4"/></g><path d="M44 11.2 L66 9.6 L66 12.2 L44 13.6 Z" fill="#1E8E3E"/><path d="M65.3 9.2 h3.2 l1.6 5.4 h-2.4 Z" fill="#222"/><path d="M33 15 L30.5 8.5 H50 L47.5 15 Z" fill="#167030"/><path d="M30 14.5 H57 Q60.5 14.5 61 18 L61.5 28.5 H30 Z" fill="#1E8E3E"/><path d="M33 23.5 Q45 20.6 61 20 L61.1 21.6 Q45 22.2 33 24.9 Z" fill="#F2C400"/><rect x="42" y="27.5" width="12" height="4.5" rx="1" fill="#167030"/><path d="M19.5 9 H31 V10.8 H19.5 Z" fill="#1E8E3E"/><rect x="24.3" y="6.6" width="1.8" height="2.4" rx=".6" fill="#F5A623"/><path d="M21 10.8 H30 V21 H22.6 Z" fill="#A9D3DC" stroke="#1F2A22" stroke-width=".9" stroke-linejoin="round"/><path d="M26.3 10.8 V21" stroke="#1F2A22" stroke-width=".8"/><rect x="20.5" y="21" width="10" height="3" fill="#1E8E3E"/><path d="M30 21 L30 28.5 L18 33.5 L16 29 Z" fill="#17803A"/><g stroke="#4F7F22" stroke-width="1.3" stroke-linecap="round" fill="none"><path d="M3 38.5 V24 M3 33 L0.8 30.5 M3 29 L5.4 26.6 M3 26 L1.2 23.8"/><path d="M8.2 38.5 V22.5 M8.2 31.5 L10.6 29.2 M8.2 27.5 L6 25.2 M8.2 25 L10.2 22.8"/></g><g fill="#7DAF3A"><ellipse cx="0.9" cy="30" rx="1.6" ry="1"/><ellipse cx="5.7" cy="26.2" rx="1.6" ry="1"/><ellipse cx="1.1" cy="23.3" rx="1.5" ry="1"/><ellipse cx="10.8" cy="28.8" rx="1.6" ry="1"/><ellipse cx="5.8" cy="24.8" rx="1.5" ry="1"/><ellipse cx="10.4" cy="22.3" rx="1.5" ry="1"/></g><g fill="#C9A227"><ellipse cx="3" cy="23.3" rx="1" ry="1.5"/><ellipse cx="4.1" cy="30.6" rx=".7" ry="1.2"/><ellipse cx="1.9" cy="27.4" rx=".7" ry="1.2"/><ellipse cx="8.2" cy="21.7" rx="1" ry="1.5"/><ellipse cx="9.3" cy="26.6" rx=".7" ry="1.2"/><ellipse cx="7.1" cy="29.8" rx=".7" ry="1.2"/></g><path d="M6.5 35 L9.5 30.5 H22 L24 33.5 L22 37 H8.5 Z" fill="#1E8E3E"/><path d="M8 35.5 L10.6 32.3 H19 L18.2 33.3 H11.4 L9.4 35.5 Z" fill="#F2C400"/><g stroke="#222" stroke-linecap="round"><circle cx="14.5" cy="26" r="5.8" fill="none" stroke-width="1.5"/><path d="M14.5 20.2 V31.8 M9.5 23.1 L19.5 28.9 M9.5 28.9 L19.5 23.1" stroke-width="1"/><path d="M14.5 20.2 l-1.6 -0.6 M19.5 23.1 l0.2 -1.7 M19.5 28.9 l1.4 1 M14.5 31.8 l1.6 .6 M9.5 28.9 l-.2 1.7 M9.5 23.1 l-1.4 -1" stroke-width=".9"/></g><circle cx="14.5" cy="26" r="1.4" fill="#1E8E3E"/><path d="M28.6 24 V35 M30.4 24 V35 M28.6 27 H30.4 M28.6 30 H30.4 M28.6 33 H30.4" stroke="#2DB24F" stroke-width=".6"/><circle cx="37" cy="30.5" r="8.3" fill="#222"/><circle cx="37" cy="30.5" r="4.3" fill="#F2C400"/><circle cx="37" cy="30.5" r="1.2" fill="#B89200"/><circle cx="56" cy="32.6" r="6.2" fill="#222"/><circle cx="56" cy="32.6" r="3.2" fill="#F2C400"/><circle cx="56" cy="32.6" r="0.9" fill="#B89200"/></svg>';
  var AG_MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var AG_DSEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  function agSeg(iso) { return addDias(iso, -((new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7)); }
  function agIco(cor) { return (cor === 'vis' || cor === 'visf') ? AI_VIS : cor === 'lem' ? AI_LEM : cor === 'colh' ? AI_COLH : AI_PULV; }
  function agFazNome(id) { var f = id ? fazDe(id) : null; return f ? f.nome : ''; }
  function agResps() {
    var l = (cad().responsaveis || []).map(function (x) { return x.nome; });
    AG.lemb.forEach(function (x) { if (x.responsavel && l.indexOf(x.responsavel) < 0) l.push(x.responsavel); });
    return l;
  }
  function agHoraCurta(h) { return h ? h.replace(':00', 'h').replace(':', 'h') : ''; }
  // visitas frequentes (repetir = a cada N dias desde data, até ate; feitos/pular = listas JSON de dias)
  function agLst(v) {
    var a = v;
    if (typeof a === 'string') { try { a = JSON.parse(a || '[]'); } catch (e) { a = []; } }
    return Array.isArray(a) ? a.filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }) : [];
  }
  function agDif(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  function agDiasSerie(ini, n, fim, de, ate, max) {
    var out = [], d = ini;
    if (!ini || !(n > 0)) return out;
    if (fim && fim < ate) ate = fim;
    if (d < de) d = addDias(ini, Math.ceil(agDif(ini, de) / n) * n);
    for (var k = 0; d <= ate && k < (max || 800); k++, d = addDias(d, n)) out.push(d);
    return out;
  }
  // ocorrências entre de e ate: visita frequente vira um item por dia (mesmo id, data do dia, feito daquele dia)
  function agOcorr(de, ate) {
    var out = [];
    AG.lemb.forEach(function (l) {
      var n = Number(l.repetir) || 0;
      if (!n) { if (l.data >= de && l.data <= ate) out.push(l); return; }
      var pu = agLst(l.pular), fe = agLst(l.feitos);
      agDiasSerie(l.data, n, l.ate || '', de, ate).forEach(function (d) {
        if (pu.indexOf(d) < 0) out.push(Object.assign({}, l, { data: d, feito: fe.indexOf(d) >= 0 ? 1 : 0 }));
      });
    });
    return out;
  }
  function agSerie(id) { return AG.lemb.filter(function (x) { return x.id === id; })[0]; }
  // listas de próximas: de uma visita frequente só a próxima
  function agUmaDeCada(lista) { var ja = {}; return lista.filter(function (e) { if (!e.l || !(Number(e.l.repetir) > 0)) return true; if (ja[e.l.id]) return false; ja[e.l.id] = 1; return true; }); }
  // f = { faz, resp, apl, de, ate }: atividades já descritas (o mesmo formato que o PDF usa)
  function agEventos(f) {
    var ev = [], soUm = agResps().length <= 1, todos = f.resp === '*';
    var m1 = AG.cy ? AG.cy + '-' + p2(AG.cm + 1) + '-01' : hoje(), jde = f.de || addDias(m1 < hoje() ? m1 : hoje(), -45), jate = f.ate || addDias(m1 > hoje() ? m1 : hoje(), 400);
    if (f.lemb !== false) agOcorr(jde, jate).forEach(function (l) {
      if (f.faz !== '*' && l.fazenda_id && l.fazenda_id !== f.faz) return;
      if (!todos && (l.responsavel || '') !== f.resp && !(soUm && !l.responsavel)) return;
      var vis = l.tipo === 'visita', fn = agFazNome(l.fazenda_id);
      var nr = Number(l.repetir) || 0;
      ev.push({ d: l.data, hora: l.hora || '', k: 'lemb', l: l, lemb: true, cor: vis ? 'vis' : 'lem', feito: !!l.feito, faz: l.fazenda_id || '',
        tit: vis ? 'Visita' + (fn ? ' à ' + fn : ' na fazenda') : (l.titulo || 'Lembrete'),
        sub: [vis ? l.titulo : fn, l.obs, todos && l.responsavel ? 'Responsável: ' + l.responsavel : '', nr ? '🔁 a cada ' + nr + (nr === 1 ? ' dia' : ' dias') : ''].filter(Boolean).join('  -  '),
        curto: (vis ? (fn || 'Visita') : (l.titulo || 'Lembrete')) + (l.hora ? ' ' + agHoraCurta(l.hora) : '') });
    });
    if (f.apl && ST.mod.recomendacoes) ST.recs.forEach(function (r) {
      if (f.faz !== '*' && r.fazenda_id !== f.faz) return;
      var fz = fazDe(r.fazenda_id); if (!fz) return;
      var d = dd(r);
      function add(dia, k, tal, txt, sit) {
        if (f.de && (dia < f.de || dia > f.ate)) return;
        var cor = k === 'prev' ? (dia < hoje() ? 'venc' : 'prev') : k === 'apl' ? 'apl' : (sit.k === 'venc' || sit.k === 'hoje') ? 'venc' : sit.k === 'perto' ? 'perto' : 'ok';
        var s2 = [fz.nome, tal.join(', ') + ' (' + fmt(haDe(fz, tal, d.parte)) + ' ha)']; if (d.resp) s2.push('Quem aplica: ' + d.resp);
        ev.push({ d: dia, hora: '', k: k, r: r, lemb: false, cor: cor, feito: k === 'apl', faz: r.fazenda_id, tit: txt + (sit ? ' (' + sit.t + ')' : ''), sub: s2.join('  -  '), curto: r.operacao + ' - ' + fz.nome });
      }
      var pend = talDe(r).filter(function (t) { return !feitoDe(r)[t]; }), dt = datasTal(r), gp = {};
      pend.forEach(function (t) { if (dt[t]) (gp[dt[t]] = gp[dt[t]] || []).push(t); });
      Object.keys(gp).forEach(function (dia) { add(dia, 'prev', gp[dia], r.operacao + ' prevista'); });
      var g = {}; talDe(r).forEach(function (t) { if (feitoDe(r)[t]) (g[feitoDe(r)[t]] = g[feitoDe(r)[t]] || []).push(t); });
      Object.keys(g).forEach(function (dia) { add(dia, 'apl', g[dia], r.operacao + ' aplicada'); });
      if (Number(d.rep) > 0 && (Number(d.num) || 1) < (Number(d.total) || 1)) {
        var gg = {}; talDe(r).forEach(function (t) { if (feitoDe(r)[t] && !proxDe(r)[t]) { var v = venc(r, t); (gg[v] = gg[v] || []).push(t); } });
        Object.keys(gg).forEach(function (dia) { add(dia, 'prox', gg[dia], ordTxt(r.operacao, (Number(d.num) || 1) + 1), situ(dia, Number(d.aviso) || 0)); });
      }
    });
    if (f.feitas) AG.feitas.forEach(function (v) {
      var d = v.data_inicio || String(v.criado_em || '').slice(0, 10); if (!d) return;
      if (f.de && (d < f.de || d > f.ate)) return;
      if (f.faz !== '*' && v.fazenda_id !== f.faz) return;
      if (!todos && (v.responsavel || '') !== f.resp && !(soUm && !v.responsavel)) return;
      var reg = [];
      [['fotos', 'foto', 'fotos'], ['videos', 'vídeo', 'vídeos'], ['audios', 'áudio', 'áudios'], ['notas', 'nota', 'notas']].forEach(function (t) {
        var n = Number(v[t[0]]) || 0; if (n) reg.push(n + ' ' + (n === 1 ? t[1] : t[2])); });
      var tal = String(v.talhoes || '').split(',').filter(Boolean).sort(function (x, y) { return x.localeCompare(y, 'pt-BR', { numeric: true }); });
      var ex = []; if (tal.length) ex.push(['Talhões', tal.join(', ')]);
      ex.push(['Registros', reg.length ? reg.join('  -  ') : 'nenhum registro']);
      if (v.observacoes) ex.push(['Observação', String(v.observacoes).replace(/[*_~]/g, '')]);
      if (v.status === 'publicado') ex.push(['Relatório', 'amvs.ia.br/r/' + v.id]);
      var hi = v.ini ? new Date(v.ini) : null;
      ev.push({ d: d, hora: hi && !isNaN(hi) ? p2(hi.getHours()) + ':' + p2(hi.getMinutes()) : '', k: 'rel', v: v, lemb: true, cor: 'visf', feito: true, faz: v.fazenda_id || '',
        tit: 'Visita realizada' + (v.fazenda ? ' - ' + v.fazenda : ''), sub: [v.servico, v.responsavel ? 'Responsável: ' + v.responsavel : ''].filter(Boolean).join('  -  '),
        curto: v.fazenda || 'Visita', extra: ex });
    });
    if (f.colh && ST.mod.plantio) AG.colh.forEach(function (c) {
      if (f.de && (c.d < f.de || c.d > f.ate)) return;
      if (f.faz !== '*' && c.fazenda_id !== f.faz) return;
      var fz = fazDe(c.fazenda_id); if (!fz) return;
      var mat = c.mat || NOME_CULT[c.cultura] || c.cultura || '';
      ev.push({ d: c.d, hora: '', k: 'colh', c: c, lemb: false, cor: 'colh', feito: false, faz: c.fazenda_id, tit: 'Colheita prevista' + (mat ? ' - ' + mat : ''),
        sub: [fz.nome, c.tal.join(', ') + ' (' + fmt(c.ha) + ' ha)', 'janela ' + curta(addDias(c.d, -5)) + ' a ' + curta(addDias(c.d, 5)), c.est ? 'ciclo estimado' : ''].filter(Boolean).join('  -  '),
        curto: fz.nome + (mat ? ' - ' + mat : '') });
    });
    return ev.sort(function (a, b) { var x = a.d + (a.hora || '99'), y = b.d + (b.hora || '99'); return x < y ? -1 : x > y ? 1 : 0; });
  }
  function agFiltro(extra) { return Object.assign({ faz: AG.faz, resp: AG.resp, lemb: AG.ver.lemb, feitas: AG.ver.feitas, apl: AG.ver.apl, colh: AG.ver.colh }, extra || {}); }
  function agPintar() {
    if (!tA) return;
    if (!AG.cy) { var t0 = new Date(); AG.cy = t0.getFullYear(); AG.cm = t0.getMonth(); AG.sel = hoje(); }
    var resps = agResps(), ini, fim, titulo;
    if (AG.modo === 'sem') { ini = agSeg(AG.sel); fim = addDias(ini, 6); titulo = curta(ini) + ' a ' + dataBR(fim); }
    else {
      var p1 = AG.cy + '-' + p2(AG.cm + 1) + '-01', ult = AG.cy + '-' + p2(AG.cm + 1) + '-' + p2(new Date(Date.UTC(AG.cy, AG.cm + 1, 0)).getUTCDate());
      ini = agSeg(p1); fim = addDias(agSeg(ult), 6); titulo = AG_MESES[AG.cm].charAt(0).toUpperCase() + AG_MESES[AG.cm].slice(1) + ' de ' + AG.cy;
    }
    AG.ev = agEventos(agFiltro());
    var porDia = {}; AG.ev.forEach(function (e, i) { e.i = i; (porDia[e.d] = porDia[e.d] || []).push(e); });
    function chip(e) {
      return '<button class="agc-ev c-' + e.cor + (e.feito ? ' feito' : '') + '" data-a="agev" data-v="' + e.i + '" title="' + esc(e.tit + (e.sub ? ' - ' + e.sub : '')) + '">' + agIco(e.cor) + '<span>' +
        esc(e.curto) + '</span></button>';
    }
    var g = '';
    ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].forEach(function (x) { g += '<div class="agc-dow">' + x + '</div>'; });
    for (var dia = ini; dia <= fim; dia = addDias(dia, 1)) {
      var es = porDia[dia] || [], fora = AG.modo === 'mes' && Number(dia.slice(5, 7)) !== AG.cm + 1, max = AG.modo === 'sem' ? 99 : 3;
      g += '<div class="agc-dia' + (fora ? ' fora' : '') + (dia === hoje() ? ' hoje' : '') + (dia === AG.sel ? ' sel' : '') + (AG.modo === 'sem' ? ' alto' : '') + '" data-a="agsel" data-v="' + dia + '">' +
        '<div class="agc-n"><b>' + Number(dia.slice(8, 10)) + (AG.modo === 'sem' ? ' <small>' + AG_DSEM[new Date(dia + 'T12:00:00Z').getUTCDay()] + '</small>' : '') + '</b>' +
        '<button class="agc-add" data-a="agnovo" data-v="' + dia + '" title="Programar neste dia" aria-label="Programar neste dia">＋</button></div>' +
        es.slice(0, max).map(chip).join('') + (es.length > max ? '<button class="agc-mais" data-a="agsel" data-v="' + dia + '">+' + (es.length - max) + ' mais</button>' : '') + '</div>';
    }
    var ds = porDia[AG.sel] || [];
    function card(e) {
      if (e.k === 'rel') {
        return '<div class="agc-it c-visf"><b>' + AI_VIS + esc(e.tit) + '</b><span>' + [e.hora ? '🕘 ' + esc(e.hora) : '', e.sub ? esc(e.sub) : ''].filter(Boolean).join(' · ') + '</span>' +
          '<div class="agc-vr">' + e.extra.filter(function (x) { return x[0] !== 'Relatório'; }).map(function (x) { return '<div><i>' + esc(x[0]) + '</i>' + esc(x[1]) + '</div>'; }).join('') + '</div>' +
          (e.v.status === 'publicado' ? '<div class="agc-acoes"><a href="/r/' + encodeURIComponent(e.v.id) + '" target="_blank" rel="noopener">Abrir relatório ›</a></div>' : '<div class="agc-acoes"><span class="badge">em aberto</span></div>') + '</div>';
      }
      var acoes = e.lemb
        ? (e.feito ? '<button data-a="agdesfeito" data-v="' + e.i + '">Desfazer feito</button>' : '<button data-a="agfeito" data-v="' + e.i + '">✓ Feito</button>') +
          '<button data-a="agedit" data-v="' + e.i + '">Editar</button><button data-a="agdel" data-v="' + e.i + '">Excluir</button>'
        : e.k === 'colh' ? '' : '<button data-a="agrec" data-v="' + e.i + '">Abrir recomendação</button>';
      var l = e.l || {};
      return '<div class="agc-it c-' + e.cor + (e.feito ? ' feito' : '') + '"><b>' + agIco(e.cor) + esc(e.tit) + (e.feito ? ' <span class="badge">feito</span>' : '') + '</b>' +
        '<span>' + [e.hora ? '🕘 ' + esc(e.hora) : '', e.sub ? esc(e.sub) : ''].filter(Boolean).join(' · ') +
        (e.lemb && l.responsavel && AG.resp !== '*' ? '<br>👤 ' + esc(l.responsavel) : '') + '</span>' + (acoes ? '<div class="agc-acoes">' + acoes + '</div>' : '') + '</div>';
    }
    var prox = agUmaDeCada(agEventos(agFiltro({ apl: false, colh: false, feitas: false, lemb: true })).filter(function (e) { return !e.feito && e.d >= hoje(); })).slice(0, 8);
    var dn = AG_DSEM[new Date(AG.sel + 'T12:00:00Z').getUTCDay()];
    tA.innerHTML = '<div class="agc-barra">' +
      '<label class="agc-f">Fazenda<select data-c="agfaz"><option value="*">Todas</option>' +
        (cad().fazendas || []).slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }).map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === AG.faz ? ' selected' : '') + '>' + esc(f.nome) + '</option>'; }).join('') + '</select></label>' +
      '<label class="agc-f">Responsável<select data-c="agresp"><option value="*">Todos</option>' +
        resps.map(function (n) { return '<option' + (n === AG.resp ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>' +
      '<div class="agc-seg"><button class="' + (AG.modo === 'mes' ? 'on' : '') + '" data-a="agmodo" data-v="mes">Mês</button><button class="' + (AG.modo === 'sem' ? 'on' : '') + '" data-a="agmodo" data-v="sem">Semana</button></div>' +
      '<div class="agc-ver" role="group" aria-label="O que ver no calendário"><span>Ver:</span>' +
        '<button class="c-vis' + (AG.ver.lemb ? ' on' : '') + '" data-a="agver" data-v="lemb" aria-pressed="' + AG.ver.lemb + '">' + AI_VIS + 'Programadas e lembretes</button>' +
        '<button class="c-visf' + (AG.ver.feitas ? ' on' : '') + '" data-a="agver" data-v="feitas" aria-pressed="' + AG.ver.feitas + '">' + AI_VIS + 'Visitas realizadas</button>' +
        (ST.mod.recomendacoes ? '<button class="c-prev' + (AG.ver.apl ? ' on' : '') + '" data-a="agver" data-v="apl" aria-pressed="' + AG.ver.apl + '">' + AI_PULV + 'Aplicações</button>' : '') +
        (ST.mod.plantio ? '<button class="c-colh' + (AG.ver.colh ? ' on' : '') + '" data-a="agver" data-v="colh" aria-pressed="' + AG.ver.colh + '">' + AI_COLH + 'Colheita</button>' : '') + '</div>' +
      '<span class="agc-esp"></span><button class="agc-bt" data-a="agpdf">📄 Exportar PDF</button><button class="agc-bt v" data-a="agnovo" data-v="">＋ Programar</button></div>' +
      '<div class="agc"><div>' +
        '<div class="agc-mes"><button data-a="agnav" data-v="-1" aria-label="Anterior">‹</button><b>' + titulo + '</b><button data-a="agnav" data-v="1" aria-label="Próximo">›</button><button class="agc-hoje" data-a="aghoje">Hoje</button></div>' +
        '<div class="agc-grade">' + g + '</div>' +
        '<div class="agc-leg">' + (AG.ver.lemb ? '<span class="c-vis">' + AI_VIS + 'visita programada</span><span class="c-lem">' + AI_LEM + 'lembrete</span>' : '') +
          (AG.ver.feitas ? '<span class="c-visf">' + AI_VIS + 'visita realizada</span>' : '') +
          (ST.mod.recomendacoes && AG.ver.apl ? '<span class="c-prev">' + AI_PULV + 'prevista</span><span class="c-apl">' + AI_PULV + 'aplicada</span><span class="c-perto">' + AI_PULV + 'próxima (perto)</span><span class="c-venc">' + AI_PULV + 'vencida</span><span class="c-ok">' + AI_PULV + 'próxima</span>' : '') +
          (ST.mod.plantio && AG.ver.colh ? '<span class="c-colh">' + AI_COLH + 'colheita prevista</span>' : '') +
          '<span>passe o mouse num dia e clique em ＋ para programar ali</span></div>' +
      '</div><aside class="agc-lado">' +
        '<div class="agc-cx"><h3>' + dn.charAt(0).toUpperCase() + dn.slice(1) + ', ' + curta(AG.sel) + (AG.sel === hoje() ? ' (hoje)' : '') + '</h3>' +
          (ds.length ? ds.map(card).join('') : '<div class="ag-dica">Nada neste dia.</div>') +
          '<button class="agc-bt" data-a="agnovo" data-v="' + AG.sel + '" style="width:100%;margin-top:8px">＋ Programar neste dia</button></div>' +
        '<div class="agc-cx"><h3>Próximas visitas e lembretes</h3>' +
          (prox.length ? prox.map(function (e) {
            return '<div class="agc-it c-' + e.cor + ' mini" data-a="agir" data-v="' + e.d + '"><b>' + curta(e.d) + ' · ' + esc(e.tit) + '</b><span>' + [e.hora, e.l && e.l.responsavel ? '👤 ' + esc(e.l.responsavel) : ''].filter(Boolean).join(' · ') + '</span></div>';
          }).join('') : '<div class="ag-dica">Nada programado daqui para frente.</div>') + '</div>' +
      '</aside></div>';
  }
  async function agSalvar(l) {
    if (Number(l.repetir) > 0) l = Object.assign({}, l, { feito: 0, feitos: agLst(l.feitos), pular: agLst(l.pular), ate: l.ate || '' });
    else l = Object.assign({}, l, { repetir: 0, ate: '', feitos: [], pular: [] });
    var i = AG.lemb.findIndex(function (x) { return x.id === l.id; });
    if (i >= 0) AG.lemb[i] = l; else AG.lemb.push(l);
    agPintar(); agDashPintar();
    try { await api('/api/agro/lembrete', l); } catch (e) { toast('Não salvou na nuvem: ' + e.message); }
  }
  // dOc = dia da ocorrência clicada (visita frequente)
  function agModal(l, dOc, dia) {
    var novo = !l, resps = (cad().responsaveis || []).map(function (x) { return x.nome; });
    if (novo) dia = dia || dOc;
    l = l ? cp(l) : { id: novoId('lb'), tipo: 'visita', fazenda_id: AG.faz !== '*' ? AG.faz : '', titulo: '', data: dia || AG.sel || hoje(), hora: '', obs: '', feito: 0,
      responsavel: resps.length === 1 ? resps[0] : (AG.resp !== '*' ? AG.resp : AG.ultResp) };
    if (l.responsavel && resps.indexOf(l.responsavel) < 0) resps.push(l.responsavel);
    var nRep = Number(l.repetir) || 0, serie = nRep > 0, feitosL = agLst(l.feitos);
    if (novo || !serie || !dOc) dOc = '';
    var ocFeita = !!dOc && feitosL.indexOf(dOc) >= 0;
    var fzs = (cad().fazendas || []).slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
    var ov = document.createElement('div'); ov.className = 'ag-ov agc-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>' + (novo ? 'Programar' : 'Editar') + '</h3>' +
      (dOc ? '<div class="ag-dica">🔁 Visita frequente: você abriu a de <b>' + dataBR(dOc) + '</b>' + (ocFeita ? ' (feita)' : '') + '. O que mudar aqui vale para todas.</div>' : '') +
      '<div class="agc-tipo"><button data-t="visita" class="' + (l.tipo === 'visita' ? 'on' : '') + '">' + AI_VIS + 'Visita na fazenda</button><button data-t="lembrete" class="' + (l.tipo !== 'visita' ? 'on' : '') + '">' + AI_LEM + 'Lembrete</button></div>' +
      '<div class="campo"><label>Fazenda</label><select id="agFaz"><option value="">' + (l.tipo === 'visita' ? '— escolha a fazenda —' : '— nenhuma —') + '</option>' +
        fzs.map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === l.fazenda_id ? ' selected' : '') + '>' + esc(f.nome) + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label id="agTitLab">' + (l.tipo === 'visita' ? 'Assunto da visita (opcional)' : 'O que lembrar') + '</label><input id="agTit" maxlength="120" value="' + esc(l.titulo || '') + '"></div>' +
      '<div class="campo"><label>Responsável</label><select id="agResp"><option value="">' + (resps.length ? '— escolha —' : '— cadastre em Produtores e fazendas no app —') + '</option>' +
        resps.map(function (n) { return '<option' + (n === l.responsavel ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
      '<div class="linha2"><div class="campo"><label id="agDataLab">' + (serie ? 'Primeira visita' : 'Dia') + '</label><input type="date" id="agData" value="' + esc(l.data) + '"></div><div class="campo"><label>Hora (opcional)</label><input type="time" id="agHora" value="' + esc(l.hora || '') + '"></div></div>' +
      '<div class="agc-freq"><div class="agc-freq-t">🔁 Visitas frequentes</div>' +
        '<div class="agc-seg"><button data-r="0" class="' + (serie ? '' : 'on') + '">Só uma vez</button><button data-r="1" class="' + (serie ? 'on' : '') + '">Repetir</button></div>' +
        '<div id="agRepBox"' + (serie ? '' : ' style="display:none"') + '>' +
          '<div class="agc-freq-n">A cada <input type="number" id="agN" min="1" max="365" value="' + (nRep || 15) + '"> dias' +
            [7, 15, 21, 30].map(function (n) { return '<button class="ag-chip" data-n="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
          '<div class="campo"><label>Até (opcional)</label><input type="date" id="agAte" value="' + esc(l.ate || '') + '"></div>' +
          '<div class="agc-freq-prox" id="agProx"></div>' +
        '</div></div>' +
      '<div class="campo"><label>Observação (opcional)</label><input id="agObs" maxlength="500" value="' + esc(l.obs || '') + '"></div>' +
      '<div class="ag-dica" id="agDica"></div>' +
      '<button class="btn" data-m="ok">Salvar</button>' +
      (dOc ? (ocFeita ? '<button class="btn secundario" data-m="desfeito">Marcar ' + curta(dOc) + ' como não feita</button>' : '<button class="btn secundario" data-m="feitooc">✓ Marcar ' + curta(dOc) + ' como feita</button>') : '') +
      (novo ? '' : '<button class="btn perigo" data-m="del">Excluir</button>') + '<button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    var tipo = l.tipo, repOn = serie;
    function nVal() { var n = Math.round(Number($('#agN', ov).value) || 0); return n >= 1 && n <= 365 ? n : 0; }
    function pintarRep() {
      $('#agRepBox', ov).style.display = repOn ? '' : 'none';
      ov.querySelectorAll('[data-r]').forEach(function (x) { x.classList.toggle('on', (x.dataset.r === '1') === repOn); });
      $('#agDataLab', ov).textContent = repOn ? (tipo === 'visita' ? 'Primeira visita' : 'Primeiro dia') : 'Dia';
      var n = nVal(), d0 = $('#agData', ov).value, ate = $('#agAte', ov).value;
      ov.querySelectorAll('[data-n]').forEach(function (x) { x.classList.toggle('on', Number(x.dataset.n) === n); });
      var px = n && d0 ? agDiasSerie(d0, n, ate, d0 < hoje() ? hoje() : d0, addDias(hoje(), 3660), 5) : [];
      $('#agProx', ov).innerHTML = !n ? 'Escolha de 1 a 365 dias' : !d0 ? 'Escolha o dia da primeira visita' : !px.length ? 'Nenhuma visita daqui para frente' :
        'Próximas: <b>' + px.slice(0, 4).map(curta).join(' · ') + '</b>' + (px.length > 4 ? ' …' : '');
      $('#agDica', ov).innerHTML = repOn ? '🔔 O aviso chega no celular de manhã cedo em <b>cada dia de ' + (tipo === 'visita' ? 'visita' : 'lembrete') + '</b> (e 2 horas antes, com hora marcada).'
        : '🔔 O aviso chega no celular de manhã cedo no dia e, com hora marcada, outro 2 horas antes.';
    }
    pintarRep();
    ['#agN', '#agData', '#agAte'].forEach(function (q) { $(q, ov).addEventListener('input', pintarRep); $(q, ov).addEventListener('change', pintarRep); });
    ov.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { repOn = b.dataset.r === '1'; pintarRep(); }; });
    ov.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { $('#agN', ov).value = b.dataset.n; pintarRep(); }; });
    ov.querySelectorAll('[data-t]').forEach(function (b) {
      b.onclick = function () {
        tipo = b.dataset.t; ov.querySelectorAll('[data-t]').forEach(function (x) { x.classList.toggle('on', x === b); });
        $('#agFaz', ov).options[0].textContent = tipo === 'visita' ? '— escolha a fazenda —' : '— nenhuma —';
        $('#agTitLab', ov).textContent = tipo === 'visita' ? 'Assunto da visita (opcional)' : 'O que lembrar';
        pintarRep();
      };
    });
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m === 'del') { ov.remove(); agApagar(l, dOc); return; }
      if (m === 'feitooc') { ov.remove(); agSalvar(Object.assign(l, { feitos: feitosL.concat([dOc]) })); toast('Marcado como feito'); return; }
      if (m === 'desfeito') { ov.remove(); agSalvar(Object.assign(l, { feitos: feitosL.filter(function (x) { return x !== dOc; }) })); return; }
      if (m !== 'ok') return;
      var fz = $('#agFaz', ov).value, tit = $('#agTit', ov).value.trim(), dt = $('#agData', ov).value;
      if (tipo === 'visita' && !fz) { toast('Escolha a fazenda da visita'); return; }
      if (tipo !== 'visita' && !tit) { toast('Escreva o que lembrar'); return; }
      if (!dt) { toast('Escolha o dia'); return; }
      var n = repOn ? nVal() : 0, ate = repOn ? $('#agAte', ov).value : '';
      if (repOn && !n) { toast('Repetir a cada quantos dias? (1 a 365)'); return; }
      if (repOn && ate && ate < dt) { toast('A data final vem antes da primeira visita'); return; }
      var rp = $('#agResp', ov).value; if (rp) AG.ultResp = rp;
      ov.remove();
      AG.sel = dOc && n ? dOc : dt; var d0 = new Date(AG.sel + 'T12:00:00'); AG.cy = d0.getFullYear(); AG.cm = d0.getMonth();
      var nl = Object.assign(l, { tipo: tipo, fazenda_id: fz, titulo: tit, data: dt, hora: $('#agHora', ov).value || '', obs: $('#agObs', ov).value.trim(), responsavel: rp, repetir: n, ate: ate || '' });
      // mudou o começo ou o intervalo: os dias marcados/excluídos que não caem mais na série saem da lista
      if (n) { var cai = function (d) { return d >= dt && agDif(dt, d) % n === 0; }; nl.feitos = agLst(l.feitos).filter(cai); nl.pular = agLst(l.pular).filter(cai); }
      agSalvar(nl);
      toast(novo ? (tipo === 'visita' ? (n ? 'Visita frequente programada' : 'Visita programada') : 'Lembrete salvo') + (n ? ': a cada ' + n + (n === 1 ? ' dia' : ' dias') + ' desde ' : ' para ') + curta(dt) : 'Atualizado');
    };
  }
  async function agApagarTudo(l) {
    AG.lemb = AG.lemb.filter(function (x) { return x.id !== l.id; }); agPintar(); agDashPintar();
    try { await api('/api/agro/lembrete/apagar', { id: l.id }); } catch (e) { toast('Não apagou na nuvem: ' + e.message); }
  }
  // visita frequente: excluir só o dia aberto, ou esse e os próximos
  function agApagar(l, dOc) {
    var nRep = Number(l.repetir) || 0;
    if (!nRep) { if (confirm('Excluir ' + (l.tipo === 'visita' ? 'esta visita' : 'este lembrete') + '?')) agApagarTudo(l); return; }
    var d = dOc || l.data, primeira = d <= l.data;
    var ov = document.createElement('div'); ov.className = 'ag-ov agc-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>Excluir visita frequente</h3><div class="ag-dica">🔁 Repete a cada ' + nRep + (nRep === 1 ? ' dia' : ' dias') + ' desde ' + dataBR(l.data) + '.</div>' +
      (dOc ? '<button class="btn secundario" data-m="delum">Excluir só a de ' + curta(dOc) + '</button>' : '') +
      '<button class="btn perigo" data-m="delprox">' + (primeira ? 'Excluir todas' : 'Excluir a de ' + curta(d) + ' e as próximas') + '</button>' +
      '<button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m === 'delum') { ov.remove(); agSalvar(Object.assign(cp(l), { pular: agLst(l.pular).concat([dOc]) })); toast('Excluída a de ' + curta(dOc)); return; }
      if (m === 'delprox') { ov.remove(); if (primeira) agApagarTudo(l); else agSalvar(Object.assign(cp(l), { ate: addDias(d, -1) })); toast('Excluído'); }
    };
  }
  // logo e nome da empresa do perfil da conta (o mesmo do relatório), já em JPEG para o PDF
  async function agPerfil() {
    try {
      var r = await api('/api/perfil'), pf = (r && r.perfil) || {};
      AG.emp = { empresa: pf.empresa || '', cidade: pf.cidade || '' };
      if (pf.logo && (!AG.logo || AG.logo.src !== pf.logo)) {
        var im = new Image();
        im.onload = function () {
          try {
            var cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
            var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0);
            AG.logo = { src: pf.logo, w: cv.width, h: cv.height, bin: atob(cv.toDataURL('image/jpeg', 0.92).split(',')[1]) };
          } catch (e) { /* sem logo */ }
        };
        im.src = pf.logo;
      }
    } catch (e) { /* segue sem */ }
  }
  function agModalPdf() {
    if (!window.PlanoPDF) { toast('Gerador de PDF ainda carregando, tente de novo'); return; }
    var resps = agResps(), seg = agSeg(AG.sel || hoje()), modo = 'sem';
    var ov = document.createElement('div'); ov.className = 'ag-ov agc-ov';
    ov.innerHTML = '<div class="ag-mod"><h3>Exportar planejamento</h3>' +
      '<div class="campo"><label>Responsável</label><select id="pjResp"><option value="*">Todos</option>' + resps.map(function (n) { return '<option' + (n === AG.resp ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label>Fazenda</label><select id="pjFaz"><option value="*">Todas as fazendas</option>' +
        (cad().fazendas || []).slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }).map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === AG.faz ? ' selected' : '') + '>' + esc(f.nome) + '</option>'; }).join('') + '</select></div>' +
      '<div class="agc-tipo"><button data-p="sem" class="on">Semana</button><button data-p="per">Escolher datas</button></div>' +
      '<div class="agc-semnav" id="pjSem"><button data-w="-1">‹</button><b id="pjSemTxt"></b><button data-w="1">›</button></div>' +
      '<div class="linha2" id="pjPer" style="display:none"><div class="campo"><label>De</label><input type="date" id="pjDe"></div><div class="campo"><label>Até</label><input type="date" id="pjAte"></div></div>' +
      '<label class="agc-ck" style="margin:6px 0 6px"><input type="checkbox" id="pjLemb"' + (AG.ver.lemb ? ' checked' : '') + '> Visitas programadas e lembretes</label>' +
      '<label class="agc-ck" style="margin:0 0 6px"><input type="checkbox" id="pjFeitas"' + (AG.ver.feitas ? ' checked' : '') + '> Visitas realizadas (resumo)</label>' +
      (ST.mod.recomendacoes ? '<label class="agc-ck" style="margin:0 0 6px"><input type="checkbox" id="pjApl"' + (AG.ver.apl ? ' checked' : '') + '> Aplicações das fazendas</label>' : '') +
      (ST.mod.plantio ? '<label class="agc-ck" style="margin:0 0 10px"><input type="checkbox" id="pjColh"' + (AG.ver.colh ? ' checked' : '') + '> Colheita prevista</label>' : '') +
      '<div class="ag-dica" id="pjConta"></div>' +
      (AG.emp.empresa ? '' : '<div class="ag-dica">🏢 Para sair o nome da sua empresa no cabeçalho, preencha <b>Empresa</b> nos Ajustes do app.</div>') +
      '<button class="btn" data-m="ok">📄 Gerar PDF</button><button class="btn secundario" data-m="no">Cancelar</button></div>';
    document.body.appendChild(ov);
    if (AG.resp === '*') $('#pjResp', ov).value = '*';
    function escolha() {
      var de = modo === 'sem' ? seg : $('#pjDe', ov).value, ate = modo === 'sem' ? addDias(seg, 6) : $('#pjAte', ov).value, ap = $('#pjApl', ov), co = $('#pjColh', ov);
      return { de: de, ate: ate, resp: $('#pjResp', ov).value, faz: $('#pjFaz', ov).value, lemb: $('#pjLemb', ov).checked, feitas: $('#pjFeitas', ov).checked, apl: !!(ap && ap.checked), colh: !!(co && co.checked) };
    }
    function atualizar() {
      ov.querySelectorAll('[data-p]').forEach(function (b) { b.classList.toggle('on', b.dataset.p === modo); });
      $('#pjSem', ov).style.display = modo === 'sem' ? '' : 'none'; $('#pjPer', ov).style.display = modo === 'per' ? '' : 'none';
      $('#pjSemTxt', ov).textContent = PlanoPDF.periodoTxt(seg, addDias(seg, 6));
      var o = escolha(), c = $('#pjConta', ov);
      if (!o.de || !o.ate || o.ate < o.de) { c.textContent = 'Escolha o período (a data final depois da inicial).'; return; }
      if (difDias(o.ate, o.de) > 92) { c.textContent = 'Período muito longo: escolha até 3 meses.'; return; }
      var at = agEventos(o), v = 0, l = 0, a = 0, h = 0, fe = 0;
      at.forEach(function (e) { if (e.k === 'colh') h++; else if (e.k === 'rel') fe++; else if (!e.lemb) a++; else if (e.cor === 'vis') v++; else l++; });
      c.textContent = at.length ? '📋 ' + at.length + (at.length === 1 ? ' atividade' : ' atividades') + ' no período: ' +
        [v ? v + (v === 1 ? ' visita programada' : ' visitas programadas') : '', fe ? fe + (fe === 1 ? ' visita realizada' : ' visitas realizadas') : '', l ? l + (l === 1 ? ' lembrete' : ' lembretes') : '', a ? a + (a === 1 ? ' aplicação' : ' aplicações') : '', h ? h + (h === 1 ? ' colheita' : ' colheitas') : ''].filter(Boolean).join(', ') + '.'
        : 'Nada programado neste período. O PDF sai com o calendário vazio.';
    }
    ov.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { modo = b.dataset.p; if (modo === 'per') { $('#pjDe', ov).value = seg; $('#pjAte', ov).value = addDias(seg, 6); } atualizar(); }; });
    ov.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { seg = addDias(seg, 7 * Number(b.dataset.w)); atualizar(); }; });
    ['#pjResp', '#pjFaz', '#pjLemb', '#pjFeitas', '#pjApl', '#pjColh', '#pjDe', '#pjAte'].forEach(function (s) { var n = $(s, ov); if (n) n.addEventListener('change', atualizar); });
    atualizar();
    ov.onclick = function (ev) {
      var m = ev.target.dataset && ev.target.dataset.m;
      if (m === 'no' || ev.target === ov) { ov.remove(); return; }
      if (m !== 'ok') return;
      var o = escolha();
      if (!o.de || !o.ate || o.ate < o.de) { toast('Escolha o período'); return; }
      if (difDias(o.ate, o.de) > 92) { toast('Escolha um período de até 3 meses'); return; }
      var fz = o.faz !== '*' ? fazDe(o.faz) : null;
      var bytes = PlanoPDF.plano({ de: o.de, ate: o.ate, resp: o.resp, fazNome: fz ? fz.nome : '', apl: o.apl, colh: o.colh, feitas: o.feitas, ativ: agEventos(o), logo: AG.logo, empresa: AG.emp.empresa, cidade: AG.emp.cidade });
      ov.remove();
      PlanoPDF.entregar(bytes, PlanoPDF.nomeArq('planejamento-' + (o.resp === '*' ? 'todos' : o.resp) + '-' + o.de), 'Planejamento das Atividades', toast);
    };
  }
  function agClique(a, v) {
    var e = AG.ev[Number(v)];
    if (a === 'agsel' || a === 'agir') { AG.sel = v; if (a === 'agir') { var d0 = new Date(v + 'T12:00:00'); AG.cy = d0.getFullYear(); AG.cm = d0.getMonth(); } agPintar(); return; }
    if (a === 'agnovo') { agModal(null, '', v || AG.sel); return; }
    var se = e && e.k === 'lemb' ? (agSerie(e.l.id) || e.l) : null, ehSerie = !!se && Number(se.repetir) > 0;
    if (a === 'agev') { if (!e) return; AG.sel = e.d; agPintar(); if (e.k === 'lemb') agModal(se, ehSerie ? e.d : ''); else if (e.r) agAbrirRec(e.r); return; }
    if (a === 'agedit' && se) { agModal(se, ehSerie ? e.d : ''); return; }
    if (a === 'agdel' && se) { agApagar(se, ehSerie ? e.d : ''); return; }
    if ((a === 'agfeito' || a === 'agdesfeito') && se) {
      // visita frequente: marca ou desmarca só aquele dia
      if (ehSerie) { var fl = agLst(se.feitos).filter(function (x) { return x !== e.d; }); if (a === 'agfeito') fl.push(e.d); agSalvar(Object.assign(cp(se), { feitos: fl })); }
      else agSalvar(Object.assign(cp(se), { feito: a === 'agfeito' ? 1 : 0 }));
      return;
    }
    if (a === 'agrec' && e) { agAbrirRec(e.r); return; }
    if (a === 'agmodo') { AG.modo = v; agPintar(); return; }
    if (a === 'agver') { AG.ver[v] = !AG.ver[v]; try { localStorage.setItem('agc-ver', JSON.stringify(AG.ver)); } catch (e2) { /* só nesta visita */ } agPintar(); agDashPintar(); return; }
    if (a === 'aghoje') { var t = new Date(); AG.cy = t.getFullYear(); AG.cm = t.getMonth(); AG.sel = hoje(); agPintar(); return; }
    if (a === 'agnav') {
      if (AG.modo === 'sem') { AG.sel = addDias(AG.sel, 7 * Number(v)); var d1 = new Date(AG.sel + 'T12:00:00'); AG.cy = d1.getFullYear(); AG.cm = d1.getMonth(); }
      else { AG.cm += Number(v); if (AG.cm < 0) { AG.cm = 11; AG.cy--; } if (AG.cm > 11) { AG.cm = 0; AG.cy++; } AG.sel = AG.cy + '-' + p2(AG.cm + 1) + '-01'; }
      agPintar(); return;
    }
    if (a === 'agpdf') { agModalPdf(); return; }
  }
  function agMuda(n) {
    var c = n.dataset.c;
    if (c === 'agfaz') AG.faz = n.value; else if (c === 'agresp') AG.resp = n.value; else return;
    agPintar();
  }
  function agAbrirRec(r) {
    var b = document.getElementById('abaRecs'); if (!b || !r) return;
    b.click();
    R.faz = r.fazenda_id; R.prod = produtorDe(fazDe(R.faz)); R.view = 'det'; R.id = r.id; pintarRecs();
  }
  // cartão "Agenda da semana" na Visão geral: resumo da semana; clicar leva à aba Calendário
  async function agDash() {
    var cx = document.getElementById('caixaAgenda'), aba = document.getElementById('abaAgenda');
    if (!aba) { if (cx) cx.remove(); return; }
    if (!cx) { cx = document.createElement('div'); cx.className = 'caixa agd'; cx.id = 'caixaAgenda'; $('#kpis').insertAdjacentElement('afterend', cx); }
    try { var r = await api('/api/agro/lembretes'); AG.lemb = (r && r.lembretes) || []; } catch (e) { /* mostra o que tiver */ }
    await agColheita();
    agDashPintar();
  }
  function agDashPintar() {
    var cx = document.getElementById('caixaAgenda'); if (!cx) return;
    var ini = agSeg(hoje()), fim = addDias(ini, 6);
    var ev = agEventos({ faz: '*', resp: '*', lemb: AG.ver.lemb, feitas: AG.ver.feitas, apl: AG.ver.apl, colh: AG.ver.colh, de: ini, ate: fim }), por = {};
    ev.forEach(function (e) { (por[e.d] = por[e.d] || []).push(e); });
    var dias = '';
    for (var i = 0; i < 7; i++) {
      var d = addDias(ini, i), es = por[d] || [], cores = [];
      es.forEach(function (e) { if (cores.indexOf(e.cor) < 0) cores.push(e.cor); });
      dias += '<button class="agd-dia' + (d === hoje() ? ' hoje' : '') + (d < hoje() ? ' passou' : '') + '" data-ag="dia" data-v="' + d + '" title="' + esc(es.map(function (e) { return (e.hora ? e.hora + ' ' : '') + e.tit; }).join('\n')) + '">' +
        '<small>' + ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'][i] + '</small><b>' + Number(d.slice(8, 10)) + '</b>' +
        '<i>' + cores.slice(0, 3).map(function (c) { return '<span class="c-' + c + '">' + agIco(c) + '</span>'; }).join('') + '</i>' +
        (es.length ? '<em>' + es.length + '</em>' : '') + '</button>';
    }
    var nV = ev.filter(function (e) { return e.cor === 'vis'; }).length, nL = ev.filter(function (e) { return e.cor === 'lem'; }).length,
      nA = ev.filter(function (e) { return !e.lemb && e.k !== 'colh'; }).length, nC = ev.filter(function (e) { return e.k === 'colh'; }).length, nF = ev.filter(function (e) { return e.k === 'rel'; }).length;
    var prox = agUmaDeCada(agEventos({ faz: '*', resp: '*', lemb: true, feitas: false, apl: false, colh: false }).filter(function (e) { return !e.feito && e.d >= hoje(); })).slice(0, 4);
    cx.innerHTML = '<div class="cab-caixa"><h2>📅 Agenda da semana <small>' + curta(ini) + ' a ' + curta(fim) + '</small></h2><button class="btn-mini" data-ag="abrir">Abrir calendário ›</button></div>' +
      '<div class="agd-sem">' + dias + '</div>' +
      '<div class="agd-res"><span><b>' + nV + '</b> ' + (nV === 1 ? 'visita programada' : 'visitas programadas') + '</span>' + (AG.ver.feitas ? '<span><b>' + nF + '</b> ' + (nF === 1 ? 'realizada' : 'realizadas') + '</span>' : '') + '<span><b>' + nL + '</b> ' + (nL === 1 ? 'lembrete' : 'lembretes') + '</span>' +
        (ST.mod.recomendacoes && AG.ver.apl ? '<span><b>' + nA + '</b> ' + (nA === 1 ? 'aplicação' : 'aplicações') + '</span>' : '') +
        (ST.mod.plantio && AG.ver.colh ? '<span><b>' + nC + '</b> ' + (nC === 1 ? 'colheita prevista' : 'colheitas previstas') + '</span>' : '') + '</div>' +
      (prox.length ? '<div class="agd-prox">' + prox.map(function (e) {
        return '<button class="agd-it c-' + e.cor + '" data-ag="dia" data-v="' + e.d + '">' + agIco(e.cor) + '<b>' + (e.d === hoje() ? 'Hoje' : curta(e.d)) + (e.hora ? ' ' + esc(e.hora) : '') + '</b><span>' + esc(e.tit) +
          (e.l && e.l.responsavel ? ' · 👤 ' + esc(e.l.responsavel) : '') + '</span></button>';
      }).join('') + '</div>' : '<div class="nota">Nenhuma visita ou lembrete programado. Clique para programar no calendário.</div>');
    cx.onclick = function (ev2) {
      var n = ev2.target.closest('[data-ag]');
      var dia = n && n.dataset.ag === 'dia' ? n.dataset.v : '';
      if (dia) { AG.sel = dia; var d0 = new Date(dia + 'T12:00:00'); AG.cy = d0.getFullYear(); AG.cm = d0.getMonth(); }
      else if (!AG.cy) { AG.sel = hoje(); }
      var b = document.getElementById('abaAgenda'); if (b) { b.click(); window.scrollTo(0, 0); }
    };
  }

  async function agFeitas() {
    try { var r = await api('/api/agro/visitas-feitas'); AG.feitas = (r && r.visitas) || []; } catch (e) { /* segue sem as visitas feitas */ }
  }
  async function agColheita() {
    var pf = agFeitas();   // visitas realizadas: todas as contas
    if (ST.mod.plantio) { try { var r = await api('/api/agro/colheita-prevista'); AG.colh = (r && r.colheita) || []; } catch (e) { /* segue sem colheita */ } }
    else AG.colh = [];
    await pf;
  }
  async function abrirAgenda() {
    if (!tA) return;
    if (!AG.lemb.length) tA.innerHTML = '<div class="aviso">Carregando…</div>';
    agPerfil();
    try { var r = await api('/api/agro/lembretes'); AG.lemb = (r && r.lembretes) || []; } catch (e) { toast('Não consegui buscar a agenda: ' + e.message); }
    await agColheita();
    if (!(cad().fazendas || []).length) await baixar();
    agPintar();
  }

  var iniciado = false;
  window.agroIniciar = async function () {
    if (!iniciado) {
      iniciado = true;
      tP = document.getElementById('agPlantio'); tR = document.getElementById('agRecs');
      ligarTela(tP, cliquePlantio, mudancaPlantio); ligarTela(tR, cliqueRecs, mudancaRecs);
      tM = document.getElementById('agMapas'); if (tM) ligarTela(tM, cliqueMapas, mudancaMapas);
      var amp = document.getElementById('abaMapas'); if (amp) amp.addEventListener('click', function () { abrirMapas(); });
      tP.addEventListener('input', function (ev) {
        var n = ev.target;
        if (n.dataset && n.dataset.k && n.tagName === 'INPUT') entradaPlantio(n);
        if (n.dataset && n.dataset.x && P.ed && P.ed.extras) {   // plantio parcial: outra variedade do talhão
          var px = P.ed.extras[Number(n.dataset.i)]; if (!px) return;
          px[n.dataset.x] = n.dataset.x === 'ha' ? numBR(n.value) : n.value;
        if (n.dataset.x === 'sem_m' || n.dataset.x === 'sem_ha') {   // população: uma calcula a outra pelo espaçamento da linha de cima
          var espX = espDe(P.ed.cultura, P.ed.espac_cm);
          if (n.dataset.x === 'sem_m') { px.sem_m = numBR(n.value); px.sem_ha = px.sem_m && espX ? Math.round(px.sem_m * 10000 / (espX / 100)) : 0; }
          else { px.sem_ha = Math.round(numBR(n.value)); px.sem_m = px.sem_ha && espX ? Math.round(px.sem_ha * (espX / 100) / 10000 * 10) / 10 : 0; }
          var outro = tP.querySelector('[data-x="' + (n.dataset.x === 'sem_m' ? 'sem_ha' : 'sem_m') + '"][data-i="' + n.dataset.i + '"]');
          if (outro) outro.value = n.dataset.x === 'sem_m' ? (px.sem_ha ? fmt(px.sem_ha, 0) : '') : (px.sem_m ? String(px.sem_m).replace('.', ',') : '');
        }
          var rp = $('#agPartes', tP); if (rp) rp.innerHTML = resumoPartes(P.ed, talhaoEd());
        }
      });
      tR.addEventListener('input', function (ev) { var n = ev.target; if (R.W && n.dataset && n.dataset.w === 'obs') R.W.obs = n.value; if (R.W && n.dataset && n.dataset.w === 'oplivre') R.W.op = n.value; });
      var ap = document.getElementById('abaPlantio'), ar = document.getElementById('abaRecs');
      if (ap) ap.addEventListener('click', function () { marcaNvA('plantio'); abrirPlantio(); });
      var am = document.getElementById('abaModulos'); if (am) am.addEventListener('click', function () { marcaNvA('modulos'); });
      if (ar) ar.addEventListener('click', function () { marcaNvA('recs'); abrirRecs(); });
      var ac = document.getElementById('abaCusto'); if (ac) ac.addEventListener('click', function () { agroCusto(); });
      var acl = document.getElementById('abaColheita'); if (acl) acl.addEventListener('click', function () { agroColheita(); });
      tA = document.getElementById('agAgenda');
      if (tA) ligarTela(tA, agClique, agMuda);
      var ag = document.getElementById('abaAgenda'); if (ag) ag.addEventListener('click', function () { abrirAgenda(); });
      var aa = document.getElementById('abaAcessos'); if (aa) aa.addEventListener('click', function () { agroAcessos(); });
    }
    zoomIniciar();
    await atualizarModulos();
    if (ST.mod.plantio || ST.mod.recomendacoes) avisoNovoAdm();
    await baixar();   // cadastro (fazendas e responsáveis) vale para todas as contas
    agDash();
  };

  function ligarTela(el, clique, muda) {
    el.addEventListener('click', function (ev) {
      var n = ev.target.closest('[data-a]'); if (!n || !el.contains(n)) return;
      if (n.tagName === 'INPUT' || n.tagName === 'SELECT') return;
      clique(n.dataset.a, n.dataset.v, n);
    });
    el.addEventListener('change', function (ev) { var n = ev.target; if (n.tagName === 'INPUT' || n.tagName === 'SELECT' || n.tagName === 'TEXTAREA') muda(n); });
  }
})();
`;
