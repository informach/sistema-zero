import type { SceneReading } from '../readout'
import type { SceneState } from '../state'
import type { JeitoCena, JeitoObserva } from './tipos'

/**
 * ⭐ As camadas e o quadro 2 da pedra (`jeito-camadas`, Aula 5 de O Jogo do Meu Jeito, "Chamas atrás,
 * crateras que mudam", 29/11/2026).
 *
 * A pedra de vetor da Aula 4 ganha uma chama no Pinta. O desenho tem três formas empilhadas, e o
 * painel Camadas mostra a pilha: quem está no ALTO da lista aparece na FRENTE. A chama foi desenhada
 * por último, então abre no alto da lista, cobrindo um pedaço da pedra. A cena mostra os quatro
 * fatos da aula:
 * - "Trazer bem para a frente" leva a forma escolhida ao alto da lista, e ela passa a cobrir as
 *   outras;
 * - "Levar bem para o fundo" com a Chama a leva ao fim da lista: a pedra passa a cobrir a chama;
 * - no quadro 2, mudar só as crateras e as pontas das chamas faz a Prévia mexer sem a pedra sair do
 *   lugar (parece viva);
 * - no quadro 2, mudar a pedra inteira de lugar faz a Prévia pular a cada troca de quadro.
 *
 * Sem relógio, como a folha de quadros: "Reproduzir" é uma chave. O palco do member-shell troca os
 * quadros sozinho enquanto a Prévia toca; o motor só guarda as escolhas.
 */

/** As formas do desenho, com o nome da tela. */
export const JEITO_CAMADAS_FORMAS = ['chama', 'crateras', 'pedra'] as const
export type JeitoCamadasForma = (typeof JEITO_CAMADAS_FORMAS)[number]
export const JEITO_CAMADAS_NOME: Readonly<Record<JeitoCamadasForma, string>> = {
  chama: 'Chama',
  crateras: 'Crateras',
  pedra: 'Pedra',
}
/** O que muda do quadro 1 para o quadro 2. */
export const JEITO_CAMADAS_MUDANCAS = ['nada', 'detalhes', 'inteira'] as const
export type JeitoCamadasMudanca = (typeof JEITO_CAMADAS_MUDANCAS)[number]
export const JEITO_CAMADAS_NOME_DA_MUDANCA: Readonly<Record<JeitoCamadasMudanca, string>> = {
  nada: 'Nada',
  detalhes: 'Só as crateras e as pontas',
  inteira: 'A pedra inteira',
}
/** A pilha como a cena abre: a chama, desenhada por último, no alto da lista. */
export const JEITO_CAMADAS_ORDEM_INICIAL: readonly JeitoCamadasForma[] = [
  'chama',
  'crateras',
  'pedra',
]

export interface SceneJeitoCamadas {
  /** A lista Camadas, de CIMA (na frente) para BAIXO (no fundo). */
  ordem: JeitoCamadasForma[]
  /** A forma escolhida no painel Camadas (a Chama, a última desenhada, abre escolhida). */
  escolhida: JeitoCamadasForma
  /** O que mudou no quadro 2 (o quadro 1 é sempre o desenho como está). */
  quadro2: JeitoCamadasMudanca
  /** A Prévia tocando: os dois quadros se revezam. */
  previa: boolean
  /** O último gesto, para a tela e o Zappy (`null` na cena que abriu). */
  last: 'escolher' | 'frente' | 'fundo' | 'quadro2' | 'reproduzir' | 'parar' | null
}

export type JeitoCamadasAction =
  /** Escolher uma forma no painel Camadas. */
  | { type: 'jeito-camadas-escolher'; forma: JeitoCamadasForma }
  /** "Trazer bem para a frente", com a forma escolhida. */
  | { type: 'jeito-camadas-frente' }
  /** "Levar bem para o fundo", com a forma escolhida. */
  | { type: 'jeito-camadas-fundo' }
  /** O que muda no quadro 2. */
  | { type: 'jeito-camadas-quadro2'; mudanca: JeitoCamadasMudanca }
  /** "Reproduzir" e "Parar" a Prévia. */
  | { type: 'jeito-camadas-previa'; on: boolean }

/** A forma `a` está na frente de `b` (mais perto do alto da lista)? */
export function jeitoCamadasNaFrente(
  ordem: readonly JeitoCamadasForma[],
  a: JeitoCamadasForma,
  b: JeitoCamadasForma,
): boolean {
  return ordem.indexOf(a) < ordem.indexOf(b)
}

/** A Prévia mostra os quadros trocando (tocando, com o quadro 2 diferente do 1)? */
export function jeitoCamadasMexe(f: Pick<SceneJeitoCamadas, 'previa' | 'quadro2'>): boolean {
  return f.previa && f.quadro2 !== 'nada'
}

