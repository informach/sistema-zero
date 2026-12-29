import {
  cues,
  figuras as label,
} from '../../../../../packages/community-kids/public/computacao-faisca/intermediario/roteiro.json'

const names: Record<string, string> = {
  ...label,
  tablet: 'Tocar no tambor do tablet',
  keys: 'Apertar a tecla do tambor',
  'keys-tablet': 'Usar a tecla e a tela, em qualquer ordem',
}
const pairs = (a: string, b: string) => [a + '-' + a, a + '-' + b, b + '-' + a, b + '-' + b]
const claps = pairs('clap', 'foot')
const positions = ['p12', 'p13', 'p14', 'p23', 'p24', 'p34']
const prompts: Record<string, [string[], string, string?]> = {
  duo: [claps, 'clap-foot'],
  pair: [['foot-clap', 'clap-foot'], 'clap-foot', 'Palma, pé, palma, pé. Qual par se repete?'],
  swap: [positions, 'p13', 'Trocamos a palma em “palma, pé, palma, pé”. Onde aparece o novo som?'],
  foot: [['shoe', 'paw'], 'shoe', 'Patinha, sapato, patinha... Qual é a próxima pegada?'],
  light: [['moon', 'sun'], 'sun', 'Sol, lua, uma luz escondida e lua. Qual luz ficou escondida?'],
  lights: [pairs('sun', 'moon'), 'moon-sun', 'Que par se repete em “lua, sol, lua, sol”?'],
  door: [['lamp', 'bell'], 'bell'],
  screen: [['bell', 'lamp'], 'bell'],
  visitor: [['lamp', 'knock'], 'knock'],
  tablet: [['bell', 'tablet'], 'tablet'],
  keys: [['keys', 'bell'], 'keys'],
  both: [['tablet', 'keys', 'keys-tablet'], 'keys-tablet'],
  feet: [['ball', 'step'], 'step'],
  desk: [['up', 'down'], 'up'],
  rest: [['video', 'rest'], 'rest'],
}

function option(id: string) {
  if (positions.includes(id)) return { id, label: 'Lugares ' + id[1] + ' e ' + id[2] }
  return {
    id,
    label:
      names[id] ??
      id
        .split('-')
        .map((k) => names[k])
        .join(' → '),
  }
}
export function atividadeIntermediaria(row: readonly string[], variant: string) {
  const [kind, original, hint, success, error] = row
  if (!kind) throw Error('Rodada sem tipo')
  let def = prompts[kind]
  let explanation = success,
    feedback = error,
    pista = hint
  const cake = variant === 'cake'
  if (kind === 'swap') {
    explanation = 'O som novo toca no início das duas voltas.'
    pista = cues.mark
  }
  if (kind === 'save' || kind === 'read') {
    def = [
      ['cake', 'ball'],
      variant,
      kind === 'save'
        ? cake
          ? 'Qual desenho convida para o lanche?'
          : 'Qual desenho convida para jogar bola?'
        : cake
          ? 'Qual era o convite para o lanche?'
          : 'Qual era o convite para jogar bola?',
    ]
    feedback = cake ? cues.lostCake : cues.lostBall
    if (kind === 'read') pista = cake ? cues.hintCake : cues.hintBall
  }
  if (kind === 'send') {
    def = [
      pairs('clap', 'bell'),
      cake ? 'bell-bell' : 'clap-clap',
      cues.code + ' ' + (cake ? cues.sendCake : cues.sendBall),
    ]
    explanation = cake ? cues.receivedCake : success
    feedback = cake ? cues.badCake : cues.badBall
    pista = cake ? cues.forCake : cues.forBall
  }
  if (!def) throw Error(kind)
  const [options, answerId, prompt = original] = def
  return {
    version: 1,
    kind: 'choice',
    prompt,
    hints: [pista],
    config: { choices: options.map(option) },
    solution: {
      answerId,
      explanation,
      feedbackByChoiceId: Object.fromEntries(
        options
          .filter((k) => k !== answerId)
          .map((k) => [
            k,
            kind === 'both'
              ? cues.other
              : kind === 'send' && k.split('-')[0] !== k.split('-')[1]
                ? cues.mixed
                : feedback,
          ]),
      ),
    },
  }
}
