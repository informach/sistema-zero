import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  type InteractiveBlock,
  isLearningManifest,
  type LearningChoice,
  type LearningManifest,
} from '../../../../../packages/core/src/learning'
import { formatarJson } from '../../../../aulas-interativas-tecnico/qa/formatar-json'

const raiz = resolve(import.meta.dir, '../../..')
const secao = 'faca-voce'
const chaves = ['faca-voce-explorar', 'faca-voce-aplicar']
const antiga = 'verificacao'
const tituloRoteiro = '\n## Faça você na aula\n'
const cursos = {
  realizador: {
    pasta: 'realizador/matematica-olimpica/aulas',
    aulas: 68,
    objetivo: 'Escolher uma representação, justificar a estratégia e aplicá-la a outro problema.',
  },
  pais: {
    pasta: 'pais/apoiar-a-preparacao-matematica',
    aulas: 8,
    objetivo:
      'Interpretar o que a criança já mostrou e escolher uma intervenção que preserve sua autonomia.',
  },
  professores: {
    pasta: 'professores/ensinar-matematica-olimpica/aulas',
    aulas: 10,
    objetivo: 'Ler a evidência de aprendizagem e justificar a próxima decisão didática.',
  },
}

interface Caso {
  pergunta: string
  representacao: string
  resposta: string
  alternativas: string[]
  explicacao: string
}

function lerCasos(publico: string): Caso[] {
  return readFileSync(resolve(import.meta.dir, `${publico}.txt`), 'utf8')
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
        throw new Error(`Caso inválido no curso ${publico}, prática ${indice + 1}`)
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
  return `
<style>
body{font:1rem/1.55 system-ui,sans-serif;color:#17243a;background:#f2f6fc;margin:0;padding:0}
main{padding:1rem;overflow-wrap:anywhere}p{margin:0 0 .75rem}
fieldset{min-inline-size:0;margin:0 0 .75rem;border:0;padding:0}
legend{font-weight:600;margin-bottom:.35rem;padding:0}
label{display:flex;gap:.5rem;align-items:center;min-height:44px;cursor:pointer}
input[type=radio]{margin:0;width:1.05rem;height:1.05rem;flex:none;accent-color:#235ac5}
button{font:inherit;color:#17243a;background:white;border:1px solid #50647d;border-radius:.45rem;padding:.5rem .8rem;min-height:44px;text-align:left;cursor:pointer}
button:focus-visible{outline:3px solid #235ac5;outline-offset:3px}
#apoio{margin:.85rem 0 0;padding:.65rem .8rem;border-left:3px solid #235ac5;background:white}
</style><main>
<p>${escapar(caso.pergunta)}</p>
<fieldset><legend>Qual é sua hipótese?</legend>${opcoes}</fieldset>
<button type="button" id="alternar" aria-expanded="false" aria-controls="apoio">Consultar apoio</button>
<p id="apoio" hidden>${escapar(caso.representacao)}</p>
</main><script>
const botao = document.getElementById('alternar')
const apoio = document.getElementById('apoio')
const opcoes = Array.from(document.querySelectorAll('input[name="hipotese"]'))
function gravar() {
  const hipotese = opcoes.find((opcao) => opcao.checked)?.value || ''
  window.learning.save({ hipotese, apoioAberto: !apoio.hidden })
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
  for (const opcao of opcoes) opcao.checked = opcao.value === evento.detail.hipotese
  mostrar(evento.detail.apoioAberto === true)
})
const painel = document.querySelector('main')
new ResizeObserver(() => window.learning.resize(Math.ceil(painel.getBoundingClientRect().height))).observe(painel)
</script>`
}

