import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { Medida } from './historico'

/** Duas formas por faixa, com os mesmos componentes em outra ordem. */
const blocosPorFaixa = {
  faisca: ['aeoiioua', 'oaeiuaoi', 'iaoueaoe', 'oueaioia'],
  explorador: ['o sol e a lua', 'a bola e a mala', 'lua no lago'],
  construtor: ['o gato viu a flor', 'a rede fica na sala', 'a folha está na caixa'],
  inventor: [
    'O mapa da nave fica no painel.',
    'A cena começa com a nave azul.',
    'Mova a nave até a estrela e volte ao início.',
  ],
  arquiteto: [
    'Atenção: revise o botão de saída.',
    'O menu fica ao lado das opções.',
    'Antes de começar, confira a data e o horário.',
  ],
  visionario: [
    'Amanhã, o ensaio começa às 14h.',
    'Confirme a presença até sexta-feira.',
    'A equipe enviará o roteiro após o ensaio.',
  ],
  realizador: [
    'O valor do pedido é de R$ 38,20.',
    'Confira a data e confirme o horário.',
    'Envio a revisão do orçamento na próxima reunião.',
  ],
} satisfies Record<AgeBand, readonly string[]>

export function blocosDeReferencia(faixa: AgeBand, forma: 0 | 1) {
  const blocos = blocosPorFaixa[faixa]
  return forma === 0 ? blocos : [...blocos].reverse()
}

export function toquesPorMinuto(medida: Medida) {
  const { tempoMs, toques, alvos, entrada, interrompida, comDica, referencia } = medida
  if (
    !referencia ||
    !tempoMs ||
    tempoMs < 15_000 ||
    alvos < 30 ||
    !toques ||
    interrompida ||
    comDica ||
    (referencia === 'abnt2' ? entrada !== 'teclado' : entrada !== 'tela')
  )
    return null
  return Math.round((toques * 60_000) / tempoMs)
}

export function tempoLegivel(ms: number) {
  if (ms < 1000) return 'Menos de 1 s'
  const segundos = Math.round(ms / 1000)
  const minutos = Math.floor(segundos / 60)
  return minutos ? `${minutos} min ${segundos % 60} s` : `${segundos} s`
}

export function resumirReferencia(
  partes: readonly Medida[],
  referencia: NonNullable<Medida['referencia']>,
): Medida {
  const primeira = partes[0]!
  const erros: Medida['erros'] = {}
  for (const parte of partes) {
    for (const [tecla, quantidade] of Object.entries(parte.erros)) {
      erros[tecla] = Math.min(500, (erros[tecla] ?? 0) + quantidade)
    }
  }
  return {
    entrada: partes.every((p) => p.entrada === primeira.entrada) ? primeira.entrada : 'mista',
    alvos: partes.reduce((n, p) => n + p.alvos, 0),
    dePrimeira: partes.some((p) => p.dePrimeira === null)
      ? null
      : partes.reduce((n, p) => n + (p.dePrimeira ?? 0), 0),
    toques: Math.min(
      10_000,
      partes.reduce((n, p) => n + (p.toques ?? 0), 0),
    ),
    tempoMs: Math.min(
      86_400_000,
      partes.reduce((n, p) => n + (p.tempoMs ?? 0), 0),
    ),
    erros,
    interrompida: partes.some((p) => p.interrompida),
    comDica: partes.some((p) => p.comDica),
    referencia,
  }
}

/** Soma somente o período em que a rodada está ativa. Ctrl, Shift e teclas
 * mortas são tratados pela composição do teclado, antes de chegar aqui. */
export function relogioDaRodada() {
  let acumulado = 0
  let aberto: number | null = null
  let comecou = false
  let interrompida = false
  return {
    toque(agora: number) {
      if (comecou) return false
      comecou = true
      aberto = agora
      return true
    },
    ativa(agora: number) {
      if (comecou && aberto === null) aberto = agora
    },
    pausa(agora: number) {
      if (aberto === null) return
      acumulado += Math.max(0, agora - aberto)
      aberto = null
      interrompida = true
    },
    resultado(agora: number) {
      return {
        tempoMs: Math.min(
          86_400_000,
          Math.round(acumulado + (aberto === null ? 0 : Math.max(0, agora - aberto))),
        ),
        interrompida,
      }
    },
  }
}
