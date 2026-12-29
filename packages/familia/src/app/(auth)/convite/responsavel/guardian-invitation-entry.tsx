'use client'

import { captureGuardianInvitation } from '@sistemazero/member-shell/lib/guardian-invitation-link'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import { CalendarClock, Eye, Users } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useState } from 'react'
import { OQueContinuaSoSeu } from '@/components/familia/convite/o-que-continua-so-seu'
import { Carregando, FalhaParcial, Vazio } from '@/components/familia/estados'
import { GUARDIAN_INVITATION_ACCEPT, loginHref, signupHref } from '@/lib/login-next'

/**
 * Guarda o convite na aba (sessionStorage, até uma hora) e tira o fragmento da barra. Quem já tem
 * conta entra; quem não tem cria a conta de adulto do Família. Nenhum dos dois aceita nada: o aceite
 * é o passo seguinte, com as crianças e as permissões à vista.
 *
 * Mesa da família, lote 7 (prancha `ConviteResponsavel`): o desenho da prancha SEM nomes. A prévia
 * (quem convidou, as crianças, o que vai poder fazer e o prazo) só existe depois de entrar, porque o
 * Auth só a mostra para a conta convidada (decisão da pessoa; nenhum serviço muda). Esta página diz
 * o que a pessoa vai conferir antes de aceitar.
 */
export function GuardianInvitationEntry() {
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'storage-unavailable'>(
    'loading',
  )
  useEffect(() => {
    const hash = window.location.hash
    // O fragmento sai da barra mesmo sem armazenamento; nunca vira parâmetro de URL.
    window.history.replaceState(null, '', window.location.pathname)
    try {
      setState(captureGuardianInvitation(window.sessionStorage, hash) ? 'ready' : 'missing')
    } catch {
      setState('storage-unavailable')
    }
  }, [])
  return (
    <div className="min-h-dvh bg-background">
      <header className="sz-palco">
        <div className="px-4 py-4 sm:px-10">
          <SystemLogo
            system="familia"
            surface="escuro"
            priority
            className="w-[10rem] sm:w-[12rem]"
          />
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-[65rem] items-start gap-7 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-2.5">
            <span className="sz-kicker">Convite</span>
            <h1 className="sz-h1">Convite para acompanhar crianças</h1>
            <p className="sz-lead m-0">
              Você entra como segundo adulto da casa, com a sua própria conta e a sua senha.
            </p>
          </div>
          <section
            aria-labelledby="convite-antes"
            className="sz-card flex flex-col gap-1 px-6 pt-5 pb-2"
          >
            <h2 id="convite-antes" className="sz-h3">
              O que você confere antes de aceitar
            </h2>
            <p className="m-0 mb-2 text-muted-foreground text-xs">
              Depois de entrar, aparece tudo aqui. Nada é aceito sem você marcar e confirmar.
            </p>
            <Linha icone={<Users />}>Quem convidou e as crianças do convite.</Linha>
            <Linha icone={<Eye />}>
              O que você vai poder fazer e o que fica com quem convidou.
            </Linha>
            <Linha icone={<CalendarClock />}>Até quando o convite vale.</Linha>
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <section aria-labelledby="convite-aceitar" className="sz-card flex flex-col gap-4 p-6">
            <h2 id="convite-aceitar" className="sz-h3">
              Aceitar o convite
            </h2>
            {state === 'loading' ? (
              <Carregando forma="linhas" linhas={2} rotulo="Preparando o seu convite…" />
            ) : state === 'missing' ? (
              <Vazio
                nivel="p"
                titulo="Não encontramos um convite válido nesta aba."
                texto="Abra de novo o link enviado por quem convidou. Se o convite venceu ou foi retirado, peça um novo link."
                acao={{ rotulo: 'Entrar na minha conta', href: '/login' }}
              />
            ) : state === 'storage-unavailable' ? (
              <div role="alert">
                <FalhaParcial
                  texto="Este navegador não conseguiu guardar o convite durante a entrada."
                  tentar={false}
                >
                  Permita o armazenamento da sessão para este site e abra o link de novo. O convite
                  não foi aceito.
                </FalhaParcial>
              </div>
            ) : (
              <>
                <p className="m-0 text-muted-foreground text-xs">
                  Entre com o e-mail que recebeu o convite.
                </p>
                <Link
                  href={loginHref(GUARDIAN_INVITATION_ACCEPT)}
                  className="sz-btn min-h-12 w-full"
                >
                  Continuar com a minha conta
                </Link>
                <Link
                  href={signupHref(GUARDIAN_INVITATION_ACCEPT)}
                  className="sz-btn-outline min-h-12 w-full"
                >
                  Criar a minha conta
                </Link>
                <p className="m-0 text-muted-foreground text-xs">
                  Não é preciso assinar nada. Este link funciona só uma vez e só nesta aba. Não
                  encaminhe para outra pessoa.
                </p>
              </>
            )}
          </section>
          <OQueContinuaSoSeu>
            Quem convidou não vê os seus cursos, as suas perguntas nas aulas, os seus rascunhos nem
            a sua senha. Você também não vê os dessa pessoa.
          </OQueContinuaSoSeu>
        </aside>
      </main>
    </div>
  )
}

function Linha({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return (
    <p className="m-0 flex items-center gap-3.5 border-border border-t py-3">
      <span aria-hidden="true" className="sz-ico sz-parte-familia">
        {icone}
      </span>
      <span className="min-w-0">{children}</span>
    </p>
  )
}
