'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { Botao, Linha, Lista, Recado } from '@sistemazero/member-shell/components/kids'
import { CircleHelp, Eye, RefreshCw, Route } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useTransition } from 'react'
import type { OQueVaiAoMural } from '@/lib/curso'
import { palavraDaVolta } from './volta'

const VEZES = 3
const DE_QUANTO_EM_QUANTO = 5000

/** O projeto já foi enviado e o Mural ainda vai confirmar. A página confere sozinha três vezes. */
export function EsperandoOMural({
  faixa,
  coisa,
  confirmado,
  voltar,
  mural,
}: {
  faixa: AgeBand
  coisa: OQueVaiAoMural
  /** O Mural já confirmou e só falta a conquista chegar ao curso. */
  confirmado: boolean
  voltar: { readonly href: string; readonly label: string }
  /** `null` para quem não lê o Mural dos Criadores: não há mural para abrir. */
  mural: string | null
}) {
  const router = useRouter()
  const [conferindo, startTransition] = useTransition()
  const vezes = useRef(0)
  useEffect(() => {
    const relogio = setInterval(() => {
      if (document.visibilityState !== 'visible' || vezes.current >= VEZES) return
      vezes.current += 1
      startTransition(() => router.refresh())
      if (vezes.current >= VEZES) clearInterval(relogio)
    }, DE_QUANTO_EM_QUANTO)
    return () => clearInterval(relogio)
  }, [router])

  const faisca = faixa === 'faisca'
  const titulo = `O seu ${coisa} já chegou`
  const frase = faisca
    ? 'Ele está guardado. Agora é só esperar um pouquinho.'
    : confirmado
      ? 'A publicação foi confirmada. A sua conquista já vai aparecer aqui.'
      : `A confirmação do Mural está a caminho. O seu ${coisa} está guardado e você pode continuar.`
  return (
    <div
      id="publicar"
      role="status"
      className="flex scroll-mt-20 flex-col gap-[calc(var(--fx-vao)*0.7)]"
    >
      <Recado
        titulo={titulo}
        pose="happy"
        ouvir={[`${titulo}.`, frase]}
        acoes={
          <>
            <Botao
              papel="seguir"
              grande
              icone={Route}
              como={Link}
              href={voltar.href}
              prefetch={false}
            >
              {palavraDaVolta(faixa, voltar)}
            </Botao>
            {mural ? (
              <Botao papel="outro" grande icone={Eye} como={Link} href={mural} prefetch={false}>
                Abrir o Mural
              </Botao>
            ) : null}
          </>
        }
      >
        {frase}
      </Recado>
      <Lista>
        <Linha
          icone={RefreshCw}
          cor="azul"
          nome="Está demorando?"
          frase={faisca ? null : 'Veja se a confirmação já chegou.'}
          lado={
            <Botao
              papel="outro"
              icone={RefreshCw}
              ocupado={conferindo && 'Conferindo'}
              onClick={() => startTransition(() => router.refresh())}
            >
              {faisca ? 'Olhar de novo' : 'Conferir de novo'}
            </Botao>
          }
        />
        <Linha
          icone={CircleHelp}
          cor="amarelo"
          nome="Precisa de ajuda?"
          frase={faisca ? null : 'A equipe olha para você.'}
          lado={
            <Botao papel="outro" icone={CircleHelp} como={Link} href="/recados" prefetch={false}>
              {faisca ? 'Pedir ajuda' : 'Pedir ajuda à equipe'}
            </Botao>
          }
        />
      </Lista>
    </div>
  )
}
