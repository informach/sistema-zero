import { type PensaBoardDocument, pensaBoardNode } from '@sistemazero/core/pensa'

/**
 * O quadro que o Construtor recebe ao começar uma ideia nova (proposta visual de 11/12/2026,
 * prancha F5). O guia pede planejar em A fazer, Fazendo e Feito, organizar as partes de uma ideia
 * pequena, deixar as regras e os valores à vista e contar de onde veio o que não foi feito pela
 * criança. Por isso o quadro começa com:
 * - o projeto em três colunas (A fazer, Fazendo, Feito), com as primeiras tarefas;
 * - o mapa das fases, ligadas por setas na ordem do jogo;
 * - a ficha do herói (nome, cor, tamanho, o que ele faz);
 * - "De onde veio", para anotar o que veio de outro lugar.
 * Tudo são ideias de sempre: a criança troca o texto, move entre as colunas e pode apagar.
 */
export function construtorStarterBoard(): PensaBoardDocument {
  const colunas = ['A fazer', 'Fazendo', 'Feito'].map((text, index) => ({
    ...pensaBoardNode('group', 40 + index * 400, 40),
    text,
  }))
  const tarefas = [
    { coluna: 0, text: 'Desenhar o herói no Pinta' },
    { coluna: 0, text: 'Montar a fase 2' },
    { coluna: 0, text: 'Testar os casos da porta' },
    { coluna: 1, text: 'A chave abre a porta' },
    { coluna: 2, text: 'O herói anda e pula' },
  ].map(({ coluna, text }, index, todas) => {
    const posicao = todas.slice(0, index).filter((tarefa) => tarefa.coluna === coluna).length
    return {
      ...pensaBoardNode('text', 80 + coluna * 400, 100 + posicao * 90),
      text,
      groupId: colunas[coluna]?.id ?? null,
    }
  })
  const mapa = { ...pensaBoardNode('group', 40, 420), text: 'Mapa das fases' }
  const fases = ['Fase 1: a floresta', 'Fase 2: a porta', 'Fase 3: o castelo'].map(
    (text, index) => ({
      ...pensaBoardNode('text', 80 + index * 300, 480),
      text,
      groupId: mapa.id,
    }),
  )
  const links = fases.slice(1).map((fase, index) => ({
    id: crypto.randomUUID(),
    from: fases[index]?.id ?? fase.id,
    to: fase.id,
    label: '',
  }))
  const ficha = {
    ...pensaBoardNode('text', 1000, 420),
    text: 'Ficha do herói\nNome:\nCor:\nTamanho:\nO que ele faz:',
  }
  const origem = {
    ...pensaBoardNode('text', 1000, 600),
    text: 'De onde veio\nO que eu fiz:\nO que veio de outro lugar:',
  }
  return {
    version: 1,
    title: 'Plano do jogo',
    nodes: [...colunas, ...tarefas, mapa, ...fases, ficha, origem],
    links,
  }
}
