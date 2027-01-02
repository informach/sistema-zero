const resumoInicial = false
// O mapa fica pronto assim que há um interesse. O contexto e a idade ficam só nesta visita.
const temTentativa = () => s.passo === 1 && mostrar('tema')
const atual = () => selecionados()[s.ativo ?? 0]
const chaveUso = () => ['via', 'via2', 'via3'][s.ativo ?? 0]
const momentos = new Map()
let configurando = false
const momento = () => momentos.get(atual()) ?? 0
let faixa = 0,
  retorno = null,
  compacto = false
function abrirMapa(k) {
  return btn(k, 1, selecionados()[0] === 8 ? 'Ver como observar' : 'Ver meu mapa')
}
let sugestaoDaFamilia = ''
let receberMapa = false
function etapa() {
  return (
    '<h3 id="pergunta" tabindex="-1">O que desperta a curiosidade dele?</h3>' +
    ajuda(
      sugestaoDaFamilia ||
        'Escolha até três assuntos. Pense no que ele procura por conta própria, até longe da tela.',
    ) +
    '<div class="buscar"><label for="filtroBusca">Buscar nos ' +
    todos.length +
    ' interesses</label>' +
    '<div class="busca">' +
    selo('busca') +
    '<input id="filtroBusca" type="search" maxlength="64" autocomplete="off" placeholder="Ex. espaço, anime, futebol"></div>' +
    '<label for="grupo">Explorar por grupo</label><select id="grupo">' +
    ['Todos os assuntos', ...grupos]
      .map((v, i) => '<option value="' + (i - 1) + '">' + v + '</option>')
      .join('') +
    '</select></div><div id="catalogo">' +
    catalogo() +
    '</div>'
  )
}
// A faixa muda as sugestões na tela. Não pedimos nem salvamos dados da criança.
const adaptacoes = [
  [
    'Sente ao lado. Ele pode apontar uma coisa ou imitar o que viu. Siga o olhar dele.',
    'Demonstre uma vez e devolva a vez. Ele pode jogar apontando a escolha pra você.',
    'Deixe ele escolher uma cor, um som ou um final. Cuide dos botões se ele pedir.',
    'Vale responder com um gesto ou um brinquedo. Se usarem uma chamada, faça você o contato com alguém conhecido.',
    'Faça você a busca. Mostre uma imagem adequada à idade e deixe ele apontar uma pista.',
  ],
  [
    'Dê tempo pra ele escolher o trecho. Conte o que você percebeu e espere pra ouvir o lado dele.',
    'Peça que ele ensine uma regra por vez. Joguem uma rodada antes de sugerir uma mudança.',
    'Ajude só no passo difícil. Deixe ele escolher qual versão mostrar, se quiser mostrar.',
    'Conte o que você entendeu e dê tempo pra ele completar. Se forem mandar um recado, confiram juntos quem vai receber.',
    'Escolham juntos a pergunta. Você ajuda a abrir fontes adequadas e ele mostra onde encontrou uma pista.',
  ],
  [
    'Peça uma indicação e assista quando puder. Depois, retome um detalhe sem pedir um resumo.',
    'Pergunte se ele quer companhia. Se estiver com a turma, deixem a conversa pra depois da partida.',
    'Ofereça uma segunda opinião só se ele quiser. Um rascunho pode continuar privado.',
    'Deixe ele escolher com quem e como conversar. Combine como pedir ajuda e preserve a privacidade das mensagens.',
    'Troquem as fontes que encontraram. O que faria cada um mudar de ideia? Ele pode discordar de você.',
  ],
]

