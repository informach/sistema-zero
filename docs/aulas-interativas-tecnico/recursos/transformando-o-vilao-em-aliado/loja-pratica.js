function escola() {
  const p = [20, 25, 30][state.preco]
  const avisos = [
    '4 espadas por 25 moedas',
    'Cada espada custa 25 moedas',
    'Uma espada por 25 moedas',
  ]
  const titulo = avisos[state.placa]
  let h =
    '<p>O jogador tem <b>100 moedas do jogo</b>. Precisa comprar quatro espadas iguais sem sobrar nem faltar dinheiro.</p>'
  h += vitrine(p, titulo)
  h +=
    '<fieldset><legend>Que preço você quer testar por espada?</legend>' +
    options('preco', ['20', '25', '30']) +
    '</fieldset>'
  if (!p) return h + '<p>Tente um preço e veja o que acontece com as moedas.</p>'
  if (p !== 25)
    return (
      h +
      note(
        p === 20 ? 'Ainda sobrou dinheiro.' : 'O dinheiro não deu.',
        p === 20
          ? 'Com 20 em cada monte, sobraram 20 moedas. Como dividir a sobra entre os quatro?'
          : 'Quatro espadas custariam 120 moedas. Quanto você pode tirar do preço de cada uma pra caber nas 100?',
        'fala',
      )
    )
  if (!titulo)
    h += note(
      'Deu certinho.',
      '100 ÷ 4 = 25. E se o jogador entender que as quatro juntas custam 25 moedas?',
    )
  h +=
    '<fieldset><legend>O que você escreveria na placa?</legend>' +
    options('placa', avisos, true) +
    '</fieldset>'
  if (titulo)
    h +=
      state.placa === 0
        ? note(
            '“Então vou levar as quatro por 25!”',
            'Foi o que o Júlio entendeu. O que mudaria na frase pra avisar que esse é o preço de uma só?',
            'fala',
          )
        : note(
            '“Ah, então vou gastar as 100 moedas.”',
            'Agora o Júlio entendeu que o preço vale para uma espada. Há outra maneira de escrever isso. Quer experimentar?',
          )
  return (
    h +
    '<p><b>Em casa</b><br>Convide seu filho a escolher outro item. Pergunte quantos ele quer vender e leia a placa do jeito que você entendeu. Deixe que ele ajuste a frase.</p>'
  )
}
