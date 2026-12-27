import { loadGameUiFont } from '../gameUiFont'
import { CENA_MONTAGEM } from './arrumacaoAoVivo'
import { CENA_VIVA_EXPLORADOR_HINT } from './stageHint'

/**
 * O lado de dentro do palco do Explorador (canvas do Explorador, página 7c, 24/12/2026): a folha de
 * estilo que o Estúdio leva à prévia junto da dica do jeito. O motor (`runtimeStage.ts`) só põe as
 * classes `sz-palco__*`; a cara mora aqui, porque só existe no Estúdio. No player e no site exportado
 * não há dica nem folha, e o palco é o de sempre.
 *
 * As medidas e as cores são as da régua do Explorador (`@sistemazero/ui/kids/regua.css`), escritas
 * por extenso: a prévia é outro documento e não enxerga a folha da plataforma. `palcoExplorador.test.ts`
 * confere as duas.
 */

/** A linha de Rodar, Parar, Começo e estrelas: a altura do botão, o contorno de cima e o vão. */
export const CENA_BARRA_EXPLORADOR_PX = 70
/** A folga em volta do que está no documento, para o contorno e o relevo dos botões não cortarem. */
export const CENA_FOLGA_EXPLORADOR_PX = 6

export const CORES_DO_PALCO = {
  verde: '#0b7a54',
  verdeDegrau: '#005639',
  vermelho: '#cf3f36',
  vermelhoDegrau: '#8f2620',
  quaseSuave: '#fff3c4',
  quaseTexto: '#5c4400',
  certo: '#005639',
  naoFoi: '#a32018',
  amarelo: '#ffc02e',
} as const

const C = CORES_DO_PALCO

/** As cores que mudam com a paleta que a criança escolheu: chegam com o valor de agora. */
export const TOKENS_DA_PALETA = {
  '--sz-action': '#1b5cf3',
  '--sz-ink': '#0f1a33',
  '--sz-line': '#d6deea',
  '--sz-card-step': '#b9c6d9',
  '--sz-ground': '#e9eef6',
} as const

