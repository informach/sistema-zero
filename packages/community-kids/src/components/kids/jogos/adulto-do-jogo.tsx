import {
  FAISCA_GAME_MECHANIC_GUIDE,
  type FaiscaGameMechanic,
} from '@sistemazero/core/activity-games'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { type LinhaDoAdulto, LinhasDoAdulto } from '@sistemazero/ui/kids/jogo'
import { Clock, Eye, HandHeart, RotateCcw, Target } from 'lucide-react'
import { jogoNaTrilha } from './na-trilha'

const temCartao = ({ workspace }: LearnerActivityContent['steps'][number]) =>
  workspace.kind === 'interactive' &&
  workspace.interaction.kind === 'faisca_game' &&
  workspace.interaction.config.card !== undefined

/** O que a gaveta "Para o adulto" conta do jogo, igual na abertura e nas rodadas. */
export function AdultoDoJogo({
  content,
  mecanica,
  feitas,
}: {
  content: LearnerActivityContent
  mecanica: FaiscaGameMechanic
  feitas: number | null
}) {
  const { parada, pagina, faixa } = jogoNaTrilha(content.title, mecanica, content)
  const guia = FAISCA_GAME_MECHANIC_GUIDE[mecanica]
  // Nas missões do computador vale o objetivo da missão. As paradas do Básico não trazem o texto delas: vale o
  // da brincadeira.
  const daMissao = mecanica === 'simulador' ? content.objectives[0]?.observableResult : undefined
  const treina = parada?.stop.skill ?? daMissao?.replace(/\.$/, '') ?? guia.skill
  const emCasa = parada?.stop.home ?? guia.home
  const ajudar = pagina?.ajudar ?? [
    emCasa,
    'Errar faz parte: o jogo mostra onde olhar de novo.',
    'A Dica ajuda sem dar a resposta. Usar a Dica fica registrado como ajuda.',
  ]
  const observar = pagina?.observar ?? [
    'Ela diz o que vai fazer antes de mexer, ou tenta ao acaso?',
    'Depois de errar, olha de novo onde o jogo marcou?',
  ]
  const cartao = content.steps.some(temCartao)
    ? [
        'A última rodada é um cartão de desafio, como nas provas: uma figura e as alternativas com letra. Tocar numa alternativa já responde. O botão Testar abre a mesma brincadeira para experimentar antes, e conta como uma ajuda.',
      ]
    : []
  const progresso = feitas === null ? '' : `${feitas} de ${content.steps.length} rodadas feitas. `
  const itens: LinhaDoAdulto[] = [
    {
      titulo: faixa === 'faisca' ? 'O que a criança aprende' : 'O que se aprende',
      texto: `${treina}.${pagina ? ` ${emCasa}` : ''}`,
      icone: Target,
      cor: 'roxo',
    },
    {
      titulo: 'Como ajudar',
      texto: [...ajudar, ...cartao].join(' '),
      icone: HandHeart,
      cor: 'rosa',
    },
    { titulo: 'O que observar', texto: observar.join(' '), icone: Eye, cor: 'azul' },
    ...(parada?.rever
      ? [
          {
            titulo: 'Se travar',
            texto: `Vale rever o jogo do ${parada.rever.nivel} “${parada.rever.stop.title}”, que treina a mesma ideia com um passo a menos.`,
            icone: RotateCcw,
            cor: 'laranja',
          } as const,
        ]
      : []),
    {
      titulo: 'Rodadas e tempo',
      texto: `${progresso}Cerca de ${content.estimatedMinutes} minutos, sem nota. Se sair no meio, o jogo fica guardado e volta na mesma rodada.`,
      icone: Clock,
      cor: 'cinza',
    },
  ]
  return <LinhasDoAdulto itens={itens} />
}
