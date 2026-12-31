import type * as C from '../contratos'
export function exibirMissao({
  g,
  band,
  faixa,
  proposta,
  b,
  ico,
  running,
  $,
  puzzleSigns,
  feedback,
}: {
  g: C.Estado
  band: number
  faixa: C.Faixa
  proposta: typeof import('../faixas').propostas[C.Faixa]
  b: C.Botao
  ico: (id: string) => string
  running: C.Corrida | null
  $: C.Consulta
  puzzleSigns: () => void
  feedback: string
}): [string, string, string] {
  let a = '',
    h = '',
    d = '',
    m = g.mode,
    v = band === 2
  if (!band) {
    h =
      faixa === 'explorador'
        ? g.dirs[0]
          ? 'E a segunda curva?'
          : 'Qual é a primeira curva?'
        : 'Por onde a Capi vai?'
    d = proposta.objetivo
    a = b('go:l', 'Esquerda', 'arrow-left') + b('go:r', 'Direita ' + ico('arrow-right'))
  }
  if (faixa === 'realizador' && g.etapa === 1) {
    h = 'Revisão final'
    d = 'Qual aviso orienta alguém sem som e sem cores?'
    a = b('incompleto', 'Luz e som', 'volume-2') + b('validar', 'Seta e texto', 'arrow-right')
  } else if (band === 1 && !m) {
    h = 'Crie as placas da trilha'
    d = 'Qual sinal a Capi deve seguir?'
    a = ['Folha', 'Estrela', 'Patinha']
      .map((t, j) => b('symbol:' + j, t, ['leaf', 'star', 'paw-print'][j]))
      .join('')
  } else if (v && !m) {
    h = 'Para quem é o guia?'
    d = 'Você vai testar uma rota e depois adaptá-la a um visitante.'
    a = b('mode:gray', 'Sem cor', 'palette') + b('mode:mute', 'Sem som', 'volume-x')
  } else if (v && g.weather && !g.signal) {
    h = 'Como sinalizar um desvio?'
    d = m === 'gray' ? 'A pessoa vê o mapa sem cor.' : 'A pessoa usa o mapa sem som.'
    a =
      b(
        'bad',
        m === 'gray' ? 'Só com cores' : 'Só com som',
        m === 'gray' ? 'palette' : 'volume-2',
      ) + b('signal', 'Com um X', 'x')
  } else if (band) {
    h =
      faixa === 'inventor'
        ? 'Corrija a placa'
        : faixa === 'arquiteto'
          ? g.weather
            ? 'Planeje o desvio'
            : 'Planeje a rota'
          : v
            ? g.weather
              ? 'Teste 2 · Desvio ' + (m === 'gray' ? 'sem cor' : 'sem som')
              : 'Teste 1 · Rota inicial'
            : 'Monte o caminho'
    d = g.weather ? 'A passagem mudou. Ajuste as duas direções.' : proposta.objetivo
    for (let j = 0; j < 2; j++)
      a +=
        '<div class="pair"><strong>' +
        (j + 1) +
        'ª placa</strong>' +
        [-1, 1]
          .map((k) =>
            b(
              'turn:' + j + (k < 0 ? 'l' : 'r'),
              '',
              k < 0 ? 'arrow-left' : 'arrow-right',
              g.dirs[j] === k ? 'selected' : '',
              'aria-label="' + (j + 1) + 'ª placa para a ' + (k < 0 ? 'esquerda' : 'direita') + '"',
            ),
          )
          .join('') +
        '</div>'
    a += b('test', 'Testar', 'play', 'primary', g.dirs.includes(0) ? 'disabled' : '')
  }
  if (running) {
    a = ''
    d = 'A Capi está seguindo as placas…'
  }
  $('#view').classList.toggle('grayscale', v && g.weather && m === 'gray')
  puzzleSigns()
  return [h, feedback || d, a]
}
