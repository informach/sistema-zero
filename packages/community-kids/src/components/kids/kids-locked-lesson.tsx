import { Lock, Play } from 'lucide-react'
import Link from 'next/link'
import { ExploradorRecado, Ladrilho, VoltarPara } from './explorador/pagina'
import { FaiscaBotao } from './faisca/faisca-parts'
import { KidsRecado } from './kids-recado'
import { KidsMascot } from './mascot'

/**
 * A aula trancada do Explorador (24/12/2026, prancha AulaTrancada): o número da aula que falta e o
 * caminho direto para ela.
 */
export function AulaTrancadaDoExplorador({
  courseHref,
  courseTitle,
  numero,
  anterior,
}: {
  courseHref: string
  courseTitle: string
  numero: number | null
  anterior: { numero: number; href: string } | null
}) {
  return (
    <div className="flex flex-col gap-6">
      <VoltarPara href={courseHref} rotulo={courseTitle} />
      <ExploradorRecado
        id="aula-trancada"
        nivel={1}
        pose="speaking"
        acima={<Ladrilho icone={Lock} cor="#46536e" className="size-16" />}
        titulo={
          anterior && numero
            ? `A aula ${numero} abre quando você terminar a aula ${anterior.numero}.`
            : 'Esta aula abre quando você terminar a de antes.'
        }
      >
        <FaiscaBotao
          href={anterior?.href ?? courseHref}
          amarelo
          className="fx-botao--ex"
          icone={<Play className="size-6" fill="currentColor" aria-hidden />}
        >
          {anterior ? `Voltar para a aula ${anterior.numero}` : 'Voltar ao curso'}
        </FaiscaBotao>
      </ExploradorRecado>
    </div>
  )
}

/**
 * Recado gentil quando a criança tenta abrir uma aula travada (members → 423):
 * a trilha libera uma aula de cada vez (estilo Duolingo). Sem erro feio — mascote
 * + botão de volta pra trilha.
 */
export function KidsLockedLesson({
  courseSlug,
  courseHref = `/cursos/${encodeURIComponent(courseSlug)}`,
}: {
  courseSlug: string
  /** Onde fica o curso (a página dele na área da criança). */
  courseHref?: string
}) {
  return (
    <KidsRecado
      art={<KidsMascot expression="sleeping" className="kid-float size-24" />}
      // Copy DESCRITIVA, não uma ordem: quando a aula anterior tem o bloco "em breve"
      // ela ainda não pode ser concluída, e um "conclua a aula anterior" mandaria a
      // criança fazer algo impossível — que lê como "eu fiz alguma coisa errada".
      chip="Uma aula de cada vez"
      chipIcon={Lock}
      title="Aula trancada"
      actions={
        <Link href={courseHref} className="sz-btn-gradient">
          Voltar ao curso
        </Link>
      }
    >
      <p>Esta aula abre quando você concluir a anterior. Confira o que falta nela.</p>
    </KidsRecado>
  )
}
