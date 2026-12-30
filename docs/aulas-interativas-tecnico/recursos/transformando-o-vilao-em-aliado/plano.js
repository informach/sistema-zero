const raiz = document.querySelector('main[data-plano-telas]')
const aula = Number(raiz.dataset.etapa)
const arte = (k) =>
  '<span class="arte" aria-hidden="true">' + (artes[k] || artes.estrela) + '</span>'
const botao = (id, label, cls = '', extra = '') =>
  '<button type="button" data-acao="' +
  id +
  '" class="' +
  cls +
  '" ' +
  extra +
  '>' +
  label +
  '</button>'
const botaoOpcao = (id, label, k, ok) =>
  botao(id, arte(k) + '<span>' + label + '</span>', 'opcao', 'aria-pressed="' + ok + '"')
const titulo = (t) => '<h2 tabindex="-1">' + t + '</h2>'
const nomeTema = (t) => temas[t][0]
const resumo = (ls) =>
  ls.length > 1 ? ls.slice(0, -1).join(', ') + ' e ' + ls.at(-1) : ls[0] || ''
const atual = () => dados['f' + dados.ativo]
const historico = () => dados['h' + dados.ativo] || []
let dados = vazio(),
  mapa,
  rascunho = {},
  etapa = aula,
  visao = '',
  fila = [],
  pos = 0,
  indice = 0,
  soUso,
  participacao,
  retorno,
  nota = '',
  modoLocal = 'As escolhas ficam no progresso do responsável.',
  troca = false,
  alterou = false
function montar() {
  const f = atual()
  const sugestao = participacao === undefined ? f : { ...f, apoio: participacao }
  return combinar(f, soUso).map((c) => proposta(sugestao, c, historico()))
}
function guardar() {
  dados.seq = Math.max(dados.seq + 1, Date.now())
  alterou = true
  window.learning?.save(JSON.parse(JSON.stringify(dados)))
  window.learning?.participated?.()
}
function perguntasDe(n, f) {
  return etapas[n]
    .filter((k) => k !== 'exp' || f.jogo < 3)
    .filter((k) => k !== 'inicio' || disponiveis(f).length)
}
function preencheu(n, f) {
  return perguntasDe(n, f).every((k) => (k === 'temas' ? assuntos(f).length : f[k] !== undefined))
}
const registrados = () =>
  apelidos.map((_, i) => i).filter((i) => Object.keys(dados['f' + i] || {}).length)
