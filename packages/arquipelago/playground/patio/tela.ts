import type { Sala } from '@sistemazero/arquipelago-contracts/patio/planta'
import icones from '../../src/aventura/icones.json'

const ico = (k: keyof typeof icones) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${icones[k]}</svg>`
function botao(id: string, rotulo: string, k: keyof typeof icones, tipo = 'branco', texto = true) {
  return (
    '<button id="' +
    id +
    '" aria-label="' +
    rotulo +
    '" class="kz-botao kz-botao--' +
    tipo +
    '">' +
    ico(k) +
    (texto ? rotulo : '') +
    '</button>'
  )
}
const raiz = document.querySelector<HTMLElement>('#jogo')!
export const el = (id: string) => document.getElementById(id)!
export function preparar(params: URLSearchParams) {
  const faixa = params.get('faixa') ?? ''
  const html = document.documentElement
  html.dataset.band = [
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ].includes(faixa)
    ? faixa
    : 'construtor'
  html.dataset.szPalette = params.get('paleta') ?? 'blue'
  html.dataset.szLargeControls = String(params.has('ampliar'))
  raiz.innerHTML = `<section id="espera" class="kz-texto">${ico('sun')}Preparando o Pátio do Sol…</section>`
}
export function falha() {
  raiz.innerHTML =
    '<section id="espera" class="kz-texto">' +
    ico('sun') +
    'Vamos abrir o pátio de novo?<br>' +
    botao('tentar', 'Tentar de novo', 'rotate-cw', 'denovo') +
    '</section>'
  el('tentar').onclick = () => location.reload()
}
export function tela(r: Sala, canvas: HTMLCanvasElement) {
  raiz.innerHTML =
    '<header><div class="nome">' +
    ico('sun') +
    '<div><p class="kz-apoio">Ilha Faísca · Teste 3D</p><h1 class="kz-titulo">Pátio do Sol</h1></div></div><nav>' +
    [4, 8]
      .map((n) => botao(`sala${n}`, `Sala ${n}`, 'blocks', r.nivel === n ? 'denovo' : 'branco'))
      .join('') +
    botao('como', 'Controles', 'gamepad-2') +
    '</nav></header>' +
    '<main><div role="status" class="kz-texto" id="aviso" hidden></div><div id="ajuda" hidden><h2 class="kz-secao">Como jogar</h2><p class="kz-texto">Chegue perto do bloco e olhe para ele. Só o bloco com o símbolo certo abre cada portão.</p>' +
    '<p class="kz-texto">Ande com as setas, WASD ou um toque no chão. Use E para empurrar, espaço para pular, Shift para correr e Z para desfazer. Arraste para olhar ou use Q e R.</p><p class="kz-texto">No controle, use os analógicos para andar e olhar. A pula, B empurra e X desfaz. Esta tentativa fica só nesta aba.</p>' +
    botao('voltar', 'Voltar', 'play', 'seguir') +
    '</div></main>' +
    '<footer><section><p class="kz-apoio" id="passos"></p><h2 class="kz-secao">' +
    r.nivel +
    ' · ' +
    r.nome +
    '</h2><p class="kz-texto" id="pista">' +
    r.texto +
    '</p></section>' +
    '<div class="pad">' +
    botao('w', 'Frente', 'arrow-up', 'branco', false) +
    botao('a', 'Esquerda', 'arrow-left', 'branco', false) +
    botao('s', 'Atrás', 'arrow-down', 'branco', false) +
    botao('d', 'Direita', 'arrow-right', 'branco', false) +
    '</div>' +
    '<div class="acoes">' +
    botao('pular', 'Pular', 'move-up') +
    botao('correr', 'Correr', 'footprints') +
    botao('empurrar', 'Empurrar', 'hand', 'seguir') +
    '</div><div class="ferramentas">' +
    botao('dica', 'Dica', 'lightbulb') +
    botao('desfazer', 'Desfazer', 'undo-2') +
    botao('reset', 'Recomeçar', 'rotate-ccw') +
    '</div></footer>'
  raiz.querySelector('main')!.prepend(canvas)
  el('empurrar').style.visibility = 'hidden'
  for (const n of [4, 8])
    el(`sala${n}`).onclick = () => {
      const url = new URL(location.href)
      url.searchParams.set('sala', String(n))
      location.href = url.href
    }
}
