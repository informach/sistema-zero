import type { AgeBand } from '@sistemazero/core/age-bands'
import type { KidsPlatformPreferences } from '@sistemazero/core/kids-platform'
import { desde } from '@sistemazero/member-shell/components/kids'

/** A pergunta da primeira vez: o que a pessoa já fez. Ela escolhe o primeiro projeto e nada mais. */
export type Experiencia = 'nunca' | 'blocos' | 'codigo'
type Preferencias = Pick<KidsPlatformPreferences, 'priorBlocks' | 'priorCode'>

type Pergunta = {
  titulo: string
  frase: string
  opcoes: readonly { valor: Experiencia; nome: string; frase?: string }[]
}

const DAS_MAIORES: Pergunta = {
  titulo: 'O que você já criou até aqui?',
  frase: 'Ajuda a escolher por onde começar. Dá para mudar depois em Meu espaço.',
  opcoes: [
    { valor: 'nunca', nome: 'Nunca programei', frase: 'Começamos pelos blocos, com exemplos.' },
    {
      valor: 'blocos',
      nome: 'Já montei jogos com blocos',
      frase: 'Você vai comparar e integrar soluções.',
    },
    {
      valor: 'codigo',
      nome: 'Já escrevi código',
      frase: 'Os blocos mostram o código, e o Estúdio Pro fica à mão.',
    },
  ],
}

const POR_FAIXA: Readonly<Record<AgeBand, Pergunta | null>> = {
  faisca: null,
  explorador: {
    titulo: 'Você já montou blocos de programação antes?',
    frase: 'Assim a gente sabe por onde começar.',
    opcoes: [
      { valor: 'nunca', nome: 'Ainda não' },
      { valor: 'blocos', nome: 'Já montei' },
    ],
  },
  construtor: {
    titulo: 'Você já fez jogos com blocos?',
    frase: 'Com pouca experiência, começamos por um projeto de entrada. Dá para mudar depois.',
    opcoes: [
      { valor: 'nunca', nome: 'Ainda não' },
      { valor: 'blocos', nome: 'Já fiz' },
    ],
  },
  inventor: {
    titulo: 'O que você já fez?',
    frase: 'Qualquer resposta serve. Ela só escolhe o primeiro projeto.',
    opcoes: [
      {
        valor: 'nunca',
        nome: 'Nunca criei um jogo',
        frase: 'Começa pelos blocos, com a explicação de cada parte.',
      },
      {
        valor: 'blocos',
        nome: 'Já montei jogos com blocos',
        frase: 'Começa pelo projeto e mostra a Ponte quando ajudar.',
      },
      {
        valor: 'codigo',
        nome: 'Já escrevi código',
        frase: 'Começa pelo projeto, com a Ponte sugerida desde a primeira aula.',
      },
    ],
  },
  arquiteto: DAS_MAIORES,
  visionario: DAS_MAIORES,
  realizador: DAS_MAIORES,
}

export const perguntaDaFaixa = (faixa: AgeBand) => POR_FAIXA[faixa]

/** O que está guardado na conta; ausente = a pessoa ainda não respondeu. */
export function experienciaDe(preferencias: Preferencias | null | undefined) {
  if (preferencias?.priorBlocks === undefined) return undefined
  if (!preferencias.priorBlocks) return 'nunca'
  return preferencias.priorCode ? 'codigo' : 'blocos'
}

/** O que a resposta guarda. Até o Construtor, ninguém pergunta sobre código. */
export const guardarExperiencia = (faixa: AgeBand, valor: Experiencia): Preferencias => ({
  priorBlocks: valor !== 'nunca',
  ...(desde(faixa, 'inventor') && { priorCode: valor === 'codigo' }),
})
