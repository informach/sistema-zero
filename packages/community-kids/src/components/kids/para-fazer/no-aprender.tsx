import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Cartao,
  Cartaz,
  desde,
  Grade,
  Ladrilho,
  Selo,
  TituloDaParte,
  VerMais,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  type ParaFazerView,
  paraFazerCount,
  paraFazerHighlights,
} from '@sistemazero/member-shell/lib/para-fazer'
import { CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import { type Pedido, pedidoDe } from '@/lib/pedidos'
import { AjudaDoPedido } from './ajuda-do-pedido'
import { ORIGEM, RecadosDoPedido, SeloDaOrigem, SeloDoEstado } from './selos'

const vozDo = (pedido: Pedido) => [
  `${pedido.de}.`,
  `${pedido.titulo}.`,
  pedido.quando ?? pedido.estadoDito,
]

/** Na Faísca, o desenho de quem pediu em cima e o Ouvir de cada um. */
function PedidoGrande({ pedido }: { pedido: Pedido }) {
  const cartaz = {
    foto: (
      <span className="grid aspect-[16/9] place-items-center rounded-[calc(var(--fx-raio-carta)*0.7)] bg-(--sz-ground)">
        <Ladrilho {...ORIGEM[pedido.origem]} className="[--kz-lado:calc(var(--fx-ladrilho)*1.7)]" />
      </span>
    ),
    selo: <SeloDaOrigem pedido={pedido} />,
    nome: pedido.titulo,
    lado: <ZappyOuvirButton textos={vozDo(pedido)} rotulo={`Ouvir: ${pedido.titulo}`} compacto />,
    children:
      pedido.estado === 'na-escola' ? (
        <div className="flex flex-wrap items-center gap-2">
          <SeloDoEstado pedido={pedido} />
          <AjudaDoPedido titulo={pedido.titulo} />
        </div>
      ) : pedido.detalhe ? (
        <Selo tipo="premio" icone={CalendarDays}>
          {pedido.detalhe}
        </Selo>
      ) : null,
  }
  return pedido.href ? (
    <Cartaz {...cartaz} como={Link} href={pedido.href} prefetch={false} />
  ) : (
    <Cartaz {...cartaz} />
  )
}

/** Do Explorador em diante, o cartão inteiro abre. O que é só da escola não abre e diz onde fazer. */
function PedidoCurto({ pedido }: { pedido: Pedido }) {
  const dentro = (
    <>
      <Ladrilho {...ORIGEM[pedido.origem]} className="[--kz-lado:calc(var(--fx-ladrilho)*2)]" />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <SeloDaOrigem pedido={pedido} />
        <h3 className="kz-nome">{pedido.titulo}</h3>
        {pedido.detalhe ? <p className="kz-apoio">{pedido.detalhe}</p> : null}
        {pedido.estado === 'na-escola' ? (
          <SeloDoEstado pedido={pedido} />
        ) : pedido.detalhe ? null : (
          <p className="kz-apoio">{pedido.estadoDito}</p>
        )}
        <RecadosDoPedido quantos={pedido.recados} />
      </div>
    </>
  )
  const className =
    'flex h-full items-start gap-[calc(var(--fx-vao)*0.55)] p-[calc(var(--fx-vao)*0.5)]'
  return pedido.href ? (
    <Cartao solto como={Link} href={pedido.href} prefetch={false} className={className}>
      {dentro}
    </Cartao>
  ) : (
    <Cartao solto className={className}>
      {dentro}
    </Cartao>
  )
}

/**
 * "Para fazer" no Aprender: o que a escola pediu, o que a família sugeriu e o que ficou pela
 * metade. Até três; no Explorador dois e o número de quantos há. Sem nada, não aparece.
 */
export function ParaFazerNoAprender({
  faixa,
  view,
  cursos,
}: {
  faixa: AgeBand
  view: ParaFazerView
  /** Slug de cada curso da pessoa, para a aula da escola abrir em casa. */
  cursos: ReadonlyMap<string, string>
}) {
  const crianca = !desde(faixa, 'construtor')
  const doExplorador = faixa === 'explorador'
  const visiveis = faixa === 'realizador' ? { ...view, family: null } : view
  const pedidos = paraFazerHighlights(visiveis, doExplorador ? 2 : 3).map((item) =>
    pedidoDe(item, faixa, cursos),
  )
  if (!pedidos.length) return null
  const total = paraFazerCount(visiveis)
  return (
    <section
      aria-labelledby="aprender-para-fazer"
      className="flex min-w-0 flex-col gap-[calc(var(--fx-vao)*0.6)]"
    >
      <TituloDaParte
        id="aprender-para-fazer"
        ouvir={crianca ? ['Para fazer.', ...pedidos.flatMap(vozDo)] : null}
        lado={
          <VerMais como={Link} href="/atividades" prefetch={false}>
            Ver tudo
          </VerMais>
        }
      >
        Para fazer
        {doExplorador ? (
          <Selo tipo="premio" className="ml-2 align-middle">
            {total}
            <span className="kz-so-leitor">{total === 1 ? ' pedido' : ' pedidos'}</span>
          </Selo>
        ) : null}
      </TituloDaParte>
      <Grade
        colunas={pedidos.length === 3 ? 3 : 2}
        noTablet={faixa === 'faisca' && pedidos.length === 3 ? 3 : 2}
      >
        {pedidos.map((pedido) => (
          <li key={pedido.chave} className={cn(!pedido.href && 'opacity-90')}>
            {faixa === 'faisca' ? (
              <PedidoGrande pedido={pedido} />
            ) : (
              <PedidoCurto pedido={pedido} />
            )}
          </li>
        ))}
      </Grade>
    </section>
  )
}
