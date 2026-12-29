import {
  AvisoDeFalha,
  Botao,
  type CorDeFuncao,
  type Icone,
  Ladrilho,
  Procurar,
  Selo,
  usePecasDoKids,
} from '@sistemazero/ui/kids'
import {
  Box,
  Brush,
  Check,
  Cloud,
  Image,
  Layers,
  Map as MapIcon,
  PersonStanding,
  Puzzle,
  RotateCw,
} from 'lucide-react'
import type { JSX, ReactNode } from 'react'
import { Abrindo, BotaoDeDesistir, Button, PeDaJanela, semEmoji } from '#ui'
import { useT } from '../../studio/i18n'
import { EmptyHint } from './tabs/common'
import { TIPO_EMOJI, type TrazerTipo } from './trazer/trazerModel'

/**
 * O que as janelas de trazer desenhos têm em comum: "Trazer do Pinta", "do Molda", "da equipe" e as
 * duas novas de `trazer/`. No Kids são as peças do design system; nos outros apps, o desenho de
 * sempre.
 */

/** O que cada galeria diz enquanto abre, quando não abre e quando está vazia. */
export interface TextosDaGaleria {
  loading: string
  loadError: string
  empty: string
  noResults: string
  retry: string
}

export type OrigemDaGaleria = 'pintaImport' | 'moldaImport' | 'teamImport'

export function textosDaGaleria(t: (key: string) => string, de: OrigemDaGaleria): TextosDaGaleria {
  return {
    loading: t(`${de}.loading`),
    loadError: t(`${de}.loadError`),
    empty: t(`${de}.empty`),
    noResults: t(`${de}.noResults`),
    retry: t(`${de}.retry`),
  }
}

/** A galeria sem desenho para mostrar: abrindo, não abriu, vazia ou sem resultado. */
export function EstadoDaGaleria({
  fase,
  quantos,
  visiveis,
  textos,
  onRetry,
}: {
  fase: 'loading' | 'error' | 'ready'
  quantos: number
  visiveis: number
  textos: TextosDaGaleria
  onRetry: () => void
}): JSX.Element | null {
  const kids = usePecasDoKids()
  if (fase === 'loading') return <Abrindo>{textos.loading}</Abrindo>
  if (fase === 'error')
    return kids ? (
      <div className="sz-galeria-falhou">
        <AvisoDeFalha>{textos.loadError}</AvisoDeFalha>
        <Botao papel="denovo" icone={RotateCw} onClick={onRetry}>
          {textos.retry}
        </Botao>
      </div>
    ) : (
      <div role="alert" className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-sz-fg-soft">{textos.loadError}</p>
        <Button variant="subtle" size="sm" onClick={onRetry}>
          {textos.retry}
        </Button>
      </div>
    )
  if (visiveis > 0) return null
  return <EmptyHint>{quantos === 0 ? textos.empty : textos.noResults}</EmptyHint>
}

/** A caixa de procurar de uma galeria. */
export function ProcurarNaGaleria({
  nome,
  rotulo,
  dica,
  busca,
  onBusca,
}: {
  /** O `name` do campo. */
  nome: string
  rotulo: string
  /** Fora do Kids: o que aparece dentro da caixa. */
  dica: string
  busca: string
  onBusca: (busca: string) => void
}): JSX.Element {
  if (usePecasDoKids()) return <Procurar rotulo={rotulo} valor={busca} onMudar={onBusca} />
  return (
    <input
      type="search"
      name={nome}
      autoComplete="off"
      value={busca}
      onChange={(e) => onBusca(e.currentTarget.value)}
      aria-label={rotulo}
      placeholder={dica}
      className="h-9 min-w-0 rounded-md border border-sz-border bg-sz-bg px-3 text-sm font-normal text-sz-fg outline-none focus:border-sz-accent"
    />
  )
}

/** O desenho e a cor de cada tipo de criação no Kids, quando não há miniatura. */
export const FIGURA_DO_TIPO: Record<TrazerTipo, { icone: Icone; cor: CorDeFuncao }> = {
  personagem: { icone: PersonStanding, cor: 'roxo' },
  cenario: { icone: Image, cor: 'roxo' },
  pecas: { icone: Puzzle, cor: 'roxo' },
  mapa: { icone: MapIcon, cor: 'roxo' },
  desenho: { icone: Brush, cor: 'roxo' },
  modelo: { icone: Box, cor: 'teal' },
  textura: { icone: Layers, cor: 'teal' },
  ceu: { icone: Cloud, cor: 'teal' },
}

