import type { Correcao, Questao, Simulado } from './modelo'

/** Os cartões, a frase do tempo e o convite da abertura, com os números da prova. */
export function textosDaAbertura(simulado: Simulado) {
  const total = simulado.questoes.length
  const trechos = simulado.trechos.length
  const tamanho = simulado.trechos[0] ? simulado.trechos[0].fim + 1 : total
  const iguais = simulado.trechos.every((t) => t.fim - t.inicio + 1 === tamanho)
  const computacao = simulado.materia === 'computacao'
  const cartoes: [string, string][] = [
    [
      trechos > 1
        ? `${total} questões, em ${trechos} trechos${iguais ? ` de ${tamanho}` : ''}`
        : `${total} questões`,
      trechos > 1
        ? 'Entre um trecho e outro, uma pausa.'
        : computacao
          ? 'Você vai no seu tempo.'
          : 'Uma de cada vez, no seu tempo.',
    ],
    ['Eu leio para você', 'Toque em Ouvir quando quiser.'],
    ['Pode pular e voltar', 'Antes de entregar, você vê todas.'],
    ['Ninguém diz se acertou', 'A correção vem depois de entregar.'],
  ]
  const relogio = `Não tem relógio na tela. Leva uns ${simulado.minutos} minutos${computacao ? '.' : ', com as pausas.'}`
  const convite = computacao
    ? 'Você mostra o que já sabe de Computação. Escolha uma resposta ou deixe em branco.'
    : 'É como a prova da olimpíada, com as questões no mesmo jeito do cartão de desafio dos jogos.'
  const ouvir = [
    'Hoje é dia de simulado!',
    ...(computacao ? [convite] : []),
    ...cartoes.map(([a, b]) => `${a}. ${b}`),
    relogio,
  ]
  return { cartoes, relogio, ouvir, convite }
}

/** "A, a certa!" / "B. Trocou dezenas e unidades…" / "ficou em branco. Tudo bem!" */
export function textoDaSuaResposta(questao: Questao, corr: Correcao) {
  if (!corr.escolha) return 'ficou em branco. Tudo bem!'
  const letra = questao.alternativas.find((a) => a.id === corr.escolha)?.letra ?? corr.escolha
  if (corr.acertou) return `${letra}, a certa!`
  return `${letra}. ${corr.porque || 'Essa não é a certa.'}`
}