const noDiaADia = {
  Memória:
    'Quando alguém conta a continuação de uma história, lembrar de quem apareceu no começo ajuda a acompanhar o que mudou.',
  Atenção:
    'Na hora de arrumar a mochila, ele também precisa encontrar o livro pedido entre vários parecidos.',
  Comparação:
    'Na escola, ele pode usar o mesmo critério pra comparar a altura de duas plantas. Vale observar do mesmo ponto de partida.',
  Comunicação:
    'Na escola, dizer em que parte da conta se perdeu ajuda o professor a saber onde entrar.',
  'Tomada de decisão':
    'Ao escolher uma brincadeira pro recreio, ele considera o tempo que tem e o que a turma quer fazer.',
  Estratégia: 'Quando uma conta não fecha, dá pra testar outro caminho e conferir o resultado.',
  Flexibilidade:
    'Se começa a chover no dia do passeio, pensar em outra brincadeira é uma forma de mudar de plano.',
  Criatividade:
    'Inventar outro final pra uma história também começa com uma possibilidade que ele imaginou.',
  'Levantar hipóteses':
    'Antes de plantar um feijão, ele pode imaginar qual semente vai brotar primeiro e depois conferir.',
  Interpretação:
    'Em uma história, uma reação do personagem pode dar uma pista do que ~ele sentiu, mesmo sem dizer nada.',
  Planejamento: 'Pra sair na hora, ele precisa pensar no que pode deixar pronto na noite anterior.',
  Escuta:
    'Quando um amigo conta um problema, ouvir até o fim ajuda a entender se ~ele quer um conselho ou companhia.',
  'Raciocínio lógico':
    'Se o material não coube na mochila, ele pode descobrir o motivo olhando a largura da pasta e da abertura.',
  'Memória de trabalho':
    'Pra seguir “pegue a toalha e deixe na cadeira”, ele mantém a segunda parte na cabeça enquanto faz a primeira.',
  'Organização da fala':
    'Quando ele conta o que aconteceu no recreio, a ordem dos fatos ajuda você a entender a história.',
  'Orientação espacial':
    'Na hora de guardar os brinquedos, ele pode imaginar como virar a caixa pra caber na prateleira.',
  'Reconhecer padrões':
    'Na matemática, perceber o que se repete ajuda a continuar uma sequência de formas ou números.',
  'Avaliar informações':
    'Se alguém diz que amanhã não tem aula, ele pode procurar o aviso da escola e conferir a data.',
  'Causa e efeito':
    'Se uma torre cai sempre que ganha mais um andar, dá pra investigar o que acontece quando a base muda.',
  'Ordenar etapas':
    'Preparar um lanche envolve descobrir o que precisa vir primeiro e o que pode ficar pro fim.',
  'Perceber outro ponto de vista':
    'Ao explicar uma brincadeira pra quem acabou de chegar, ele precisa lembrar do que o outro ainda não sabe.',
  'Controle do impulso':
    'Esperar o colega terminar de falar, mesmo com a resposta na ponta da língua, também exige segurar o impulso.',
  Vocabulário:
    'Quando uma palavra nova aparece num texto, ele pode lembrar de outra situação em que já ouviu aquilo.',
  'Revisar uma ideia':
    'Ao reler um recado antes de entregar, ele pode notar que faltou dizer a hora do encontro e completar.',
  Classificação:
    'Separar o material da escola por matéria ou por dia da semana são dois jeitos de criar grupos.',
}
const momentosDaFamilia = [
  ['Só quero ver as ideias', 'mapa'],
  [
    'Ele me chama pra ver',
    'estrela',
    'Olhe primeiro pra onde ele apontou. Dê tempo pra ele contar o que quis mostrar.',
  ],
  [
    'Fala pouco, mas me mostra',
    'convite',
    'Acompanhe o gesto. Ele pode responder apontando, repetindo um trecho ou fazendo do jeito dele.',
    'Ah, agora eu vi!',
  ],
  [
    'Quando começa, não para de falar',
    'fala',
    'Escute até ele fazer uma pausa. Pegue uma coisa que ele disse e conte o que você entendeu.',
    'Peraí, deixa eu ver se eu entendi essa parte.',
  ],
  [
    'Adora me ensinar',
    'livro',
    'Deixe que ele conduza. Tente fazer do jeito que ele mostrou antes de pedir outra pista.',
    'Vai devagar que eu quero tentar também!',
  ],
  [
    'Quer que eu participe',
    'bola',
    'Entrem na brincadeira do jeito que ele propôs. Deixe que ele escolha o papel de cada um.',
    'Tô dentro! O que eu faço primeiro?',
  ],
  [
    'Vem com um monte de perguntas',
    'busca',
    'Escolham uma das dúvidas dele. Vale dizer que você também não sabe e pensar junto.',
    'Essa eu não sei. O que você acha?',
  ],
  [
    'Pede ajuda ou quer que eu faça',
    'blocos',
    'Descubra em que trecho ele travou. Ofereça só a ajuda que ele pedir e devolva a vez.',
    'Me mostra onde ficou difícil?',
  ],
  [
    'Quase nunca me chama',
    'coracao',
    'Comece compartilhando algo seu ligado ao assunto. Espere uma abertura, mesmo que seja em outro dia.',
    'Vi uma coisa hoje que me lembrou você. Depois te mostro, se quiser.',
  ],
  [
    'Está com a turma',
    'fone',
    'Deixe a partida ou a conversa seguir. Preserve as mensagens dele. Mais tarde, ele decide o que quer contar.',
    'Vou deixar vocês à vontade. Tô por aqui.',
  ],
  [
    'Quer ficar na dele',
    'porta',
    'Se ele pediu espaço, respeite. Deixe o assunto descansar. Se ele voltar por conta própria, acompanhe o que quiser mostrar.',
    'Tá bom, filho. Vou deixar você à vontade.',
  ],
  [
    'Se irritou ou desanimou',
    'volta',
    'A proposta pode esperar. Ofereça companhia ou uma pausa. Retome só se ele quiser.',
    'Quer que eu fique aqui ou prefere dar um tempo?',
  ],
  [
    'Depende do dia ou é de outro jeito',
    'relogio',
    'Veja se agora cabe companhia. Se ele seguir no que estava fazendo, espere outro momento.',
    'Posso sentar aqui com você?',
  ],
]
const depois = [
  [
    'Ele se animou',
    'fala',
    '“Como foi que você descobriu isso?”',
    'Deixe ele escolher o que contar. Escute antes de fazer outra pergunta.',
  ],
  [
    'Só apontou ou mostrou',
    'mapa',
    '“Ah, era aqui que você queria que eu olhasse!”',
    'Siga o gesto e espere. Se ele voltar ao que estava fazendo, a troca pode terminar aí.',
  ],
  [
    'Disse “não sei”',
    'busca',
    '“Eu também fiquei na dúvida. Quer que eu mostre o que eu vi?”',
    'Se ele topar, compartilhe uma observação sua. Deixe espaço pra ele discordar, apontar ou mudar de assunto.',
  ],
  [
    'Quis fazer sozinho',
    'fone',
    '“Beleza. Se precisar, tô aqui.”',
    'Devolva a vez e respeite o espaço dele. Ele não precisa apresentar um resultado depois.',
  ],
  [
    'Pediu que eu fizesse',
    'blocos',
    '“Me mostra onde você parou. Eu te ajudo nessa parte.”',
    'Resolva só o trecho combinado. Veja se ele quer continuar, mudar de ideia ou parar.',
  ],
  [
    'O que interessava era outra coisa',
    'estrela',
    '“Ah, então era disso que você tava gostando!”',
    'Siga o assunto que apareceu. Às vezes é a companhia do amigo, e o jogo era só o jeito de estarem juntos.',
  ],
  [
    'Não quis ou ficou chateado',
    'coracao',
    '“Tudo bem. Podemos deixar pra lá.”',
    'Dê espaço. Em outra ocasião vocês podem só curtir juntos o que ele escolheu, sem proposta nenhuma.',
  ],
  [
    'Ainda não deu pra perceber',
    'relogio',
    '“Gostei de ficar aqui com você.”',
    'Guarde um detalhe da cena pra você. Veja se ele volta a procurar aquilo em outro dia. Não precisa repetir o convite.',
  ],
]
const pistas = [
  [
    'O trecho que ele repete',
    'Quando ele voltar a um vídeo, observe o que acontece bem na hora em que sorri ou chama você.',
    'Ele volta ao gato escondido no tênis. Será o gato ou a surpresa de achar algo num lugar estranho?',
    'Na próxima brincadeira, veja se a graça também está em esconder e achar.',
  ],
  [
    'O que faz querer outra rodada',
    'Se ele chamar pra ver, repare no momento em que se anima. Pode ser uma mudança de estratégia ou a chegada de um amigo.',
    'Quando o amigo sai, a vontade de jogar também passa. Talvez a companhia fosse a parte mais importante.',
    'Observe se ele procura o mesmo amigo pra fazer outras coisas.',
  ],
  [
    'O que ele inventa',
    'Repare nas mudanças que ele faz por conta própria num desenho, numa montagem ou numa história.',
    'O dinossauro ganha uma asa, depois duas. Talvez a graça seja inventar bichos.',
    'Veja se ele também mistura personagens ou muda finais quando está longe da tela.',
  ],
  [
    'O que ele quer dividir',
    'Pense no que ele escolheu contar pra você ou pra alguém da família. Preserve as conversas privadas.',
    'Ele conta um gol pro avô, mas se empolga mesmo ao imitar o narrador.',
    'Veja se ele também gosta de narrar uma brincadeira em casa.',
  ],
  [
    'A dúvida que volta',
    'Guarde uma pergunta que ele fez por conta própria. Não precisa abrir uma busca pra descobrir tudo agora.',
    'Na rua, ele pergunta por que o avião faz tanto barulho. Em casa, quer ouvir o motor de novo.',
    'Repare se ele também compara o som de outros veículos.',
  ],
]
const rosto =
  '<div class="retrato" aria-hidden="true"><img src="' + desenhos.retratoDede + '" alt=""></div>'
