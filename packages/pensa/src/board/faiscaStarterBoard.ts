import { type PensaBoardDocument, pensaBoardNode } from '@sistemazero/core/pensa'

/**
 * O quadro que a Faísca recebe ao começar uma ideia nova (proposta visual de 11/12/2026, prancha
 * F5): nunca a tela vazia. Três grupos (Quem?, Onde? e O que acontece?) e, dentro do último, a
 * ordem Primeiro, Depois e No final, ligada por setas. A criança desenha ou põe uma figura em cada
 * lugar; o texto é para o adulto escrever o que ela contou, se quiser.
 */
export function faiscaStarterBoard(): PensaBoardDocument {
  const quem = { ...pensaBoardNode('group', 40, 40), text: 'Quem?' }
  const onde = { ...pensaBoardNode('group', 520, 40), text: 'Onde?' }
  const acontece = { ...pensaBoardNode('group', 40, 360), text: 'O que acontece?' }
  const passos = ['Primeiro', 'Depois', 'No final'].map((text, index) => ({
    ...pensaBoardNode('text', 80 + index * 260, 420),
    text,
    groupId: acontece.id,
  }))
  const links = passos.slice(1).map((passo, index) => ({
    id: crypto.randomUUID(),
    from: passos[index]?.id ?? passo.id,
    to: passo.id,
    label: '',
  }))
  return {
    version: 1,
    title: 'Minha ideia',
    nodes: [quem, onde, acontece, ...passos],
    links,
  }
}
