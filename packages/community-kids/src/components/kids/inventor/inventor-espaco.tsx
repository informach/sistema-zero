'use client'

import { quandoFoi } from '@sistemazero/member-shell/components/kids'
import { FlaskConical } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useState } from 'react'
import { cn } from '@/lib/cn'
import {
  chaveDoDiario,
  type EntradaDoDiario,
  ESTADO_TEXTO,
  lerDiario,
  numerosDoDiario,
} from '@/lib/diario-de-testes'
import { diarioDaCrianca } from '@/lib/diario-na-conta'
import { savePlatformPreference } from '@/lib/save-platform-preference'

/**
 * O Meu espaço do Inventor (proposta visual de 11/12/2026, prancha P13): o diário de testes da
 * conta (os números e as últimas investigações com o estado de cada hipótese) e "Como prefiro
 * receber ajuda", que fica nas preferências da plataforma. O guia: conversar sobre formas de
 * receber ajuda e manter uma via privada para pedir ajuda.
 */
export function MeuDiario({ viewerId }: { viewerId: string | null }) {
  const [diario, setDiario] = useState<EntradaDoDiario[] | null>(null)
  const [totais, setTotais] = useState<{ testes: number; confirmadas: number } | null>(null)
  useEffect(() => {
    try {
      setDiario(lerDiario(window.localStorage, chaveDoDiario(viewerId)))
    } catch {
      setDiario([])
    }
    // O diário da conta (com o que este aparelho ainda não subiu); sem a conta, o do aparelho.
    let vivo = true
    if (viewerId)
      void diarioDaCrianca(viewerId).then((lido) => {
        if (!vivo) return
        setDiario(lido.diario)
        setTotais(lido.totais)
      })
    return () => {
      vivo = false
    }
  }, [viewerId])
  if (diario === null) return null
  const { testes, confirmadas } = totais ?? numerosDoDiario(diario)
  return (
    <section aria-labelledby="meu-diario" className="fx-carta flex flex-col gap-3 p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden
          className="grid size-11 place-items-center rounded-[0.875rem] bg-[#eee8fd] text-[#6b3fd1]"
        >
          <FlaskConical className="size-6" />
        </span>
        <h2 id="meu-diario" className="sz-display flex-1 text-2xl">
          Meu diário de testes
        </h2>
        <span className="font-black text-(--sz-ink-muted)">
          {testes === 1 ? '1 teste' : `${testes} testes`} ·{' '}
          {confirmadas === 1 ? '1 confirmada' : `${confirmadas} confirmadas`}
        </span>
      </div>
      {diario.length ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {diario.slice(0, 5).map((entrada) => {
            const conteudo = (
              <>
                <span className="w-20 shrink-0 font-bold text-(--sz-ink-muted) text-sm">
                  {quandoFoi(entrada.quando)}
                </span>
                <span className="min-w-0 flex-1 font-extrabold">
                  {entrada.caso || entrada.hipotese}
                </span>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1 font-black text-xs',
                    entrada.estado === 'confirmada' && 'bg-[#dcf0e4] text-[#0b7a54]',
                    entrada.estado === 'ainda-nao' && 'bg-[#fff3c4] text-[#8a6100]',
                    entrada.estado === 'aberta' && 'bg-[#eee8fd] text-[#4b2a9a]',
                  )}
                >
                  {ESTADO_TEXTO[entrada.estado]}
                </span>
              </>
            )
            const classe =
              'flex items-center gap-3 border-(--sz-ground-alt) border-t-2 py-2.5 first:border-t-0'
            return (
              <li key={entrada.id}>
                {entrada.href ? (
                  <Link href={entrada.href} prefetch={false} className={classe}>
                    {conteudo}
                  </Link>
                ) : (
                  <span className={classe}>{conteudo}</span>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="font-bold text-(--sz-ink-muted)">
          Suas investigações das aulas aparecem aqui: o caso, a hipótese e o resultado.
        </p>
      )}
      <p className="font-bold text-(--sz-ink-muted) text-sm">
        {totais ? 'Seu diário está ligado à sua conta.' : 'Aqui estão os testes deste aparelho.'}
      </p>
    </section>
  )
}

type Ajuda = { helpExampleFirst?: boolean; helpSpoken?: boolean; helpPrivate?: boolean }

const OPCOES_DE_AJUDA: readonly { chave: keyof Ajuda; titulo: string; frase: string }[] = [
  {
    chave: 'helpExampleFirst',
    titulo: 'Primeiro um exemplo',
    frase: 'Ver um exemplo antes da explicação.',
  },
  { chave: 'helpSpoken', titulo: 'Explicação falada', frase: 'Ouvir em vez de ler textos longos.' },
  {
    chave: 'helpPrivate',
    titulo: 'Ajuda só por mensagem',
    frase: 'Ninguém chama você na frente da turma.',
  },
]

export function ComoPrefiroAjuda({
  viewerId,
  inicial,
  somenteLeitura = false,
}: {
  viewerId: string
  inicial: Ajuda
  somenteLeitura?: boolean
}) {
  const id = useId()
  const [valores, setValores] = useState<Ajuda>(inicial)
  const [erro, setErro] = useState(false)
  async function mudar(chave: keyof Ajuda, valor: boolean) {
    const antes = valores
    setValores({ ...valores, [chave]: valor })
    setErro(false)
    if (somenteLeitura) return
    try {
      await savePlatformPreference(viewerId, { [chave]: valor })
    } catch {
      setValores(antes)
      setErro(true)
    }
  }
  return (
    <section aria-labelledby={`${id}-ajuda`} className="fx-carta flex flex-col gap-1 p-5 md:p-6">
      <h2 id={`${id}-ajuda`} className="sz-display text-2xl">
        Como prefiro receber ajuda
      </h2>
      <p className="mb-2 font-bold text-(--sz-ink-muted) text-sm">
        A equipe e o Zappy usam estas escolhas. Você muda quando quiser.
      </p>
      {OPCOES_DE_AJUDA.map(({ chave, titulo, frase }) => {
        const ligado = valores[chave] === true
        return (
          <label
            key={chave}
            className="flex min-h-14 cursor-pointer items-center gap-4 border-(--sz-ground-alt) border-t-2 py-2.5"
          >
            <span className="min-w-0 flex-1">
              <b className="block font-black">{titulo}</b>
              <span className="font-bold text-(--sz-ink-muted) text-sm">{frase}</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-checked={ligado}
              checked={ligado}
              onChange={(event) => void mudar(chave, event.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                'relative h-9 w-16 shrink-0 rounded-full transition-colors peer-focus-visible:outline-4 peer-focus-visible:outline-(--sz-ink)',
                ligado ? 'bg-[#0b7a54]' : 'bg-[#c9d3e3]',
              )}
            >
              <span
                className={cn(
                  'absolute top-1 size-7 rounded-full bg-white shadow-[0_2px_0_rgb(0_0_0/0.15)] transition-[left]',
                  ligado ? 'left-8' : 'left-1',
                )}
              />
            </span>
          </label>
        )
      })}
      {erro ? (
        <p role="status" className="font-bold text-[#b3261e] text-sm">
          Não conseguimos guardar agora. Tente de novo.
        </p>
      ) : null}
    </section>
  )
}
