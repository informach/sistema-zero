import type { FalasDoSimulado } from './estado'
import type { Simulado } from './modelo'
import { metodosDaProva, nomeDoMetodo } from './modelo-arquiteto-telas'
import { ehDeComputacao } from './modelo-computacao'
import type { Unidade } from './modelo-inventor-telas'

/** O que o Zappy diz na prova, do Arquiteto em diante. */
export function falasDoArquiteto(
  unidades: readonly Unidade[],
  daUnidade: readonly number[],
  simulado: Simulado,
  verificar: () => number,
  /** Visionário: a pausa deste trecho cumpre o plano do dia? */
  cumprido: (trecho: number) => boolean = () => false,
): FalasDoSimulado {
  const n = (i: number) => unidades[daUnidade[i] ?? 0]?.numero ?? i + 1
  return {
    inicio: 'Oi! Eu leio qualquer questão quando você tocar em Ouvir.',
    questao: (i) => {
      const item = simulado.questoes[i]?.item
      return item
        ? `Questão ${n(i)}, item ${item.letra}. Toque em Ouvir se quiser que eu leia.`
        : `Questão ${n(i)}. Toque em Ouvir se quiser que eu leia.`
    },
    marcado: 'Marcado. Como você conferiu, ou vai verificar depois?',
    pulou: 'Tudo bem. Ela fica no plano para depois.',
    pausa: (t) =>
      cumprido(t)
        ? 'Você fez o que planejou para hoje. Pode parar ou continuar.'
        : `Fim do trecho ${t + 1}. Hora de olhar o plano.`,
    todas: () =>
      verificar()
        ? 'Esse é o plano da prova. Volte nas amarelas antes de entregar.'
        : 'Esse é o plano da prova. Quando quiser, entregue.',
    irRevisar: () => 'Esse é o plano da prova.',
    confirmar: () => 'Antes de entregar: veja o que falta e o que ficou para verificar.',
    entregando: 'Entregando…',
    entregue: 'Pronto! Agora dá para ver a correção de cada questão.',
    naoEntregou: 'Não deu para entregar agora. Vamos tentar de novo?',
    resultado: 'Esse é o seu resultado.',
    acertou: (k) => `Você acertou a ${n(k)}.`,
    vamosVer: (k) => `Vamos ver a ${n(k)} juntos.`,
    bandeira: (ligada) => (ligada ? 'Anotado como hipótese.' : 'Tirei a marca.'),
    confianca: (marca) =>
      marca === 'verificar'
        ? 'Anotado como hipótese. Ela aparece amarela no plano e entra na segunda volta.'
        : 'Tirei a marca.',
    semResposta: 'Responda primeiro. Depois diga como conferiu.',
    tirouConferi: 'Você mudou a resposta, então tirei o “como conferi”. Confira a nova.',
    tempo: (ligado) =>
      ligado
        ? ehDeComputacao(simulado)
          ? 'Mostrando o tempo. Ele não muda o seu resultado.'
          : 'Mostrando o tempo. A sua meta de cada trecho aparece no plano.'
        : 'Escondi o tempo. Ele continua indo para o relatório.',
    metodo: (metodo) => {
      const nome = nomeDoMetodo(metodo, metodosDaProva(simulado))
      return nome ? `Anotado: ${nome.toLowerCase()}.` : 'Tirei a marca.'
    },
    riscou: (letra, riscada) =>
      riscada
        ? `Riscada a ${letra}. Ela continua lá se você mudar de ideia.`
        : `Voltou a alternativa ${letra}.`,
    primeiraVolta: 'Primeira volta feita. Agora as que ficaram.',
    fimDaSegundaVolta: 'Fim da segunda volta. Veja o plano e entregue quando quiser.',
  }
}
