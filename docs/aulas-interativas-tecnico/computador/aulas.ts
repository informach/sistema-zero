/** As aulas das faixas que usam o computador e o guia de produção. Devolve as missões delas. */
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ARQUITETO } from '../../aulas-interativas/arquiteto/simuladores/missoes/aulas'
import {
  estrategias,
  sondagens,
} from '../../aulas-interativas/arquiteto/simuladores/missoes/estrategias'
import { AULAS } from '../../aulas-interativas/construtor/simuladores/missoes/aulas'
import { INVENTOR } from '../../aulas-interativas/inventor/simuladores/missoes/aulas'
import type { MissaoDoAdmin } from './admin'
import { AULAS_DA_FAIXA } from './bibliotecas'
import { type Interacao, montar } from './missao'

interface Bloco {
  key: string
  plannedVideo?: string
  content: {
    instructions?: string
    activity: { momentos: { key: string; title: string; rever: string; interaction: Interacao }[] }
  }
}
interface Aula {
  title: string
  blocks: Bloco[]
}

export const FAIXAS_COM_AULAS = {
  construtor: {
    nome: 'Construtor',
    prefixo: 'ct',
    missoes: AULAS,
    totais: { computacao: 14, 'educacao-financeira': 13, 'matematica-olimpica': 45 },
    guia: 'Use as aulas montadas em cursos quando houver uma substituição. Para as demais, use o manifesto da disciplina. Cada item segue a ordem do Faça você.',
  },
  inventor: {
    nome: 'Inventor',
    prefixo: 'iv',
    missoes: INVENTOR,
    totais: { computacao: 15, 'educacao-financeira': 13, 'matematica-olimpica': 32 },
    guia: 'Use os 60 manifestos em cursos e os arquivos de voz e cenas em producao. A fala de cada demonstração já entra na segunda parte antes do convite à prática.',
  },
  arquiteto: {
    nome: 'Arquiteto',
    prefixo: 'aq',
    missoes: ARQUITETO,
    totais: { computacao: 15, 'educacao-financeira': 14, 'matematica-olimpica': 38 },
    guia: 'Use os 67 manifestos em cursos com os cadernos de producao. O laboratório, quando previsto, encerra o Faça você. Em Matemática, o terceiro vídeo vem depois da prática.',
  },
} as const

const CURSOS = [
  { id: 'computacao', nome: 'Computação' },
  { id: 'educacao-financeira', nome: 'Educação financeira' },
  { id: 'matematica-olimpica', nome: 'Matemática' },
] as const

const MATERIA = {
  computacao: 'computacao',
  'educacao-financeira': 'financas',
  'matematica-olimpica': 'matematica',
} as const

/** O nome do arquivo da aula, dentro da pasta da disciplina. */
function arquivoDaAula(faixa: keyof typeof FAIXAS_COM_AULAS, curso: string, n: number) {
  if (curso !== 'matematica-olimpica') return `${curso}/nativo/aula-${n}.manifesto.json`
  const pasta = resolve(AULAS_DA_FAIXA(faixa), curso, 'aulas')
  const numero = String(n).padStart(2, '0')
  const achou = readdirSync(pasta).find(
    (f) => f.startsWith(`${numero}-`) && f.endsWith('.manifesto.json'),
  )
  if (!achou) throw Error(`Sem a aula ${n} de ${curso}.`)
  return `${curso}/aulas/${achou}`
}

