'use client'

import {
  GuardedProfilePageSchema,
  type GuardedProfileSummary,
  type ProfileGuardianPermission,
} from '@sistemazero/core/family-identity'
import {
  type GuardianManagementView,
  GuardianManagementViewSchema,
  type IssueGuardianInvitation,
} from '@sistemazero/core/family-identity/guardian-management'
import { guardianInvitationLink } from '@sistemazero/member-shell/lib/guardian-invitation-link'
import { Copy } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  GuardianFeedback,
  guardianErrorCode,
} from '@/app/(app)/minha-familia/responsaveis/guardian-ui'
import { ChildAvatar } from '@/components/familia/child-tone'
import { useConfirmarQueEVoce } from '@/components/familia/confirmar/confirmar-dialogo'
import { FalhaParcial, SucessoCalmo } from '@/components/familia/estados'
import { apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import { type AcaoDeConfirmar, confirmarHref as paginaDeConfirmar } from '@/lib/confirmar'
import {
  comandoDoConvite,
  diaPorExtenso,
  emitirConvite,
  PERMISSOES_DA_GRADE,
  permissoesEmComum,
} from '@/lib/convite-de-adulto'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { juntarNomes } from '@/lib/home-summary'
import { CabecalhoDaFamilia } from './cabecalho'

type Guardian = GuardianManagementView['guardians'][number]
type Invitation = GuardianManagementView['invitations'][number]
/** `null` = a leitura desta criança falhou. */
type Views = Readonly<Record<string, GuardianManagementView | null>>

interface LinhaDoAdulto {
  profile: GuardedProfileSummary
  guardian: Guardian
}
interface Adulto {
  userId: string
  label: string
  aceitouEm: string | null
  linhas: LinhaDoAdulto[]
}

/** A página reserva do "Confirme que é você" (sem JavaScript); com ele, o diálogo abre no lugar. */
const confirmarHref = (profileId: string | null, acao?: AcaoDeConfirmar | null) =>
  paginaDeConfirmar(
    profileId ? `${FAMILIA_ROUTES.responsaveis}?perfil=${profileId}` : FAMILIA_ROUTES.responsaveis,
    acao,
  )

/** O erro de uma escrita: onde aparece, a criança e a ação (para o "Você pediu" do diálogo). */
type ErroDaEscrita = {
  code: string
  perfil: string | null
  onde: string
  acao?: AcaoDeConfirmar | null
}

const ESTADO: Record<Guardian['state'], { texto: string; classe: string }> = {
  active: { texto: 'Com acesso', classe: 'sz-tag-ok' },
  pending: { texto: 'Entrando', classe: 'sz-tag-atencao' },
  revoked: { texto: 'Acesso encerrado', classe: '' },
}

/**
 * Adultos da casa (Mesa da família, lote 3, 16/12/2026; prancha Responsaveis): quem cuida de cada
 * criança e o que pode fazer, numa grade por criança, com "Encerrar o acesso" confirmado na própria
 * linha; e, ao lado, o convite com a escolha das crianças e das permissões, o link que aparece uma
 * vez e os convites que esperam. A escrita é a de sempre: `PATCH` e `DELETE`
 * `/api/familia/children/:id/guardians/:userId`, `POST /api/familia/guardian-invitations` e
 * `POST /api/familia/guardian-invitations/:id/withdraw`, cada pedido com o próprio `requestId`,
 * repetido igual quando a resposta se perde.
 */
export function AdultosDaCasa({
  userId,
  initialProfileId,
}: {
  userId: string
  initialProfileId: string | null
}) {
  const [perfis, setPerfis] = useState<GuardedProfileSummary[] | null>(null),
    [cursor, setCursor] = useState<string | null>(null),
    [erroLista, setErroLista] = useState<string | null>(null),
    [views, setViews] = useState<Views>({}),
    [working, setWorking] = useState(false),
    [erro, setErro] = useState<ErroDaEscrita | null>(null),
    [aviso, setAviso] = useState<string | null>(null),
    vivo = useRef(true)
  // Mesa da família, lote 7: o login recente abre o "Confirme que é você" por cima da tela.
  const confirmar = useConfirmarQueEVoce()
  const pedirConfirmacao = (alvo: ErroDaEscrita | null) =>
    confirmar.pedir(
      {
        tipo: alvo?.acao ?? null,
        crianca: perfis?.find((item) => item.profileId === alvo?.perfil)?.label ?? null,
      },
      () => setErro((atual) => (atual?.code === 'PARENT_REAUTH_REQUIRED' ? null : atual)),
    )
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])

  const lerCriancas = useCallback(async (ids: readonly string[]) => {
    const lidas = await Promise.all(
      ids.map(async (id) => {
        try {
          const view = GuardianManagementViewSchema.parse(
            await apiGet<unknown>(`/api/familia/children/${id}/guardians`),
          )
          return [id, view.profileId === id ? view : null] as const
        } catch {
          return [id, null] as const
        }
      }),
    )
    if (vivo.current) setViews((anteriores) => ({ ...anteriores, ...Object.fromEntries(lidas) }))
  }, [])

  const lerLista = useCallback(
    async (after: string | null) => {
      setErroLista(null)
      try {
        const query = after ? `?after=${encodeURIComponent(after)}` : ''
        const page = GuardedProfilePageSchema.parse(
          await apiGet<unknown>(`/api/familia/guardians${query}`),
        )
        if (!vivo.current) return
        setPerfis((anteriores) =>
          after
            ? [
                ...new Map(
                  [...(anteriores ?? []), ...page.profiles].map((profile) => [
                    profile.profileId,
                    profile,
                  ]),
                ).values(),
              ]
            : [...page.profiles],
        )
        setCursor(page.nextCursor)
        await lerCriancas(page.profiles.filter(decide).map((profile) => profile.profileId))
      } catch (cause) {
        if (vivo.current) setErroLista(guardianErrorCode(cause))
      }
    },
    [lerCriancas],
  )
  useEffect(() => {
    void lerLista(null)
  }, [lerLista])

  const geridas = useMemo(() => (perfis ?? []).filter(decide), [perfis])
  const acompanhadas = useMemo(() => (perfis ?? []).filter((profile) => !decide(profile)), [perfis])
  const adultos = useMemo(() => adultosDe(geridas, views, userId), [geridas, views, userId])
  const voce = useMemo(() => {
    for (const profile of geridas) {
      const label = views[profile.profileId]?.guardians.find((row) => row.userId === userId)?.label
      if (label) return label
    }
    return null
  }, [geridas, views, userId])
  const falharam = geridas.filter((profile) => views[profile.profileId] === null)

  if (perfis === null)
    return (
      <Moldura>
        {erroLista ? (
          <Falhou
            onRetry={() => void lerLista(null)}
            code={erroLista}
            onConfirmar={() =>
              confirmar.pedir({ tipo: null }, () => {
                void lerLista(null)
              })
            }
          />
        ) : (
          <p role="status" className="text-muted-foreground">
            Conferindo as crianças que você acompanha…
          </p>
        )}
        {confirmar.dialogo}
      </Moldura>
    )
  if (!perfis.length)
    return (
      <Moldura>
        <section className="sz-card flex flex-col gap-3 p-5">
          <h2 className="sz-h2">Como acompanhar uma criança por convite</h2>
          <p className="text-muted-foreground">
            Abra o link que o responsável enviou e entre com o e-mail que recebeu o convite. Você
            pode acompanhar a criança sem contratar outra assinatura.
          </p>
        </section>
      </Moldura>
    )

  async function executar(
    onde: string,
    perfil: string | null,
    acao: () => Promise<void>,
    pedido: AcaoDeConfirmar | null = null,
  ): Promise<boolean> {
    if (working) return false
    setWorking(true)
    setErro(null)
    setAviso(null)
    try {
      await acao()
      return true
    } catch (cause) {
      if (vivo.current) setErro({ code: guardianErrorCode(cause), perfil, onde, acao: pedido })
      return false
    } finally {
      if (vivo.current) setWorking(false)
    }
  }

  return (
    <Moldura>
      {aviso ? (
        <p role="status" className="sz-linha-ok px-4 py-3 font-bold">
          {aviso}
        </p>
      ) : null}
      {erro?.onde === 'pagina' ? (
        <GuardianFeedback
          code={erro.code}
          loginHref={confirmarHref(erro.perfil, erro.acao)}
          onConfirmar={() => pedirConfirmacao(erro)}
        />
      ) : null}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="flex min-w-0 flex-col gap-5">
          {geridas.length ? (
            <section className="sz-card flex flex-wrap items-center gap-3.5 p-5">
              <span aria-hidden className="sz-av bg-(--estrela) text-(--parte-conta)">
                {(voce ?? 'V').charAt(0).toUpperCase()}
              </span>
              <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
                <h2 className="sz-h3">{voce ? `${voce} · você` : 'Você'}</h2>
                <span className="text-[0.85rem] text-muted-foreground">
                  Responsável principal de {juntarNomes(geridas.map((item) => item.label))}.
                  Gerencia o perfil e escolhe as permissões dos outros adultos.
                </span>
              </div>
              <span className="sz-tag sz-tag-marinho">Principal</span>
            </section>
          ) : null}
          {falharam.length ? (
            <section className="sz-card p-5">
              <FalhaParcial
                texto={`Não deu para ler agora quem cuida de ${juntarNomes(falharam.map((item) => item.label))}.`}
                onTentar={() => void lerCriancas(falharam.map((item) => item.profileId))}
              />
            </section>
          ) : null}
          {adultos.map((adulto) => (
            <CartaoDoAdulto
              key={adulto.userId}
              adulto={adulto}
              working={working}
              erro={erro?.onde === adulto.userId ? erro : null}
              onConfirmar={pedirConfirmacao}
              executar={executar}
              depois={async (mensagem, ids) => {
                setAviso(mensagem)
                await lerCriancas(ids)
              }}
              conflito={async (ids) => lerCriancas(ids)}
            />
          ))}
          {acompanhadas.map((profile) => (
            <section key={profile.profileId} className="sz-card flex flex-col gap-3 p-5">
              <h2 className="sz-h3">Seu acesso a {profile.label}</h2>
              <p className="text-[0.85rem] text-muted-foreground">
                Você acompanha este perfil por convite. Só o responsável principal pode convidar ou
                retirar outros adultos.
              </p>
              <ul className="flex list-none flex-wrap gap-2 p-0">
                {PERMISSOES_DA_GRADE.filter((item) =>
                  profile.guardian.permissions.includes(item.permissao),
                ).map((item) => (
                  <li key={item.permissao} className="sz-tag sz-tag-azul whitespace-normal">
                    {item.rotulo}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {cursor ? (
            <button
              type="button"
              className="sz-btn-outline self-start"
              disabled={working}
              onClick={() => void lerLista(cursor)}
            >
              Carregar mais crianças
            </button>
          ) : null}
          <section className="sz-flat sz-parte-conta flex flex-col gap-1.5 bg-(--parte-suave) p-5">
            <h2 className="sz-h3">O que fica só com cada adulto</h2>
            <p className="text-[0.9rem]">
              Cada adulto entra com a própria conta e a própria senha. Os cursos, os recados e o que
              cada um cria são só de quem é dono. O convite não transfere a gestão financeira, não
              compra um plano e não cria outro perfil para a criança.
            </p>
          </section>
        </div>
        {geridas.length ? (
          <Convite
            ocupado={adultos.some((a) =>
              a.linhas.some(({ guardian }) => guardian.state !== 'revoked'),
            )}
            geridas={geridas}
            views={views}
            initialProfileId={initialProfileId}
            working={working}
            erro={erro?.onde === 'convite' ? erro : null}
            onConfirmar={pedirConfirmacao}
            executar={executar}
            depois={async (mensagem, ids) => {
              if (mensagem) setAviso(mensagem)
              await lerCriancas(ids)
            }}
          />
        ) : null}
      </div>
      {confirmar.dialogo}
    </Moldura>
  )
}

/** A criança em que a pessoa decide: principal com `manage_consents`. */
function decide(profile: GuardedProfileSummary) {
  return (
    profile.guardian.role === 'principal' &&
    profile.guardian.permissions.includes('manage_consents')
  )
}

function adultosDe(
  geridas: readonly GuardedProfileSummary[],
  views: Views,
  userId: string,
): Adulto[] {
  const porPessoa = new Map<string, Adulto>()
  for (const profile of geridas)
    for (const guardian of views[profile.profileId]?.guardians ?? []) {
      if (guardian.userId === userId) continue
      const adulto = porPessoa.get(guardian.userId) ?? {
        userId: guardian.userId,
        label: guardian.label,
        aceitouEm: null,
        linhas: [],
      }
      const aceite = guardian.acceptedAt ?? null
      porPessoa.set(guardian.userId, {
        ...adulto,
        aceitouEm:
          aceite && (!adulto.aceitouEm || aceite < adulto.aceitouEm) ? aceite : adulto.aceitouEm,
        linhas: [...adulto.linhas, { profile, guardian }],
      })
    }
  return [...porPessoa.values()]
}

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <div className="sz-page flex flex-col gap-6 pt-6 pb-16 md:pt-8">
      <CabecalhoDaFamilia
        atual="Adultos da casa"
        titulo="Adultos da casa"
        lead="Cada adulto entra com a própria conta. O responsável principal escolhe quem acompanha cada criança e o que essa pessoa pode fazer."
      />
      {children}
    </div>
  )
}

function Falhou({
  code,
  onRetry,
  onConfirmar,
}: {
  code: string
  onRetry: () => void
  onConfirmar: () => void
}) {
  return (
    <section className="sz-card flex flex-col gap-3 p-5">
      <FalhaParcial onTentar={onRetry} />
      <GuardianFeedback code={code} loginHref={confirmarHref(null)} onConfirmar={onConfirmar} />
    </section>
  )
}

type Executar = (
  onde: string,
  perfil: string | null,
  acao: () => Promise<void>,
  pedido?: AcaoDeConfirmar | null,
) => Promise<boolean>

function CartaoDoAdulto({
  adulto,
  working,
  erro,
  onConfirmar,
  executar,
  depois,
  conflito,
}: {
  adulto: Adulto
  working: boolean
  erro: ErroDaEscrita | null
  onConfirmar: (erro: ErroDaEscrita | null) => void
  executar: Executar
  depois: (mensagem: string, ids: string[]) => Promise<void>
  conflito: (ids: string[]) => Promise<void>
}) {
  const titulo = useId()
  const ativas = adulto.linhas.filter((linha) => linha.guardian.state !== 'revoked')
  const companheiro = ativas.filter((linha) => linha.guardian.role === 'companion')
  const [edicao, setEdicao] = useState<Record<string, ProfileGuardianPermission[]>>({})
  // Um `requestId` por mudança: repetir depois de uma resposta perdida manda o MESMO pedido.
  const pedidos = useRef(new Map<string, string>())
  const [confirmando, setConfirmando] = useState(false)
  const idDe = (chave: string) => {
    const atual = pedidos.current.get(chave)
    if (atual) return atual
    const novo = crypto.randomUUID()
    pedidos.current.set(chave, novo)
    return novo
  }
  const permissoesDe = (linha: LinhaDoAdulto) =>
    edicao[linha.profile.profileId] ?? [...linha.guardian.permissions]
  const mudadas = companheiro.filter((linha) => {
    const agora = permissoesDe(linha)
    return (
      agora.length !== linha.guardian.permissions.length ||
      agora.some((item) => !linha.guardian.permissions.includes(item))
    )
  })
  const ids = adulto.linhas.map((linha) => linha.profile.profileId)
  const primeiro = companheiro[0]?.profile.profileId ?? ids[0] ?? null
  const estado = ativas.length
    ? (ativas.find((linha) => linha.guardian.state === 'active') ?? ativas[0])?.guardian.state
    : 'revoked'

  async function salvar() {
    if (!mudadas.length || mudadas.some((linha) => !permissoesDe(linha).length)) return
    const ok = await executar(
      adulto.userId,
      mudadas[0]?.profile.profileId ?? null,
      async () => {
        for (const linha of mudadas) {
          const chave = `permissoes:${linha.profile.profileId}:${linha.guardian.authorizationVersion}`
          try {
            await apiSend(
              `/api/familia/children/${linha.profile.profileId}/guardians/${adulto.userId}`,
              'PATCH',
              {
                permissions: permissoesDe(linha),
                expectedVersion: linha.guardian.authorizationVersion,
                requestId: idDe(chave),
              },
            )
            pedidos.current.delete(chave)
          } catch (cause) {
            if (guardianErrorCode(cause) === 'GUARDIAN_VERSION_CONFLICT') {
              setEdicao({})
              await conflito(ids)
            }
            throw cause
          }
        }
      },
      'mudar-permissoes',
    )
    if (!ok) return
    setEdicao({})
    await depois(`O que ${adulto.label} pode fazer foi atualizado. O acesso continua.`, ids)
  }

  async function encerrar() {
    const ok = await executar(
      adulto.userId,
      primeiro,
      async () => {
        for (const linha of companheiro) {
          const chave = `encerrar:${linha.profile.profileId}:${linha.guardian.authorizationVersion}`
          try {
            await apiSend(
              `/api/familia/children/${linha.profile.profileId}/guardians/${adulto.userId}`,
              'DELETE',
              { expectedVersion: linha.guardian.authorizationVersion, requestId: idDe(chave) },
            )
            pedidos.current.delete(chave)
          } catch (cause) {
            if (guardianErrorCode(cause) === 'GUARDIAN_VERSION_CONFLICT') await conflito(ids)
            throw cause
          }
        }
      },
      'encerrar-acesso-adulto',
    )
    if (!ok) return
    setConfirmando(false)
    await depois(
      `O acesso de ${adulto.label} foi encerrado. O perfil, os trabalhos e o histórico das crianças continuam.`,
      ids,
    )
  }

  return (
    <article aria-labelledby={titulo} className="sz-card flex min-w-0 flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center gap-3.5">
        <span aria-hidden className="sz-av">
          {adulto.label.trim().charAt(0).toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
          <h2 id={titulo} className="sz-h3 [overflow-wrap:anywhere]">
            {adulto.label}
          </h2>
          {adulto.linhas.length || adulto.aceitouEm ? (
            <span className="text-[0.85rem] text-muted-foreground">
              {[
                adulto.linhas.length
                  ? `Acompanha ${juntarNomes(adulto.linhas.map((linha) => linha.profile.label))}`
                  : null,
                adulto.aceitouEm
                  ? `${adulto.linhas.length ? 'aceitou' : 'Aceitou'} o convite em ${diaPorExtenso(adulto.aceitouEm)}`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          ) : null}
        </div>
        {estado ? (
          <span className={cn('sz-tag', ESTADO[estado].classe)}>{ESTADO[estado].texto}</span>
        ) : null}
      </div>
      <div className="flex flex-col gap-2">
        <div
          aria-hidden
          className="grid grid-cols-[7.5rem_repeat(4,minmax(0,1fr))] gap-2 font-bold text-[0.85rem] text-muted-foreground max-md:hidden"
        >
          <span>Criança</span>
          {PERMISSOES_DA_GRADE.map((item) => (
            <span key={item.permissao}>{item.rotulo}</span>
          ))}
        </div>
        {adulto.linhas.map((linha) => {
          const fechada =
            linha.guardian.state === 'revoked' || linha.guardian.role !== 'companion' || working
          return (
            <fieldset
              key={linha.profile.profileId}
              className="grid items-center gap-2 border-border border-t pt-2 md:grid-cols-[7.5rem_repeat(4,minmax(0,1fr))]"
            >
              <legend className="contents">
                <b className="flex items-center gap-2 [overflow-wrap:anywhere]">
                  <ChildAvatar name={linha.profile.label} band={null} photoUrl={null} size="sm" />
                  {linha.profile.label}
                </b>
              </legend>
              {PERMISSOES_DA_GRADE.map((item) => {
                const minha = linha.profile.guardian.permissions.includes(item.permissao)
                return (
                  <label
                    key={item.permissao}
                    className="flex min-h-11 items-center gap-2.5 text-[0.9rem]"
                  >
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-(--primary)"
                      checked={permissoesDe(linha).includes(item.permissao)}
                      disabled={fechada || !minha}
                      onChange={(event) =>
                        setEdicao((anterior) => ({
                          ...anterior,
                          [linha.profile.profileId]: event.target.checked
                            ? [...permissoesDe(linha), item.permissao]
                            : permissoesDe(linha).filter((value) => value !== item.permissao),
                        }))
                      }
                    />
                    <span className="md:sr-only">{item.rotulo}</span>
                    <span aria-hidden className="max-md:hidden">
                      {permissoesDe(linha).includes(item.permissao) ? 'Sim' : 'Não'}
                    </span>
                  </label>
                )
              })}
            </fieldset>
          )
        })}
      </div>
      {mudadas.some((linha) =>
        linha.guardian.permissions.some((item) => !permissoesDe(linha).includes(item)),
      ) ? (
        <p className="text-[0.85rem] text-muted-foreground">
          Tirar uma permissão pede que essa pessoa decida de novo as autorizações que já tinha dado.
        </p>
      ) : null}
      {erro && !confirmando ? (
        <GuardianFeedback
          code={erro.code}
          loginHref={confirmarHref(erro.perfil, erro.acao)}
          onConfirmar={() => onConfirmar(erro)}
        />
      ) : null}
      {companheiro.length ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="sz-btn"
            disabled={working || !mudadas.length}
            onClick={() => void salvar()}
          >
            Salvar o que {adulto.label} pode fazer
          </button>
          {confirmando ? null : (
            <button
              type="button"
              className="sz-btn-danger min-h-11 px-4 text-[0.85rem]"
              disabled={working}
              onClick={() => setConfirmando(true)}
            >
              Encerrar o acesso de {adulto.label}
            </button>
          )}
        </div>
      ) : null}
      {confirmando ? (
        <div className="flex flex-col gap-3 rounded-[14px] bg-(--erro-suave) p-4">
          <b>Encerrar o acesso de {adulto.label}?</b>
          <p className="text-[0.9rem]">
            {adulto.label} deixa de ver {juntarNomes(companheiro.map((item) => item.profile.label))}
            . O perfil, os trabalhos e o histórico das crianças continuam.
          </p>
          {erro ? (
            <GuardianFeedback
              code={erro.code}
              loginHref={confirmarHref(erro.perfil, erro.acao)}
              onConfirmar={() => onConfirmar(erro)}
            />
          ) : null}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="sz-btn-danger"
              disabled={working}
              onClick={() => void encerrar()}
            >
              Encerrar o acesso
            </button>
            <button
              type="button"
              className="sz-btn-quiet"
              disabled={working}
              onClick={() => setConfirmando(false)}
            >
              Agora não
            </button>
          </div>
        </div>
      ) : null}
    </article>
  )
}

function Convite({
  ocupado,
  geridas,
  views,
  initialProfileId,
  working,
  erro,
  onConfirmar,
  executar,
  depois,
}: {
  ocupado: boolean
  geridas: readonly GuardedProfileSummary[]
  views: Views
  initialProfileId: string | null
  working: boolean
  erro: ErroDaEscrita | null
  onConfirmar: (erro: ErroDaEscrita | null) => void
  executar: Executar
  depois: (mensagem: string | null, ids: string[]) => Promise<void>
}) {
  const ids = { email: useId(), link: useId(), titulo: useId() }
  // O link do convite leva à entrada deste app (`/convite/responsavel`).
  const [origem, setOrigem] = useState<string | null>(null)
  useEffect(() => setOrigem(window.location.origin), [])
  const inicial =
    geridas.find((item) => item.profileId === initialProfileId)?.profileId ??
    geridas[0]?.profileId ??
    ''
  const [criancas, setCriancas] = useState<string[]>(inicial ? [inicial] : [])
  const [email, setEmail] = useState('')
  const [permissoes, setPermissoes] = useState<ProfileGuardianPermission[]>(['read_progress'])
  const [troca, setTroca] = useState<{ invitation: Invitation; profileId: string } | null>(null)
  const [pendente, setPendente] = useState<IssueGuardianInvitation | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [retirando, setRetirando] = useState<{ id: string; requestId: string } | null>(null)

  const escolhidas = geridas.filter((item) =>
    troca ? item.profileId === troca.profileId : criancas.includes(item.profileId),
  )
  const oferecidas = permissoesEmComum(escolhidas.map((item) => item.guardian.permissions))
  const valendo = permissoes.filter((item) => oferecidas.includes(item))
  const convites = geridas.flatMap((profile) =>
    (views[profile.profileId]?.invitations ?? [])
      .filter((item) => item.state === 'pending' || item.state === 'expired')
      .map((invitation) => ({ invitation, profile })),
  )

  function mudou() {
    setPendente(null)
  }
  function limpar() {
    setTroca(null)
    setPendente(null)
    setEmail('')
    setPermissoes(['read_progress'])
  }

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!origem || working) return
    const command =
      pendente ??
      comandoDoConvite({
        profileIds: troca ? [troca.profileId] : criancas,
        recipientEmail: email,
        permissions: valendo,
        requestId: crypto.randomUUID(),
        replaces: troca
          ? { invitationId: troca.invitation.id, expectedVersion: troca.invitation.version }
          : null,
      })
    const alvo = troca ? [troca.profileId] : criancas
    if (!command) {
      await executar(
        'convite',
        alvo[0] ?? null,
        async () => {
          throw { code: 'VALIDATION_ERROR' }
        },
        'convidar-adulto',
      )
      return
    }
    setPendente(command)
    setLink(null)
    setAviso(null)
    let entregue: string | null = null
    const ok = await executar(
      'convite',
      alvo[0] ?? null,
      async () => {
        const result = await emitirConvite(command, apiSend)
        entregue = result.delivery ? guardianInvitationLink(origem, result.delivery.token) : null
      },
      'convidar-adulto',
    )
    if (!ok) return
    if (entregue) {
      setLink(entregue)
      setCopiado(false)
    } else
      setAviso(
        'O convite já foi criado. O link só aparece na primeira entrega. Se não o copiou, gere um novo link na lista de convites.',
      )
    limpar()
    await depois(null, alvo)
  }

  async function retirar(invitation: Invitation, profileId: string) {
    if (!retirando) return
    const ok = await executar(
      'convite',
      profileId,
      async () => {
        await apiSend(`/api/familia/guardian-invitations/${invitation.id}/withdraw`, 'POST', {
          expectedVersion: invitation.version,
          requestId: retirando.requestId,
        })
      },
      'retirar-convite',
    )
    if (!ok) return
    setRetirando(null)
    setLink(null)
    await depois('O convite foi retirado. O link anterior não permite aceitar o acesso.', [
      profileId,
    ])
  }

  async function copiar() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
    } catch {
      setAviso('Selecione o link abaixo e use a opção Copiar do seu aparelho.')
    }
  }

  return (
    <aside
      id="convidar"
      aria-labelledby={ids.titulo}
      className="sz-card flex min-w-0 scroll-mt-6 flex-col gap-4 p-5"
    >
      <div className="flex flex-col gap-1">
        <h2 id={ids.titulo} className="sz-h2">
          {troca ? 'Gerar um novo link' : ocupado ? 'Convites e acessos' : 'Convidar outro adulto'}
        </h2>
        <p className="text-[0.9rem] text-muted-foreground">
          {troca
            ? `O novo convite substitui o link anterior de ${troca.invitation.recipientEmail}. As permissões serão as escolhidas abaixo.`
            : ocupado
              ? 'Já há outro adulto com acesso. Confira os perfis que essa pessoa acompanha e os convites pendentes antes de enviar outro link.'
              : 'Convide quem também cuida da criança. Escolha o perfil, confira as permissões e compartilhe o link em particular com essa pessoa.'}
        </p>
      </div>
      {erro ? (
        <GuardianFeedback
          code={erro.code}
          loginHref={confirmarHref(erro.perfil, erro.acao)}
          onConfirmar={() => onConfirmar(erro)}
        />
      ) : null}
      {aviso ? (
        <p role="status" className="rounded-[14px] bg-(--atencao-suave) p-3 text-[0.9rem]">
          {aviso}
        </p>
      ) : null}
      <form className="flex flex-col gap-4" onSubmit={(event) => void enviar(event)}>
        <fieldset disabled={working || !origem} className="flex min-w-0 flex-col gap-4">
          {origem ? null : (
            <p role="status" className="text-[0.9rem]">
              Preparando o link do convite…
            </p>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.email} className="font-bold text-[0.85rem]">
              Email da pessoa convidada
            </label>
            <input
              id={ids.email}
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                mudou()
              }}
              className="min-h-11 rounded-xl border border-border bg-card px-3 text-base"
            />
          </div>
          {geridas.length > 1 || troca ? (
            <div className="flex flex-col gap-1.5">
              <span id={`${ids.titulo}-criancas`} className="font-bold text-[0.85rem]">
                Para qual criança
              </span>
              <div
                role="group"
                aria-labelledby={`${ids.titulo}-criancas`}
                className="flex flex-wrap gap-2"
              >
                {geridas.map((profile) => {
                  const marcada = troca
                    ? troca.profileId === profile.profileId
                    : criancas.includes(profile.profileId)
                  return (
                    <button
                      key={profile.profileId}
                      type="button"
                      className="sz-filtro"
                      aria-pressed={marcada}
                      disabled={Boolean(troca)}
                      onClick={() => {
                        setCriancas((anteriores) =>
                          anteriores.includes(profile.profileId)
                            ? anteriores.filter((id) => id !== profile.profileId)
                            : [...anteriores, profile.profileId],
                        )
                        mudou()
                      }}
                    >
                      {profile.label}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 font-bold text-[0.85rem]">O que poderá fazer</legend>
            {PERMISSOES_DA_GRADE.filter((item) => oferecidas.includes(item.permissao)).map(
              (item) => (
                <label
                  key={item.permissao}
                  className="flex min-h-11 items-center gap-3 text-[0.9rem]"
                >
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-(--primary)"
                    checked={valendo.includes(item.permissao)}
                    onChange={(event) => {
                      setPermissoes((anteriores) =>
                        event.target.checked
                          ? [...anteriores, item.permissao]
                          : anteriores.filter((value) => value !== item.permissao),
                      )
                      mudou()
                    }}
                  />
                  {item.rotulo}
                </label>
              ),
            )}
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className={cn('sz-btn', troca ? undefined : 'w-full')}
              disabled={!valendo.length || (!troca && !criancas.length)}
            >
              {working
                ? 'Preparando…'
                : troca
                  ? 'Gerar novo link'
                  : pendente
                    ? 'Tentar a mesma solicitação'
                    : 'Criar convite'}
            </button>
            {troca ? (
              <button type="button" className="sz-btn-quiet" onClick={limpar}>
                Cancelar a troca
              </button>
            ) : null}
          </div>
        </fieldset>
      </form>
      {link ? (
        <SucessoCalmo
          cartao={false}
          titulo="Seu convite está pronto"
          texto="O link aparece só esta vez. Envie para a pessoa convidada: ela entra ou cria a conta com o email indicado."
          className="rounded-[14px] border border-border border-dashed p-4"
        >
          <label htmlFor={ids.link} className="font-bold text-[0.85rem]">
            Link privado do convite
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id={ids.link}
              value={link}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-[0.9rem]"
              data-sentry-mask
            />
            <button type="button" className="sz-btn-outline gap-2" onClick={() => void copiar()}>
              <Copy className="size-4" aria-hidden />
              {copiado ? 'Copiado' : 'Copiar link'}
            </button>
          </div>
        </SucessoCalmo>
      ) : null}
      <hr className="border-border" />
      <section aria-labelledby={`${ids.titulo}-convites`} className="flex flex-col gap-1">
        <h3 id={`${ids.titulo}-convites`} className="sz-h3">
          Convites esperando
        </h3>
        {convites.length === 0 ? (
          <p className="text-[0.9rem] text-muted-foreground">Nenhum convite esperando resposta.</p>
        ) : (
          <ul className="flex list-none flex-col p-0">
            {convites.map(({ invitation, profile }) => (
              <li
                key={invitation.id}
                className="flex flex-col gap-2 border-border border-t py-3 first:border-t-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="min-w-0 break-all">{invitation.recipientEmail}</b>
                  <span
                    className={cn('sz-tag', invitation.state === 'pending' ? 'sz-tag-atencao' : '')}
                  >
                    {invitation.state === 'pending' ? 'Esperando o aceite' : 'Venceu'}
                  </span>
                </div>
                <span className="text-[0.85rem] text-muted-foreground">
                  Para {profile.label} · vale até {diaPorExtenso(invitation.expiresAt)}
                </span>
                {retirando?.id === invitation.id ? (
                  <div className="flex flex-col gap-2 rounded-[14px] bg-(--erro-suave) p-3">
                    <span className="text-[0.9rem]">
                      Retirar este convite? O link deixa de valer.
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="sz-btn-danger min-h-11 px-4 text-[0.85rem]"
                        disabled={working}
                        onClick={() => void retirar(invitation, profile.profileId)}
                      >
                        Retirar convite
                      </button>
                      <button
                        type="button"
                        className="sz-btn-quiet min-h-11 px-4 text-[0.85rem]"
                        disabled={working}
                        onClick={() => setRetirando(null)}
                      >
                        Agora não
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="sz-btn-outline min-h-11 px-4 text-[0.85rem]"
                      disabled={working}
                      onClick={() => {
                        setTroca({ invitation, profileId: profile.profileId })
                        setEmail(invitation.recipientEmail)
                        setPermissoes([...invitation.permissions])
                        setPendente(null)
                        setLink(null)
                        document.getElementById(ids.email)?.focus()
                      }}
                    >
                      Gerar novo link
                    </button>
                    {invitation.state === 'pending' ? (
                      <button
                        type="button"
                        className="sz-btn-quiet min-h-11 px-4 text-[0.85rem]"
                        disabled={working}
                        onClick={() =>
                          setRetirando({ id: invitation.id, requestId: crypto.randomUUID() })
                        }
                      >
                        Retirar convite
                      </button>
                    ) : null}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  )
}
