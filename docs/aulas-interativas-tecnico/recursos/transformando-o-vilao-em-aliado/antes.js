// Consulta opcional e efêmera. Não encaminhar as respostas ao player.
let consulta = null
const perguntas = [
  [
    'coracao',
    'Como ele está hoje?',
    'Pense na criança e na ajuda que costuma precisar pra começar e terminar.',
    'Hoje, o que cabe?',
    ['Precisa de mim por perto', 'Já consegue seguir um combinado'],
  ],
  [
    'escudo',
    'O que vai aparecer?',
    'Confira a idade indicada, o conteúdo, os anúncios, as compras e quem pode falar com ele.',
    'Você conseguiu conferir?',
    ['Conheço e está adequado', 'Ainda não sei ou há um risco'],
  ],
  [
    'fala',
    'O que aconteceu antes?',
    'Ele pediu pra ver algo de que gosta? Chegou chateado? Às vezes vale ouvir primeiro.',
    'O que parece estar acontecendo?',
    ['Quer curtir ou fazer algo', 'Parece precisar de acolhimento'],
  ],
  [
    'relogio',
    'O que pode ficar de fora?',
    'Pense no horário de terminar, incluindo o tempo de guardar tudo. Preserve sono, refeições e brincadeiras.',
    'Cabe no tempo combinado?',
    ['Cabe sem apertar a rotina', 'Vai atrapalhar algo importante'],
  ],
  [
    'casa',
    'Como vocês podem conversar?',
    'Pense em como combinar a saída e deixar uma porta aberta se algo incomodar.',
    'Quem pode acompanhar?',
    ['Consigo estar por perto', 'Vou estar ocupado agora'],
  ],
]
function decidir() {
  const [apoio, risco, acolher, apertou, ocupado] = consulta
  const cuidado = [
    [
      'escudo',
      'Confira antes de abrir',
      'Deixe esse conteúdo pra depois. Se houver contato suspeito, interrompa a conversa e procure as orientações da página 9.',
      '“Vou ver primeiro como funciona e quem pode falar com você.”',
    ],
    [
      'relogio',
      'Proteja o horário',
      'Guardem a ideia pra outra hora. Se ele estiver chateado, acolha sem mudar o limite.',
      '“Hoje não vai dar tempo. Quer me mostrar amanhã depois do lanche?”',
    ],
    [
      'coracao',
      'Dê espaço pra ele se acalmar',
      'Ofereça companhia ou uma pausa. Se estiver ocupado, diga quando pode voltar e cumpra. Depois vocês decidem se ainda cabe a tela.',
      '“Foi um dia difícil, filho? Quer companhia?”',
    ],
    [
      'casa',
      'Escolha uma hora com companhia',
      'Se hoje ele precisa de ajuda, esperem até que você ou outro adulto de confiança possa acompanhar.',
      '“Assim que eu terminar aqui, a gente vê se ainda dá tempo.”',
    ],
    [
      'fala',
      'Combinem como terminar',
      'Deixe claro onde ele pode te encontrar. Se precisar de supervisão, espere até um adulto poder acompanhar.',
      '“A gente para no horário que combinou. Se aparecer algo estranho, me chama, tá?”',
    ],
    [
      'fala',
      'Fique perto e observe',
      'Mantenha o tempo combinado. Repare em um detalhe que ele queira mostrar. Se for só pra descansar, aproveitem.',
      '“Me mostra aquela parte que você comentou?”',
    ],
  ]
  const [fig, t, p, fala] =
    cuidado[risco ? 0 : apertou ? 1 : acolher ? 2 : ocupado ? (apoio === 0 ? 3 : 4) : 5]
  return (
    quadro(fig, t, p) +
    nota('Uma frase possível', fala, 'fala') +
    ajuda(
      'O que você diria do seu jeito? Se quiser, anote na página 3. As cinco respostas se apagam ao sair desta consulta.',
    )
  )
}
function consultar() {
  const i = consulta.length,
    fim = i === perguntas.length
  const barra =
    '<div class="progresso" aria-hidden="true">' +
    perguntas.map((_, j) => '<i class="' + (j <= i ? 'feito' : '') + '"></i>').join('') +
    '</div>'
  let h =
    '<section class="transferir consulta"><h3 id="consulta" tabindex="-1">' +
    (fim ? 'Uma decisão pra hoje' : 'Antes de ligar · ' + (i + 1) + ' de ' + perguntas.length) +
    '</h3>' +
    barra
  if (fim) h += decidir()
  else {
    const [icone, t, p, q, opcoes] = perguntas[i]
    h += quadro(icone, t, p) + escolha('pensar', q, opcoes)
  }
  return (
    h +
    '<div class="botoes">' +
    (i ? btn('anterior', 0, 'Voltar uma pergunta') : '') +
    btn('sair', 0, 'Voltar à minha tarde') +
    '</div></section>'
  )
}
function mudarConsulta(k, i) {
  if (n !== 1 || !temTentativa()) return false
  if (k === 'consulta') consulta = []
  else if (k === 'sair') consulta = null
  else if (k === 'pensar') consulta.push(i)
  else if (k === 'anterior') consulta.pop()
  else return false
  const foco = consulta ? '#consulta' : id('consulta', 0)
  render(foco)
  area.querySelector(foco)?.scrollIntoView({ block: 'nearest' })
  document.getElementById('atualizacao').textContent =
    area.querySelector('.pintura')?.innerText || ''
  return true
}
