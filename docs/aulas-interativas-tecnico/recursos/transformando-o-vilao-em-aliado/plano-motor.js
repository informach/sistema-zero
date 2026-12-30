// As escolhas de rotina e a segurança têm precedência sobre a afinidade pedagógica.
const limites = {
  idade: 4,
  a: 85,
  b: 85,
  c: 85,
  usos: 256,
  foco: 255,
  apoio: 3,
  tempo: 4,
  ver: 7,
  jogar: 7,
  falar: 7,
  buscar: 7,
  criar: 7,
  jogo: 3,
  exp: 3,
  hora: 4,
  cuidar: 3,
  inicio: 5,
  rodada: 999,
  favorito: 9999,
}
const faixa = (v, n) => Number.isInteger(v) && v >= 0 && v <= n
const marcados = (mask, n) => Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i))
const assuntos = (f) => [...new Set([f.a, f.b, f.c].filter((i) => faixa(i, 85)))]
const vazio = () => ({ telas: 1, seq: 0, ativo: 0, f0: {} })
function limpar(raw) {
  if (raw?.telas !== 1 || !faixa(raw.ativo, 7) || !Number.isSafeInteger(raw.seq) || raw.seq < 1)
    return
  const d = { telas: 1, ativo: raw.ativo, seq: raw.seq }
  for (let i = 0; i < 8; i++) {
    const p = raw['f' + i]
    if (!p || typeof p !== 'object' || Array.isArray(p)) continue
    const f = {}
    d['f' + i] = f
    for (const [k, n] of Object.entries(limites)) if (faixa(p[k], n)) f[k] = p[k]
    if (!f.foco || marcados(f.foco, 8).length > 2) delete f.foco
    if (!f.usos) delete f.usos
    const h = raw['h' + i]
    if (Array.isArray(h))
      d['h' + i] = h
        .filter(
          (s) =>
            typeof s === 'string' &&
            /^\d{1,5}:[0-4]:[0-5]:[0-7]:[0-3]:(?:[0-9]|[1-7][0-9]|8[0-5])$/.test(s),
        )
        .slice(0, 10)
  }
  d['f' + d.ativo] ??= {}
  return d
}
function importar(f, map) {
  const top = map?.topics
  if (
    !Array.isArray(top) ||
    !top.length ||
    top.length > 3 ||
    top.some((i) => !faixa(i, 85)) ||
    !faixa(map.uses, 256) ||
    !map.uses
  )
    return
  for (const [i, k] of ['a', 'b', 'c'].entries()) {
    delete f[k]
    if (i < top.length) f[k] = top[i]
  }
  f.usos = map.uses
}
const ampliado = (f) => (f.usos & 31) | (f.usos & 32 ? 1 : 0)
const disponivel = (f, u) => f[campos[u]] !== 6
const disponiveis = (f) => usos.map((_, i) => i).filter((u) => disponivel(f, u))
const porUso = [
  [1, 7, 0, 6],
  [3, 2, 5, 7],
  [4, 5, 3, 6],
  [6, 0, 2, 1],
  [7, 1, 4, 5],
]
const proximas = [
  ['Memória de trabalho', 'Memória', 'Ordenar etapas'],
  ['Atenção', 'Comparação', 'Orientação espacial', 'Escuta'],
  ['Controle do impulso', 'Tomada de decisão', 'Escuta'],
  ['Estratégia', 'Revisar uma ideia', 'Flexibilidade'],
  ['Planejamento', 'Ordenar etapas', 'Estratégia'],
  ['Flexibilidade', 'Revisar uma ideia', 'Criatividade', 'Perceber outro ponto de vista'],
  ['Organização da fala', 'Comunicação', 'Interpretação', 'Vocabulário'],
  [
    'Raciocínio lógico',
    'Comparação',
    'Causa e efeito',
    'Levantar hipóteses',
    'Reconhecer padrões',
    'Avaliar informações',
    'Classificação',
  ],
]
// Preferir ligações concretas entre assunto e formato. A família não afirmou que
// todos os interesses aparecem em cada uso. Um formato amplo aceita outros temas.
const esportes =
  'trofeu bola quadra skate luta futsal volei natacao patins bicicleta escalada corrida'