/** Uma criação da galeria: a miniatura, o nome, o que ela é e o que dá para fazer com ela. */
export function CartaoDaGaleria({
  nome,
  miniatura,
  pixelado = false,
  tipo,
  detalhes,
  noProjeto,
  children,
}: {
  nome: string
  miniatura: string | null | undefined
  pixelado?: boolean
  tipo: TrazerTipo
  /** "Personagem", "do jogo Corrida". */
  detalhes: readonly (string | null | undefined | false)[]
  /** "✓ no projeto", quando já está. */
  noProjeto?: string | false
  /** Os botões. */
  children?: ReactNode
}): JSX.Element {
  const kids = usePecasDoKids()
  const linhas = detalhes.filter((linha): linha is string => Boolean(linha))
  const imagem = miniatura ? (
    <img
      src={miniatura}
      alt=""
      width={48}
      height={48}
      loading="lazy"
      className={kids ? undefined : 'h-12 w-12 shrink-0 rounded bg-sz-bg object-contain'}
      style={pixelado ? { imageRendering: 'pixelated' } : undefined}
    />
  ) : null
  if (kids)
    return (
      <li className="sz-material">
        {imagem ?? (
          <span className="sz-material__sem-foto">
            <Ladrilho {...FIGURA_DO_TIPO[tipo]} />
          </span>
        )}
        <div className="sz-material__miolo">
          <strong title={nome}>{nome}</strong>
          {linhas.map((linha) => (
            <span key={linha} className="kz-apoio">
              {linha}
            </span>
          ))}
          {noProjeto ? (
            <Selo tipo="feito" icone={Check}>
              {semEmoji(noProjeto)}
            </Selo>
          ) : null}
          {children}
        </div>
      </li>
    )
  return (
    <li className="flex flex-col gap-2 rounded-md border border-sz-border bg-sz-panel-soft p-2">
      <div className="flex items-center gap-2">
        {imagem ?? (
          <span
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-sz-bg text-2xl"
          >
            {TIPO_EMOJI[tipo]}
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate font-mono text-xs text-sz-fg" title={nome}>
            {nome}
          </span>
          {linhas.map((linha) => (
            <span key={linha} className="truncate text-[10px] text-sz-fg-soft" title={linha}>
              {linha}
            </span>
          ))}
        </div>
      </div>
      <div className="flex min-h-8 flex-wrap items-center justify-end gap-2">
        {noProjeto ? (
          <span className="inline-flex items-center text-xs font-semibold text-emerald-500">
            {noProjeto}
          </span>
        ) : null}
        {children}
      </div>
    </li>
  )
}

/** Uma criação do Molda que perde algo ao entrar no jogo: a pessoa lê o que muda e decide. */
export function RevisaoDaCriacao({
  nome,
  perdas,
  ocupado,
  onAceitar,
  onDesistir,
}: {
  nome: string
  perdas: readonly string[]
  ocupado: boolean
  onAceitar: () => void
  onDesistir: () => void
}): JSX.Element {
  const t = useT()
  const kids = usePecasDoKids()
  return (
    <section
      aria-label={t('moldaImport.review.title')}
      className={kids ? 'sz-conjunto' : 'rounded-md border border-sz-border p-3 text-sm'}
    >
      <p className={kids ? 'kz-nome' : 'font-semibold'}>
        {t('moldaImport.review.title')}: {nome}
      </p>
      <p className="m-0">{t('moldaImport.review.hint')}</p>
      <ul className="m-0 list-disc pl-5">
        {perdas.map((perda) => (
          <li key={perda}>{perda}</li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <PeDaJanela
          principal={
            <Button size="sm" variant="primary" disabled={ocupado} onClick={onAceitar}>
              {t('moldaImport.review.accept')}
            </Button>
          }
          outra={<BotaoDeDesistir onClick={onDesistir} />}
        />
      </div>
    </section>
  )
}