export function aulasDaFaixa(
  faixa: keyof typeof FAIXAS_COM_AULAS,
  salvar: (caminho: string, dado: unknown) => void,
  destino: string | null,
): MissaoDoAdmin[] {
  const arq = faixa === 'arquiteto'
  const perfil = FAIXAS_COM_AULAS[faixa]
  const base = AULAS_DA_FAIXA(faixa)
  const saida = resolve(base, 'simuladores')
  const missoes: MissaoDoAdmin[] = []
  const guia = [`# Guia de produção do ${perfil.nome}`, '', perfil.guia, '']
  CURSOS.forEach((curso, codigo) => {
    guia.push(`## ${curso.nome}`, '')
    const total = perfil.totais[curso.id]
    for (let n = 1; n <= total; n++) {
      const caminho = arquivoDaAula(faixa, curso.id, n)
      const doc = JSON.parse(readFileSync(resolve(base, caminho), 'utf8')) as Aula
      const bloco = doc.blocks.find((b) => b.key === 'faca-voce')
      if (!bloco) throw Error(`${caminho}: sem o Faça você.`)
      const nome = caminho.slice(caminho.lastIndexOf('/') + 1)
      // A ponte fica no fim da explicação. O vídeo de revisão vem depois da prática.
      const ponte = doc.blocks
        .slice(0, doc.blocks.indexOf(bloco))
        .findLast((b) => b.plannedVideo !== undefined)
      let mudou = false
      guia.push(`### ${n} · ${doc.title}`, '')
      const momentos = bloco.content.activity.momentos
      if (arq && curso.id === 'matematica-olimpica' && estrategias[n] && momentos[0]) {
        Object.assign(momentos[0].interaction.config, {
          apoio: {
            estrategias: estrategias[n],
            sondagem: sondagens[n] ? [sondagens[n]![0], sondagens[n]![2]] : undefined,
          },
        })
        if (sondagens[n])
          Object.assign(momentos[0].interaction.solution, { direta: sondagens[n]![1] })
      }
      const lista = perfil.missoes[curso.id]
      for (let j = momentos.length + 1; j <= 4 && lista[`${n}-${j}`]; j++) {
        const extra = lista[`${n}-${j}`]
        if (!extra || !momentos[0]) throw Error(`Missão incompleta em ${caminho}`)
        momentos.push({ ...momentos[0], key: `laboratorio-${j}`, title: extra.nome })
      }
      momentos.forEach((m, i) => {
        const missao = lista[`${n}-${i + 1}`]
        if (!missao) {
          guia.push(`- ${m.interaction.prompt}`)
          return
        }
        mudou = true
        const t = montar(missao, faixa, `${perfil.prefixo}-${codigo}-${n}-${i + 1}`)
        Object.assign(m, { interaction: t, title: missao.nome, rever: missao.dica })
        // A mesma missão em duas aulas aparece uma vez na escolha do Admin.
        if (!missoes.some((x) => x.interaction.config.title === missao.nome))
          missoes.push({
            materia: MATERIA[curso.id],
            nivel: 'aula',
            parada: `Aula ${n}: ${doc.title}`,
            interaction: t,
          })
        guia.push(
          `- **No computador** · ${t.prompt}`,
          ...(missao.passos ?? []).map(([titulo, , fala]) => `  - ${titulo}: ${fala}`),
          `  - Aguarde o resultado antes do corte. ${t.solution.explanation}`,
        )
        if (!ponte) throw Error(`${caminho}: sem vídeo planejado para a missão.`)
        if (faixa !== 'construtor') {
          const fala = missao.demonstracao
          if (!fala) throw Error(`Falta a demonstração de ${missao.nome}`)
          const cena =
            'Antes do Faça você, mostre ' +
            missao.apps.split(',')[0] +
            ' no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.'
          ponte.plannedVideo += `\n\n${cena}\n${fala}`
          guia.push(`  - ${cena}`, `  - Fala para o fim da segunda parte · ${fala}`)
          return
        }
        ponte.plannedVideo += `\n\nDemonstração dentro da plataforma. ${t.prompt} ${t.config.help} Mostre o resultado antes de mudar a cena. Reserve a tentativa da criança para o Faça você.`
      })
      if (arq) {
        const instrucoes = bloco.content.instructions ?? ''
        if (mudou)
          bloco.content.instructions = `${instrucoes} Por fim, abra o computador e siga as etapas da missão.`
        salvar(resolve(saida, 'cursos', curso.id, nome), doc)
      } else if (mudou) {
        bloco.content.instructions =
          'Faça uma tarefa de cada vez. No computador, siga os passos no alto. Use a dica se precisar.'
        salvar(resolve(saida, 'cursos', curso.id, nome), doc)
      }
      if (destino) salvar(resolve(destino, 'cursos', curso.id, nome), doc)
      guia.push('')
    }
  })
  salvar(resolve(saida, 'producao.md'), guia.join('\n'))

  return missoes
}