const instrumentos = 'musica danca instrumento canto som palco'
const preferencias = {
  ver: [
    'quadrinhos filme serie anime manga hq',
    'tecnica artesanato modelar dobradura cozinha arte programar pintura',
    'gato dino oceano planta inseto clima ambiente janelas espaco ciencia geografia historia',
    esportes + ' jogar',
    'humor edicao criador',
    instrumentos,
  ],
  jogar: [
    'puzzle logica cartas tabuleiro',
    'blocos pecas modelar robo',
    esportes + ' carro moto carrinho caminhao',
    'trilha fantasia tesouro jogar',
    'jogar amizade cartas tabuleiro',
    'logica ciencia idiomas programar',
  ],
  criar: [
    'arte pintura manga hq quadrinhos',
    'conto livro escrita fantasia hq',
    'foto filme edicao criador',
    instrumentos,
    'blocos modelar argila pecas robo',
    'jogar logica programar tabuleiro cartas',
  ],
}
function temasDoFormato(ts, u, f) {
  const campo = campos[u],
    chaves = preferencias[campo]?.[f[campo]]?.split(' ')
  if (!chaves) return ts
  const compativeis = ts.filter((t) => chaves.includes(temas[t][1]))
  return compativeis.length ? compativeis : ts
}
// Preferência explícita > hábito > formato observado > habilidade compatível.
// Diversifica o que faz sentido na família antes de sugerir uma variação.
function combinar(f, apenas) {
  const ts = assuntos(f).filter((t) => t !== 8),
    fs = marcados(f.foco, 8)
  if (!ts.length) ts.push(7)
  const candidatos = []
  for (const u of disponiveis(f)) {
    if (apenas !== undefined && u !== apenas) continue
    const habitual = !!(ampliado(f) & (1 << u)),
      detalhe = f[campos[u]] < 6
    if (
      !habitual &&
      !detalhe &&
      !(f.favorito && Math.floor((f.favorito - 1) / 100) === u) &&
      f.inicio !== u &&
      apenas === undefined &&
      !(u === 2 && f.jogo < 3)
    )
      continue
    for (const t of temasDoFormato(ts, u, f))
      for (const a of fs.length ? fs : porUso[u].slice(0, 2)) {
        const row = temas[t][6][u]
        const score =
          (habitual ? 12 : 0) +
          (detalhe ? 5 : 0) +
          (u === 2 && f.jogo < 3 ? 6 : 0) +
          (proximas[a].includes(row[2]) ? 5 : 0) +
          (porUso[u].includes(a) ? 2 : 0) +
          (temas[t][5] === u ? 1 : 0)
        candidatos.push({ u, t, a, score })
      }
  }
  const final = []
  while (candidatos.length && final.length < 3) {
    const valor = (c) =>
      c.score +
      (c.u === f.inicio && !final.length ? 100 : 0) +
      (c.u * 100 + c.t + 1 === f.favorito && !final.length && !(f.inicio < 5) ? 90 : 0) -
      (final.some((e) => e.u === c.u) ? 8 : 0) -
      (final.some((e) => e.a === c.a) ? 6 : 0) -
      (final.some((e) => e.t === c.t) ? 5 : 0) +
      ((c.t * 3 + c.u * 5 + c.a * 7 + (f.rodada || 0) * 11) % 17) / 17
    candidatos.sort((a, b) => valor(b) - valor(a))
    final.push(candidatos.shift())
  }
  // Mesmo com um único tema e um único uso, pode-se variar a participação sem inventar interesses.
  const base = final.slice()
  while (base.length && final.length < 3)
    final.push({ ...base[final.length % base.length], variacao: final.length })
  return final
}
const convites = [
  [
    'Se a gente voltar um pouquinho, qual detalhe vai aparecer de novo?',
    'Dá uma olhada nessa cena. Depois me mostra uma coisa que eu deixei passar?',
    'Antes de continuar, o que você acha que vai acontecer?',
    'Qual pedaço você quer rever pra entender melhor?',
    'Se você fosse me mostrar só duas cenas pra eu entender, qual vinha primeiro?',
    'Será que dava pra terminar de outro jeito?',
    'Perdi um pedacinho. Como é que começou isso aí?',
    'Qual foi a pista que te fez pensar isso?',
  ],
  [
    'Qual era a regra mesmo? Mostra onde você usou ela?',
    'Como você viu que era pra ir por aí?',
    'Antes de tocar, qual você acha que vai ser o resultado?',
    'Deu ruim nessa parte? O que você vai tentar mudar?',
    'Qual é a primeira jogada? O que você quer conseguir com ela?',
    'Se esse caminho fechar, por onde você vai?',
    'Me ensina uma jogada do começo ao fim?',
    'O que deu certo dessa vez que antes não tinha dado?',
  ],
  [
    'O que você queria fazer mesmo? Vamos olhar o que já tem?',
    'Qual é o detalhe que você quer que eu perceba primeiro?',
    'Antes de apagar, quer guardar uma versão pra comparar?',
    'Qual pedacinho você quer tentar fazer de novo?',
    'Por onde você quer começar? O que vai precisar depois?',
    'Se mudasse uma coisa só, qual seria?',
    'Como você me mostraria o que fez primeiro e o que veio depois?',
    'Como dá pra testar se ficou do jeito que você imaginou?',
  ],
  [
    'O que a pessoa precisa saber pra entender isso?',
    'Qual detalhe vai ajudar quem tá ouvindo?',
    'Antes de mandar, vamos ouvir ou ler de novo?',
    'Não saiu como você queria? Quer tentar só a primeira parte?',
    'O que é melhor contar primeiro?',
    'Se eu não entendesse, como dava pra mostrar de outro jeito?',
    'Se eu não tivesse visto, como você me contava?',
    'O que a outra pessoa já sabe? O que falta contar?',
  ],
  [
    'Qual era a dúvida mesmo? Onde apareceu uma resposta?',
    'Que pedacinho aqui ajuda a responder?',
    'Antes de acreditar, quem é que tá dizendo isso?',
    'Não achou? Qual palavrinha dá pra trocar?',
    'O que a gente precisa descobrir primeiro?',
    'E se essa explicação estiver errada? Onde mais dá pra olhar?',
    'Como você me explicaria isso do seu jeito?',
    'O que aqui confirma a sua ideia?',
  ],
]
// Uma ação visível da criança para cada combinação de uso e objetivo.
// As perguntas ilustram a ação. O adulto escolhe só uma, sem aplicar um teste.
const desafios = [
  [
    'Escolham uma pista do começo. No fim, veja se ele consegue mostrar onde ela voltou a aparecer.',
    'Peça que escolha uma imagem e guarde um detalhe pra mostrar quando você voltar.',
    'Na pausa entre duas cenas, dê tempo pra ele imaginar o que vem depois antes de continuar.',
    'Convide seu filho a escolher um trecho difícil de entender. Ele pode voltar uma vez ou ouvir de outro jeito.',
    'Ele escolhe duas cenas e decide em que ordem mostraria a você pra explicar o que aconteceu.',
    'Deixe ele escolher um final diferente pro trecho e contar o que precisaria mudar.',
    'Peça que ele separe o começo e o fim de uma cena pra contar a história do jeito dele.',
    'Ele escolhe uma cena que explique o palpite dele. Pode mostrar a imagem que serviu de pista.',
  ],
  [
    'Peça que escolha uma regra da partida e mostre onde precisou se lembrar dela.',
    'Deixe ele encontrar uma pista do jogo que você ainda não percebeu.',
    'Convide seu filho a prever o resultado de uma jogada antes de confirmar.',
    'Ele escolhe uma jogada que não saiu bem e muda uma coisa na tentativa seguinte.',
    'Combine que ele vai escolher uma meta da rodada e pensar no primeiro movimento antes de começar.',
    'Peça que encontre outra jogada possível no mesmo ponto da partida.',
    'Deixe ele escolher uma jogada e explicar pra você como se joga aquela parte.',
    'Peça que compare duas tentativas e mostre o que mudou no resultado.',
  ],
  [
    'Ele escolhe duas coisas que quer incluir. Ao ver a primeira versão, pode conferir se as duas estão lá.',
    'Ele escolhe um detalhe que quer destacar e confere se dá pra perceber na prévia.',
    'Antes de apagar uma parte, proponha guardar uma cópia pra poder escolher depois.',
    'Se uma parte não saiu como queria, ele escolhe uma mudança pequena pra testar.',
    'Deixe que ele decida o que fazer primeiro e o que pode esperar até a segunda versão.',
    'Ele pode mudar um único elemento, comparar as duas versões e ficar com a que preferir.',
    'Peça que mostre a primeira e a última versão e conte como passou de uma pra outra.',
    'Convide seu filho a imaginar uma mudança e testar se ela produz o efeito que ele queria.',
  ],
  [
    'Convide seu filho a guardar uma pergunta que recebeu e conferir se conseguiu respondê-la.',
    'Ele escolhe o detalhe da história que não pode faltar pra outra pessoa entender.',
    'Ele pode ouvir ou ler a primeira versão antes de decidir se quer compartilhar.',
    'Se não sair como queria, pode refazer só o começo ou retomar depois.',
    'Peça que pense primeiro em quem vai ouvir e depois em como começar.',
    'Convide seu filho a explicar de outro jeito, usando uma imagem ou um gesto.',
    'Combine que ele vai contar o que aconteceu primeiro e o que mudou depois.',
    'Deixe que ele imagine uma dúvida de quem vai ouvir e decida se quer acrescentar algo.',
  ],
  [
    'Ele guarda a pergunta inicial e depois confere se a resposta encontrada trata mesmo dela.',
    'Peça que escolha a parte da explicação que mais ajuda a tirar a dúvida.',
    'Antes de aceitar a primeira resposta, convide seu filho a descobrir quem a escreveu.',
    'Se a primeira busca não ajudar, deixe ele trocar uma palavra ou escolher outra fonte com você.',
    'Peça que escolha o que precisa descobrir primeiro e onde vai procurar.',
    'Deixe que ele compare o palpite inicial com uma explicação diferente e decida se mudou de ideia.',
    'Ele escolhe uma passagem e conta a essência dela sem precisar copiar as palavras.',
    'Ele pode separar a evidência do palpite. O que já dá pra saber? O que ainda falta conferir?',
  ],
]
const proximos = [
  'Ele escolhe outra pista pra guardar e volta a usá-la mais tarde.',
  'Ele esconde um detalhe pra você encontrar e dá uma pista se precisar.',
  'Agora é sua vez de fazer uma previsão. Peça que ele confira o que aconteceu.',
  'Deixe que ele escolha o próximo desafio e se quer uma pista ou uma pausa.',
  'Deixe que ele decida também o que fazer se o primeiro plano não funcionar.',
  'Peça que ele escolha entre duas saídas e mostre o que muda em cada uma.',
  'Ele pode contar a mesma coisa pra alguém que ainda não conhece o assunto.',
  'Troquem de papel. Ele propõe uma hipótese e você procura um jeito de conferir.',
]
const seguro = [
  'Use um trecho adequado à idade. Desligue a reprodução automática.',
  'Prefira uma rodada com fim claro, sem compras nem contato com desconhecidos.',
  'Salvem no aparelho. Não é preciso publicar nada.',
  'Só com alguém conhecido. Combinem o que pode ser compartilhado e respeitem se ele preferir guardar.',
  'Escolha as fontes antes. Confira quem escreveu e evite colocar dados pessoais em buscas ou em ferramentas de IA.',
]
const idades = [
  'Brinque junto, longe da tela. Vale apontar, imitar ou responder com um gesto.',
  'Fique por perto e faça junto. Ofereça duas opções concretas e aceite um gesto como resposta.',
  'Combine só uma tarefa. Deixe seu filho apontar, mostrar ou explicar com as palavras dele.',
  'Deixe que ele escolha o exemplo e combine se quer uma dica agora ou depois.',
  'Peça licença antes de entrar no assunto. Deixe seu filho escolher o desafio e o que quer mostrar. Respeite a privacidade dele.',
]
const quando = [
  'depois da escola',
  'enquanto você organiza o jantar',
  'no próximo fim de semana',
  'quando ele chamar você pra ver alguma coisa',
  'quando surgir uma boa oportunidade',
]
const modos = ['Fazer junto', 'Dar uma pista e voltar', 'Escolher uma atividade que orienta']
function proposta(f, c, hist = []) {
  const { u, t, a } = c,
    tema = temas[t],
    row = tema[6][u],
    interesse = tema[0]
  const [nome, porque, , sinal, facil] = habilidades[a]
  const log = hist
    .map((x) => x.split(':').map(Number))
    .find((x) => x[1] === u && x[3] === a && x[5] === t)
  const ultimo = log?.[2]
  const breve = f.tempo === 0 || ultimo === 3 || f.cuidar === 0
  const apoio = f.apoio < 3 ? f.apoio : breve ? 1 : 0
  const modo = f.idade <= 1 ? 0 : apoio
  const tipo = f[campos[u]]
  let gancho =
    formatos[u][tipo] ||
    [
      'Escolha um trecho conhecido.',
      'Use uma rodada que dê pra pausar.',
      'Comece com uma criação simples.',
      'Usem uma mensagem de brincadeira.',
      'Partam de uma pergunta que ele já fez.',
    ][u]
  const tempo = breve
    ? '1 min'
    : f.tempo === 1
      ? '2 a 3 min'
      : f.tempo === 2
        ? '5 min'
        : f.tempo === 3
          ? '5 a 10 min'
          : '2 min'
  const momento = quando[f.hora ?? 4]
  const ocasiao = momento[0].toUpperCase() + momento.slice(1)
  const limite = [
    'Faça só o convite. Combine que ele pode mostrar depois, quando você estiver livre.',
    'Espere uma pausa. Se ele preferir terminar primeiro, deixe a conversa pra depois.',
    'Combinem antes o ponto de parar. Se a atividade acabar, conversem com a tela desligada.',
    'Aproveite o tempo que ele já teria. Se não couber hoje, deixe pra outra hora.',
  ][f.cuidar ?? 3]
  const rodada = ((f.rodada || 0) + (c.variacao || 0)) % 3
  let fala = convites[u][a]
  let tarefa =
    modo === 0
      ? row[1]
      : modo === 1
        ? desafios[u][a]
        : 'Procure ' + guias[u][0] + '. ' + guias[u][1]
  if (modo === 2) gancho += ' ' + desafios[u][a]
  if (modo === 0 && breve && f.idade > 1) tarefa = desafios[u][a]
  let assunto = t === 7 ? 'Parta do assunto que ele trouxer.' : tema[4]
  if (u === 1 && tipo === 2 && !preferencias.jogar[2].split(' ').includes(tema[1])) {
    gancho =
      'Se esse assunto não aparece na partida, deixe que ele escolha uma jogada do jogo que já conhece.'
    assunto = ''
    if (modo !== 2) tarefa = desafios[u][a]
  }
  let apoioExtra =
    modo === 0
      ? 'Dê tempo pra ele responder. Não precisa acertar.'
      : modo === 1
        ? 'Quando voltar, peça pra ele mostrar a escolha. Evite refazer a tarefa por ele.'
        : 'Confira a proposta antes. No fim, peça pra ele mostrar uma escolha que fez sozinho.'
  if (u === 2 && f.jogo < 3 && (tipo === 5 || !(tipo < 6) || c.variacao === 1 || f.jogo === 1)) {
    gancho = 'Use um assunto que ele escolheu. Dá pra inventar uma rodada em casa.'
    const autor = [
      'Seu filho escolhe a regra.',
      'Prepare o desafio e deixe a solução com ele.',
      'Um cria a regra e o outro testa.',
    ][f.jogo]
    tarefa =
      autor +
      ' ' +
      [
        'Comecem no papel com dois desenhos do tema. Cubram um deles e tentem adivinhar qual sumiu.',
        'Fotografem dois desenhos. Mudem um detalhe numa cópia e comparem as versões.',
        'No editor que já conhecem, montem duas telas e escondam um detalhe na segunda.',
        'Programem uma pista que aparece depois de uma tentativa. Testem se ela ajuda sem entregar a resposta.',
      ][f.exp ?? 0]
    if (modo === 2)
      tarefa += ' Escolha um modelo com uma rodada de exemplo e uma pista depois do erro.'
    if (f.jogo === 1) fala = 'Qual pista te ajudou? Como você descobriu?'
    if (f.jogo === 1)
      apoioExtra =
        'Prepare antes, quando tiver tempo. Só uma rodada já serve. Se preferir, use duas imagens prontas.'
  }
  if (u === 1 && tipo === 2 && t === 14 && modo !== 2) {
    assunto = ''
    gancho =
      'Espere o intervalo da partida. Se houver uma repetição, deixe que ele escolha o lance.'
    if (a === 4) {
      tarefa =
        'Antes da próxima rodada, convide seu filho a pensar numa jogada pra chegar perto do gol. Ele escolhe o primeiro passe e o que faria em seguida.'
      fala = 'Se o caminho pro gol fechar, pra quem você passa a bola? E depois?'
    }
    if (a === 1) {
      tarefa =
        'Peça pra ele reparar em quem estava sem a bola antes do passe e mostrar onde apareceu espaço.'
      fala = 'Como é que você viu que aquele jogador tava livre?'
    }
  }
  if (t === 6 && u === 0 && a === 1)
    fala =
      'Filho, esses dois aviões parecem iguais pra mim. Depois me mostra como é que você sabe qual é qual?'
  if (t === 1 && u === 0 && a === 7)
    fala = 'Qual dos dois você acha maior? O que tem ali perto que ajuda a comparar?'
  if (t === 6 && u === 0 && a === 4)
    fala = 'Se você fosse me ensinar a reconhecer esse avião, onde eu olhava primeiro? E depois?'
  if (t === 6 && u === 0 && a === 1)
    tarefa =
      'Se aparecerem dois aviões, deixe ele procurar uma diferença. Pode ser nas janelas, na asa ou onde ficam os motores.'
  if (t === 6 && u === 0 && a === 1 && modo === 2)
    tarefa =
      'Escolha um vídeo curto que convide a encontrar uma diferença antes de dar a resposta. Deixe que ele compare os dois aviões.'
  if (t === 1 && u === 0 && a === 1 && modo !== 2)
    tarefa =
      'Quando aparecerem dois dinossauros, peça que ele escolha uma parte do corpo e compare os dois.'
  if (u === 0 && t === 1 && a === 1)
    fala = 'Peraí, esses dois têm as patas iguais? Quando der, me mostra?'
  if ([1, 6].includes(t) && u === 0 && a === 1) assunto = ''
  if ((c.variacao || rodada) === 1 && ultimo === undefined) {
    tarefa = (modo === 2 || (u === 2 && f.jogo < 3) ? tarefa + ' ' : '') + proximos[a]
    fala = [
      'Que pista você vai querer guardar dessa vez?',
      'Se eu não achar, você me dá uma dica?',
      'Deixa eu dar meu palpite? Depois você me mostra se acertei.',
      'O que você quer tentar sozinho dessa vez?',
      'E se não der certo de primeira, qual é o plano?',
      'Qual das duas saídas você prefere?',
      'Como você contaria isso pra quem nunca viu?',
      'O que você quer que eu tente descobrir?',
    ][a]
  }
  if ((c.variacao || rodada) === 2 && ultimo === undefined) {
    tarefa =
      (modo === 2 || (u === 2 && f.jogo < 3) ? tarefa + ' ' : '') +
      'Depois que terminar, retome uma escolha que seu filho fez. ' +
      desafios[u][a]
    fala = 'Lembra daquela parte que você me mostrou? ' + convites[u][a]
  }
  if (ultimo === 2) fala = 'Se você quiser me mostrar outra hora, eu vou gostar.'
  const variacao = proximos[a]
  if (ultimo === 1) {
    apoioExtra = 'Ofereça duas possibilidades e deixe ele decidir. Se precisar, façam juntos.'
    fala = [
      'Qual das duas pistas você quer guardar?',
      'Vamos olhar só um pedacinho? O que mudou aqui?',
      'Antes de tocar, vamos dar um palpite juntos?',
      'Quer deixar pra depois ou tentar uma vez comigo?',
      'Você prefere começar por este ou por aquele?',
      'Qual dessas duas opções você quer testar?',
      'Você prefere mostrar ou me contar?',
      'Qual dessas duas pistas ajuda mais?',
    ][a]
  }
  if (ultimo === 4) fala = 'E se fosse a sua vez de inventar um desafio pra mim?'
  if (ultimo === 3) fala = 'Guarda uma coisa pra me mostrar mais tarde?'
  if (ultimo === 2) apoioExtra = 'A decisão de voltar ao assunto é dele. Hoje basta ouvir.'
  if (ultimo === 1 && t === 6 && u === 0 && a === 1)
    fala = 'Quer olhar comigo? Vamos ver só as janelinhas. O que muda de um avião pro outro?'
  if (ultimo === 2) {
    tarefa = 'Se ele voltar ao assunto, escute primeiro e deixe ele escolher o que quer mostrar.'
    gancho = ''
    assunto = ''
  }
  if (f.idade === 1 && breve)
    apoioExtra = 'Fique junto. Se não puder acompanhar agora, guarde a ideia pra outro momento.'
  if (f.idade === 4 && ultimo === undefined)
    apoioExtra =
      'Combine quando vocês vão conversar e se ele quer uma opinião. Deixe que ele decida o que mostrar.'

  const traco =
    ultimo === 2
      ? 'Ele pôde decidir se queria conversar. Respeitar esse tempo também é uma forma de participar.'
      : u === 0 && t === 6 && a === 1
        ? 'Ele aponta uma diferença entre os aviões e mostra onde olhou.'
        : proximas[a].includes(row[2]) && modo === 0 && !rodada && row[2] === nome
          ? row[3]
          : sinal
  return {
    u,
    t,
    a,
    vez: c.variacao || 0,
    modo,
    nome,
    interesse,
    tempo,
    porque,
    ocasiao,
    gancho,
    tarefa,
    assunto,
    fala,
    apoioExtra,
    sinal: traco,
    limite,
    facil,
    variacao,
    ultimo,
  }
}