const PADRAO: SceneJeitoCamadas = {
  ordem: [...JEITO_CAMADAS_ORDEM_INICIAL],
  escolhida: 'chama',
  quadro2: 'nada',
  previa: false,
  last: null,
}

const registro = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const um = <T>(lista: readonly T[], v: unknown): v is T => lista.some((x) => x === v)

function valida(valor: unknown): valor is SceneJeitoCamadas {
  if (!registro(valor)) return false
  const { ordem, escolhida, quadro2, previa, last } = valor
  if (
    !Array.isArray(ordem) ||
    ordem.length !== JEITO_CAMADAS_FORMAS.length ||
    !ordem.every((f) => um(JEITO_CAMADAS_FORMAS, f)) ||
    new Set(ordem).size !== ordem.length
  )
    return false
  if (!um(JEITO_CAMADAS_FORMAS, escolhida) || !um(JEITO_CAMADAS_MUDANCAS, quadro2)) return false
  if (typeof previa !== 'boolean') return false
  switch (last) {
    case null:
      return (
        !previa && quadro2 === 'nada' && ordem.every((f, i) => f === JEITO_CAMADAS_ORDEM_INICIAL[i])
      )
    case 'frente':
      return ordem[0] === escolhida
    case 'fundo':
      return ordem[ordem.length - 1] === escolhida
    case 'reproduzir':
      return previa
    case 'parar':
      return !previa
    case 'escolher':
    case 'quadro2':
      return true
    default:
      return false
  }
}

function acao(valor: Record<string, unknown>): boolean {
  switch (valor.type) {
    case 'jeito-camadas-escolher':
      return um(JEITO_CAMADAS_FORMAS, valor.forma)
    case 'jeito-camadas-frente':
    case 'jeito-camadas-fundo':
      return true
    case 'jeito-camadas-quadro2':
      return um(JEITO_CAMADAS_MUDANCAS, valor.mudanca)
    case 'jeito-camadas-previa':
      return typeof valor.on === 'boolean'
    default:
      return false
  }
}

/** "A chama", "as crateras", "a pedra": o artigo concorda com o nome. */
const comArtigo = (f: JeitoCamadasForma) => (f === 'crateras' ? 'as crateras' : `a ${f}`)
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** A Prévia tocando com o quadro 2 diferente: o que ela mostra cai como meta. */
function olharAPrevia(s: SceneState, observe: JeitoObserva) {
  const f = s.jeitoCamadas
  if (!f.previa) return
  if (f.quadro2 === 'detalhes')
    observe(s, 'details-flicker', 'Mudar só os detalhes faz a pedra viver')
  if (f.quadro2 === 'inteira') observe(s, 'whole-jumps', 'Mudar a pedra inteira faz a pedra pular')
}

/**
 * ⭐ O motor. Cada meta cai no gesto que a mostra (a régua "a meta só cai quando a criança VIU"):
 * - `top-in-front`: "Trazer bem para a frente" com uma forma que não estava no alto (a pilha da
 *   abertura não conta). As três formas se encostam no desenho (a chama entra um pouco na pedra, e a
 *   cratera de cima encosta na ponta de baixo da chama), então toda troca muda o que se vê;
 * - `flame-behind`: a Chama chegando ao FIM da lista (com "Levar bem para o fundo" ou trazendo as
 *   outras duas para a frente): a pedra passa a cobrir a ponta de baixo da chama;
 * - `details-flicker` e `whole-jumps`: a Prévia tocando com o quadro 2 mudado (ligando a Prévia ou
 *   trocando o quadro 2 com ela tocando); a Prévia com os quadros iguais não mostra nada.
 */
