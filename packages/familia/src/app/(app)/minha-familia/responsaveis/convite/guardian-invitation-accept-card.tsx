'use client'

import {
  type GuardianInvitationPreview,
  GuardianInvitationPreviewSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  forgetGuardianInvitation,
  readGuardianInvitation,
} from '@sistemazero/member-shell/lib/guardian-invitation-link'
import { Check, Clock, Minus } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { z } from 'zod'
import { ChildAvatar } from '@/components/familia/child-tone'
import { OQueContinuaSoSeu } from '@/components/familia/convite/o-que-continua-so-seu'
import { Carregando, FalhaParcial, SucessoCalmo, Vazio } from '@/components/familia/estados'
import { apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  criancasDoConvite,
  etiquetaDaLinha,
  juntarNomes,
  linhasDoAceite,
  prazoDoConvite,
  primeiroNome,
  tituloDoConvite,
} from '@/lib/convite-aceite'
import { GUARDIAN_INVITATION_ACCEPT, loginHref } from '@/lib/login-next'
import { GuardianFeedback, guardianErrorCode } from '../guardian-ui'

const GUARDIAN_INVITATION_LOGIN = loginHref(GUARDIAN_INVITATION_ACCEPT)

/**
 * O aceite do convite de outro responsável (vindo do Kids, proposta Família #32): a prévia (quem
 * convidou, a criança, as permissões e o prazo), a confirmação explícita e o aceite pela conta
 * adulta própria. O convite fica só na aba e é esquecido no fim.
 *
 * Mesa da família, lote 7 (prancha `ConviteResponsavel`): "<quem convidou> convidou você para
 * acompanhar <crianças>" com cada criança numa pílula (sem a faixa: quem ainda não acompanha não
 * lê a faixa da criança, então fica o marinho), "O que você vai poder fazer" em linhas Pode / Fica
 * com <quem convidou> (`lib/convite-aceite.ts`), o prazo ("Vale até sexta, 18 de dezembro", fuso
 * de São Paulo) e "O que continua só seu". A leitura, a confirmação e o aceite são os de antes.
 */
