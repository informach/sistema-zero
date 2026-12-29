import { type ReactNode, useEffect, useRef } from 'react'
import { GuardianFeedback } from '../../src/app/(app)/minha-familia/responsaveis/guardian-ui'
import { ChildAvatar } from '../../src/components/familia/child-tone'
import {
  ConfirmarPagina,
  useConfirmarQueEVoce,
} from '../../src/components/familia/confirmar/confirmar-dialogo'
import { confirmarHref } from '../../src/lib/confirmar'
import { FAMILIA_ROUTES } from '../../src/lib/familia-routes'

/**
 * As cenas do "Confirme que é você" (Mesa da família, lote 7, prancha `Confirmar`) para a prova de
 * navegador das telas de entrada (`tests/mesa-entrada-browser.mjs`): o diálogo ABERTO por cima de
 * um pedaço de Adultos da casa (o aviso do login recente com o botão que pediu) e a página reserva
 * (`/minha-familia/confirmar`, o mesmo componente que a página monta). Sem servidor: as duas rotas
 * da confirmação respondem por um fetch falso, instalado só enquanto a cena está na tela (o resto
 * segue para o fetch de antes). Os nomes são só exemplo, os da prancha.
 */
export type CenaDeConfirmar = { id: string; titulo: string; render: () => ReactNode }

const SESSAO = '22222222-2222-4222-8222-222222222222'

function respostaFalsa(caminho: string): Response | null {
  if (caminho.endsWith('/api/familia/confirmar/codigo'))
    return Response.json({ ok: true, sent: true })
  if (caminho.endsWith('/api/familia/confirmar')) return Response.json({ ok: true })
  return null
}

/** O fetch falso das duas rotas e a sessão do documento que o `sessionFetch` exige. */
function useConfirmacaoFalsa() {
  useEffect(() => {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="sz-session"]')
    const criada = !meta
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'sz-session'
      meta.content = SESSAO
      document.head.append(meta)
    }
    const antes = window.fetch
    window.fetch = Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = input instanceof Request ? input.url : String(input)
        return respostaFalsa(new URL(url, window.location.href).pathname) ?? antes(input, init)
      },
      { preconnect: antes.preconnect },
    )
    return () => {
      window.fetch = antes
      if (criada) meta?.remove()
    }
  }, [])
}

function AdultosDaCasaComODialogo() {
  useConfirmacaoFalsa()
  const confirmar = useConfirmarQueEVoce()
  const pedir = () => confirmar.pedir({ tipo: 'encerrar-acesso-adulto', crianca: 'Theo' })
  const gatilho = useRef<HTMLDivElement>(null)
  // A cena é o diálogo aberto: o foco sai do botão do aviso, como no clique de verdade.
  useEffect(() => {
    gatilho.current?.querySelector<HTMLAnchorElement>('a')?.focus()
    confirmar.pedir({ tipo: 'encerrar-acesso-adulto', crianca: 'Theo' })
  }, [confirmar.pedir])
  return (
    <div className="sz-page flex flex-col gap-4 pt-8 pb-16">
      <h1 className="sz-h1">Adultos da casa</h1>
      <article aria-labelledby="cena-rafael" className="sz-card flex min-w-0 flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center gap-3.5">
          <span aria-hidden className="sz-av">
            R
          </span>
          <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
            <h2 id="cena-rafael" className="sz-h3">
              Rafael Lima
            </h2>
            <span className="text-[0.85rem] text-muted-foreground">
              Acompanha Theo · aceitou o convite em 2 de dezembro
            </span>
          </div>
        </div>
        <p className="flex items-center gap-2 font-bold">
          <ChildAvatar name="Theo" band={null} photoUrl={null} size="sm" />
          Theo
        </p>
        <div ref={gatilho}>
          <GuardianFeedback
            code="PARENT_REAUTH_REQUIRED"
            loginHref={confirmarHref(FAMILIA_ROUTES.responsaveis, 'encerrar-acesso-adulto')}
            onConfirmar={pedir}
          />
        </div>
      </article>
      {confirmar.dialogo}
    </div>
  )
}

export const CENAS_CONFIRMAR: CenaDeConfirmar[] = [
  {
    id: 'confirmar-dialogo',
    titulo: 'Confirme que é você (diálogo sobre Adultos da casa)',
    render: () => <AdultosDaCasaComODialogo />,
  },
  {
    id: 'confirmar-pagina',
    titulo: 'Confirme que é você (página reserva)',
    render: () => <ConfirmarPagina acao="mudar-assinatura" next={FAMILIA_ROUTES.compras} />,
  },
]
