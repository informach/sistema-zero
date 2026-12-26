'use client'

import { RotateCw } from 'lucide-react'
import Link from 'next/link'
import * as navegacao from 'next/navigation'
import { type ReactNode, useTransition } from 'react'
import { cn } from '@/lib/cn'
import { fraseDaFalha } from '@/lib/estados'

/**
 * "Falha parcial, que não é zero" (prancha `Estados`, padrão 3): uma leitura falhou e as outras
 * deram certo. Só a parte que falhou avisa, NO LUGAR dela, com "Tentar de novo"; o resto do cartão
 * continua de pé.
 *
 * - `parte` dá a frase ("o tempo de uso" → "Não deu para ler o tempo de uso agora."); `texto`
 *   troca a frase inteira; sem os dois, "Não deu para ler agora".
 * - `children` é a frase de apoio ("Os limites continuam valendo.").
 * - "Tentar de novo": `onTentar` relê só a parte; `tentarHref` leva a um endereço (sem JS também);
 *   sem os dois, `router.refresh()` lê a página de novo no servidor.
 * - `tentar={false}`: sem o botão, quando quem está em volta já tem o seu.
 * - `compacta`: só a frase e o botão, numa linha (dentro de uma linha de tabela ou de um cartão
 *   pequeno).
 */
export function FalhaParcial({
  parte,
  texto,
  children,
  onTentar,
  tentando = false,
  tentarHref,
  tentar = true,
  compacta = false,
  className,
}: {
  parte?: string
  texto?: ReactNode
  children?: ReactNode
  onTentar?: () => void
  tentando?: boolean
  tentarHref?: string
  tentar?: boolean
  compacta?: boolean
  className?: string
}) {
  return (
    <div
      data-sz-falha=""
      className={cn(
        'flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-[12px] bg-(--erro-suave)',
        compacta ? 'px-3 py-1.5' : 'px-3 py-2.5',
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 basis-[12rem] flex-col gap-0.5">
        <span className="font-extrabold text-(--erro) text-[0.85rem] [overflow-wrap:anywhere]">
          {texto ?? fraseDaFalha(parte)}
        </span>
        {children && !compacta ? <span className="text-[0.85rem]">{children}</span> : null}
      </div>
      {tentar ? (
        <BotaoTentar onTentar={onTentar} tentando={tentando} tentarHref={tentarHref} />
      ) : null}
    </div>
  )
}

const BOTAO =
  'sz-btn-outline min-h-11 max-w-full whitespace-normal text-center [overflow-wrap:anywhere] shrink-0 gap-2 px-4 text-[0.85rem]'

function BotaoTentar({
  onTentar,
  tentando,
  tentarHref,
}: {
  onTentar?: () => void
  tentando: boolean
  tentarHref?: string
}) {
  if (onTentar)
    return (
      <button
        type="button"
        className={BOTAO}
        disabled={tentando}
        aria-busy={tentando || undefined}
        onClick={onTentar}
      >
        <RotateCw aria-hidden />
        {tentando ? 'Lendo de novo…' : 'Tentar de novo'}
      </button>
    )
  if (tentarHref)
    return (
      <Link href={tentarHref} prefetch={false} className={BOTAO}>
        <RotateCw aria-hidden />
        Tentar de novo
      </Link>
    )
  return <LerDeNovo />
}

/**
 * O roteador do App Router, quando existe. Fora dele (teste de componente, peça montada sem o
 * Next) o `useRouter` lança: aí o "Tentar de novo" recarrega a página. A leitura pelo namespace
 * aguenta o `next/navigation` falso dos testes sem `useRouter`.
 */
function useRoteadorSeHouver(): { refresh(): void } | null {
  // A escolha depende só do módulo (o mesmo em toda renderização): a ordem dos ganchos não muda.
  const lerRoteador: () => { refresh(): void } | null =
    typeof navegacao.useRouter === 'function' ? navegacao.useRouter : semRoteador
  try {
    return lerRoteador() ?? null
  } catch {
    return null
  }
}

function semRoteador(): null {
  return null
}

/** "Tentar de novo" pela página: lê de novo no servidor (`router.refresh`), sem recarregar tudo. */
function LerDeNovo() {
  const router = useRoteadorSeHouver()
  const [lendo, startTransition] = useTransition()
  return (
    <button
      type="button"
      className={BOTAO}
      disabled={lendo}
      aria-busy={lendo || undefined}
      onClick={() => (router ? startTransition(() => router.refresh()) : window.location.reload())}
    >
      <RotateCw aria-hidden />
      {lendo ? 'Lendo de novo…' : 'Tentar de novo'}
    </button>
  )
}