function passo(s: SceneState, action: { type: string }, observe: JeitoObserva): boolean {
  const f = s.jeitoCamadas
  const a = action as JeitoCamadasAction
  switch (a.type) {
    case 'jeito-camadas-escolher': {
      if (f.escolhida === a.forma) return false
      f.escolhida = a.forma
      f.last = 'escolher'
      s.caption = `${maiuscula(comArtigo(a.forma))} ${a.forma === 'crateras' ? 'estão escolhidas' : 'está escolhida'} no painel Camadas.`
      return true
    }
    case 'jeito-camadas-frente':
    case 'jeito-camadas-fundo': {
      const frente = a.type === 'jeito-camadas-frente'
      const lugar = frente ? 0 : f.ordem.length - 1
      if (f.ordem[lugar] === f.escolhida) return false
      const chamaNoFundo = f.ordem[f.ordem.length - 1] === 'chama'
      const resto = f.ordem.filter((x) => x !== f.escolhida)
      f.ordem = frente ? [f.escolhida, ...resto] : [...resto, f.escolhida]
      f.last = frente ? 'frente' : 'fundo'
      const plural = f.escolhida === 'crateras'
      s.caption = `${maiuscula(comArtigo(f.escolhida))} ${plural ? 'foram' : 'foi'} para ${frente ? 'o alto' : 'o fim'} da lista Camadas.`
      if (frente) observe(s, 'top-in-front', 'A forma do alto da lista aparece na frente')
      if (!chamaNoFundo && f.ordem[f.ordem.length - 1] === 'chama')
        observe(s, 'flame-behind', 'A chama no fundo fica atrás da pedra')
      return true
    }
    case 'jeito-camadas-quadro2': {
      if (f.quadro2 === a.mudanca) return false
      f.quadro2 = a.mudanca
      f.last = 'quadro2'
      s.caption =
        a.mudanca === 'nada'
          ? 'O quadro 2 voltou a ser igual ao quadro 1.'
          : a.mudanca === 'detalhes'
            ? 'No quadro 2, as crateras foram um pouquinho para o lado, e as pontas das chamas subiram um pouco.'
            : 'No quadro 2, a pedra inteira foi levada para baixo, com as chamas e as crateras.'
      olharAPrevia(s, observe)
      return true
    }
    case 'jeito-camadas-previa': {
      if (f.previa === a.on) return false
      f.previa = a.on
      f.last = a.on ? 'reproduzir' : 'parar'
      s.caption = !a.on
        ? 'A Prévia parou no quadro 1.'
        : f.quadro2 === 'nada'
          ? 'A Prévia está tocando, mas os dois quadros são iguais: nada troca.'
          : 'A Prévia está tocando: o quadro 1 e o quadro 2 se revezam.'
      olharAPrevia(s, observe)
      return true
    }
    default:
      return false
  }
}

/** ⚠️ Só as escolhas: quem cobre quem e o que a Prévia mostra são a descoberta. */
function leituras(state: SceneState): SceneReading[] {
  const f = state.jeitoCamadas
  return [
    {
      label: 'lista Camadas',
      value: f.ordem.map((x) => JEITO_CAMADAS_NOME[x]).join(', '),
      tone: 'a',
    },
    { label: 'quadro 2', value: JEITO_CAMADAS_NOME_DA_MUDANCA[f.quadro2], tone: 'b' },
    { label: 'Prévia', value: f.previa ? 'tocando' : 'parada', tone: 'plain' },
  ]
}

function situacao(state: SceneState): string {
  const f = state.jeitoCamadas
  const lista = `No alto da lista Camadas ${f.ordem[0] === 'crateras' ? 'estão' : 'está'} ${comArtigo(f.ordem[0] ?? 'chama')}; no fim, ${comArtigo(f.ordem[f.ordem.length - 1] ?? 'pedra')}.`
  const quadro =
    f.quadro2 === 'nada'
      ? ' O quadro 2 é igual ao quadro 1.'
      : f.quadro2 === 'detalhes'
        ? ' No quadro 2, só as crateras e as pontas das chamas mudaram.'
        : ' No quadro 2, a pedra inteira mudou de lugar.'
  const previa = f.previa ? ' A Prévia está tocando.' : ' A Prévia está parada.'
  return `${lista}${quadro}${previa}`
}

