'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { AuthSplitShell } from '../auth-split-shell'
import { KidsLogo } from '../kids-logo'
import { KidsMascot, type MascotExpression } from '../mascot'

/**
 * A porta da criança (proposta de 24/12/2026): escolher quem vai criar, o código, o número secreto
 * e a ajuda. Vem antes de o sistema saber a faixa, então o desenho serve a todas as idades: o fundo
 * escuro, a marca, uma pergunta por vez, letras grandes e o Ouvir. ⚠️ O Ouvir daqui só lê frases
 * fixas da plataforma, nunca o nome de uma criança.
 */
export function PortaDoKids({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-7 bg-[#121a30] px-4 py-10 md:gap-9 md:p-14">
      <Link href="/login" aria-label="Sistema Zero Kids" className="shrink-0">
        <KidsLogo fundo="escuro" size="auth" className="w-[220px]" />
      </Link>
      {children}
    </main>
  )
}

const PORTAS_DA_CRIANCA = ['/login/aluno', '/ajuda/entrar']

/** As páginas da criança usam a porta; as do responsável e das senhas, a moldura de sempre. */
export function MolduraDaEntrada({ children }: { children: ReactNode }) {
  const caminho = usePathname() ?? ''
  return PORTAS_DA_CRIANCA.some((porta) => caminho.startsWith(porta)) ? (
    <PortaDoKids>{children}</PortaDoKids>
  ) : (
    <AuthSplitShell>{children}</AuthSplitShell>
  )
}

/** O cartão branco da porta. */
export function CartaoDaPorta({
  titulo,
  className,
  children,
}: {
  /** O id do título. */
  titulo: string
  className?: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={titulo}
      className={cn(
        'flex w-full max-w-[47.5rem] flex-col gap-6 rounded-[2.125rem] bg-white p-5 text-(--sz-ink) shadow-[0_8px_0_#0a1020] md:p-8',
        className,
      )}
    >
      {children}
    </section>
  )
}

/** O alto do cartão: o Zappy (ou a foto), o título, a frase e o Ouvir. */
export function TopoDaPorta({
  id,
  titulo,
  texto,
  textoId,
  pose = 'happy',
  figura,
  ouvir,
  alerta = false,
}: {
  id: string
  titulo: string
  texto?: ReactNode
  textoId?: string
  pose?: MascotExpression
  figura?: ReactNode
  /** Só frases fixas (sem o nome da criança). */
  ouvir: readonly string[]
  /** O leitor de tela lê na hora (o código ou o número que não serviu). */
  alerta?: boolean
}) {
  return (
    <div className="flex items-center gap-4 md:gap-5">
      {figura ?? <KidsMascot expression={pose} className="size-20 shrink-0 md:size-28" />}
      <div className="min-w-0 flex-1" role={alerta ? 'alert' : undefined} id={textoId}>
        <h1 id={id} className="sz-display m-0 text-3xl leading-tight break-words md:text-4xl">
          {titulo}
        </h1>
        {texto ? <p className="m-0 mt-1.5 font-extrabold text-lg leading-snug">{texto}</p> : null}
      </div>
      <ZappyOuvirButton textos={ouvir} compacto className="fx-ouvir shrink-0" />
    </div>
  )
}

/** Os dois links do pé: voltar e a ajuda, em letra clara sobre o fundo escuro. */
export function PeDaPorta({
  voltar = '/login',
  ajuda = true,
}: {
  voltar?: string
  ajuda?: boolean
}) {
  const classe =
    'inline-flex min-h-12 items-center gap-2 rounded-2xl px-4 font-black text-lg text-white hover:bg-white/10'
  return (
    <nav aria-label="Entrada" className="flex flex-wrap justify-center gap-x-4">
      <Link href={voltar} className={classe}>
        <ArrowLeft className="size-5" strokeWidth={3} aria-hidden />
        Voltar
      </Link>
      {ajuda ? (
        <Link href="/ajuda/entrar" className={classe}>
          Preciso de ajuda
        </Link>
      ) : null}
    </nav>
  )
}
