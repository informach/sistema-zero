import {
  cues,
  figuras as label,
} from '../../../../../packages/community-kids/public/computacao-faisca/avancado/roteiro.json'

const nomes: Record<string, string> = {
  ...label,
  'wait-cross': 'Esperar a ponte baixar e atravessar',
  safe: 'Ir pela areia ou esperar a ponte baixar',
  'umbrella-sun': 'Guarda-chuva e portão do sol',
  'umbrella-flower': 'Guarda-chuva e portão da flor',
  'hat-flower': 'Boné e portão da flor',
  bia: 'Chegar à Debinha',
  print: 'Carimbar a placa',
  show: 'Mostrar à Debinha',
  'match-exit': 'Usar o sinal combinado e sair',
  'match-stay': 'Usar o sinal combinado e ficar',
  'stamp-kite': 'Desenho da pipa',
  'stamp-ball': 'Desenho da bola',
  'voice-kite': 'Áudio da pipa',
  lock: 'Fechar o cofre',
  'boots-flower': 'Botas e portão da flor',
  'stamp-star': 'Desenho da estrela',
}
function option(id: string) {
  const label = nomes[id]
  if (!label) throw Error('Figura sem nome: ' + id)
  return { id, label }
}
export function atividadeAvancada(row: readonly string[]) {
  const [kind, prompt, hint, explanation, feedback] = row
  const common = { version: 1, hints: [hint], prompt }
  function choice(
    answerId: string,
    ids: string[],
    question = prompt,
    proprios: Record<string, string> = {},
  ) {
    return {
      ...common,
      kind: 'choice',
      prompt: question,
      config: { choices: ids.map(option) },
      solution: {
        answerId,
        explanation,
        feedbackByChoiceId: Object.fromEntries(
          ids.filter((id) => id !== answerId).map((id) => [id, proprios[id] ?? feedback]),
        ),
      },
    }
  }
  // Nas duplas livres, o último passo exige os dois anteriores. Para os sinais,
  // a primeira posição identifica a escolha e a segunda, a figura de reserva.
  function dupla(a: string, b: string, end: string, question = prompt) {
    return {
      ...common,
      kind: 'ordering',
      prompt: question,
      config: { steps: [end, b, a].map(option) },
      solution: {
        mode: 'precedence',
        constraints: [
          [a, end],
          [b, end],
        ],
        explanation,
      },
    }
  }
  switch (kind) {
    case 'bridge':
      return choice('wait-cross', ['cross', 'wait-cross', 'swim'], prompt, { swim: cues.deep })
    case 'compare':
      return dupla('bridge', 'sand', 'flag')
    case 'repair':
      return choice('safe', ['cross', 'safe'], 'A ponte subiu. Como mudar só a travessia?')
    case 'weather':
      return choice('hat', ['boots', 'hat', 'gloves'], prompt, { gloves: cues.gloves })
    case 'rain':
      return choice(
        'umbrella-flower',
        ['umbrella-sun', 'umbrella-flower', 'hat-flower', 'boots-flower'],
        'Chove e há uma poça no portão do sol. Como chegar sem se molhar?',
        { 'umbrella-sun': cues.checkSun, 'boots-flower': cues.bootsRain },
      )
    case 'gates':
      return dupla('flower', 'sun', 'bia')
    case 'visit':
    case 'order':
      return {
        ...common,
        kind: 'ordering',
        prompt: 'Organize os passos para entrar depois que a Debinha abrir a porta.',
        config: { steps: ['enter', 'wait', 'bell'].map(option) },
        solution: { mode: 'exact', order: ['bell', 'wait', 'enter'], explanation },
      }
    case 'fix':
      return {
        ...common,
        kind: 'ordering',
        prompt: 'Organize os passos para entrar na casa da Debinha e fechar a porta.',
        config: { steps: ['close', 'enter', 'wait', 'bell'].map(option) },
        solution: { mode: 'exact', order: ['bell', 'wait', 'enter', 'close'], explanation },
      }
    case 'gesture':
      return dupla(
        'hand',
        'clap',
        'show',
        'Ponha primeiro o gesto de sair, depois o outro e mostre o primeiro à Debinha.',
      )
    case 'draw':
      return dupla(
        'star',
        'leaf',
        'print',
        'Ponha primeiro o desenho de sair, depois o outro e carimbe o primeiro.',
      )
    case 'decode':
      return choice(
        'match-exit',
        ['stay', 'match-exit', 'match-stay'],
        'O que fazer ao ver o sinal combinado?',
        { stay: cues.leave, 'match-stay': cues.leave },
      )
    case 'stamp':
      return choice('kite', ['ball', 'kite', 'star'], prompt, { star: cues.notStar })
    case 'voice':
      return choice('ball', ['kite', 'star', 'ball'], prompt, { star: cues.voiceStar })
    case 'choose':
      return choice(
        'stamp-kite',
        ['voice-kite', 'stamp-kite', 'stamp-ball', 'stamp-star'],
        prompt,
        {
          'stamp-ball': cues.notBall,
          'stamp-star': cues.notStar,
        },
      )
    case 'safe':
      return choice('picture', ['name', 'picture', 'address'], prompt, {
        address: cues.showsHome,
      })
    case 'lock':
      return dupla('address', 'name', 'lock')
    case 'ask':
      return choice('adult', ['send', 'adult'])
    default:
      throw Error('Rodada desconhecida: ' + kind)
  }
}
