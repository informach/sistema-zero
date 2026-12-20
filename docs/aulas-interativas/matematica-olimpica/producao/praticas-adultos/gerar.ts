import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  isLearningManifest,
  type LearningManifest,
} from '../../../../../packages/core/src/learning'
import { formatarJson } from '../../../../aulas-interativas-tecnico/qa/formatar-json'
import {
  blocoDePratica,
  type Caso,
  lerCasos,
} from '../../../../aulas-interativas-tecnico/qa/pratica-guiada'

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
    ...casos.map((caso, i) => ({ key: chaves[i], content: blocoDePratica(caso, i, numero) })),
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
  const casos = lerCasos(resolve(import.meta.dir, `${publico}.txt`))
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
