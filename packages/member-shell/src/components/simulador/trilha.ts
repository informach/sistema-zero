import type { App, Tela } from './index'

// Só o estado público da mesa. As pistas orientam ações, sem julgar as respostas.
type Passo = [feito: unknown, app: App, pista: string]
export function orientar(c: Tela['c'], s: Tela['s']) {
  const v = s.values
  const files = s.files.filter((f) => f.folder !== 'lixo')
  const first = c.apps[0]!
  const steps: Passo[] = []
  const add = (...step: Passo) => steps.push(step)
  const desktop = c.model === 'desktop'
  if (c.model === 'pesquisa') {
    const sources = v.citar?.split(',').filter(Boolean) ?? []
    add(s.seen.length || v.busca, 'Navegador', 'Digite o nome do lugar e toque em Buscar.')
    add(
      sources.length,
      'Navegador',
      'Abra uma notícia. Quem foi até lá? Confira a data antes de citar.',
    )
    add(
      sources.length === 2,
      'Navegador',
      'Volte à lista e procure outra equipe que visitou o lugar.',
    )
  } else if (desktop && c.files.some((f) => f.kind === 'link')) {
    const original = c.files.find((f) => f.folder === 'nuvem')
    const copy = files.find((f) => f.folder === 'pc' && f.body === original?.body)
    add(copy || s.clip.length, 'Arquivos', 'Na Nuvem, selecione o mapa de hoje e use Copiar.')
    add(copy, 'Arquivos', 'Abra Este PC e use Colar. Confira se o mapa apareceu.')
    add(v.net === 'off', 'Ajustes', 'Agora desligue a internet para testar a cópia.')
    add(
      copy && v.arquivoOffline === copy.id,
      'Arquivos',
      'Abra a cópia em Este PC com a internet desligada.',
    )
    if (!copy && v.net === 'off')
      steps.unshift([false, 'Ajustes', 'Ligue a internet para buscar o mapa na Nuvem.'])
  } else if (desktop && first === 'Ajustes' && c.apps.includes('Texto')) {
    add(v.net === 'off', 'Ajustes', 'Desligue a internet para simular o vale sem sinal.')
    add(v['rascunho:Texto'] || v.escreveuOffline, 'Texto', 'Escreva a anotação do pedido.')
    add(v.escreveuOffline, 'Texto', 'Dê o nome pedido e salve em Este PC.')
  } else if (desktop && first === 'Ajustes')
    add(v.saida, 'Ajustes', 'Experimente as saídas de som. Quem consegue ouvir?')
  else if (desktop && first === 'Desenho') {
    const pic = v['rascunho:Desenho']
    add(
      pic && /[123]/.test(pic),
      'Desenho',
      'Escolha uma cor. Toque ou arraste na grade para desenhar.',
    )
    add(
      files.some((x) => x.kind === 'projeto' && x.body === pic),
      'Desenho',
      'Dê nome ao desenho e salve a versão que pode mudar.',
    )
    add(
      files.some((x) => x.kind === 'imagem' && x.body === pic),
      'Desenho',
      'Agora use Exportar imagem para criar a outra versão.',
    )
  } else if (desktop && first === 'Slides') {
    const slides = v['rascunho:Slides']
    add(
      slides?.split('~').filter((x) => x.trim()).length === 2,
      'Slides',
      'Escreva uma ideia em cada tela.',
    )
    add(
      files.some((f) => f.kind === 'slides' && f.body === slides),
      'Slides',
      'Dê um nome à apresentação e salve.',
    )
    add(
      v.apresentado && v.apresentado === slides,
      'Slides',
      'Apresente e passe para a segunda tela.',
    )
  } else if (desktop && first === 'Texto') {
    add(
      (v['rascunho:Texto']?.trim().length ?? 0) >= 8,
      'Texto',
      'Conte em uma frase o que a câmera permite observar.',
    )
    add(v.escreveu, 'Texto', 'Dê um nome à nota e salve.')
  } else if (desktop && c.apps.includes('Mensagens') && c.apps.length <= 2) {
    add(v.anexo, 'Mensagens', 'Confira qual arquivo pode ser compartilhado e anexe ao recado.')
    add(
      v.enviadoId && v.enviadoId === v.anexo,
      'Mensagens',
      'Escreva uma frase sem dados pessoais. Confira o anexo e envie.',
    )
  } else if (desktop && c.files.some((f) => f.folder === 'nuvem')) {
    add(
      v.acesso,
      'Arquivos',
      'Na Nuvem, selecione o arquivo. Veja quem pode editar em Compartilhar.',
    )
  } else if (desktop && c.apps.length === 2 && c.apps.includes('Lixeira')) {
    add(
      v.restaurou || files.length < c.files.length,
      'Arquivos',
      'Selecione o arquivo pedido e toque em Excluir.',
    )
    add(v.restaurou, 'Lixeira', 'Escolha o arquivo e restaure. Depois confira em Arquivos.')
  } else if (desktop && first === 'Arquivos' && c.apps.length === 3 && c.apps.includes('Texto')) {
    add(
      files.some((f) => c.files.some((o) => o.id === f.id && o.name !== f.name)),
      'Arquivos',
      'Selecione o arquivo e use Renomear.',
    )
    add(v.aberto, 'Arquivos', 'Abra o arquivo com o novo nome.')
  } else if (desktop && first === 'Arquivos' && c.apps.length > 3) {
    add(
      files.some((f) => f.kind === 'pasta'),
      'Arquivos',
      'Use + Pasta em Este PC. Digite o nome pedido.',
    )
    add(
      s.clip.length || v.moveu || v.copiou,
      'Arquivos',
      'Selecione o arquivo. Ele deve ficar nos dois lugares ou mudar de lugar?',
    )
    add(v.moveu || v.copiou, 'Arquivos', 'Abra a pasta de destino e use Colar.')
  } else if (c.model === 'tabela') {
    const n = c.labels.filter((_, i) => v[`cel:${i}`]).length
    add(
      n === c.labels.length,
      'Planilha',
      `Preencha a coluna B. Você já registrou ${n} de ${c.labels.length} valores.`,
    )
    add(v.grafico, 'Planilha', 'Escolha o cálculo ou o gráfico pedido e observe o resultado.')
  } else if (c.model === 'geometria') {
    // As medidas estão no próprio enunciado. Nunca se usa o gabarito para orientar a criança.
    const dimensions = c.goal.match(/(\d+) quadradinhos de largura por (\d+) de altura/)
    add(
      v.lado && (!dimensions || v.lado === dimensions[1]),
      first,
      v.lado
        ? 'Conte quantos quadrados há na primeira linha. Confira a largura pedida.'
        : 'Toque na malha para marcar o canto do canteiro.',
    )
    add(
      v.altura && (!dimensions || v.altura === dimensions[2]),
      first,
      'Conte as linhas de plantas. Ajuste a altura e compare com o pedido.',
    )
  } else if (c.model === 'votos')
    add(
      Number(v.total) === c.data.length,
      first,
      'Veja o sabor da vez e toque no sabor correspondente para registrar o voto.',
    )
  else if (c.model === 'banco') {
    add(v.pago, first, 'Digite o valor pedido para a feira.')
    add(v.pix, first, 'Confira o valor antes de confirmar.')
  } else if (c.model === 'loja') {
    add(
      v['comparou:0'] || v['comparou:1'],
      first,
      'Escolha um carrinho para ver o custo com entrega.',
    )
    add(v['comparou:0'] && v['comparou:1'], first, 'Veja também o outro carrinho com uma caixa.')
    add(
      v.produto === '0' && v.caixas === '1',
      first,
      'Volte ao carrinho A com uma caixa para comparar os totais.',
    )
  } else if (c.model === 'temperatura' || c.model === 'jornal') {
    const n = c.labels.filter((_, i) => v[`linha:${i}`]).length
    add(
      n === c.labels.length,
      first,
      `Explore cada ${c.model === 'jornal' ? 'edição' : 'dia'}. Você já abriu ${n} de ${c.labels.length}.`,
    )
  } else if (c.model === 'bolsa') {
    for (const [i, t] of ['Compra', 'Dividendo', 'Venda'].entries())
      add(v[`mes:${i + 1}`], first, `Abra ${t} e observe como muda o dinheiro no caixa.`)
  } else if (c.model === 'juros' || c.model === 'orcamento') {
    const duration = c.goal.match(/Avance (\d+) (semanas|períodos)/)
    add(
      duration ? v.periodos === duration[1] : Number(v.periodos) > 0,
      first,
      duration && Number(v.periodos) > Number(duration[1])
        ? 'Volte com − até o tempo pedido.'
        : 'Avance com + e acompanhe o saldo até o tempo pedido.',
    )
  }
  const i = steps.findIndex(([ok]) => !ok)
  const pending = c.fields.filter((f) => !v[`campo:${f.id}`])
  const next = steps[i]
  return {
    app: next && c.apps.includes(next[1]) ? next[1] : undefined,
    tip:
      next?.[2] ??
      (pending.length
        ? 'Compare o resultado com o pedido. Depois, responda abaixo.'
        : steps.length
          ? 'Confira o pedido e a sua tentativa.'
          : c.help),
    pending: pending.length,
    done: (i < 0 ? steps.length : i) + c.fields.length - pending.length,
    count: steps.length + c.fields.length,
  }
}
