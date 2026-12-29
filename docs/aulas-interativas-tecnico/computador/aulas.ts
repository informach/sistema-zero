/** As aulas do Construtor que usam o computador, o guia de produção e os modelos do Admin. */
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { AULAS } from '../../aulas-interativas/construtor/simuladores/missoes/aulas'
import { AULAS_DA_FAIXA, type bibliotecasDa, RAIZ } from './bibliotecas'
import { type Interacao, montar } from './missao'

interface Bloco {
  key: string
  plannedVideo?: string
  content: {
    instructions?: string
    activity: { momentos: { title: string; rever: string; interaction: Interacao }[] }
  }
}
interface Aula {
  title: string
  blocks: Bloco[]
}

const CURSOS = [
  { id: 'computacao', nome: 'Computação', aulas: 14 },
  { id: 'educacao-financeira', nome: 'Educação financeira', aulas: 13 },
  { id: 'matematica-olimpica', nome: 'Matemática', aulas: 45 },
] as const

/** O nome do arquivo da aula, dentro da pasta da disciplina. */
function arquivoDaAula(curso: string, n: number) {
  if (curso !== 'matematica-olimpica') return `${curso}/nativo/aula-${n}.manifesto.json`
  const pasta = resolve(AULAS_DA_FAIXA('construtor'), curso, 'aulas')
  const numero = String(n).padStart(2, '0')
  const achou = readdirSync(pasta).find(
    (f) => f.startsWith(`${numero}-`) && f.endsWith('.manifesto.json'),
  )
  if (!achou) throw Error(`Sem a aula ${n} de ${curso}.`)
  return `${curso}/aulas/${achou}`
}

/** As missões curtas do primeiro nível que servem de modelo, além das das aulas. */
const MODELOS = [
  'lab-0-0-0-0',
  'lab-0-0-0-1',
  'lab-0-0-0-2',
  'lab-1-0-0-0',
  'lab-1-0-1-0',
  'lab-2-0-0-2',
]

export function aulasDoConstrutor(
  lotes: ReturnType<typeof bibliotecasDa>,
  salvar: (caminho: string, dado: unknown) => void,
  destino: string | null,
) {
  const base = AULAS_DA_FAIXA('construtor')
  const saida = resolve(base, 'simuladores')
  const modelos = new Map<string, Interacao>()
  const guia = [
    '# Guia de produção do Construtor',
    '',
    'Use as aulas montadas em cursos quando houver uma substituição. Para as demais, use o manifesto da disciplina. Cada item segue a ordem do Faça você.',
    '',
  ]
  CURSOS.forEach((curso, codigo) => {
    guia.push(`## ${curso.nome}`, '')
    for (let n = 1; n <= curso.aulas; n++) {
      const caminho = arquivoDaAula(curso.id, n)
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
      bloco.content.activity.momentos.forEach((m, i) => {
        const missao = AULAS[curso.id][`${n}-${i + 1}`]
        if (!missao) {
          guia.push(`- ${m.interaction.prompt}`)
          return
        }
        mudou = true
        const t = montar(missao, 'construtor', `ct-${codigo}-${n}-${i + 1}`)
        Object.assign(m, { interaction: t, title: missao.nome, rever: missao.dica })
        if (!modelos.has(missao.nome)) modelos.set(missao.nome, t)
        guia.push(
          `- **No computador** · ${t.prompt}`,
          ...(missao.passos ?? []).map(([titulo, , fala]) => `  - ${titulo}: ${fala}`),
          `  - Aguarde o resultado antes do corte. ${t.solution.explanation}`,
        )
        if (!ponte) throw Error(`${caminho}: sem vídeo planejado para a missão.`)
        ponte.plannedVideo += `\n\nDemonstração dentro da plataforma. ${t.prompt} ${t.config.help} Mostre o resultado antes de mudar a cena. Reserve a tentativa da criança para o Faça você.`
      })
      if (mudou) {
        bloco.content.instructions =
          'Faça uma tarefa de cada vez. No computador, siga os passos no alto. Use a dica se precisar.'
        salvar(resolve(saida, 'cursos', curso.id, nome), doc)
      }
      if (destino) salvar(resolve(destino, 'cursos', curso.id, nome), doc)
      guia.push('')
    }
  })
  salvar(resolve(saida, 'producao.md'), guia.join('\n'))

  for (const lote of lotes)
    for (const x of lote.activities)
      for (const { workspace } of x.content.variants[0]?.steps ?? []) {
        const t = workspace.interaction
        if (!MODELOS.includes(t.config.id)) continue
        if (modelos.has(t.config.title)) throw Error(`Dois modelos com o nome ${t.config.title}.`)
        modelos.set(t.config.title, t)
      }
  salvar(resolve(RAIZ, 'packages/admin/src/lib/modelos-laboratorio.json'), [...modelos.values()])
}
