/** A ordem do roteiro. O acervo devolve os ids em ordem própria. */
const catalogo = [
  ['faisca', 'basico', ['Ache a vogal', 'O eco da letra', 'Troca de tecla']],
  ['faisca', 'intermediario', ['Um toque por vez', 'Dois sons', 'Três batidas']],
  ['faisca', 'avancado', ['Volte ao começo', 'Batida dupla', 'Dois de cada vez']],
  ['explorador', 'basico', ['Perto de F e J', 'Olhe para cima', 'Perto do espaço']],
  ['explorador', 'intermediario', ['A barra comprida', 'Dois nomes juntos', 'Um passo a mais']],
  ['explorador', 'avancado', ['O C de laço', 'A onda do til', 'Acento agudo']],
  ['construtor', 'basico', ['Mãos na base', 'Folha por folha', 'Canteiros separados']],
  ['construtor', 'intermediario', ['Nomes na placa', 'Fim da frase', 'Pergunta ou aviso']],
  ['construtor', 'avancado', ['Frutas com sinais', 'Quantos cestos?', 'Hora da venda']],
  ['inventor', 'basico', ['Ponto de partida', 'De mão em mão', 'Kit de montagem']],
  ['inventor', 'intermediario', ['Nome da amostra', 'Hora da leitura', 'Dados com unidade']],
  ['inventor', 'avancado', ['Leituras no painel', 'Limite do sensor', 'Ação programada']],
  ['arquiteto', 'basico', ['Referência tátil', 'Legenda da planta', 'Escala e medida']],
  ['arquiteto', 'intermediario', ['Cotas da planta', 'Sinais de cálculo', 'Perímetro']],
  ['arquiteto', 'avancado', ['Variáveis', 'Teste de espaço', 'Texto na tela']],
  ['visionario', 'basico', ['Ritmo de trabalho', 'Títulos da agenda', 'Data e hora']],
  ['visionario', 'intermediario', ['Custos por item', 'Do preço à soma', 'Cotas e descontos']],
  ['visionario', 'avancado', ['Público por sessão', 'Balanço de caixa', 'Avisos de última hora']],
  ['realizador', 'basico', ['Posição e conforto', 'Pastas de trabalho', 'Ficha do pedido']],
  ['realizador', 'intermediario', ['Agenda do mês', 'Hora marcada', 'Recibo']],
  ['realizador', 'avancado', ['Abertura da mensagem', 'Canal de contato', 'Confirmação escrita']],
] as const

/** Exigir a edição inteira, sem duplicatas, preservando os ids e as revisões autorizadas. */
export function ordemDaDigitacao<T extends { title: string }>(atividades: readonly T[]) {
  if (atividades.length !== 3) return null
  const porTitulo = new Map(atividades.map((item) => [item.title.trim(), item]))
  if (porTitulo.size !== atividades.length) return null
  for (const [faixa, nivel, titulos] of catalogo) {
    if (!titulos.every((titulo) => porTitulo.has(titulo))) continue
    return {
      desenho: { faixa, nivel, materia: 'digitacao' as const },
      items: titulos.map((titulo) => porTitulo.get(titulo)!),
    }
  }
  return null
}
