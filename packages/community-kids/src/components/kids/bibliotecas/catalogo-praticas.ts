/** A ordem do roteiro. O acervo devolve os ids em ordem própria. */
const digitacao = [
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

const oficina = [
  ['faisca', 'basico', ['A feirinha do Zappy', 'Um par de frutas', 'Um par diferente']],
  ['faisca', 'intermediario', ['Três do mesmo tipo', 'Duas e mais uma', 'As três amigas']],
  ['faisca', 'avancado', ['Trocas na banca', 'A cesta surpresa', 'Entrega na feira']],
  ['explorador', 'basico', ['Minha quitanda', 'Dois preços', 'Iguais ou diferentes']],
  ['explorador', 'intermediario', ['Uma cesta maior', 'Escolhas da família', 'Pedido especial']],
  ['explorador', 'avancado', ['Cabe no bolso', 'Uma troca justa', 'A fila da quitanda']],
  ['construtor', 'basico', ['Barraca de limonada', 'Jarra na medida', 'Moedas no balcão']],
  ['construtor', 'intermediario', ['A compra de limões', 'Uma nova receita', 'Caixa do dia']],
  ['construtor', 'avancado', ['A fila aumentou', 'Uma tarde movimentada', 'Antes de fechar']],
  ['inventor', 'basico', ['Laboratório de ideias', 'Um recado a tempo', 'Cada coisa em seu lugar']],
  [
    'inventor',
    'intermediario',
    ['Uma escola para todos', 'Ideias que crescem', 'Mostra interativa'],
  ],
  ['inventor', 'avancado', ['Uma vaga na equipe', 'Clube de trocas', 'Vaga segura']],
  ['arquiteto', 'basico', ['Fábrica de cadernos', 'Equipe da vez', 'Preço do papel']],
  ['arquiteto', 'intermediario', ['Papel a caminho', 'A conta da equipe', 'Acordo local']],
  ['arquiteto', 'avancado', ['Sobra planejada', 'Orçamento da gráfica', 'A entrega da semana']],
  ['visionario', 'basico', ['Copo Circular', 'O gráfico do evento', 'Lote sem ociosidade']],
  ['visionario', 'intermediario', ['Custo da operação', 'O primeiro lucro', 'Alcance da campanha']],
  ['visionario', 'avancado', ['Novos públicos', 'Escolhas de investimento', 'Balanço sustentável']],
  ['realizador', 'basico', ['Proposta de serviço', 'Preço negociado', 'Termos do contrato']],
  ['realizador', 'intermediario', ['Saldo de abertura', 'Parcela final', 'Risco de caixa']],
  ['realizador', 'avancado', ['Resultado líquido', 'Dentro do orçamento', 'Condições finais']],
] as const
/** Exige a edição completa da mesma faixa, sem duplicatas, e conserva as revisões autorizadas. */
export function ordemDaPratica<T extends { title: string }>(atividades: readonly T[]) {
  if (atividades.length !== 3) return null
  const porTitulo = new Map(atividades.map((item) => [item.title.trim(), item]))
  if (porTitulo.size !== 3) return null
  for (const [materia, catalogo] of [
    ['digitacao', digitacao],
    ['empreendedorismo', oficina],
  ] as const) {
    for (const [faixa, nivel, titulos] of catalogo) {
      if (titulos.every((titulo) => porTitulo.has(titulo)))
        return {
          desenho: { faixa, nivel, materia },
          items: titulos.map((titulo) => porTitulo.get(titulo)!),
        }
    }
  }
  return null
}