export function GuardianInvitationAcceptCard() {
  const [token, setToken] = useState<string | null>(null),
    [preview, setPreview] = useState<GuardianInvitationPreview | null>(null),
    [loading, setLoading] = useState(true),
    [working, setWorking] = useState(false),
    [accepted, setAccepted] = useState<string | null>(null),
    [error, setError] = useState<string | null>(null),
    [acknowledged, setAcknowledged] = useState(false),
    [requestId] = useState(() => crypto.randomUUID()),
    clearStored = useCallback(() => {
      try {
        forgetGuardianInvitation(window.sessionStorage)
      } catch {
        setError('INVITATION_STORAGE_CLEAR')
      }
    }, []),
    finish = useCallback(
      (profileId: string) => {
        setAccepted(profileId)
        setToken(null)
        clearStored()
      },
      [clearStored],
    ),
    load = useCallback(
      async (secret: string, signal?: AbortSignal) => {
        setLoading(true)
        setError(null)
        setPreview(null)
        setAcknowledged(false)
        try {
          const view = GuardianInvitationPreviewSchema.parse(
            await apiSend<unknown>(
              '/api/familia/guardian-invitations/preview',
              'POST',
              { token: secret },
              undefined,
              { signal },
            ),
          )
          if (signal?.aborted) return
          setPreview(view)
          if (view.state === 'accepted') finish(view.profileId)
        } catch (cause) {
          if (!signal?.aborted) setError(guardianErrorCode(cause))
        } finally {
          if (!signal?.aborted) setLoading(false)
        }
      },
      [finish],
    )
  useEffect(() => {
    const controller = new AbortController()
    try {
      const secret = readGuardianInvitation(window.sessionStorage)
      setToken(secret)
      if (secret) void load(secret, controller.signal)
      else setLoading(false)
    } catch {
      setError('STORAGE_UNAVAILABLE')
      setLoading(false)
    }
    return () => controller.abort()
  }, [load])
  async function accept() {
    if (!token || !preview || !acknowledged || working) return
    setWorking(true)
    setError(null)
    try {
      const receipt = z
        .strictObject({
          profileId: IdentityUuidSchema,
          authorizationVersion: z.number().int().positive(),
        })
        .parse(
          await apiSend<unknown>('/api/familia/guardian-invitations/accept', 'POST', {
            token,
            requestId,
          }),
        )
      if (receipt.profileId !== preview.profileId) throw new Error('Unexpected invitation profile')
      finish(receipt.profileId)
    } catch (cause) {
      setError(guardianErrorCode(cause))
    } finally {
      setWorking(false)
    }
  }
  const criancas = preview ? criancasDoConvite(preview) : []
  const nomes = juntarNomes(criancas.map((crianca) => crianca.nome))
  const quem = preview ? primeiroNome(preview.inviterLabel) : ''
  if (accepted)
    return (
      <SucessoCalmo
        nivel={2}
        className="max-w-2xl"
        titulo="Seu acesso está confirmado"
        texto={`Agora você acompanha ${nomes || 'a criança'} com o que o convite permite. Cada criança continua com o mesmo perfil e histórico.`}
        acoes={
          <Link
            className="sz-btn min-h-12 px-6"
            href={`/minha-familia/responsaveis?perfil=${encodeURIComponent(accepted)}`}
          >
            Ver meu acesso
          </Link>
        }
      >
        <GuardianFeedback code={error} loginHref={GUARDIAN_INVITATION_LOGIN} />
      </SucessoCalmo>
    )
  return (
    <div
      className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"
      aria-busy={loading || working}
    >
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col gap-2.5">
          <span className="sz-kicker">Convite</span>
          <h1 className="sz-h1 [overflow-wrap:anywhere]">
            {preview
              ? tituloDoConvite(preview.inviterLabel, criancas)
              : 'Convite para acompanhar crianças'}
          </h1>
          <p className="sz-lead m-0">
            Você entra como segundo adulto da casa, com a sua própria conta e a sua senha.
          </p>
        </div>
        <GuardianFeedback code={error} loginHref={GUARDIAN_INVITATION_LOGIN} />
        {loading ? (
          <Carregando forma="linhas" linhas={3} rotulo="Conferindo o convite e as permissões…" />
        ) : !token ? (
          <Vazio
            cartao
            nivel={2}
            titulo="Abra de novo o link do convite"
            texto="Não encontramos um convite guardado nesta aba. Abra o link enviado por quem convidou para continuar."
          />
        ) : !preview ? (
          <FalhaParcial
            texto="Não deu para conferir este convite agora."
            onTentar={() => void load(token)}
          >
            Confira o e-mail usado para entrar. Um convite retirado ou vencido precisa ser trocado
            por quem convidou.
          </FalhaParcial>
        ) : (
          <>
            <ul aria-label="Crianças do convite" className="m-0 flex list-none flex-wrap gap-3 p-0">
              {criancas.map((crianca) => (
                <li
                  key={crianca.profileId}
                  className="sz-crianca inline-flex items-center gap-2.5 rounded-full bg-(--parte-suave) py-2 pr-4 pl-2"
                >
                  <ChildAvatar name={crianca.nome} band={null} size="sm" />
                  <b className="text-(--parte)">{crianca.nome}</b>
                </li>
              ))}
            </ul>
            <section
              aria-labelledby="convite-pode"
              className="sz-card flex flex-col px-6 pt-5 pb-2"
            >
              <h2 id="convite-pode" className="sz-h3">
                O que você vai poder fazer
              </h2>
              <p className="m-0 mt-1 mb-2 text-muted-foreground text-xs">
                {quem} escolheu isto para você e pode mudar depois.
              </p>
              <ul className="m-0 flex list-none flex-col p-0">
                {linhasDoAceite(criancas).map((linha) => (
                  <li
                    key={linha.permissao}
                    className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1.5 border-border border-t py-3.5 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'sz-ico',
                        linha.estado === 'fica'
                          ? 'bg-(--chao-2) text-muted-foreground'
                          : 'bg-(--ok-suave) text-(--ok)',
                      )}
                    >
                      {linha.estado === 'fica' ? <Minus /> : <Check />}
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <strong>{linha.rotulo}</strong>
                      <span className="text-muted-foreground text-xs">{linha.texto}</span>
                    </span>
                    <span
                      className={cn(
                        'sz-tag col-start-2 justify-self-start sm:col-start-3 sm:justify-self-end',
                        linha.estado === 'fica' ? 'sz-tag-marinho' : 'sz-tag-ok',
                      )}
                    >
                      {etiquetaDaLinha(linha, preview.inviterLabel)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>

      <aside className="flex min-w-0 flex-col gap-4">
        {preview && token ? (
          <section aria-labelledby="convite-aceitar" className="sz-card flex flex-col gap-4 p-6">
            <h2 id="convite-aceitar" className="sz-h3">
              Aceitar o convite
            </h2>
            <p className="sz-flat m-0 flex items-start gap-2.5 px-4 py-3 text-xs">
              <Clock
                aria-hidden="true"
                className="mt-0.5 size-5 flex-none text-(--parte-familia)"
              />
              <span>
                Vale até <b>{prazoDoConvite(preview.expiresAt)}</b>. Depois disso, {quem} gera
                outro.
              </span>
            </p>
            <p className="m-0 text-muted-foreground text-xs">
              Aceitar não cria outra conta para a criança, não compra assinatura e não muda quem
              cuida da cobrança da família.
            </p>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border p-4 text-xs">
              <input
                className="mt-0.5 size-5 shrink-0 accent-primary"
                type="checkbox"
                checked={acknowledged}
                onChange={(event) => setAcknowledged(event.target.checked)}
                disabled={working}
              />
              Conferi quem convidou, as crianças e o que vou poder fazer. Quero aceitar o convite.
            </label>
            <button
              type="button"
              className="sz-btn min-h-12 w-full px-6 disabled:opacity-60"
              disabled={!acknowledged || working}
              onClick={() => void accept()}
            >
              {working ? 'Confirmando…' : 'Aceitar convite'}
            </button>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                className="sz-btn-outline min-h-11 px-4"
                disabled={working}
                onClick={() => void load(token)}
              >
                Atualizar estado
              </button>
              <button
                type="button"
                className="sz-btn-quiet min-h-11 px-4"
                disabled={working}
                onClick={() => {
                  setToken(null)
                  setPreview(null)
                  clearStored()
                }}
              >
                Sair deste convite
              </button>
            </div>
            <p className="m-0 text-muted-foreground text-xs">
              Este link funciona só uma vez e só nesta aba. Não encaminhe para outra pessoa.
            </p>
          </section>
        ) : null}
        <OQueContinuaSoSeu>
          {preview
            ? `${quem} não vê os seus cursos, as suas perguntas nas aulas, os seus rascunhos nem a sua senha. Você também não vê os de ${quem}.`
            : 'Quem convidou não vê os seus cursos, as suas perguntas nas aulas, os seus rascunhos nem a sua senha. Você também não vê os dessa pessoa.'}
        </OQueContinuaSoSeu>
      </aside>
    </div>
  )
}
