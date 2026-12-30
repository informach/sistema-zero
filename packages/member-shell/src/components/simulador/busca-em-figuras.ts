import type { Machine, PassoDaMissao } from '@sistemazero/core/activity-games/simulador'

/** Tocar no resultado e iniciar outra busca são gestos diferentes.
 * Só o gesto possível agora entra no balão. */
const INVESTIGACOES: Record<string, readonly [string, string]> = {
  grao: ['Lá em cima, toque na pipoca.', 'Olhe as figuras de baixo. O que vira pipoca na panela?'],
  horta: [
    'Você achou o milho! Agora toque no milho lá em cima.',
    'Olhe as figuras de baixo. Onde o milho cresce? Toque nesse lugar.',
  ],
  lua: [
    'Lá em cima, procure o que brilha à noite e muda de forma.',
    'Agora toque na lua entre as figuras de baixo.',
  ],
  viagem: ['Lá em cima, toque na lua de novo.', 'Olhe embaixo. O que pode viajar até a lua?'],
  borboleta: [
    'Lá em cima, procure o bicho que voa.',
    'Toque no bicho que voa nas figuras de baixo.',
  ],
  peixe: [
    'Agora procure lá em cima um bicho que nada.',
    'Toque no bicho que nada nas figuras de baixo.',
  ],
}

export function orientacaoDaBusca(passo: PassoDaMissao, s: Machine) {
  const chave = passo.done[0]?.key
  if (!chave) return null
  const figura = chave.startsWith('viu:') ? chave.slice(4) : null
  const frases = figura && INVESTIGACOES[figura]
  const emCima = chave === 'busca' || (figura !== null && !s.results.includes(figura))
  if (!frases && chave !== 'busca' && chave !== 'pagina') return null
  const pergunta = frases
    ? frases[emCima ? 0 : 1]
    : emCima
      ? `Procure lá em cima. ${passo.say}`
      : `Toque em uma figura de baixo. ${passo.say}`
  const dica =
    emCima && figura === 'horta'
      ? 'O milho de baixo foi a descoberta. Para procurar outra coisa, use a fileira da lupa.'
      : passo.tip
  return { emCima, pergunta, dica }
}
