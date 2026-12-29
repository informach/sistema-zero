import { type PensaBoardDocument, pensaBoardNode } from '@sistemazero/core/pensa'

/**
 * O quadro que o Inventor recebe ao começar uma ideia nova (proposta visual de 11/12/2026,
 * prancha F8). O guia pede dividir um plano em partes e reconhecer etapas que dependem de outras,
 * distinguir suposição de informação verificada e registrar fontes. Por isso o quadro começa com:
 * - o projeto no centro e as quatro partes do jogo (controle, placar, inimigos, fim da fase),
 *   ligadas por "depende de" na ordem em que uma precisa da outra;
 * - os cartões de Dúvida, Hipótese, Verifiquei e Fonte, prontos para a criança trocar o texto.
 * Tudo são ideias de sempre: a criança troca o texto, move, liga de outro jeito e pode apagar.
 */
export function inventorStarterBoard(): PensaBoardDocument {
  const projeto = { ...pensaBoardNode('text', 520, 300), text: 'Meu projeto' }
  const partes = [
    { x: 80, y: 60, text: 'Parte: controle\n(o que o jogador faz)' },
    { x: 960, y: 60, text: 'Parte: placar\n(o que o jogo conta)' },
    { x: 80, y: 560, text: 'Parte: inimigos\n(como se movem)' },
    { x: 960, y: 560, text: 'Parte: fim da fase\n(quando acaba)' },
  ].map(({ x, y, text }) => ({ ...pensaBoardNode('text', x, y), text }))
  const [controle, placar, inimigos, fim] = partes
  const depende = (de: { id: string } | undefined, para: { id: string } | undefined) =>
    de && para ? [{ id: crypto.randomUUID(), from: de.id, to: para.id, label: 'depende de' }] : []
  const links = [
    // Os inimigos dependem do controle; o fim da fase depende do placar e dos inimigos.
    ...depende(inimigos, controle),
    ...depende(fim, placar),
    ...depende(fim, inimigos),
    ...partes.map((parte) => ({
      id: crypto.randomUUID(),
      from: projeto.id,
      to: parte.id,
      label: '',
    })),
  ]
  const cartoes = [
    { x: 80, y: 300, text: 'Dúvida\nO que eu ainda não sei:' },
    { x: 960, y: 300, text: 'Verifiquei\nO que eu testei e deu certo:' },
    { x: 520, y: 760, text: 'Hipótese\nAcho que acontece porque:' },
    { x: 960, y: 760, text: 'Fonte\nOnde eu aprendi (aula, Como fazer):' },
  ].map(({ x, y, text }) => ({ ...pensaBoardNode('text', x, y), text }))
  return {
    version: 1,
    title: 'Plano do projeto',
    nodes: [projeto, ...partes, ...cartoes],
    links,
  }
}
