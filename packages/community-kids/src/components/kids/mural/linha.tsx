import { Cartao, Foto } from '@sistemazero/member-shell/components/kids'
import { Gamepad2, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Uma linha com a arte de um jogo, o estado, o que foi dito sobre ele e o que fazer agora. */
export function LinhaDoJogo({
  capa,
  icone = Gamepad2,
  nome,
  selo,
  ouvir,
  recado,
  acoes,
  children,
  ...dados
}: {
  capa: string | null
  /** O desenho de quando não há arte: uma mensagem do Clube não tem capa. */
  icone?: LucideIcon
  nome: string
  selo: ReactNode
  /** Até o Explorador. */
  ouvir?: ReactNode
  recado?: ReactNode
  acoes?: ReactNode
  /** Embaixo de tudo: o aviso de falha. */
  children?: ReactNode
  'data-pedido'?: string
  'data-aviso'?: string
}) {
  return (
    <Cartao
      como="li"
      {...dados}
      className="flex flex-wrap items-center gap-x-(--fx-vao) gap-y-3 p-3"
    >
      <Foto
        src={capa}
        icone={icone}
        className="aspect-[16/10] w-[11.875rem] flex-none max-sm:w-full"
      />
      <div className="flex min-w-0 flex-[1_1_14rem] flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="flex min-w-0 items-center gap-3">
            <h2 className="kz-nome m-0 min-w-0">{nome}</h2>
            {ouvir}
          </span>
          {selo}
        </div>
        {recado}
      </div>
      {acoes ? <div className="kz-acoes justify-start">{acoes}</div> : null}
      {children}
    </Cartao>
  )
}
