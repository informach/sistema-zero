import { type PensaBoardDocument, pensaBoardNode } from '@sistemazero/core/pensa'

/**
 * O quadro que o Explorador recebe ao começar uma ideia nova (proposta visual de 11/12/2026,
 * prancha F5). O guia pede organizar uma narrativa curta com situação inicial, acontecimento e
 * resultado, definir o que deseja fazer e escolher os primeiros passos, e identificar o que é
 * preciso para a tarefa. Por isso o quadro começa com:
 * - Começo, Acontece e Final, ligados por setas, na ordem da história;
 * - Do que preciso (personagens, lugar, objetos);
 * - O que eu quero fazer e Meus passos, com um último passo de conferir o resultado.
 * Tudo são ideias de sempre: a criança troca o texto, desenha ou põe uma figura, e pode apagar.
 */
export function exploradorStarterBoard(): PensaBoardDocument {
  const historia = ['Começo', 'Acontece', 'Final'].map((text, index) => ({
    ...pensaBoardNode('group', 40 + index * 480, 40),
    text,
  }))
  const cenas = historia.map((grupo, index) => ({
    ...pensaBoardNode('text', 80 + index * 480, 100),
    text: ['Quem está e onde?', 'O que muda?', 'Como termina?'][index] ?? '',
    groupId: grupo.id,
  }))
  const links = cenas.slice(1).map((cena, index) => ({
    id: crypto.randomUUID(),
    from: cenas[index]?.id ?? cena.id,
    to: cena.id,
    label: '',
  }))
  const preciso = { ...pensaBoardNode('group', 40, 360), text: 'Do que preciso' }
  const coisas = ['Personagem', 'Lugar', 'Objeto'].map((text, index) => ({
    ...pensaBoardNode('text', 80, 420 + index * 90),
    text,
    groupId: preciso.id,
  }))
  const quero = { ...pensaBoardNode('text', 520, 380), text: 'O que eu quero fazer' }
  const passosGrupo = { ...pensaBoardNode('group', 1000, 360), text: 'Meus passos' }
  const passos = [
    '1. Primeiro passo',
    '2. Próximo passo',
    '3. Conferir: ficou como eu queria?',
  ].map((text, index) => ({
    ...pensaBoardNode('text', 1040, 420 + index * 90),
    text,
    groupId: passosGrupo.id,
  }))
  return {
    version: 1,
    title: 'Plano do jogo',
    nodes: [...historia, ...cenas, preciso, ...coisas, quero, passosGrupo, ...passos],
    links,
  }
}
