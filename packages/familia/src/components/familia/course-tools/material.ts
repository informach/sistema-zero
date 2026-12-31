import type { Game } from '@sistemazero/core/course-tools'
import { topicIds } from '@sistemazero/core/course-tools'
import games from './games.json'
import rawLexicon from './lexicon.json'
import themes from './themes.json'

export { games, themes }
export type Theme = (typeof themes)[number]
export const lexicon: Record<string, { name: string; clues: string[]; traits: string[] }> =
  rawLexicon
export function article(id: string) {
  return lexicon[id]?.name ?? ''
}
export function themeOf(n: number) {
  return themes.find((t) => t.key === topicIds[n]) ?? themes[84]!
}
export function topicOf(t: Theme) {
  return (topicIds as readonly (string | null)[]).indexOf(t.key)
}
export function titleFor(game: Game['game'], t: Theme) {
  const base = games[game]
  const saved = (base.titles as Record<string, string>)[t.key]
  if (
    saved &&
    !['O caminho', 'A história', 'Só quando for blocos', 'Só quando for futebol'].includes(saved) &&
    (game !== 'pousa' || t.key === 'janelas')
  )
    return saved
  switch (game) {
    case 'lista':
      return t.bag === 'caixa'
        ? 'A caixa de ' + t.who
        : t.bag === 'mochila'
          ? 'A mochila de ' + t.who
          : 'A mala de ' + t.who
    case 'aviao':
      return 'Só vale ' + article(t.hero)
    case 'pousa':
      return 'Mira no alvo de ' + t.who
    case 'caminho':
      return 'Até ' + article(t.goal)
    case 'historia':
      return t.who + ' e ' + t.event
    default:
      return base.title
  }
}
export const ages = [4, 6, 9, 12, 17]
export const band = (age: number) => ages.findIndex((max) => age <= max)
export function levelFor(age: number, answer: number) {
  return [1, 2, 3, 5, 6][band(age)]! + answer
}
export function situations(t: Theme, age: number) {
  const first = [
    'Você quer brincar agora. Tem que esperar.',
    'Você escolheu uma brincadeira. A turma quer outra.',
    'Você tinha um plano pra hoje. Mudou na última hora.',
    'A turma mudou o combinado sem te avisar.',
    'Você mandou uma ideia no grupo. Ninguém respondeu.',
  ]
  const rows = [
    [
      'Você derrubou a torre.',
      'Chegou a sua vez!',
      'A música acabou.',
      'Seu brinquedo sumiu atrás do sofá.',
    ],
    [
      'Você montou tudo e faltou uma peça.',
      'Um amigo guardou um lugar pra você.',
      'Está chovendo no dia do passeio.',
      'É sua vez de escolher o jogo.',
    ],
    [
      'Sua dupla esqueceu a parte dela.',
      'Alguém chamou você pra brincar.',
      'O jogo travou na última fase.',
      'Sua ideia virou a brincadeira de hoje.',
    ],
    [
      'Um amigo contou o final da história.',
      'A equipe escolheu seu plano.',
      'Seu desenho ficou diferente do que imaginou.',
      'Você vai apresentar primeiro.',
    ],
    [
      'O jogo online caiu na final.',
      'Seus amigos toparam seu convite.',
      'A prova mudou de dia.',
      'O grupo elogiou sua parte do trabalho.',
    ],
  ]
  const i = band(age)
  return [
    first[i]!,
    ...rows[i]!.map((text, j) =>
      j === 1 ? 'Você chamou alguém pra ver ' + t.event + '. A pessoa veio!' : text,
    ),
  ]
}
export function material(t: Theme, age: number) {
  const { who, event, actions } = t,
    a = t.pronoun === 'ela' ? 'A ' : 'O ',
    subject = a + who
  const teenager = age >= 13
  const waiting = [
    ['Combina um aviso', 'Pede ajuda pra saber a hora', 'Espera olhando a porta'],
    [
      'O aviso toca e dá tempo de voltar.',
      'Alguém mostra quanto falta. Ainda dá pra fazer outra coisa.',
      'Cada minuto parece comprido. Uma pessoa chega pra conversar.',
    ],
  ]
  const loss = [
    ['Conta como foi', 'Pede ajuda pra tentar de novo', 'Faz uma pausa'],
    [
      'Uma pessoa ouve e conta que já passou por isso.',
      'Os dois descobrem uma coisa pra mudar na próxima vez.',
      'A vontade de falar volta um pouco mais tarde.',
    ],
  ]
  const newThing = [
    ['Olha primeiro', 'Pede ajuda a quem já conhece', 'Experimenta só o começo'],
    [
      'Depois de ver como começa, dá vontade de tentar.',
      'Uma pessoa mostra o primeiro passo e fica por perto.',
      'Ainda dá um frio na barriga, mas o primeiro passo já saiu.',
    ],
  ]
  const descriptions = [
    teenager
      ? subject +
        ' perguntou no grupo a que horas começa ' +
        event +
        '. A mensagem ficou sem resposta.'
      : subject + ' chegou pra ver ' + event + '. A fila parou. Quando chega a vez?',
    teenager
      ? 'No jogo online sobre ' + event + ', o time de ' + who + ' ficou fora da final.'
      : 'No jogo de memória sobre ' + event + ', ' + who + ' viu a outra dupla ganhar.',
    teenager
      ? 'Convidaram ' + who + ' pra apresentar um vídeo sobre ' + event + '. É a primeira vez.'
      : 'Hoje tem ' + event + '. ' + who + ' hesitou na entrada.',
  ]
  const stories = [waiting, loss, newThing].map(([options, outcomes], i) => ({
    text: descriptions[i]!,
    feeling: ['Que impaciência!', 'Que frustração!', 'Que medo de começar!'][i]!,
    options: options!,
    outcomes: outcomes!,
  }))
  const steps = [
    subject + ' se prepara pra ' + event + '.',
    who + ' ' + actions[0] + '.',
    'Depois, ' + who + ' ' + actions[1] + '.',
    'Então ' + who + ' ' + actions[2] + '.',
    who + ' tira uma foto do resultado.',
    'Escolhe uma moldura pra foto.',
    'Põe a foto na moldura.',
    'Pendura o quadro na parede.',
    'Prepara uma sopa.',
    'Costura um botão.',
  ]
  const alternate = [
    'Escolhe o tema do álbum.',
    'Separa as fotos.',
    'Abre o álbum vazio.',
    'Cola a primeira foto.',
    'Escreve a legenda.',
    'Enfeita a página.',
    'Fecha o álbum.',
    'Guarda na estante.',
    'Enche o copo.',
    'Calça os patins.',
  ]
  const traits = ['voa', 'rodas', 'patas', 'redondo']
  const trait = traits[topicOf(t) % 4]!
  const ids = Object.keys(lexicon)
  const yes = ids.filter((id) => lexicon[id]!.traits.includes(trait)).slice(0, 4)
  const no = t.items
    .filter((x) => !lexicon[x]!.traits.includes(trait))
    .concat(ids.filter((x) => !lexicon[x]!.traits.length))
  const rule = {
    yes,
    items: yes.flatMap((x, i) => [x, no[i]!]),
    label:
      ['Voa', 'Tem rodas', 'Tem quatro patas', 'É redondo'][traits.indexOf(trait)] +
      ' vai pra caixa A.',
  }
  return {
    ...t,
    stories,
    steps,
    alternate,
    situations: situations(t, age),
    rule,
    planes: t.key === 'janelas',
    football: t.key === 'bola',
  }
}
