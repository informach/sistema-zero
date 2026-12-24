'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ExploradorRecado, VoltarPara } from '@/components/kids/explorador/pagina'
import { ChameUmAdulto } from '@/components/kids/faisca/chame-um-adulto'
import { FaiscaBotao } from '@/components/kids/faisca/faisca-parts'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsRecado } from '@/components/kids/kids-recado'
import { KidsMascot } from '@/components/kids/mascot'
import { usePlatformBand } from '@/components/kids/platform-supports'
import { bandVisual } from '@/lib/band-visual'
import { resolveCourseBack } from '@/lib/course-return'

const TITULO = 'Esta parte não está disponível agora'
const AJUDA = 'Você pode escolher outra atividade. Se precisar de ajuda, chame um adulto.'

// O mesmo recado para 403 e 404, sem revelar se o curso existe ou para quem foi liberado.
export default function CursoIndisponivel() {
  const origem = useSearchParams().get('de')
  const voltar = resolveCourseBack(origem ?? undefined)
  if (bandVisual(usePlatformBand()) === 'explorador')
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
        <VoltarPara href={voltar.href} rotulo={voltar.label} />
        <ExploradorRecado
          id="curso-fechado"
          nivel={1}
          pose="thinking"
          titulo="Este curso ainda não abre para você."
          texto="Mostre esta tela para um adulto."
        >
          <ChameUmAdulto grande={false} className="fx-botao--ex fx-botao--amarelo" />
          <FaiscaBotao href={voltar.href} branco className="fx-botao--ex text-(--sz-ink)!">
            {voltar.label}
          </FaiscaBotao>
        </ExploradorRecado>
      </KidsBand>
    )
  return (
    <KidsRecado
      art={<KidsMascot expression="thinking" className="size-28" />}
      title={TITULO}
      actions={
        <>
          <Link href={voltar.href} className="sz-btn-gradient min-h-14 px-8 text-lg">
            {voltar.label}
          </Link>
          <ZappyOuvirButton textos={[`${TITULO}. ${AJUDA} ${voltar.label}.`]} />
        </>
      }
    >
      <p>{AJUDA}</p>
    </KidsRecado>
  )
}
