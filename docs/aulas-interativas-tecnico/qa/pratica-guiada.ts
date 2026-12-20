import { readFileSync } from 'node:fs'
import type { InteractiveBlock, LearningChoice } from '../../../packages/core/src/learning'

export interface Caso {
  pergunta: string
  representacao: string
  resposta: string
  alternativas: string[]
  explicacao: string
  cenarios?: { rotulo: string; resultado: string }[]
}

export function lerCasos(caminho: string): Caso[] {
  return readFileSync(caminho, 'utf8')
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha && !linha.startsWith('#'))
    .map((linha, indice) => {
      const campos = linha.split('|').map((campo) => campo.trim())
      const [pergunta, representacao, resposta, primeira, segunda, explicacao] = campos
      if (
        campos.length !== 6 ||
        campos.some((campo) => !campo) ||
        new Set([resposta, primeira, segunda]).size !== 3
      )
        throw new Error(`Caso inválido no curso ${caminho}, prática ${indice + 1}`)
      return { pergunta, representacao, resposta, alternativas: [primeira, segunda], explicacao }
    })
}

function escapar(valor: string) {
  return valor.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function painel(caso: Caso, escolhas: LearningChoice[]) {
  const opcoes = escolhas
    .map(
      ({ id, label }) =>
        `<label><input type="radio" name="hipotese" value="${id}"> <span>${escapar(label)}</span></label>`,
    )
    .join('')
  const cenarios = caso.cenarios
    ?.map(
      ({ rotulo, resultado }, i) => `
    <button type="button" data-cenario="${i}" aria-pressed="false" aria-controls="resultado-${i}">${escapar(rotulo)}</button>
    <div role="status"><p id="resultado-${i}" hidden>${escapar(resultado)}</p></div>`,
    )
    .join('')
  return `
<style>
body{font:1rem/1.55 system-ui,sans-serif;color:#17243a;background:#f2f6fc;margin:0;padding:0}
main{padding:1rem;overflow-wrap:anywhere}p{margin:0 0 .75rem}
fieldset{min-inline-size:0;margin:0 0 .75rem;border:0;padding:0}
legend{font-weight:600;margin-bottom:.35rem;padding:0}
label{display:flex;gap:.5rem;align-items:center;min-height:44px;cursor:pointer}
input[type=radio]{margin:0;width:1.05rem;height:1.05rem;flex:none;accent-color:#235ac5}
button{font:inherit;color:#17243a;background:white;border:1px solid #50647d;border-radius:.45rem;padding:.5rem .8rem;min-height:44px;text-align:left;cursor:pointer}
button:focus-visible,input:focus-visible{outline:3px solid #235ac5;outline-offset:3px}
${
  cenarios
    ? `[data-cenario][aria-pressed=true]{background:#d7e6ff;border-color:#235ac5}
[data-cenario]{margin:.3rem .3rem .3rem 0}
`
    : ''
}#apoio{margin:.85rem 0 0;padding:.65rem .8rem;border-left:3px solid #235ac5;background:white}
</style><main>
<p>${escapar(caso.pergunta)}</p>
<fieldset><legend>Qual é sua hipótese?</legend>${opcoes}</fieldset>
<button type="button" id="alternar" aria-expanded="false" aria-controls="apoio">Consultar apoio</button>
${cenarios ? `<div id="apoio" hidden><p>${escapar(caso.representacao)}</p><fieldset><legend>Compare as duas condições</legend>${cenarios}</fieldset></div>` : `<p id="apoio" hidden>${escapar(caso.representacao)}</p>`}
</main><script>
const botao = document.getElementById('alternar')
const apoio = document.getElementById('apoio')
${
  cenarios
    ? `const cenarios = Array.from(document.querySelectorAll('[data-cenario]'))
let cenario = ''
function selecionarCenario(id) {
  cenario = cenarios.some((botao) => botao.dataset.cenario === id) ? id : ''
  for (const botao of cenarios) {
    const selecionado = botao.dataset.cenario === cenario
    botao.setAttribute('aria-pressed', String(selecionado))
    document.getElementById(botao.getAttribute('aria-controls')).hidden = !selecionado
  }
}
for (const botao of cenarios) botao.addEventListener('click', () => {
  selecionarCenario(botao.dataset.cenario)
  gravar()
})
`
    : ''
}const opcoes = Array.from(document.querySelectorAll('input[name="hipotese"]'))
function gravar() {
  const hipotese = opcoes.find((opcao) => opcao.checked)?.value || ''
  window.learning.save({ hipotese, apoioAberto: !apoio.hidden${cenarios ? ', cenario' : ''} })
}
function mostrar(aberto) {
  apoio.hidden = !aberto
  botao.setAttribute('aria-expanded', String(aberto))
  botao.textContent = aberto ? 'Recolher apoio' : 'Consultar apoio'
}
botao.addEventListener('click', () => {
  const aberto = apoio.hidden
  mostrar(aberto)
  gravar()
  if (aberto) window.learning.participated()
})
for (const opcao of opcoes) opcao.addEventListener('change', gravar)
addEventListener('learning:restore', (evento) => {
  for (const opcao of opcoes) opcao.checked = opcao.value === evento.detail?.hipotese
${cenarios ? '  selecionarCenario(evento.detail?.cenario)\n' : ''}  mostrar(evento.detail?.apoioAberto === true)
})
const painel = document.querySelector('main')
new ResizeObserver(() => window.learning.resize(Math.ceil(painel.getBoundingClientRect().height))).observe(painel)
</script>`
}

export function blocoDePratica(caso: Caso, momento: number, numero: number): InteractiveBlock {
  const ordem = [...caso.alternativas]
  ordem.splice((numero + momento) % 3, 0, caso.resposta)
  const choices = ordem.map((label, i) => ({ id: ['a', 'b', 'c'][i], label }))
  return {
    kind: 'interactive',
    title: momento === 0 ? 'Explore o caso' : 'Aplique em outro caso',
    instructions: 'Registre uma hipótese, consulte o apoio e confirme sua resposta abaixo.',
    hints: [],
    required: true,
    activity: { type: 'html', html: painel(caso, choices) },
    checkpoint: {
      prompt: caso.pergunta,
      choices,
      correctChoiceId: choices[ordem.indexOf(caso.resposta)].id,
      explanation: caso.explicacao,
    },
  }
}
