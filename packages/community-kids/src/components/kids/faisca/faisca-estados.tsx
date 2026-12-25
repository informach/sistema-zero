'use client'

import type { CreativeToolId } from '@sistemazero/core/journey'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ChevronDown, RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/cn'
import { KidsMascot } from '../mascot'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { ToolArt } from '../tool-art'
import { corDa, FaiscaBotao } from './faisca-parts'

/**
 * Os estados da Faísca (5–6 anos), da proposta "Estados da Faísca: carregando, falha e vazio"
 * (canvas de 16/12/2026): não abriu, um pedaço não veio e vazio. A espera das sete faixas mora em
 * `faixa/esperas.tsx` desde 24/12/2026. Cada um
 * tem o Zappy (ou a figura da ferramenta), uma frase curta com o Ouvir e botões grandes; nunca uma
 * frase pequena sozinha nem um link sublinhado.
 *
 * ⚠️ O Ouvir daqui só lê frases FIXAS da plataforma (elas vão ao serviço de voz). Nome de criação,
 * de criança ou texto escrito por alguém nunca entra nestas falas.
 */

/** As frases das bibliotecas e do Para fazer (parte 2 dos estados, 16/12/2026). */
export const FAISCA_ATIVIDADES_ABRINDO = 'Abrindo as atividades'
export const FAISCA_ATIVIDADES_NAO_VIERAM = 'As atividades não vieram agora'
export const FAISCA_PARA_FAZER_VAZIO = 'Sua família ainda não mandou nada.'
export const FAISCA_PARA_FAZER_VAZIO_DETALHE = 'Quando mandar, aparece aqui.'

/** O "Tentar de novo" dos estados: azul, grande, com a seta de recomeçar. */
export function TentarDeNovo({
  onClick,
  grande = true,
}: {
  onClick: () => void
  grande?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('fx-botao', grande && 'fx-botao--g')}
      style={corDa('estudio')}
    >
      <RefreshCw className={grande ? 'size-8' : 'size-7'} strokeWidth={2.75} aria-hidden />
      Tentar de novo
    </button>
  )
}

/**
 * Um pedaço não veio: o cartão no lugar do pedaço, com o Zappy pensando, a frase e um botão de
 * verdade. Sem o `tentarDeNovo`, relê a página (`router.refresh`). O Ouvir do topo da tela já lê a
 * frase; o `ouvir` põe um aqui quando a tela não tem um.
 */
export function FaiscaPedacoNaoVeio({
  titulo,
  tentarDeNovo,
  ouvir = false,
  className,
}: {
  titulo: string
  tentarDeNovo?: () => void
  ouvir?: boolean
  className?: string
}) {
  const router = useRouter()
  return (
    <div
      role="status"
      data-faisca-estado="pedaco"
      className={cn('kids-carta flex flex-wrap items-center gap-5 p-5 md:p-6', className)}
    >
      <KidsMascot expression="thinking" className="size-20 shrink-0 md:size-24" />
      <div className="flex min-w-0 flex-1 basis-56 flex-col items-start gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="sz-display text-2xl leading-tight md:text-3xl">{titulo}</p>
          {ouvir ? <ZappyOuvirButton textos={[titulo]} compacto /> : null}
        </div>
        <TentarDeNovo grande={false} onClick={tentarDeNovo ?? (() => router.refresh())} />
      </div>
    </div>
  )
}

/**
 * Vazio: o Zappy feliz, a frase com o Ouvir e o próximo passo num botão grande (com a figura da
 * ferramenta quando é uma galeria); quando a criança não tem o que fazer sozinha, "Chamar um
 * adulto".
 */
export function FaiscaVazio({
  frase,
  detalhe,
  acao,
  adulto = false,
  className,
}: {
  frase: string
  /** A segunda frase, menor ("Quando mandar, aparece aqui."). */
  detalhe?: string
  acao?: Readonly<{ href: string; rotulo: string; ferramenta?: CreativeToolId }>
  adulto?: boolean
  className?: string
}) {
  return (
    <div
      data-faisca-estado="vazio"
      className={cn(
        'kids-carta flex flex-col items-center gap-5 p-6 text-center md:p-8',
        className,
      )}
    >
      <KidsMascot expression={adulto ? 'thinking' : 'happy'} className="size-28 md:size-32" />
      <div className="flex flex-wrap items-center justify-center gap-4">
        <p className="sz-display text-3xl leading-tight md:text-4xl">{frase}</p>
        <ZappyOuvirButton textos={detalhe ? [frase, detalhe] : [frase]} />
      </div>
      {detalhe ? (
        <p className="font-extrabold text-(--sz-ink-muted) text-xl md:text-2xl">{detalhe}</p>
      ) : null}
      {acao ? (
        <FaiscaBotao
          href={acao.href}
          parte="criar"
          grande
          icone={
            acao.ferramenta ? (
              <ToolArt tool={acao.ferramenta} className="size-10 rounded-xl bg-white p-1" />
            ) : undefined
          }
        >
          {acao.rotulo}
        </FaiscaBotao>
      ) : null}
      {adulto ? <ChamarAdulto grande /> : null}
    </div>
  )
}

/** O "Ver mais" das listas na Faísca: um botão grande, sem a frase "Ainda há … para conferir". */
export function FaiscaVerMais({
  onClick,
  carregando = false,
}: {
  onClick: () => void
  carregando?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={carregando}
      aria-busy={carregando || undefined}
      className="fx-botao self-center disabled:opacity-60"
      style={corDa('aprender')}
    >
      <ChevronDown className="size-7" strokeWidth={2.75} aria-hidden />
      Ver mais
    </button>
  )
}
