// Uma observação de cada vez. Não inferir qualidade, idade ou perfil a partir das escolhas.
const perguntasDaFamilia = [
  [
    'busca',
    'Pensar',
    'O que ele precisa descobrir?',
    'Na estrada, seguir a peça marcada e descobrir o caminho até a bandeira são desafios diferentes.',
    'Ele precisa descobrir uma solução',
    'É só seguir a indicação',
    'Peça que mostre como descobriu. Uma demonstração vale tanto quanto uma explicação.',
    'Se ele já domina os comandos, procure uma fase sem a indicação da peça. Se ainda está aprendendo a usar os botões, mantenha a ajuda.',
  ],
  [
    'mapa',
    'Decidir',
    'Ele tem uma decisão que muda o resultado?',
    'Na corrida, escolher quando frear muda o trajeto. A cor do carro, por si só, não muda a curva.',
    'Ele escolhe como agir',
    'O caminho já vem decidido',
    'Antes de dar uma dica, veja se ele já tem uma ideia do que quer tentar.',
    'Ofereça duas maneiras de chegar ao mesmo objetivo. “Você quer começar por qual lado?”',
  ],
  [
    'volta',
    'Tentar de novo',
    'Dá pra mudar uma coisa e tentar outra vez?',
    'Pense numa rodada que pode ser repetida com uma nova estratégia, sem recomeçar o jogo inteiro.',
    'Dá pra mudar a tentativa',
    'Só dá pra seguir adiante',
    'Compare uma única mudança. “Nessa você freou antes. O que aconteceu?”',
    'Procure um trecho que possa rever ou uma tarefa curta que ele consiga refazer quando quiser.',
  ],
  [
    'chave',
    'Conferir',
    'Como ele percebe o que funcionou?',
    'Um aviso de erro diz que não deu certo. Ver em que curva o carro saiu dá uma pista do que mudar.',
    'O resultado dá uma pista',
    'Só aparece certo ou errado',
    'Dê tempo pra ele olhar o resultado antes de comentar. Veja se percebe o que pode mudar.',
    'Mostre onde a tentativa saiu do esperado e espere pela ideia dele. Outra opção é escolher uma atividade que já mostre esse ponto.',
  ],
  [
    'desenho',
    'Inventar',
    'Cabe uma ideia dele?',
    'Ele consegue desenhar uma rota, inventar outra regra ou escolher como mostrar o que descobriu?',
    'Pode criar uma versão dele',
    'Só pode repetir o modelo',
    'Se ele quiser, experimente a versão que inventou. Conte o que você entendeu ao usar.',
    'Se houver interesse, ofereça uma pequena variação. “E se a chegada fosse do outro lado?” Também vale só brincar.',
  ],
]
function painelDaFamilia() {
  const i = s.pergunta ?? 0
  const respostas = perguntasDaFamilia.map((_, p) => s['olhar' + p])
  const barra =
    '<div class="progresso" aria-hidden="true">' +
    perguntasDaFamilia.map((_, p) => '<i class="' + (p <= i ? 'feito' : '') + '"></i>').join('') +
    '</div>'
  const voltar = btn('especial', 0, 'Voltar às cenas', false)
  if (i === 5) {
    const p = s.foco ?? 0
    const [, titulo, pergunta, exemplo, , , manter, mudar] = perguntasDaFamilia[p]
    const resposta = respostas[p]
    const sugestao =
      resposta === 2
        ? 'Ainda falta observar. ' + exemplo + ' Repare numa tentativa antes de oferecer ajuda.'
        : resposta === 1
          ? mudar
          : manter
    return (
      barra +
      '<h3 id="painel" tabindex="-1">Uma ideia pra experimentar</h3>' +
      ajuda(
        'Uma brincadeira não precisa fazer tudo. Escolha o que importa hoje. Toque em outro ponto pra ver a sugestão.',
      ) +
      escolha(
        'foco',
        'O que você quer observar?',
        perguntasDaFamilia.map(
          (q, j) =>
            q[1] + '<small>' + [q[4], q[5], 'Ainda vou observar'][respostas[j]] + '</small>',
        ),
        perguntasDaFamilia.map((q) => q[0]),
        'olhares',
      ) +
      '<div id="ideia">' +
      nota(titulo + ' · ' + pergunta, sugestao, 'fala') +
      '</div>' +
      '<div class="botoes">' +
      btn('pergunta', 0, 'Rever respostas', false) +
      voltar +
      '</div>'
    )
  }
  const [fig, titulo, pergunta, exemplo, sim, nao] = perguntasDaFamilia[i]
  return (
    '<h3 id="painel" tabindex="-1">Cinco perguntas · ' +
    (i + 1) +
    ' de 5</h3>' +
    barra +
    (i === 0
      ? ajuda(
          'Pense em um jogo, vídeo ou aplicativo que seu filho já usa. Mantenha o mesmo exemplo até o fim.',
        )
      : '') +
    quadro(fig, titulo, exemplo) +
    op('olhar' + i, pergunta, [sim, nao, 'Ainda não reparei']) +
    '<div class="botoes">' +
    (i ? btn('pergunta', i - 1, 'Voltar', false) : voltar) +
    (mostrar('olhar' + i)
      ? btn('pergunta', i + 1, i === 4 ? 'Ver uma sugestão' : 'Continuar')
      : '') +
    '</div>'
  )
}
function agirNoPainel(k, i) {
  if (k.startsWith('olhar')) delete s.foco
  if (k === 'pergunta' && i === 5) {
    const valores = perguntasDaFamilia.map((_, p) => s['olhar' + p])
    s.foco = valores.includes(1) ? valores.indexOf(1) : Math.max(0, valores.indexOf(2))
  }
  s[k] = i
  return k === 'pergunta' && i === 5
}
function restaurarPainel(ler) {
  ler('pergunta', 6)
  for (let p = 0; p < perguntasDaFamilia.length; p++) ler('olhar' + p, 3)
  for (let p = 0; p < s.pergunta; p++) if (!mostrar('olhar' + p)) s.pergunta = p
  if (s.pergunta === 5) {
    s.foco = 0
    ler('foco', 5)
  }
}