const usoAtual = () => s[chaveUso()] ?? temas[atual()][5]
function tituloMapa() {
  const [nome, ico] = temas[atual()]
  const livre = atual() === 7 && assuntoLivre.trim()
  return (
    '<div class="cabeca">' +
    selo(ico) +
    '<div><small>' +
    (atual() === 8 ? 'POR ONDE COMEÇAR' : 'UMA IDEIA PRA HOJE') +
    '</small><h3 id="tituloMapa">' +
    (livre ? '<span id="livre">' + nomeDoTema(7) + '</span>' : nome) +
    '</h3></div>' +
    rosto +
    '</div>'
  )
}
function escolherMomento() {
  return (
    '<h3 id="pergunta" tabindex="-1">Como está sendo aí em casa?</h3>' +
    ajuda(
      'Pense em um momento com seu filho. Toque na cena mais parecida pra ajustar a ideia. Pode mudar quando quiser.',
    ) +
    '<div class="temas cenas-mapa" role="group" aria-labelledby="pergunta">' +
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0]
      .map((i) =>
        cartao('momento', i, momentosDaFamilia[i][0], momentosDaFamilia[i][1], momento() === i),
      )
      .join('') +
    '</div><div class="acoes-mapa">' +
    btn('configurar', 0, 'Voltar sem mudar') +
    '</div>'
  )
}
function ajustes() {
  const [nome, ico] = momentosDaFamilia[momento()]
  return (
    '<div class="ajustes"><div><span>O momento dele</span>' +
    btn(
      'configurar',
      1,
      selo(ico) +
        '<span>' +
        (momento() ? nome : 'Ver situações') +
        '</span><b aria-hidden="true">›</b>',
    ) +
    '</div><div><label for="faixa">Idade (opcional)</label><select id="faixa">' +
    ['Qualquer idade', '5 a 7 anos', '8 a 11 anos', '12 a 17 anos']
      .map(
        (v, i) =>
          '<option value="' + i + '"' + (faixa === i ? ' selected' : '') + '>' + v + '</option>',
      )
      .join('') +
    '</select></div></div>'
  )
}
function vias(descobrir) {
  return (
    '<div class="seletor-vias"><b id="ideia">' +
    (descobrir ? 'Onde procurar pistas' : 'Quer tentar de outro jeito?') +
    '</b>' +
    '<div class="vias" role="group" aria-labelledby="ideia">' +
    ordemUsos
      .map((i) =>
        btn('via', i, selo(figuras[i]) + '<span>' + usos[i] + '</span>', i === usoAtual()),
      )
      .join('') +
    '</div></div>'
  )
}
function trecho(ico, titulo, conteudo, tipo = '') {
  return (
    '<div class="trecho ' +
    tipo +
    '">' +
    selo(ico) +
    '<div><h3>' +
    titulo +
    '</h3>' +
    conteudo +
    '</div></div>'
  )
}
const frase = (texto) => '<strong class="frase">“' + texto + '”</strong>'
const paragrafo = (texto) => (texto ? '<p>' + texto + '</p>' : '')
function observar() {
  const i = usoAtual()
  const [titulo, orientacao, exemplo, proximo] = pistas[i]
  return (
    vias(true) +
    trecho(figuras[i], titulo, paragrafo(orientacao), 'primeiro') +
    trecho('quadrinhos', 'Uma cena possível', paragrafo(exemplo)) +
    trecho('busca', 'E longe da tela?', paragrafo(proximo), 'treino') +
    trecho(
      'coracao',
      'Guarde uma pista',
      paragrafo(
        'Complete pra você mesmo “Ele voltou pra ver…”. Se outro assunto aparecer, volte aos interesses. Se ele quiser ficar sozinho, respeite.',
      ),
    )
  )
}
// Se a criança não pediu uma proposta, o apoio à conversa vem antes da atividade.
const pausaPorIdade = {
  2: [
    'Imite o gesto ou o som que chamou a atenção dele. Espere pra ver se ele quer repetir.',
    'Comente um detalhe que ele apontou. Dê tempo pra ele mostrar outra coisa, se quiser.',
    'Se ele te mostrar um vídeo, assista ao trecho. Um sorriso ou um comentário sincero já vale.',
  ],
  8: [
    'Ao brincar perto dele, deixe espaço pra ele se juntar a você por iniciativa própria.',
    'Retome um detalhe de outra brincadeira durante uma tarefa que vocês já fazem juntos.',
    'Se ele já te indicou uma música ou um vídeo, ouça ou assista e depois diga o que achou.',
  ],
  9: [
    'Fique por perto e ajude com os combinados da brincadeira sem decidir a vez de cada um.',
    'Depois que a turma sair, deixe que ele escolha se quer contar algo sobre a brincadeira.',
    'Evite pedir que ele abra o grupo ou mostre mensagens pra explicar o que aconteceu.',
  ],
  10: [
    'Fique por perto, cuidando do que ele acessa, sem puxar conversa agora.',
    'Combine um momento de reencontro da rotina, como a hora do lanche, sem cobrar um relato.',
    'Na próxima vez que se encontrarem, puxe um assunto seu. Ele decide se quer voltar ao dele.',
  ],
  11: [
    'Fique por perto. Se ele aceitar, ajude a dar nome ao que o incomodou.',
    'Quando ele estiver mais tranquilo, ofereça a escolha entre uma pista e tentar sozinho.',
    'Se ele voltar ao assunto, pergunte se quer uma sugestão ou só desabafar.',
  ],
  12: [
    'Se ele abrir espaço, sente por perto e acompanhe a brincadeira sem mudar as regras.',
    'Combine um sinal simples pra ele avisar se quer ajuda ou companhia.',
    'Se ele disser “depois”, siga com o seu dia e deixe o próximo convite com ele.',
  ],
}
const conselhoPausa = () => (faixa ? paragrafo(pausaPorIdade[momento()][faixa - 1]) : '')
function plano() {
  const [, , , , pista, , ideias] = temas[atual()]
  const via = usoAtual()
  const [fala, acao, habilidade, sinal] = ideias[via]
  const m = momento()
  const [, simbolo, orientacao, resposta] = momentosDaFamilia[m]
  const esperar = !!pausaPorIdade[m]
  const primeiro = esperar
    ? trecho(
        simbolo,
        'Por agora',
        frase(resposta) +
          paragrafo(orientacao) +
          '<div id="pausaIdade">' +
          conselhoPausa() +
          '</div>',
        'primeiro',
      )
    : ''
  const sugestao =
    '<div id="sugestao">' +
    trecho(
      figuras[via],
      'Se ele topar · ' + usos[via],
      paragrafo(acao) +
        '<div id="tom">' +
        (faixa ? paragrafo(adaptacoes[faixa - 1][via]) : '') +
        '</div>',
    ) +
    trecho(
      'estrela',
      'O que ele pode exercitar',
      '<b class="habilidade">' +
        habilidade +
        '</b>' +
        paragrafo(sinal) +
        '<details class="mais cotidiano"><summary>Onde mais isso aparece?</summary>' +
        paragrafo(noDiaADia[habilidade]) +
        '</details>',
      'treino',
    ) +
    '</div>'
  const hoje =
    trecho(
      'fala',
      resposta && !esperar ? 'Se ele quiser continuar' : 'Pra puxar assunto',
      frase(fala),
      'primeiro',
    ) + sugestao
  const contexto =
    orientacao && !esperar
      ? trecho(
          simbolo,
          'Comece por aqui',
          (resposta ? frase(resposta) : '') + paragrafo(orientacao),
          'contexto',
        )
      : ''
  const fora = trecho(
    'busca',
    'Vale reparar',
    paragrafo(pista) +
      '<p>Se for outro detalhe, siga a curiosidade dele. Você pode trocar a proposta ou só ficar por perto.</p>',
  )
  const opcao = '<div id="tentativa" tabindex="-1">' + hoje + '</div>' + vias(false)
  return esperar
    ? primeiro +
        '<details class="mais tarde"><summary>Se ele se animar em outro momento</summary>' +
        opcao +
        '</details>'
    : contexto +
        opcao +
        '<details class="mais tarde"><summary>E se a ideia não combinar com ele?</summary>' +
        fora +
        '</details>'
}
function cartaoFinal() {
  const i = usoAtual()
  const m = momento()
  const [, ico, orientacao, resposta] = momentosDaFamilia[m]
  const adendo = retorno === null ? '' : continuidade()
  let corpo
  if (atual() === 8) {
    const [titulo, olhar, exemplo, proximo] = pistas[i]
    corpo =
      trecho(figuras[i], titulo, paragrafo(olhar), 'primeiro') +
      trecho('quadrinhos', 'Uma cena possível', paragrafo(exemplo)) +
      trecho('busca', 'Pra observar depois', paragrafo(proximo), 'treino')
  } else if (pausaPorIdade[m]) {
    corpo =
      trecho(
        ico,
        'Por agora',
        frase(resposta) + paragrafo(orientacao) + conselhoPausa(),
        'primeiro',
      ) + trecho('busca', 'Pra outro momento', paragrafo(temas[atual()][4]))
  } else {
    const [fala, acao, habilidade, sinal] = temas[atual()][6][i]
    corpo =
      (orientacao ? trecho(ico, 'Pra começar', paragrafo(orientacao)) : '') +
      trecho('fala', 'Uma fala possível', frase(fala), 'primeiro') +
      trecho(
        figuras[i],
        usos[i],
        paragrafo(acao) + (faixa ? paragrafo(adaptacoes[faixa - 1][i]) : ''),
      ) +
      trecho('estrela', habilidade, paragrafo(sinal), 'treino')
  }
  return (
    '<section id="lembranca" tabindex="-1"><article id="resultado">' +
    tituloMapa() +
    corpo +
    adendo +
    '</article>' +
    ajuda('Faça uma captura ou selecione o texto pra copiar. Evite incluir informações pessoais.') +
    '<div class="acoes-mapa">' +
    btn('compacto', 0, 'Voltar ao mapa') +
    btn('selecionar', 0, 'Selecionar texto') +
    '</div></section>'
  )
}
function continuidade() {
  const exemplo =
    retorno === 0 || retorno === 1
      ? trecho(
          'coracao',
          'Em outro dia',
          paragrafo(
            'Quando alguma coisa do seu dia fizer você lembrar dele, conte do seu jeito. Pode ser algo assim.',
          ) + frase(temas[atual()][7]),
        )
      : ''
  return (
    trecho(
      depois[retorno][1],
      'E agora?',
      frase(depois[retorno][2]) + paragrafo(depois[retorno][3]),
      'primeiro',
    ) + exemplo
  )
}
function reacao() {
  const dica =
    retorno === null ? '' : '<div id="proxima" tabindex="-1">' + continuidade() + '</div>'
  return (
    '<details class="volta"' +
    (retorno !== null ? ' open' : '') +
    '><summary>Já tentou? Veja como continuar</summary><p>O que aconteceu dessa vez?</p><div class="temas">' +
    depois.map(([nome, k], i) => cartao('retorno', i, nome, k, retorno === i)).join('') +
    '</div>' +
    dica +
    '</details>'
  )
}
function mapa() {
  if (compacto) return cartaoFinal()
  const opcoes = selecionados()
  const abas =
    opcoes.length > 1
      ? '<div class="abas-mapa" role="group" aria-label="Ver um interesse">' +
        opcoes
          .map((k, i) =>
            btn(
              'ativo',
              i,
              selo(temas[k][1]) + '<span>' + nomeDoTema(k) + '</span>',
              k === atual(),
            ),
          )
          .join('') +
        '</div>'
      : ''
  const descobrir = atual() === 8
  return (
    '<div class="meus-temas">' +
    abas +
    '</div><article id="resultado" tabindex="-1" aria-labelledby="tituloMapa">' +
    tituloMapa() +
    (descobrir ? observar() : ajustes() + plano()) +
    '</article>' +
    (descobrir ? '' : reacao()) +
    '<div class="guardar">' +
    btn('compacto', 1, selo('folha') + 'Ver cartão pra guardar') +
    '</div>' +
    '<div class="acoes-mapa">' +
    btn('trocar', 0, descobrir ? 'Já tenho uma pista. Escolher interesses' : 'Trocar interesses') +
    '</div>' +
    '<div class="variar">' +
    btn('variar', 1, 'E se a situação mudar?') +
    '</div>' +
    '<div class="consulta-extra">' +
    btn('consulta', 0, 'Antes de ligar · Cinco perguntas') +
    '</div>'
  )
}
function imprevisto() {
  const respostas = [
    'Se der pra antecipar o passeio, o neto e o avô ainda podem torcer juntos. O encontro entre eles faz parte do interesse pela partida.',
    'O jogo fica gravado. O que ele queria era torcer junto com o avô? Pergunte antes de trocar o combinado.',
  ]
  return (
    '<section class="transferir"><h3 id="novocaso" tabindex="-1">E se a situação mudar?</h3>' +
    quadro(
      'bola',
      'A partida com o avô',
      'Hoje a partida ao vivo que ele combinou de ver com o avô vai passar bem na hora do passeio de bicicleta.',
    ) +
    escolha('adaptar', 'O que você diria?', [
      '“Dá pra sair de bicicleta mais cedo?”',
      '“Vamos gravar pra ver depois?”',
    ]) +
    (mostrar('adaptar')
      ? nota('O que pode estar em jogo', respostas[s.adaptar]) +
        nota(
          'No mapa da sua casa',
          'Pode ser o jogo, a companhia ou os dois. O que seu filho gostaria de preservar?',
          'fala',
        )
      : '') +
    acao('variar', 'Voltar ao meu mapa', 0) +
    '</section>'
  )
}
function render(foco) {
  area.innerHTML = consulta
    ? consultar()
    : s.variar
      ? imprevisto()
      : configurando
        ? escolherMomento()
        : temTentativa()
          ? mapa()
          : etapa()
  if (consulta) area.querySelector(id('sair', 0)).textContent = 'Voltar ao meu mapa'
  ligarBusca()
  const idade = area.querySelector('#faixa')
  if (idade) {
    idade.onchange = () => {
      faixa = Number(idade.value)
      const tom = area.querySelector('#tom')
      tom.innerHTML = faixa ? paragrafo(adaptacoes[faixa - 1][usoAtual()]) : ''
      const pausa = area.querySelector('#pausaIdade')
      if (pausa) pausa.innerHTML = conselhoPausa()
      status(faixa ? 'Ideia adaptada. ' + (pausa || tom).textContent : 'Ajuste de idade removido.')
    }
  }
  if (!foco) return
  const alvo = area.querySelector(foco) || area.querySelector('#contagem')
  alvo?.focus({ preventScroll: true })
  alvo?.scrollIntoView({ block: 'nearest' })
}
function salvar(foco, participou = false) {
  receberMapa = false
  sugestaoDaFamilia = ''
  render(foco)
  window.learning?.save({ ed: 5, ...s })
  if (participou) window.learning?.participated?.()
}
function exibirTema(i) {
  let ids = selecionados()
  if (ids.includes(i)) ids = ids.filter((t) => t !== i)
  else if (i === 8) ids = [8]
  else if (ids.length === 3) {
    status('Limite de três interesses. Remova um antes de incluir outro.')
    area.querySelector('#limite')?.focus()
    return
  } else ids = [...ids.filter((t) => t !== 8), i]

  if (!ids.includes(7)) assuntoLivre = ''
  const anteriores = selecionados()
  const viasGuardadas = anteriores.map((_, j) => s[['via', 'via2', 'via3'][j]])
  for (const key of ['tema', 'segundo', 'terceiro', 'ativo', 'via', 'via2', 'via3', 'adaptar'])
    delete s[key]
  ids.forEach((v, j) => {
    s[['tema', 'segundo', 'terceiro'][j]] = v
    const via = viasGuardadas[anteriores.indexOf(v)]
    if (via !== undefined) s[['via', 'via2', 'via3'][j]] = via
  })
  for (const key of momentos.keys()) if (!ids.includes(key)) momentos.delete(key)
  retorno = null
  salvar(i === 7 && ids.includes(7) ? '#assunto' : id('tema', i))
  status(
    i === 8 && ids.includes(i)
      ? 'Você pode começar observando.'
      : ids.length + ' de 3 interesses selecionados.',
  )
}
area.addEventListener('click', (e) => {
  const el = e.target.closest('button')
  if (!el) return
  const k = el.dataset.k,
    i = Number(el.dataset.i)
  if (mudarConsulta(k, i)) return
  if (k === 'compacto') {
    compacto = Boolean(i)
    render(compacto ? '#lembranca' : id('compacto', 1))
    if (compacto) area.querySelector('#lembranca').scrollIntoView({ block: 'start' })
    return
  }
  if (k === 'selecionar') {
    const selecao = getSelection()
    const range = document.createRange()
    range.selectNodeContents(area.querySelector('#resultado'))
    selecao.removeAllRanges()
    selecao.addRange(range)
    status('Texto selecionado. Use Copiar pra guardar.')
    return
  }
  if (k === 'tema' || k === 'tirar') return exibirTema(i)
  if (k === 'pagina' || k === 'limpar') {
    if (k === 'limpar') {
      filtro = -1
      busca = ''
    }
    pagina = i
    render(k === 'limpar' ? '#filtroBusca' : '#contagem')
  } else if (k === 'configurar') {
    configurando = !!i
    render(i ? '#pergunta' : id('configurar', 1))
    if (i) area.querySelector('#pergunta').scrollIntoView({ block: 'start' })
  } else if (k === 'momento') {
    momentos.set(atual(), i)
    retorno = null
    configurando = false
    render(id('configurar', 1))
    area.querySelector('.ajustes').scrollIntoView({ block: 'start' })
    status('Orientação ajustada. ' + momentosDaFamilia[i][0])
  } else if (k === 'passo' || k === 'seguir' || k === 'trocar') {
    if (i && !selecionados().length) return
    s.passo = i
    if (!i) {
      busca = ''
      filtro = -1
      pagina = 0
      retorno = null
    }
    salvar(i ? '#resultado' : '#pergunta', !!i)
    area.querySelector(i ? '.meus-temas' : '#pergunta').scrollIntoView({ block: 'start' })
  } else if (k === 'via' || k === 'ativo') {
    const key = k === 'via' ? chaveUso() : k
    if (s[key] !== i) retorno = null
    s[key] = i
    const reabrir = area.querySelector('.tarde[open] #tentativa') && k === 'via'
    salvar(id(k, i))
    if (reabrir) {
      area.querySelector('.tarde').open = true
      area.querySelector(id(k, i)).focus({ preventScroll: true })
    }
    if (k === 'via')
      (area.querySelector('#tentativa') || area.querySelector('.primeiro')).scrollIntoView({
        block: 'start',
      })
    status(
      k === 'via'
        ? usos[i] +
            '. ' +
            (area.querySelector('#tentativa') || area.querySelector('.primeiro')).innerText
        : area.querySelector('#tituloMapa').innerText,
    )
  } else if (k === 'retorno') {
    retorno = i
    render('#proxima')
    status(depois[i][3])
  } else if (k === 'variar') {
    s.variar = i
    salvar(i ? '#novocaso' : id(k, 1))
  } else if (k === 'adaptar') {
    s.adaptar = i
    salvar(id(k, i), true)
    status(area.querySelector('.nota').innerText)
  }
})
function inicio() {
  receberMapa = false
  sugestaoDaFamilia = ''
  consulta = null
  momentos.clear()
  configurando = false
  compacto = false
  s = { passo: 0 }
  assuntoLivre = busca = ''
  filtro = -1
  pagina = faixa = 0
  retorno = null
}
document.getElementById('reset').onclick = () => {
  inicio()
  salvar('#pergunta')
  status('Prática reiniciada.')
}
addEventListener('learning:restore', (e) => {
  inicio()
  const r = e.detail ?? {}
  receberMapa = r.ed === undefined

  if (r.ed === 4 || r.ed === 5) {
    const ler = (k, t) => {
      if (Number.isInteger(r[k]) && r[k] >= 0 && r[k] < t) s[k] = r[k]
    }
    ler('tema', temas.length)
    if (mostrar('tema')) {
      if (s.tema !== 8) {
        for (const k of ['segundo', 'terceiro']) {
          if (r[k] === 8 || selecionados().includes(r[k])) break
          ler(k, temas.length)
          if (!mostrar(k)) break
        }
        ler('ativo', selecionados().length)
      }
      // O uso antigo só é importado se houve uma escolha explícita no resultado.
      if (r.ed === 4) {
        if (Number.isInteger(r.via) && r.via >= 0 && r.via < 5) s[chaveUso()] = r.via
        if (r.passo === 5) s.passo = 1
        if (r.mostra === 4 && atual() !== 8) momentos.set(atual(), 10)
      } else {
        for (const k of ['via', 'via2', 'via3'].slice(0, selecionados().length)) ler(k, 5)
        ler('passo', 2)
      }
      if (temTentativa()) {
        ler('variar', 2)
        ler('adaptar', 2)
      }
    }
  }
  render()
})
// Só sugerir na primeira visita. A família confirma os assuntos e escolhe o uso no banco.
addEventListener('learning:family-interests', ({ detail }) => {
  if (!receberMapa || mostrar('tema') || !Array.isArray(detail?.topics)) return
  const ids = detail.topics.filter(
    (i) => Number.isInteger(i) && i >= 0 && i < temas.length && i !== 7 && i !== 8,
  )
  if (!ids.length || ids.length > 3 || new Set(ids).size !== ids.length) return
  receberMapa = false
  ids.forEach((id, i) => {
    s[['tema', 'segundo', 'terceiro'][i]] = id
  })
  const usos = rotina.filter((_, i) => detail.uses & (1 << i))
  sugestaoDaFamilia =
    (ids.length === 1 ? 'Já marquei um interesse' : 'Já marquei os interesses') +
    ' que você escolheu na aula 1. ' +
    (usos.length ? 'Na época, você contou que ele costumava ' + juntar(usos) + '. ' : '') +
    'Pode mudar os assuntos aqui sem alterar o mapa da aula 1.'
  render()
})
inicio()
render()
