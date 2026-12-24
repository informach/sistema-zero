import type { AgeBand } from '@sistemazero/core/age-bands'
import { defaultBandName } from '@sistemazero/member-shell/lib/learner-tools'
import { BookOpen, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { FerramentaDeOutraFaixa, PortaDoExplorador } from './explorador/ferramenta-fechada'
import { KidsRecado } from './kids-recado'
import { KidsMascot } from './mascot'

/** O que cada ferramenta faz, na frase de abertura da tela. */
export const BAND_LOCKED_TOOLS = {
  estudio: {
    name: 'Estúdio',
    intro: 'No Estúdio livre você cria os seus próprios jogos e apps, do seu jeito. 🎮',
  },
  pinta: {
    name: 'Pinta',
    intro: 'No Pinta você desenha os personagens, cenários e peças dos seus jogos. 🎨',
  },
  pensa: {
    name: 'Pensa',
    intro: 'No Pensa você conta a ideia de um jogo e o Zappy ajuda a dividir em missões.',
  },
  molda: {
    name: 'Molda',
    intro: 'No Molda você monta modelos 3D, pinta texturas e cria céus para os seus jogos 3D. 🧊',
  },
} as const
export type BandLockedTool = keyof typeof BAND_LOCKED_TOOLS

/** O título da tela: a faixa em que a ferramenta chega, ou só que ela ainda não faz parte. */
export function bandLockedTitle(tool: BandLockedTool, opensAt: AgeBand | null): string {
  const { name } = BAND_LOCKED_TOOLS[tool]
  return opensAt
    ? `O ${name} chega na faixa ${defaultBandName(opensAt)}`
    : `O ${name} ainda não faz parte da sua faixa`
}

/**
 * Trilhas por faixa (T8): a família tem a ferramenta, mas ela ainda não faz parte das ferramentas
 * da faixa da criança. A faixa segue a idade (ou a turma da escola): a tela diz em qual faixa ela
 * chega, sem prometer conquista, e convida a seguir criando com o que já tem.
 */
export function KidsBandLockedTool({
  tool,
  opensAt,
  moldaAberto = false,
}: {
  tool: BandLockedTool
  /** O Molda abre para a criança: no Explorador, é a sugestão da tela. */
  moldaAberto?: boolean
  /** A faixa em que a ferramenta chega (`toolOpensAtBand`); `null` = nenhuma faixa à frente traz. */
  opensAt: AgeBand | null
}) {
  const { name, intro } = BAND_LOCKED_TOOLS[tool]
  return (
    <PortaDoExplorador
      porta={
        <FerramentaDeOutraFaixa ferramenta={tool} opensAt={opensAt} moldaAberto={moldaAberto} />
      }
    >
      <KidsRecado
        art={<KidsMascot expression="sleeping" className="kid-float size-24" />}
        chip="Próxima faixa"
        chipIcon={Sparkles}
        title={bandLockedTitle(tool, opensAt)}
        actions={
          <Link href="/trilhas" className="sz-btn-gradient">
            <BookOpen className="size-4" aria-hidden /> Ver as minhas trilhas
          </Link>
        }
        footnote={
          tool === 'estudio'
            ? 'Nas aulas, você continua usando o Estúdio normalmente para aprender e praticar.'
            : undefined
        }
      >
        <p>{intro}</p>
        <p className="text-[0.9375rem]">
          {opensAt
            ? `Cada faixa traz ferramentas novas. Quando você chegar à faixa ${defaultBandName(opensAt)}, o ${name} abre aqui. Até lá, continue criando com o que você já tem.`
            : 'Cada faixa traz ferramentas novas. Continue criando com as ferramentas que você já tem.'}
        </p>
      </KidsRecado>
    </PortaDoExplorador>
  )
}
