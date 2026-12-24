import { BookOpen, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { EstudioSemBlocos, PortaDoExplorador } from './explorador/ferramenta-fechada'
import { KidsRecado } from './kids-recado'
import { KidsMascot } from './mascot'

/**
 * O Estúdio livre faz parte da faixa, mas nenhum curso concluído deu ferramenta ainda: a paleta do
 * Estúdio livre são os blocos conquistados nos cursos. (Sem o Estúdio na faixa, a tela é a
 * `KidsBandLockedTool`.) Tela SEM props, para o `ToolRouteRecado`.
 */
export function KidsStudioWithoutTools() {
  return (
    <PortaDoExplorador porta={<EstudioSemBlocos />}>
      <KidsRecado
        art={<KidsMascot expression="sleeping" className="kid-float size-24" />}
        chip="Próxima conquista"
        chipIcon={Sparkles}
        title="Suas ferramentas vêm dos cursos"
        actions={
          <Link href="/trilhas" className="sz-btn-gradient">
            <BookOpen className="size-4" aria-hidden /> Ir para as trilhas
          </Link>
        }
        footnote="Nas aulas, você continua usando o Estúdio normalmente para aprender e praticar."
      >
        <p>
          O Estúdio livre usa as ferramentas que você ganha ao terminar um curso e publicar o
          projeto no Mural. Termine o próximo curso para ganhar as primeiras.
        </p>
      </KidsRecado>
    </PortaDoExplorador>
  )
}