function bloco(caso: Caso, momento: number, numero: number): InteractiveBlock {
  const ordem = [...caso.alternativas]
  ordem.splice((numero + momento) % 3, 0, caso.resposta)
  const choices = ordem.map((label, i) => ({ id: ['a', 'b', 'c'][i], label }))
  return {
    kind: 'interactive',
    title: momento === 0 ? 'Explore o caso' : 'Aplique em outro caso',
    instructions: 'Consulte o apoio, compare com sua hipótese e escolha a resposta.',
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

function acrescentarPraticas(
  manifesto: LearningManifest,
  casos: Caso[],
  numero: number,
  objetivo: string,
): LearningManifest {
  const tinhaVerificacao = manifesto.blocks.some((item) => item.key === antiga)
  const sections = manifesto.sections
    .filter((parte) => parte.key !== secao)
    .map((parte) => ({
      ...parte,
      blockKeys: parte.blockKeys.filter((chave) => chave !== antiga),
    }))
  const blocks = manifesto.blocks.filter(
    (item) => item.key !== antiga && !chaves.includes(item.key),
  )
  const fechamento = sections.findIndex((parte) => parte.key === 'conferir')
  const posicao = fechamento < 0 ? sections.length : fechamento
  const primeiroBlocoFinal = sections[posicao]?.blockKeys[0]
  const indiceBlocoFinal = blocks.findIndex((item) => item.key === primeiroBlocoFinal)
  sections.splice(posicao, 0, {
    key: secao,
    title: 'Faça você',
    objective: objetivo,
    intent: 'application',
    blockKeys: chaves,
    workspaceKey: null,
    externalTool: null,
    pendingMedia: [],
    completion: { version: 1, blockIds: chaves },
  })
  blocks.splice(
    indiceBlocoFinal < 0 ? blocks.length : indiceBlocoFinal,
    0,
    ...casos.map((caso, i) => ({ key: chaves[i], content: bloco(caso, i, numero) })),
  )
  return {
    ...manifesto,
    ...(tinhaVerificacao
      ? { retireBlockKeys: [...new Set([...(manifesto.retireBlockKeys ?? []), antiga])] }
      : {}),
    blocks,
    sections,
  }
}

function revisarRoteiro(
  roteiro: string,
  casos: Caso[],
  antesDoFechamento: boolean,
  objetivo: string,
) {
  const original = roteiro
    .split(tituloRoteiro)[0]
    .split('\n## Verificação formativa\n')[0]
    .trimEnd()
  const transicao = antesDoFechamento
    ? 'Na edição da aula, inserir a seção antes do vídeo de fechamento.'
    : 'Na edição da aula, inserir a seção depois do último vídeo, antes da conclusão.'
  const momentos = casos.map((caso, i) =>
    [
      i === 0 ? '### Explore o caso' : '### Aplique em outro caso',
      caso.pergunta,
      `**Apoio.** ${caso.representacao}`,
      `**Resposta e devolutiva.** ${caso.resposta}. ${caso.explicacao}`,
    ].join('\n\n'),
  )
  return `${original}\n${tituloRoteiro}\n${transicao} ${objetivo}\n\nPedir uma hipótese antes de consultar o apoio. Depois da escolha, orientar a leitura da devolutiva e a passagem para o segundo caso.\n\n${momentos.join('\n\n')}\n`
}

const conferir = process.argv.includes('--check')
const divergentes: string[] = []
function gravar(caminho: string, anterior: string, revisado: string) {
  if (anterior === revisado) return
  if (conferir) divergentes.push(caminho)
  else writeFileSync(caminho, revisado)
}

for (const [publico, curso] of Object.entries(cursos)) {
  const pasta = resolve(raiz, curso.pasta)
  const arquivos = readdirSync(pasta)
    .filter((nome) => nome.endsWith('.manifesto.json'))
    .sort()
  const casos = lerCasos(publico)
  if (arquivos.length !== curso.aulas || casos.length !== curso.aulas * 2)
    throw new Error(`A quantidade de aulas ou práticas mudou em ${publico}`)
  for (const [i, nome] of arquivos.entries()) {
    const numero = String(i + 1).padStart(2, '0')
    const prefixo = publico === 'pais' ? `apoiar-a-preparacao-matematica-${numero}-` : `${numero}-`
    if (!nome.startsWith(prefixo)) throw new Error(`Aula fora da ordem em ${publico}: ${nome}`)
    const caminho = resolve(pasta, nome)
    const anterior = readFileSync(caminho, 'utf8')
    const dados: unknown = JSON.parse(anterior)
    if (!isLearningManifest(dados)) throw new Error(`Manifesto original inválido: ${nome}`)
    const par = casos.slice(i * 2, i * 2 + 2)
    const revisado = acrescentarPraticas(dados, par, i, curso.objetivo)
    if (!isLearningManifest(revisado)) throw new Error(`Manifesto revisado inválido: ${nome}`)
    const roteiro = caminho.replace(/\.manifesto\.json$/, '.roteiro.md')
    const original = readFileSync(roteiro, 'utf8')
    gravar(caminho, anterior, formatarJson(revisado))
    gravar(
      roteiro,
      original,
      revisarRoteiro(
        original,
        par,
        dados.sections.some((parte) => parte.key === 'conferir'),
        curso.objetivo,
      ),
    )
  }
  console.log(`${publico}: ${arquivos.length} aulas, ${casos.length} práticas`)
}
if (divergentes.length) throw new Error(`Arquivos desatualizados:\n${divergentes.join('\n')}`)
