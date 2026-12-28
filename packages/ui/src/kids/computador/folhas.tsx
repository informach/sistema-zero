'use client'

import { clsx } from 'clsx'
import { type CSSProperties, type KeyboardEvent, type ReactNode, useState } from 'react'

/** Tab entra e sai da grade; as setas andam pelos quadradinhos sem mudar o desenho. */
export function useSetasDaGrade(colunas: number, total: number) {
  const [atual, marcar] = useState(0)
  return (i: number) => ({
    tabIndex: atual === i ? 0 : -1,
    onFocus: () => marcar(i),
    onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      const coluna = i % colunas
      const destino: Record<string, number> = {
        ArrowLeft: coluna > 0 ? i - 1 : i,
        ArrowRight: coluna < colunas - 1 ? i + 1 : i,
        ArrowUp: i - colunas,
        ArrowDown: i + colunas,
        Home: i - coluna,
        End: i - coluna + colunas - 1,
      }
      const j = destino[e.key]
      if (j === undefined) return
      e.preventDefault()
      if (j < 0 || j >= total) return
      const casa = e.currentTarget.parentElement?.children.item(j)
      if (casa instanceof HTMLButtonElement) casa.focus()
    },
  })
}

export interface TintaDoPc {
  nome: string
  cor: string
}

/** O desenho em quadradinhos: para olhar ou, com `onPintar`, para pintar com o dedo. */
export function Quadradinhos({
  rotulo,
  pintura,
  tintas,
  lado,
  onPintar,
  pequeno = false,
}: {
  rotulo: string
  /** Um número por quadradinho: 0 é papel, 1 é a primeira tinta. */
  pintura: string
  tintas: readonly TintaDoPc[]
  lado: number
  onPintar?: (posicao: number) => void
  pequeno?: boolean
}) {
  const casa = useSetasDaGrade(lado, lado * lado)
  const cor = (n: string) => tintas[Number(n) - 1]
  const grade = {
    className: 'kz-quadradinhos',
    'data-pequeno': pequeno || undefined,
    style: { '--kz-lado-da-grade': lado } as CSSProperties,
  }
  if (!onPintar)
    return (
      <div {...grade} role="img" aria-label={rotulo}>
        {[...pintura].map((n, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a casa.
          <i key={i} style={{ background: cor(n)?.cor }} />
        ))}
      </div>
    )
  return (
    <div
      {...grade}
      role="group"
      aria-label={`${rotulo}. Use as setas para andar e Enter para pintar.`}
      onPointerMove={(e) => {
        if (!(e.buttons & 1)) return
        const alvo = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest<HTMLElement>('[data-casa]')
        if (alvo && e.currentTarget.contains(alvo)) onPintar(Number(alvo.dataset.casa))
      }}
    >
      {[...pintura].map((n, i) => (
        <button
          type="button"
          // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a casa.
          key={i}
          {...casa(i)}
          data-casa={i}
          aria-label={`Linha ${Math.floor(i / lado) + 1}, coluna ${(i % lado) + 1}, ${cor(n)?.nome.toLowerCase() ?? 'vazio'}`}
          style={{ background: cor(n)?.cor }}
          onPointerDown={(e) => {
            if (e.button !== 0) return
            // Sem isto, o dedo fica preso na primeira casa e o risco não anda.
            if (e.currentTarget.hasPointerCapture?.(e.pointerId))
              e.currentTarget.releasePointerCapture(e.pointerId)
            onPintar(i)
          }}
          onClick={(e) => {
            // O teclado: o ponteiro já pintou ao encostar.
            if (!e.detail) onPintar(i)
          }}
        />
      ))}
    </div>
  )
}

/** A folha branca do Texto, com o título em cima. */
export const FolhaDoPc = ({
  titulo,
  forte = false,
  children,
}: {
  titulo?: string
  forte?: boolean
  children: ReactNode
}) => (
  <div className="kz-folha-do-pc" data-forte={forte || undefined}>
    <div>
      {titulo ? <h3>{titulo}</h3> : null}
      {children}
    </div>
  </div>
)

/** Um slide: a frase e, ao lado, a figura. A letra acompanha a largura dele. */
export function SlideDoPc({
  texto,
  figura,
  numero,
  vazio,
  className,
}: {
  texto: string
  figura?: ReactNode
  /** O primeiro tem o fundo creme; os outros, azul claro. */
  numero: number
  /** Enquanto não há frase: "Escolha a frase". */
  vazio?: string
  className?: string
}) {
  return (
    <div
      className={clsx('kz-slide-do-pc', className)}
      data-primeiro={numero === 1 || undefined}
      data-comprido={texto.length > 44 || undefined}
    >
      <div>
        <b data-vazio={!texto || undefined}>{texto || vazio}</b>
        {figura ? <span aria-hidden>{figura}</span> : null}
      </div>
    </div>
  )
}

/** Um resultado que o programa calcula na hora: "Volta 10". */
export function SaidaDoPc({
  nome,
  valor,
  cor = 'azul',
  icone,
}: {
  nome: string
  valor: ReactNode
  cor?: 'azul' | 'verde' | 'laranja' | 'roxo' | 'teal'
  icone?: ReactNode
}) {
  return (
    <div className="kz-saida-do-pc" data-cor={cor}>
      {icone}
      <span>
        <small>{nome}</small>
        <output>{valor}</output>
      </span>
    </div>
  )
}