/** Tudo da cena menos as falas do Zappy (`camadas-guia.ts`), que o registro junta. */
export const CENA_JEITO_CAMADAS = {
  id: 'jeito-camadas',
  grupo: 'jeitoCamadas',
  padrao: PADRAO,
  valida,
  clona: (f: SceneJeitoCamadas) => ({ ...f, ordem: [...f.ordem] }),
  acao,
  passo,
  modelo: {
    id: 'jeito-camadas',
    group: 'art',
    title: 'Camadas e crateras',
    instruction:
      'Mude a ordem das formas na lista Camadas e veja quem aparece na frente. Depois mude o quadro 2 e toque a Prévia, mudando só os detalhes ou a pedra inteira.',
    manipulates:
      'A forma escolhida, a ordem da lista Camadas, o que muda no quadro 2 e a Prévia tocando ou parada',
    success:
      'A forma do alto da lista Camadas aparece na frente e cobre as de baixo; a chama levada para o fundo fica atrás da pedra. Na animação, mudar só as crateras e as pontas das chamas no quadro 2 faz a pedra mexer sem sair do lugar, e parece viva; mudar a pedra inteira de lugar faz a pedra pular a cada troca de quadro.',
    extra: 'E se a chama ficasse entre a pedra e as crateras na lista? O que apareceria na frente?',
    goals: [
      {
        id: 'top-in-front',
        label: 'A forma do alto da lista aparece na frente',
        pedido:
          'Escolha uma forma que não está no alto da lista Camadas e clique em Trazer bem para a frente. Olhe o desenho.',
      },
      {
        id: 'flame-behind',
        label: 'A chama no fundo fica atrás da pedra',
        pedido: 'Escolha a Chama e clique em Levar bem para o fundo. Olhe a pedra.',
      },
      {
        id: 'details-flicker',
        label: 'Mudar só os detalhes faz a pedra viver',
        pedido:
          'No quadro 2, escolha Só as crateras e as pontas e clique em Reproduzir. Olhe a Prévia.',
      },
      {
        id: 'whole-jumps',
        label: 'Mudar a pedra inteira faz a pedra pular',
        pedido: 'No quadro 2, escolha A pedra inteira e clique em Reproduzir. Olhe a Prévia.',
      },
    ],
    hints: [
      'Escolha uma forma e clique em Trazer bem para a frente. Quem está no alto da lista Camadas aparece na frente ou atrás?',
      'Escolha a Chama e clique em Levar bem para o fundo. A pedra cobre a chama?',
      'No quadro 2, compare Só as crateras e as pontas com A pedra inteira, clicando em Reproduzir.',
    ],
  },
  // O erro típico é achar que a chama desenhada por último fica atrás sozinha, porque "a pedra é a
  // de baixo" (e, na pergunta final, que a pedra pula porque a Prévia ficou rápida, e não porque o
  // quadro 2 a pôs em outro lugar).
  perguntas: {
    prediction: {
      prompt:
        'A chama está no alto da lista Camadas, cobrindo um pedaço da pedra. Se a chama for para o fim da lista, o que aparece?',
      choices: [
        {
          id: 'atras',
          label: 'A chama fica atrás da pedra, e a pedra cobre a ponta de baixo da chama',
        },
        {
          id: 'frente',
          label: 'A chama continua na frente da pedra',
          shows: 'A chama foi para trás, e a pedra passou a cobrir a ponta de baixo da chama.',
        },
      ],
      correctChoiceId: 'atras',
      revealOn: 'flame-behind',
    },
    explain: {
      prompt: 'Com a pedra inteira em outro lugar no quadro 2, por que a pedra pulou na Prévia?',
      choices: [
        { id: 'rapida', label: 'A Prévia ficou rápida demais.' },
        {
          id: 'troca',
          label:
            'A Prévia mostra um quadro e depois o outro, e a pedra está num lugar diferente em cada um.',
        },
      ],
      correctChoiceId: 'troca',
      explanation:
        'As formas ficam empilhadas, e a lista Camadas mostra a pilha: quem está no alto aparece na frente e cobre o que está embaixo. Levada para o fundo, a chama fica atrás da pedra. Na animação, a Prévia mostra um quadro e depois o outro: mudar só as crateras e as pontas das chamas no quadro 2 dá vida à pedra; mudar a pedra inteira de lugar faz a pedra pular.',
    },
  },
  contexto: {
    label: 'A pedra com chamas e crateras',
    explanation:
      'Nesta experiência, o desenho da pedra tem três formas: a chama, as crateras e a pedra. Você muda a ordem delas na lista Camadas e o que muda no quadro 2, e toca a Prévia.',
  },
  pistas: [['top-in-front'], ['flame-behind'], ['details-flicker', 'whole-jumps']],
  // A pedra e a chama são o desenho da criança, e não figuras do elenco.
  papeis: [],
  leituras,
  situacao,
  botoes: [
    ...JEITO_CAMADAS_FORMAS.map((forma) => ({
      label: `Escolher ${comArtigo(forma)}`,
      value: { type: 'jeito-camadas-escolher' as const, forma },
    })),
    { label: 'Trazer bem para a frente', value: { type: 'jeito-camadas-frente' } },
    { label: 'Levar bem para o fundo', value: { type: 'jeito-camadas-fundo' } },
    ...JEITO_CAMADAS_MUDANCAS.map((mudanca) => ({
      label: `Quadro 2: ${JEITO_CAMADAS_NOME_DA_MUDANCA[mudanca]}`,
      value: { type: 'jeito-camadas-quadro2' as const, mudanca },
    })),
    { label: 'Reproduzir', value: { type: 'jeito-camadas-previa', on: true } },
    { label: 'Parar a Prévia', value: { type: 'jeito-camadas-previa', on: false } },
  ],
  distingue: {
    'jeito-camadas-escolher': ['forma'],
    'jeito-camadas-quadro2': ['mudanca'],
    'jeito-camadas-previa': ['on'],
  },
} satisfies Omit<JeitoCena<'jeitoCamadas'>, 'guia'>