const simbolo = (i) => 'Símbolo ' + apelidos[i]
const identificacao = (i) => {
  const f = dados['f' + i] || {}
  return [simbolo(i), perguntas.idade[1][f.idade], resumo(assuntos(f).map(nomeTema))]
    .filter(Boolean)
    .join(' · ')
}
function doMapa() {
  const f = {}
  importar(f, mapa)
  return f
}
function mapaDiferente() {
  const m = doMapa()
  return aula === 1 && m.usos && ['a', 'b', 'c', 'usos'].some((k) => m[k] !== atual()[k])
}
let destino, anterior, comMapa
function iniciar() {
  indice = 0
  soUso = undefined
  pos = 0
  nota = ''
  etapa = aula
  destino = undefined
  const ids = registrados()
  if (!ids.length) return escolher(true)
  if (!ids.includes(dados.ativo)) dados.ativo = ids[0]
  if (mapaDiferente()) return escolher(true)
  continuar()
}
function continuar() {
  participacao = undefined
  if (!preencheu(1, atual())) return editar(1, 'continuar')
  indice = 0
  soUso = undefined
  if (aula === 10) {
    const n = [2, 3, 10].find((n) => !preencheu(n, atual()))
    if (n) editar(n, 'montar')
    else exibir('resultado')
  } else if (preencheu(aula, atual())) {
    etapa = aula
    exibir('pronto')
  } else editar(aula, 'pronto')
}
function escolher(usar) {
  comMapa = usar && !!doMapa().usos
  destino = undefined
  exibir('escolha')
}
function escolha() {
  const ids = registrados()
  const opcoes = apelidos.map((s, i) => {
    const livre = !ids.includes(i)
    if (!livre && !comMapa) return ''
    return botao(
      'simbolo-' + i,
      arte(avatares[i]) + '<span>' + (livre ? s : identificacao(i)) + '</span>',
      'opcao',
    )
  })
  return (
    titulo(comMapa ? 'De quem é este mapa?' : 'Em qual filho você está pensando?') +
    (comMapa
      ? '<div class="fundo"><b>Você marcou na aula 1</b>' + resumoFicha(doMapa()) + '</div>'
      : '') +
    '<p>' +
    (ids.length && comMapa
      ? 'Para atualizar os interesses de um filho, escolha o símbolo dele. Para outro filho, escolha um símbolo livre.'
      : 'Escolha um símbolo pra representar seu filho. É assim que você vai reconhecer as respostas dele ao longo do curso, sem precisar informar o nome.') +
    '</p><div class="escolhas emblemas">' +
    opcoes.join('') +
    '</div>' +
    '<p class="muted">' +
    (aula === 10
      ? 'Vamos completar só o que falta pra montar o plano.'
      : 'A cada aula, você guarda uma resposta. Na aula 10, elas viram sugestões pra sua família.') +
    '</p>' +
    (ids.length ? botao('cancelar', 'Voltar às respostas salvas', 'texto') : '')
  )
}
function identificar(i) {
  destino = i
  editar(1, 'continuar')
}
function editar(n, voltar) {
  etapa = n
  retorno = voltar
  rascunho = { ...(destino === undefined ? atual() : dados['f' + destino]) }
  if (destino !== undefined && comMapa) importar(rascunho, mapa)
  pos = 0
  fila = perguntasDe(n, rascunho)
  if (n === 1 && rascunho.a !== undefined && rascunho.usos && voltar !== 'revisar') fila = ['idade']
  exibir('pergunta')
}
function finalizar() {
  participacao = undefined
  if (destino !== undefined) {
    dados.ativo = destino
    dados['f' + destino] ??= {}
    destino = undefined
  }
  if (rascunho.jogo === 3) delete rascunho.exp
  if (!disponivel(rascunho, rascunho.inicio)) delete rascunho.inicio
  if (
    rascunho.a !== atual().a ||
    rascunho.usos !== atual().usos ||
    rascunho.inicio !== atual().inicio
  )
    delete rascunho.favorito
  dados['f' + dados.ativo] = rascunho
  guardar()
  indice = 0
  soUso = undefined
  if (retorno === 'montar' || retorno === 'continuar') {
    continuar()
    troca = true
    raiz.querySelector('h2')?.scrollIntoView({ block: 'nearest' })
  } else exibir(retorno)
}
function resumoFicha(f) {
  return (
    '<div class="temas">' +
    assuntos(f)
      .map((t) => '<span>' + arte(temas[t][1]) + nomeTema(t) + '</span>')
      .join('') +
    '</div><p>' +
    resumo(marcados(f.usos, 9).map((i) => perguntas.usos[1][i])) +
    '</p>'
  )
}
function barra() {
  const escolherAgora = visao === 'escolha'
  const i = destino ?? dados.ativo
  const final = aula === 10 && !escolherAgora && destino === undefined
  return (
    '<header><div>' +
    arte(escolherAgora ? 'mapa' : avatares[i]) +
    '<div><b>' +
    (final ? 'Plano Telas Aliadas' : 'Respostas da família') +
    '</b><small>' +
    (escolherAgora ? 'Um filho por vez' : identificacao(i)) +
    '</small></div></div>' +
    (!escolherAgora &&
    destino === undefined &&
    ['pergunta', 'pronto', 'revisar', 'resultado'].includes(visao)
      ? botao('perfis', registrados().length > 1 ? 'Trocar de filho' : 'Outro filho', 'linha')
      : '') +
    '</header>'
  )
}
function contexto() {
  if (etapa === 1)
    return destino === undefined
      ? ''
      : '<p>' +
          (comMapa
            ? 'Confira o mapa e guarde as respostas com o símbolo escolhido.'
            : 'Vamos começar pela idade, pelos interesses e pelo que ele faz nas telas.') +
          '</p>'
  const f = atual()
  return (
    '<div class="contexto">' +
    arte('mapa') +
    '<div><b>' +
    (aula === 10 && etapa !== 10
      ? 'Antes de ver o plano, complete esta resposta.'
      : etapa === 10
        ? 'Vamos juntar suas respostas.'
        : 'Esta resposta vai entrar no plano da aula 10.') +
    '</b>' +
    (etapa > 2 && preencheu(2, f) ? '<br>Pra praticar em casa · ' + resposta(2, f) : '') +
    '</div></div>'
  )
}
function pergunta() {
  const k = fila[pos],
    f = rascunho,
    marcacao = ['usos', 'foco'].includes(k)
  const [nome, opcoes, icones, dica] = perguntas[k] || [
    'O que desperta a curiosidade dele?',
    [],
    [],
    'Escolha até três assuntos. Se precisar, volte ao mapa da aula 1.',
  ]
  const completo = k === 'temas' ? assuntos(f).length : marcacao ? f[k] : f[k] !== undefined
  let bloco = ''
  if (k === 'idade' && fila.length === 1)
    bloco =
      '<div class="fundo"><b>Interesses e usos da tela</b>' +
      resumoFicha(f) +
      botao('temas', 'Mudar assuntos e usos', 'texto') +
      '</div>'
  if (k === 'temas') {
    bloco +=
      '<label class="busca">Buscar assunto<input id="filtro" placeholder="Ex. aviões ou futebol" autocomplete="off"></label><div class="escolhas galeria">' +
      temas.map((t, i) => botaoOpcao('tema-' + i, t[0], t[1], assuntos(f).includes(i))).join('') +
      '</div><p id="vazio" hidden>Não encontrei. Tente outra palavra ou escolha “Outro assunto”.</p><p class="muted">' +
      (assuntos(f).map(nomeTema).join(' · ') || 'Nenhum marcado ainda') +
      '</p>'
  } else
    bloco +=
      '<div class="escolhas ' +
      (opcoes.length === 5 && k === 'idade' ? 'idades' : '') +
      '">' +
      opcoes
        .map((s, i) => {
          if (k === 'inicio' && i < 5 && !disponivel(f, i)) return ''
          return botaoOpcao(
            'opcao-' + i,
            s,
            Array.isArray(icones) ? icones[i] : icones,
            marcacao ? !!(f[k] & (1 << i)) : f[k] === i,
          )
        })
        .join('') +
      '</div>'
  const fim = pos === fila.length - 1
  const acao = fim
    ? retorno === 'montar'
      ? etapa === 10
        ? 'Ver meu plano'
        : 'Salvar e continuar'
      : etapa === 1
        ? 'Guardar respostas'
        : 'Salvar resposta'
    : 'Continuar'
  return (
    '<div class="faixa"><b>' +
    'Aula ' +
    etapa +
    ' · ' +
    passos[etapa] +
    '</b><span>' +
    (pos + 1) +
    ' de ' +
    fila.length +
    '</span></div>' +
    (!pos ? contexto() : '') +
    titulo(nome) +
    (dica ? '<p>' + dica + '</p>' : '') +
    bloco +
    '<div role="status" class="alerta">' +
    nota +
    '</div><div class="acoes">' +
    (pos
      ? botao('voltar', 'Voltar', 'texto')
      : destino !== undefined
        ? botao('trocar', 'Mudar símbolo', 'texto')
        : retorno === 'revisar'
          ? botao('revisar', 'Cancelar', 'texto')
          : '') +
    botao('avancar', acao, 'principal', completo ? '' : 'disabled') +
    '</div>'
  )
}
function resposta(n, f) {
  const passo = perguntasDe(n, f)
  if (!preencheu(n, f)) return 'Ainda em aberto'
  if (n === 1) return perguntas.idade[1][f.idade] + ' · ' + resumo(assuntos(f).map(nomeTema))
  if (n === 2) return resumo(marcados(f.foco, 8).map((i) => habilidades[i][0]))
  return passo.map((k) => perguntas[k][1][f[k]]).join(' · ')
}
function pronto() {
  const f = atual()
  return (
    '<div class="destaque">' +
    arte(
      ['', 'mapa', 'blocos', 'coracao', 'filme', 'jogar', 'fala', 'busca', 'desenho', 'jogar'][
        etapa
      ],
    ) +
    '<div><b>Aula ' +
    etapa +
    ' · Resposta salva' +
    '</b>' +
    titulo(etapa === 1 ? 'Mapa de interesses' : resposta(etapa, f)) +
    '</div></div>' +
    (etapa === 1 ? resumoFicha(f) : '') +
    (etapa === 2
      ? marcados(f.foco, 8)
          .map((i) => '<p><b>' + habilidades[i][0] + '</b> ajuda a ' + habilidades[i][1] + '.</p>')
          .join('')
      : '') +
    '<p>' +
    [
      '',
      'Na aula 2, pense nesse mesmo filho. Na aula 10, o Plano Telas Aliadas vai reunir ideias com base nas suas respostas.',
      'Na aula 3, você vai pensar em como participar desse treino.',
      'Vamos usar essa resposta como ponto de partida. Você pode mudar de jeito até durante a mesma brincadeira.',
      'Essa resposta ajuda a escolher um momento do vídeo.',
      'Vamos respeitar sua escolha ao sugerir jogos.',
      'Vocês decidem com quem conversar e o que fica só em casa.',
      'Isso ajuda a escolher onde começar quando surgir uma dúvida.',
      'A proposta vai levar em conta o que ele gosta de fazer.',
      'Vamos levar essa escolha em conta na hora de sugerir uma criação.',
      'Seu combinado pode mudar depois da primeira tentativa.',
    ][etapa] +
    '</p>' +
    '<div class="acoes">' +
    botao('revisar', 'Rever minhas respostas', 'texto') +
    '</div>'
  )
}
function revisar() {
  return (
    titulo('Respostas da família') +
    '<p>Escolha uma aula pra rever o que você guardou ou mudar sua resposta.' +
    (aula < 10 ? ' Na aula 10, vamos juntar essas escolhas no Plano Telas Aliadas.' : '') +
    '</p><div class="lista">' +
    passos
      .map((s, i) =>
        i && (i <= aula || preencheu(i, atual()))
          ? botao(
              'editar-' + i,
              '<b>Aula ' + i + ' · ' + s + '</b><span>' + resposta(i, atual()) + '</span>',
              'item',
            )
          : '',
      )
      .join('') +
    '</div><div class="acoes">' +
    botao('cancelar', aula === 10 ? 'Voltar ao plano' : 'Voltar à aula ' + aula, 'principal') +
    '</div>'
  )
}
function perfis() {
  const ids = registrados()
  return (
    titulo('De qual filho você quer ver as respostas?') +
    '<p>Cada símbolo representa um filho. Os interesses, as respostas e o plano ficam separados.</p><div class="lista">' +
    ids
      .map((i) => botaoOpcao('perfil-' + i, identificacao(i), avatares[i], dados.ativo === i))
      .join('') +
    '</div><div class="acoes">' +
    (ids.length < 8 ? botao('novo', 'Adicionar outro filho', 'principal') : '') +
    botao('voltarPerfil', 'Voltar', 'linha') +
    '</div>' +
    botao('excluir', 'Apagar respostas · ' + simbolo(dados.ativo), 'texto')
  )
}
function cartao(c, impresso = false) {
  const {
    nome,
    tempo,
    interesse,
    modo,
    ocasiao,
    gancho,
    fala,
    tarefa,
    apoioExtra,
    sinal,
    facil,
    limite,
    ultimo,
    u,
    a,
    t,
  } = c
  const f = atual()
  const acao =
    ultimo === 2
      ? 'Deixe o convite em aberto'
      : modo === 0
        ? 'Experimente junto'
        : modo === 1
          ? 'Antes de sair de perto'
          : 'Na hora de escolher'
  const contexto = modo !== 0 && c.assunto ? '<p>' + c.assunto + '</p>' : ''
  return (
    '<section class="estrategia"><div class="destaque">' +
    arte(temas[t][1]) +
    '<div><b>' +
    usos[u] +
    ' · ' +
    tempo +
    ' com você</b>' +
    titulo(interesse + ' · ' + nome) +
    '</div></div>' +
    '<p class="chamada">' +
    modos[modo] +
    '. A ideia é ajudar seu filho a ' +
    c.porque +
    '.</p>' +
    (ultimo === undefined
      ? ''
      : '<div class="fundo"><b>Você marcou “' +
        tentativas[ultimo] +
        '”</b><p>' +
        ajuste[ultimo] +
        '</p></div>') +
    '<h3>' +
    ocasiao +
    '</h3><p>' +
    limite +
    ' ' +
    gancho +
    '</p>' +
    '<h3>' +
    acao +
    '</h3>' +
    contexto +
    '<p>' +
    tarefa +
    '</p>' +
    '<blockquote><b>Se ele topar, você pode dizer</b>“' +
    fala +
    '”</blockquote>' +
    '<p>' +
    apoioExtra +
    '</p><div class="sinal">' +
    arte('busca') +
    '<div><b>O que observar</b><p>' +
    sinal +
    '</p></div></div>' +
    '<details ' +
    (impresso ? 'open' : '') +
    '><summary>Se travar ou se ficar fácil</summary><p>' +
    facil +
    ' ' +
    c.variacao +
    '</p><p>Se ele não quiser, deixe pra outro dia. Quando faltar tempo, peça só pra ele mostrar uma escolha depois.</p></details>' +
    (modo !== 0 && t !== 7
      ? '<details ' +
        (impresso ? 'open' : '') +
        '><summary>Um exemplo com ' +
        interesse.toLowerCase() +
        '</summary><p>Num dia em que vocês puderem ficar juntos, vale tentar assim. ' +
        temas[t][6][u][1] +
        '</p><p>“' +
        temas[t][6][u][0] +
        '”</p></details>'
      : '') +
    '<p class="cuidado">' +
    idades[f.idade] +
    ' ' +
    seguro[u] +
    '</p></section>'
  )
}
function semTela(f) {
  const a = marcados(f.foco, 8)[0] ?? 1,
    tema = temas[f.a] || temas[7]
  const inicial = f.idade === 0
  const cenas = [
    'Esconda um de dois brinquedos conhecidos. Depois de uma pausa, deixe seu filho apontar qual sumiu.',
    'Procurem juntos um detalhe numa figura escolhida por ele.',
    'Brinquem de parar e seguir com palmas. Deixe ele dar o sinal também.',
    'Montem uma torre. Se cair, ofereça outra peça pra tentar de novo.',
    'Na hora de guardar os brinquedos, escolham o que vai primeiro e o que vem depois.',
    'Inventem um segundo jeito de usar uma caixa de papelão.',
    'Cada um imita uma parte de uma cena e o outro continua.',
    'Escondam um brinquedo e escolham uma pista pra procurar.',
  ]
  return (
    titulo(inicial ? 'Por enquanto, brinquem juntos' : 'Comecem pelo que ele mostra') +
    '<p>' +
    (inicial
      ? 'Essa faixa de idade inclui crianças em fases bem diferentes. A ideia aqui é brincar sem precisar apresentar uma tela. Adapte ao que seu filho já consegue fazer.'
      : 'Não apareceu um uso de tela que combine com as suas respostas. Observe o que ele pede pra mostrar a você. Se quiser, complete suas respostas depois.') +
    '</p><div class="destaque">' +
    arte(tema[1]) +
    '<div><b>' +
    habilidades[a][0] +
    '</b><p>' +
    cenas[a] +
    '</p></div></div><p>Use brinquedos ou figuras grandes e seguros. ' +
    tema[4] +
    '</p><p>Observe se ele participa com o olhar, um gesto ou uma ideia. Pare quando ele perder o interesse.</p>'
  )
}
function resultado() {
  const f = atual(),
    lista = montar()
  if (!lista.length || f.idade === 0)
    return (
      semTela(f) +
      '<div class="acoes">' +
      botao('revisar', 'Rever respostas', 'linha') +
      botao('baixar', 'Baixar a ideia', 'principal') +
      '</div>'
    )
  indice = Math.min(lista.length - 1, indice)
  const c = lista[indice]
  const jeitos = ['Fazer junto', 'Dar uma pista', 'Atividade orientada']
  const nomeAba = (x) =>
    x.vez
      ? ['', 'Trocar os papéis', 'Relembrar'][x.vez]
      : [
          'Lembrar',
          'Observar',
          'Esperar',
          'Tentar de novo',
          'Planejar',
          'Mudar de ideia',
          'Explicar',
          'Resolver',
        ][x.a]
  return (
    '<div class="faixa"><b>' +
    (soUso === undefined ? 'Uma ideia de cada vez' : 'Mais ideias · ' + usos[soUso]) +
    '</b>' +
    botao('revisar', 'Rever respostas', 'texto') +
    '</div>' +
    '<div class="abas">' +
    lista
      .map((x, i) =>
        botao(
          'ideia-' + i,
          arte(temas[x.t][1]) +
            '<span>' +
            x.interesse +
            '</span><small>' +
            usos[x.u] +
            '</small><small>' +
            nomeAba(x) +
            '</small>',
          'aba',
          'aria-pressed="' + (indice === i) + '"',
        ),
      )
      .join('') +
    '</div>' +
    (atual().a === 8
      ? '<p>Use o assunto que seu filho trouxer. Quando descobrir um interesse, você pode rever suas respostas.</p>'
      : '') +
    (f.idade > 1
      ? '<label class="participacao">Como você pode participar desta vez?' +
        '<select id="participacao"><option value="">' +
        (f.apoio === 3 ? 'Depende do dia' : jeitos[f.apoio]) +
        ' (aula 3)</option>' +
        jeitos
          .map(
            (nome, i) =>
              '<option value="' +
              i +
              '"' +
              (participacao === i ? ' selected' : '') +
              '>' +
              nome +
              '</option>',
          )
          .join('') +
        '</select><small>Você pode testar outro jeito sem mudar sua resposta da aula 3.</small></label>'
      : '') +
    cartao(c) +
    '<div class="acoes">' +
    botao('tentei', 'Contar como foi', 'principal') +
    '</div>' +
    '<details><summary>Outros usos e novas ideias</summary><p>Quer tentar de outro jeito? Estas são as opções que você deixou abertas.</p><div class="escolhas">' +
    disponiveis(f)
      .map((u) => botaoOpcao('uso-' + u, usos[u], simbolos[u], soUso === u))
      .join('') +
    '</div><div class="acoes">' +
    botao('outras', 'Variar as sugestões', 'linha') +
    botao('fixar', 'Começar por esta ideia', 'texto') +
    '</div></details>' +
    '<details><summary>Últimas tentativas (' +
    historico().length +
    ')</summary>' +
    historico()
      .map((x) => {
        const [d, u, z, a, , t] = x.split(':').map(Number)
        return (
          '<p><b>' +
          new Date(d * 86400000).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) +
          ' · ' +
          usos[u] +
          ' · ' +
          nomeTema(t) +
          '</b><br>' +
          habilidades[a][0] +
          ' · ' +
          tentativas[z] +
          '</p>'
        )
      })
      .join('') +
    (historico().length
      ? ''
      : '<p>Depois da primeira tentativa, conte como foi. Vamos usar isso pra ajustar a sugestão.</p>') +
    '</details>' +
    '<div class="acoes">' +
    botao('baixar', 'Baixar plano completo', 'linha') +
    botao('imprimir', 'Imprimir ou salvar em PDF', 'texto') +
    '</div><small>O arquivo reúne as três ideias desta seleção. Experimente só uma por vez.</small>'
  )
}
function tentativa() {
  const c = montar()[indice]
  return (
    titulo('Como foi com seu filho?') +
    '<p>' +
    c.interesse +
    ' · ' +
    usos[c.u] +
    ' · ' +
    c.nome +
    '</p><div class="escolhas">' +
    tentativas
      .map((s, i) =>
        botao(
          'log-' + i,
          arte(['estrela', 'chave', 'coracao', 'relogio', 'blocos', 'volta'][i]) + s,
          'opcao',
        ),
      )
      .join('') +
    '</div>' +
    botao('resultado', 'Voltar sem registrar', 'texto')
  )
}
function folheto() {
  const lista = montar(),
    f = atual()
  const topo =
    '<h1>Plano Telas Aliadas</h1><p>' +
    simbolo(dados.ativo) +
    ' · ' +
    resposta(1, f) +
    ' · ' +
    (participacao === undefined
      ? resposta(3, f)
      : modos[participacao] + ' · ' + perguntas.tempo[1][f.tempo]) +
    '</p>'
  if (f.idade === 0 || !lista.length) return topo + semTela(f)
  return lista
    .map(
      (c, i) =>
        '<article>' +
        (i === 0 ? topo : '<h1>Plano Telas Aliadas · ' + simbolo(dados.ativo) + '</h1>') +
        '<b>Ideia ' +
        (i + 1) +
        ' de ' +
        lista.length +
        ' · Experimente uma por vez</b>' +
        cartao(c, true) +
        '<p>Como foi? ______________________________________________</p></article>',
    )
    .join('')
}
function baixar() {
  const html =
    '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Plano Telas Aliadas</title><style>' +
    document.querySelector('#estiloPlano').textContent +
    '</style><main>' +
    folheto() +
    '</main></html>'
  const a = document.createElement('a')
  a.download = 'Plano-Telas-Aliadas-' + apelidos[dados.ativo] + '.html'
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
function medir() {
  // O contrato da sala limita a altura da mensagem. A página local permite acomodar a ficha inteira.
  const maximo = window.learning?.participated ? 1600 : 4500
  window.learning?.resize(Math.min(maximo, Math.max(180, raiz.offsetHeight + 16)))
}
function exibir(v, manter = false) {
  visao = v
  const views = {
    pergunta,
    escolha,
    pronto,
    revisar,
    perfis,
    resultado,
    tentativa,
    excluir: () =>
      titulo('Apagar respostas de ' + identificacao(dados.ativo) + '?') +
      '<p>Você vai perder as respostas e tentativas deste filho no plano. O mapa da aula 1 continua separado.</p><div class="acoes">' +
      botao('perfis', 'Cancelar', 'texto') +
      botao('limpar', 'Apagar respostas', 'linha') +
      '</div>',
  }
  const anterior = document.activeElement?.dataset.acao,
    topo = raiz.querySelector('.galeria')?.scrollTop || 0,
    busca = raiz.querySelector('input')?.value
  raiz.innerHTML =
    barra() +
    '<div class="conteudo">' +
    views[v]() +
    '</div><footer>' +
    modoLocal +
    ' Quem tem acesso a este espaço pode ver as respostas.</footer>'
  if (manter) {
    if (busca) {
      raiz.querySelector('input').value = busca
      filtrar(busca)
    }
    if (topo) raiz.querySelector('.galeria').scrollTop = topo
    raiz.querySelector('[data-acao="' + anterior + '"]')?.focus({ preventScroll: true })
  } else if (troca) {
    const foco = raiz.querySelector('h2')
    foco?.focus({ preventScroll: true })
    if (foco) foco.scrollIntoView({ block: 'nearest' })
  }
  medir()
}
function filtrar(busca) {
  const normal = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  let total = 0
  raiz.querySelectorAll('.galeria button').forEach((b, i) => {
    b.hidden = !normal(temas[i][0] + ' ' + temas[i][3]).includes(normal(busca.trim()))
    if (!b.hidden) total++
  })
  raiz.querySelector('#vazio').hidden = total > 0
}
raiz.addEventListener('input', (e) => {
  if (e.target.id === 'filtro') filtrar(e.target.value)
})
raiz.addEventListener('change', (e) => {
  if (e.target.id !== 'participacao') return
  participacao = e.target.value === '' ? undefined : Number(e.target.value)
  exibir('resultado', true)
  raiz.querySelector('#participacao')?.focus({ preventScroll: true })
})
raiz.addEventListener('click', (e) => {
  const btn = e.target.closest('button')
  if (!btn || btn.disabled) return
  const [cmd, num] = btn.dataset.acao.split('-'),
    i = Number(num),
    k = fila[pos],
    f = rascunho
  troca = true
  nota = ''
  switch (cmd) {
    case 'tema': {
      let ts = assuntos(f)
      if (ts.includes(i)) ts = ts.filter((t) => t !== i)
      else if (i === 8 || ts.includes(8)) ts = [i]
      else if (ts.length < 3) ts.push(i)
      else nota = 'Você já marcou três. Toque num deles pra trocar.'
      for (const [j, key] of ['a', 'b', 'c'].entries()) {
        delete f[key]
        if (j < ts.length) f[key] = ts[j]
      }
      return exibir('pergunta', true)
    }
    case 'opcao':
      if (k === 'usos') f[k] = i === 8 ? (f[k] === 256 ? 0 : 256) : ((f[k] || 0) & 255) ^ (1 << i)
      else if (k === 'foco') {
        const mask = (f[k] || 0) ^ (1 << i)
        if (marcados(mask, 8).length > 2) nota = 'Escolha até duas. Desmarque uma pra trocar.'
        else f[k] = mask
      } else f[k] = i
      if (k === 'jogo') fila = perguntasDe(etapa, f)
      return exibir('pergunta', true)
    case 'simbolo':
      return identificar(i)
    case 'trocar':
      return escolher(comMapa)
    case 'novo':
      return escolher(false)
    case 'cancelar':
      destino = undefined
      return continuar()
    case 'perfis':
      if (visao !== 'excluir') anterior = visao
      return exibir('perfis')
    case 'voltarPerfil':
      return exibir(anterior)
    case 'temas':
      fila = etapas[1]
      return exibir('pergunta')
    case 'avancar':
      if (++pos >= fila.length) return finalizar()
      return exibir('pergunta')
    case 'voltar':
      pos--
      return exibir('pergunta')
    case 'editar':
      return editar(i, 'revisar')
    case 'perfil':
      if (i === dados.ativo) return exibir(anterior)
      dados.ativo = i
      guardar()
      return continuar()
    case 'limpar':
      dados['f' + dados.ativo] = {}
      delete dados['h' + dados.ativo]
      dados.ativo = registrados()[0] ?? 0
      guardar()
      return registrados().length ? continuar() : escolher(false)
    case 'ideia':
      indice = i
      return exibir('resultado')
    case 'uso':
      soUso = i
      indice = 0
      return exibir('resultado')
    case 'fixar': {
      const c = montar()[indice]
      atual().favorito = c.u * 100 + c.t + 1
      atual().inicio = 5
      indice = 0
      soUso = undefined
      guardar()
      return exibir('resultado')
    }
    case 'outras': {
      const p = atual()
      p.rodada = ((p.rodada || 0) + 1) % 1000
      delete p.favorito
      indice = 0
      soUso = undefined
      guardar()
      return exibir('resultado')
    }
    case 'tentei':
      return exibir('tentativa')
    case 'log': {
      const c = montar()[indice]
      const dia = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000)
      dados['h' + dados.ativo] = [[dia, c.u, i, c.a, c.modo, c.t].join(':'), ...historico()].slice(
        0,
        10,
      )
      guardar()
      return exibir('resultado')
    }
    case 'baixar':
      return baixar()
    case 'imprimir':
      document.querySelector('#papel').innerHTML = folheto()
      return window.print()
    default:
      exibir(cmd)
  }
})
function recuperar(valor) {
  if (alterou) return
  const salvo = limpar(valor)
  if (salvo && salvo.seq >= dados.seq) dados = salvo
}
addEventListener('learning:restore', (e) => {
  recuperar(e.detail)
  if (!alterou && !troca) iniciar()
})
addEventListener('learning:family-interests', (e) => {
  mapa = e.detail
  recuperar(mapa?.plan)
  if (!alterou && !troca) iniciar()
  else if (!alterou && visao === 'pergunta' && etapa === 1 && pos === 0) exibir('pergunta', true)
})
addEventListener('message', (e) => {
  if (e.source !== parent) return
  if (e.data?.type === 'situacao-plano') {
    modoLocal = [
      'As escolhas ficam neste navegador.',
      'Atenção, as escolhas só ficam até você fechar esta página.',
    ][e.data.volatil ? 1 : 0]
    raiz.querySelector('footer').textContent =
      modoLocal + ' Quem usa este navegador pode ver as respostas.'
  }
  if (e.data === 'medir-pratica') medir()
})
new ResizeObserver(medir).observe(raiz)
iniciar()
