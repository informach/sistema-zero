import { dinheiro as brl } from '@sistemazero/core/activity-games/oficina'
import { ArrowRight, Info, Minus, Plus, X } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef } from 'react'
import { Botao } from '../../botao'
export function Modal({
  titulo,
  children,
  fechar,
}: {
  titulo: string
  children: ReactNode
  fechar: () => void
}) {
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={fechar}
      onClick={(e) => {
        if (e.target === ref.current) fechar()
      }}
      aria-labelledby={id}
    >
      <div className="folha">
        <div className="entre">
          <h2 id={id}>{titulo}</h2>
          <button type="button" className="ferramenta" aria-label="Fechar" onClick={fechar}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Controle({
  nome,
  valor,
  mudar,
  min,
  max,
  passo = 1,
  moeda = false,
  icone,
  apoio,
}: {
  nome: string
  valor: number
  mudar: (n: number) => void
  min: number
  max: number
  passo?: number
  moeda?: boolean
  icone: ReactNode
  apoio?: string
}) {
  return (
    <div className="controle">
      <div className="rotulo">
        {icone}
        <div>
          <strong>{nome}</strong>
          {apoio && <small>{apoio}</small>}
        </div>
      </div>
      <div className="contador">
        <button
          type="button"
          aria-label={`Diminuir ${nome}`}
          onClick={() => mudar(valor - passo)}
          disabled={valor <= min}
        >
          <Minus />
        </button>
        <output aria-label={nome}>{moeda ? brl(valor) : valor}</output>
        <button
          type="button"
          aria-label={`Aumentar ${nome}`}
          onClick={() => mudar(valor + passo)}
          disabled={valor >= max}
        >
          <Plus />
        </button>
      </div>
    </div>
  )
}
export function Linha({
  nome,
  valor,
  destaque = '',
  ajuda,
}: {
  nome: string
  valor: ReactNode
  destaque?: string
  ajuda?: () => void
}) {
  return (
    <div className={`linha ${destaque}`}>
      <span>
        {nome}
        {ajuda && (
          <button type="button" aria-label={`Entender ${nome}`} className="info" onClick={ajuda}>
            <Info />
          </button>
        )}
      </span>
      <strong>{valor}</strong>
    </div>
  )
}

export function Avancar({ children, acao }: { children: string; acao: () => void }) {
  return (
    <Botao cheio grande papel="seguir" icone={ArrowRight} iconeNoFim onClick={acao}>
      {children}
    </Botao>
  )
}