/** Os desenhos do design system (lucide), no traço das peças. */
const desenho = (corpo: string, cor: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${corpo}</svg>`,
  )}")`
const BANDEIRA =
  '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>'
const QUADRADO = '<rect x="5" y="5" width="14" height="14" rx="2" fill="#fff"/>'
const VOLTA = '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'
const REPETE =
  '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'

export const palcoExploradorCss = `
body{margin:0;background:#fff;color:var(--sz-ink);font-family:Nunito,system-ui,sans-serif;height:100vh;overflow:hidden}
.sz-palco{position:relative;display:flex;flex-direction:column;box-sizing:border-box;height:100vh;padding:0 ${CENA_FOLGA_EXPLORADOR_PX}px ${CENA_FOLGA_EXPLORADOR_PX}px;background:#fff}
.sz-palco__barra{flex:none;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;box-sizing:border-box;height:${CENA_BARRA_EXPLORADOR_PX}px;padding-top:2px}
.sz-palco__botoes{display:flex;gap:12px}
.sz-palco__b{display:inline-flex;align-items:center;justify-content:center;gap:11px;min-height:58px;padding:0 23px;border:0;border-radius:18px;background:var(--cor);box-shadow:var(--contorno,0 0),0 5px 0 var(--degrau);color:#fff;font:900 20px/1.1 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
.sz-palco__b::before{content:"";flex:none;width:26px;height:26px;background:var(--desenho) center/contain no-repeat}
.sz-palco__b:active{translate:0 5px;box-shadow:var(--contorno,0 0)}
.sz-palco__b:focus-visible{outline:3px solid var(--sz-ink);outline-offset:-6px}
.sz-palco__b--rodar{--cor:${C.verde};--degrau:${C.verdeDegrau};--desenho:${desenho(BANDEIRA, '#fff')}}
[data-sz-testar] .sz-palco__b--rodar{--contorno:inset 0 0 0 4px ${C.amarelo}}
/* A bandeira pulsa sem mover o alvo do toque. */
@media (prefers-reduced-motion:no-preference){[data-sz-testar] .sz-palco__b--rodar::before{animation:sz-testar 1.2s ease-in-out infinite}}
@keyframes sz-testar{50%{scale:1.16}}
.sz-palco__b--parar{--cor:${C.vermelho};--degrau:${C.vermelhoDegrau};--desenho:${desenho(QUADRADO, '#fff')}}
.sz-palco__b--comeco{--cor:#fff;--degrau:var(--sz-card-step);--contorno:0 0 0 2px var(--sz-line);box-shadow:var(--contorno),0 5px 0 2px var(--degrau);color:var(--sz-action)}
.sz-palco__b--comeco::before{background:currentColor;mask:${desenho(VOLTA, '#000')} center/contain no-repeat}
.sz-palco__estrelas{display:flex;align-items:center;gap:6px;height:58px;font-weight:900;font-size:21px}
.sz-palco__estrelas>div{display:flex;gap:1px}
.sz-palco__estrelas svg{display:block;width:28px;height:28px}
.sz-palco__estrelas path{stroke:#c98500}
.sz-palco__estrelas path[fill="none"]{fill:#fff}
.sz-palco__avisos{flex:none;display:none;flex-wrap:wrap;align-items:center;gap:8px;padding-bottom:8px;font-weight:800;font-size:16px}
.sz-palco__observacao{display:flex;align-items:center;gap:6px;box-sizing:border-box;max-width:100%;min-height:44px;padding:2px 12px;border-radius:16px;background:var(--sz-ground)}
.sz-palco__observacao img{width:40px;height:40px;object-fit:contain}
.sz-palco__observacao [data-foi]{font-size:22px;line-height:1;color:${C.certo}}
.sz-palco__observacao [data-foi="nao"]{color:${C.naoFoi}}
.sz-palco__recado{flex-basis:100%;padding:10px 14px;border-radius:16px;background:${C.quaseSuave};color:${C.quaseTexto};line-height:1.35}
.sz-palco__area{flex:1 1 auto;min-height:0;display:flex;justify-content:center;container-type:size}
.sz-palco__cena{position:relative;width:min(100cqw,100cqh*1180/600);aspect-ratio:1180/600;align-self:flex-start;border-radius:16px;overflow:hidden;background:#9fdcff}
.sz-palco__tela{display:block;width:100%;height:100%;touch-action:none}
.sz-palco__repetindo{display:none;position:absolute;left:12px;bottom:12px;align-items:center;gap:8px;min-height:44px;box-sizing:border-box;padding:4px 14px 4px 10px;border-radius:999px;background:#fff;font-weight:900;font-size:17px}
.sz-palco__repetindo::before{content:"";width:24px;height:24px;background:${desenho(REPETE, '#b55a00')} center/contain no-repeat}
.sz-palco__sem3d{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--sz-ground);font-weight:800;font-size:18px;line-height:1.35;text-align:center}
@media (max-width:640px){
.sz-palco__botoes{gap:8px}
.sz-palco__b{gap:7px;padding:0 14px}
}
@media (min-width:480px) and (max-width:560px){
.sz-palco__b{gap:6px;padding:0 10px;font-size:18px}
.sz-palco__b::before{width:22px;height:22px}
.sz-palco__estrelas svg{width:24px;height:24px}
}
@media (max-width:479px){
.sz-palco__estrelas{position:absolute;z-index:3;top:${CENA_BARRA_EXPLORADOR_PX + 8}px;right:${CENA_FOLGA_EXPLORADOR_PX + 8}px;height:auto;padding:3px 10px 3px 6px;border-radius:999px;background:#fff}
}
/* A prévia na aula expandida mede 280 a 330 px de altura mesmo no computador.
   Reserve as colunas laterais para palcos mais baixos ou bem panorâmicos. */
@media (max-height:279px) and (min-aspect-ratio:14/10), (max-height:330px) and (min-aspect-ratio:21/10){
.sz-palco{flex-direction:row;gap:8px;padding:0 2px 6px}
.sz-palco__barra{display:contents}
.sz-palco__botoes{flex:none;flex-direction:column;gap:10px;padding-top:2px}
.sz-palco__b{min-height:46px;padding:0 12px 0 10px;gap:7px;justify-content:flex-start;font-size:18px}
.sz-palco__b::before{width:22px;height:22px}
.sz-palco__estrelas{position:static;order:2;flex:none;flex-direction:column;height:auto;padding:4px 0 0;background:none}
.sz-palco__estrelas>div{flex-direction:column}
.sz-palco__avisos{order:3;max-width:28%;align-content:flex-start}
}
@media (max-width:420px){
.sz-palco__b{gap:5px;padding:0 8px;font-size:18px}
.sz-palco__b::before{width:22px;height:22px}
}
@media (max-width:355px){
.sz-palco__botoes{gap:5px}
.sz-palco__b{gap:3px;padding:0 5px;font-size:16px}
.sz-palco__b::before{width:17px;height:17px}
}
@media (max-width:295px){
.sz-palco__b::before{display:none}
}
`

/**
 * O modo de montagem (26/12/2026): a criança muda um bloco e o jogo para, com cada um onde está; o
 * Rodar fica em destaque até o próximo teste. O documento aberto não recebe código novo (CSP por
 * hash): com o programa velho, o Rodar do palco só avisa o Estúdio, que abre o documento novo.
 */
export const montagemDoPalco = `(function () {
  var velho = false, raiz = document.documentElement;
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.source !== window.parent || !d || d.type !== '${CENA_MONTAGEM}') return;
    velho = d.velho === true;
    raiz.toggleAttribute('data-sz-testar', d.testar === true);
    if (d.parar !== true) return;
    var parar = document.querySelector('.sz-palco__b--parar'), avisa = window.__szCenaVivaReport;
    // O palco 3D chega depois do documento: ele já nasce parado.
    if (!parar) { window.__szCenaVivaParado = true; return; }
    // Quem parou foi a mudança no bloco, que o Estúdio já conhece.
    window.__szCenaVivaReport = null;
    try { parar.click(); } finally { window.__szCenaVivaReport = avisa; }
  });
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest || !e.target.closest('.sz-palco__b--rodar')) return;
    raiz.removeAttribute('data-sz-testar');
    window.__szCenaVivaParado = false;
    if (!velho) return;
    e.stopImmediatePropagation();
    if (typeof window.__szCenaVivaReport === 'function') window.__szCenaVivaReport({ acao: 'rodar' });
  }, true);
})();`

/** O texto que a prévia recebe: a dica do jeito, a folha, a letra das peças (Nunito) e a montagem. */
export function palcoExploradorScript(
  fonteCss: string,
  paleta: Readonly<Record<string, string>> = TOKENS_DA_PALETA,
): string {
  const tokens = Object.entries(paleta).map(([nome, cor]) => `${nome}:${cor};`)
  return (
    `${CENA_VIVA_EXPLORADOR_HINT}(function(){var s=document.createElement("style");` +
    `s.textContent=${JSON.stringify(`${fonteCss}:root{${tokens.join('')}}${palcoExploradorCss}`)};` +
    `(document.head||document.documentElement).appendChild(s)})();${montagemDoPalco}`
  )
}

/** O valor de agora das cores da paleta, só quando é uma cor escrita por extenso. */
export function paletaDaTela(el: Element | null): Record<string, string> {
  const estilo = el && typeof getComputedStyle === 'function' ? getComputedStyle(el) : null
  return Object.fromEntries(
    Object.entries(TOKENS_DA_PALETA).map(([nome, reserva]) => {
      const cor = estilo?.getPropertyValue(nome).trim() ?? ''
      return [nome, /^#[0-9a-f]{3,8}$/i.test(cor) ? cor : reserva]
    }),
  )
}

/** A letra é a dos textos dos jogos e só baixa no Estúdio do Explorador. */
export async function loadPalcoExplorador(el: Element | null): Promise<string> {
  const fonte = await loadGameUiFont('nunito', { includeThemeVariable: false })
  return palcoExploradorScript(fonte.css, paletaDaTela(el))
}
