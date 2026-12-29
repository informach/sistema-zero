'use client'

import {
  type ComponentPropsWithoutRef,
  type PointerEvent,
  type ReactNode,
  useRef,
  useState,
} from 'react'

/** Um risco: os pontos por onde o lápis passou, na medida do papel. */
export type Risco = readonly (readonly [number, number])[]

type Papel = Readonly<{ largura: number; altura: number }>

const FIGURA: Papel = { largura: 520, altura: 300 }

const caminho = (risco: Risco) =>
  risco.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ') +
  (risco.length === 1 ? ' l0.1 0' : '')

/** O lápis em cima de um papel: o risco começa ao tocar, segue o dedo e termina ao soltar. */
function useLapis({ largura, altura }: Papel, ligado: boolean, onRisco?: (risco: Risco) => void) {
  const [atual, setAtual] = useState<Risco | null>(null)
  const agora = useRef<Risco | null>(null)
  const mudar = (risco: Risco | null) => {
    agora.current = risco
    setAtual(risco)
  }
  const soltar = () => {
    const feito = agora.current
    if (!feito) return
    mudar(null)
    onRisco?.(feito)
  }
  const ponto = (e: PointerEvent<SVGSVGElement>): readonly [number, number] => {
    const r = e.currentTarget.getBoundingClientRect()
    return [
      Math.round(((e.clientX - r.left) / (r.width || largura)) * largura),
      Math.round(((e.clientY - r.top) / (r.height || altura)) * altura),
    ]
  }
  const papel: ComponentPropsWithoutRef<'svg'> = {
    viewBox: `0 0 ${largura} ${altura}`,
    onPointerDown: (e) => {
      if (!ligado) return
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId)
      } catch {
        // Sem captura (navegador antigo): o risco termina ao sair do papel.
      }
      mudar([ponto(e)])
    },
    onPointerMove: (e) => {
      const risco = agora.current
      const ultimo = risco?.[risco.length - 1]
      if (!risco || !ultimo) return
      const novo = ponto(e)
      if (Math.abs(novo[0] - ultimo[0]) + Math.abs(novo[1] - ultimo[1]) >= 4)
        mudar([...risco, novo])
    },
    onPointerUp: soltar,
    onPointerCancel: soltar,
    onPointerLeave: soltar,
  }
  return { atual, papel }
}

function Riscos({ riscos, atual }: { riscos: readonly Risco[]; atual: Risco | null }) {
  return (atual ? [...riscos, atual] : riscos).map((risco, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: os riscos só crescem
    <path key={i} d={caminho(risco)} vectorEffect="non-scaling-stroke" />
  ))
}

/**
 * A figura da questão com um papel transparente por cima: ligado, o mouse, a caneta ou o dedo
 * riscam. Quem chama guarda os riscos e os botões de parar e de apagar.
 */
export function FiguraParaRiscar({
  riscando = false,
  riscos = [],
  onRisco,
  menor = false,
  children,
  ...resto
}: {
  riscando?: boolean
  riscos?: readonly Risco[]
  /** Um risco terminou. Sem ele a figura é só para ver. */
  onRisco?: (risco: Risco) => void
  /** Na correção, para as alternativas caberem embaixo. */
  menor?: boolean
  children: ReactNode
} & Omit<ComponentPropsWithoutRef<'div'>, 'children'>) {
  const { atual, papel } = useLapis(FIGURA, riscando, onRisco)
  return (
    <div
      {...resto}
      className="kz-riscavel"
      data-riscando={riscando || undefined}
      data-menor={menor || undefined}
    >
      {children}
      {onRisco ? (
        <svg
          {...papel}
          preserveAspectRatio="none"
          role={riscando ? 'img' : undefined}
          aria-label={riscando ? 'Área de rascunho sobre a figura' : undefined}
          aria-hidden={riscando ? undefined : true}
          data-rabisco={riscando ? 'ligado' : 'desligado'}
        >
          <Riscos riscos={riscos} atual={atual} />
        </svg>
      ) : null}
    </div>
  )
}

/**
 * Um papel em branco para desenhar a resposta. O desenho guardado em outro dia aparece no lugar dos
 * riscos; para mudar, quem chama oferece apagar.
 */
export function PapelDeDesenho({
  rotulo,
  largura,
  altura,
  riscos,
  onRisco,
  guardado,
  legenda,
  desligado = false,
  ...resto
}: {
  /** "Área para desenhar a explicação". */
  rotulo: string
  /** A medida do desenho que vai ser guardado. */
  largura: number
  altura: number
  riscos: readonly Risco[]
  onRisco: (risco: Risco) => void
  guardado?: { src: string; nome: string } | null
  /** Embaixo, dentro do papel: "Desenhe com o mouse ou o dedo". */
  legenda?: ReactNode
  desligado?: boolean
} & Omit<ComponentPropsWithoutRef<'svg'>, 'children'>) {
  const ligado = !desligado && !guardado
  const { atual, papel } = useLapis({ largura, altura }, ligado, onRisco)
  return (
    <div className="kz-papel" style={{ aspectRatio: `${largura} / ${altura}` }}>
      {guardado ? <img src={guardado.src} alt={guardado.nome} /> : null}
      <svg
        {...resto}
        {...papel}
        role="img"
        aria-label={rotulo}
        data-rabisco={ligado ? 'ligado' : 'desligado'}
      >
        <Riscos riscos={riscos} atual={atual} />
      </svg>
      {legenda ? <span aria-hidden>{legenda}</span> : null}
    </div>
  )
}
