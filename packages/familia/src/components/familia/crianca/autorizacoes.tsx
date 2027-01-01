'use client'

import {
  type ConsentContext,
  type ConsentDecision,
  type ParentConsentOverview,
  type ParentConsentOverviewItem,
  ParentConsentOverviewSchema,
  type ParentConsentReview,
} from '@sistemazero/core/consents'
import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { ShieldCheck } from 'lucide-react'
import { type ReactNode, useRef, useState } from 'react'
import {
  errorMessage,
  ParentConsentCard,
  PURPOSE_LABELS,
  registrarPermissao,
} from '@/app/(app)/minha-familia/_components/consent-card'
import { BotaoDeAbertura } from '@/components/familia/botao-de-abertura'
import { childInitial, useChildTone } from '@/components/familia/child-tone'
import { SalvoComDesfazer, useSalvoComDesfazer } from '@/components/familia/estados'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { PedidosDeJogo } from '@/components/familia/multiplayer/pedidos-de-jogo'
import { cn } from '@/lib/cn'
import {
  autorizacaoQueMudou,
  autorizacoesQueMudaram,
  dataDaDecisao,
  estadoDaAutorizacao,
  FILTRO_ROTULO,
  type FiltroDasAutorizacoes,
  filtrarAutorizacoes,
  filtrosDisponiveis,
  ondeVale,
  ordenarAutorizacoes,
  paragrafos,
  paragrafosNovos,
  paraQueServe,
  versaoRotulo,
} from '@/lib/crianca-autorizacoes'
import type { CriancaPagina, OutroResponsavel } from '@/lib/crianca-data'
import { lido, type Read } from '@/lib/home-data'
import { Etiqueta, NaoDeuParaLer } from './partes'

type Aberta = {
  purpose: ParentConsentOverviewItem['purpose']
  context: ConsentContext
  titulo: string
}

/**
 * A aba Autorizações (prancha CriancaAutorizacoes): "Precisa de você" com o antes e o agora da
 * autorização que mudou, "Tudo o que X pode fazer" com os filtros e, ao lado, "Quem vê o quê" e
 * "Mudou de ideia?". Decidir e ler o texto abrem o cartão de sempre (`ParentConsentCard`) num
 * diálogo: é ele que lê o texto vigente, pede a confirmação e grava. Ao fechar, a lista é lida de
 * novo.
 */
export function AutorizacoesAba({
  pagina,
  onPendentes,
  inicio,
}: {
  pagina: CriancaPagina
  onPendentes?: (total: number | null) => void
  inicio?: (
    visao: Read<ParentConsentOverview>,
    reler: () => Promise<void>,
    decidir: (item: ParentConsentOverviewItem) => void,
  ) => ReactNode
}) {
  const { crianca } = pagina
  const tone = useChildTone(crianca.band)
  const autorizacoes = pagina.autorizacoes
  const [visao, setVisao] = useState<Read<ParentConsentOverview>>(
    autorizacoes?.visao ?? { state: 'falhou' },
  )
  const [aberta, setAberta] = useState<Aberta | null>(null)
  const [relendo, setRelendo] = useState(false)

  const salvo = useSalvoComDesfazer()
  const [gravando, setGravando] = useState(false)
  const [falha, setFalha] = useState('')
  const ultima = useRef(0)
  function fechar() {
    if (gravando) return
    setAberta(null)
    void lerDeNovo()
  }
  function confirmar(receipt: ConsentDecision, retirandoAceite: boolean) {
    setGravando(false)
    setAberta(null)
    setFalha('')
    const acao =
      receipt.decision === 'allow'
        ? 'Autorizado'
        : receipt.decision === 'deny'
          ? 'Não autorizado'
          : 'Decisão retirada'
    const inversa = receipt.decision === 'allow' ? 'withdraw' : retirandoAceite ? 'allow' : null
    const requestId = crypto.randomUUID()
    salvo.mostrar({
      mensagem: `${acao}: ${PURPOSE_LABELS[receipt.purpose]}.`,
      desfazer: !inversa
        ? undefined
        : async () => {
            try {
              await registrarPermissao({
                profileId: receipt.profileId,
                context: receipt.context,
                purpose: receipt.purpose,
                decision: inversa,
                policyId: receipt.policyId,
                expectedSequence: receipt.sequence,
                replacesDecisionId: receipt.id,
                requestId,
              })
              setFalha('')
              void lerDeNovo(true)
              return true
            } catch (e) {
              setFalha(errorMessage(e))
              return false
            }
          },
    })
    void lerDeNovo(true)
  }
  async function lerDeNovo(aposSalvar = false) {
    const atual = ++ultima.current
    setRelendo(true)
    if (aposSalvar) onPendentes?.(null)
    try {
      const response = await sessionFetch(
        `/api/familia/children/${encodeURIComponent(crianca.id)}/consents/overview`,
      )
      const parsed = ParentConsentOverviewSchema.safeParse(
        response.ok ? await response.json() : null,
      )
      if (atual !== ultima.current) return
      if (parsed.success && parsed.data.profileId === crianca.id) {
        onPendentes?.(autorizacoesQueMudaram(parsed.data.items))
        setVisao(lido(parsed.data))
      } else if (aposSalvar) setVisao({ state: 'falhou' })
      else if (visao.state !== 'ok') setVisao({ state: 'falhou' })
    } catch {
      if (atual === ultima.current && (aposSalvar || visao.state !== 'ok'))
        setVisao({ state: 'falhou' })
    } finally {
      if (atual === ultima.current) setRelendo(false)
    }
  }

  const itens = visao.state === 'ok' ? ordenarAutorizacoes(visao.value.items) : []
  const mudou = autorizacaoQueMudou(itens)
  // A revisão do servidor vale só para a linha que ainda está esperando.
  const revisao =
    mudou &&
    autorizacoes?.revisao &&
    (autorizacoes.revisao.state !== 'ok' ||
      autorizacoes.revisao.value.selection.purpose === mudou.purpose)
      ? autorizacoes.revisao
      : null
  const suporte = itens.find(
    (item) => item.purpose === 'support_access' && item.context.kind === 'platform',
  )
  const abrir = (item: ParentConsentOverviewItem) => {
    salvo.fechar()
    setFalha('')
    setAberta({ purpose: item.purpose, context: item.context, titulo: item.purposeLabel })
  }

  return (
    <>
      {inicio?.(visao, () => lerDeNovo(true), abrir)}
      <div
        id="escolhas-da-familia"
        className="grid scroll-mt-24 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]"
      >
        <div className="flex min-w-0 flex-col gap-6">
          {falha ? (
            <p className="sz-flat p-3" role="alert">
              {falha}
            </p>
          ) : null}
          <div className={salvo.aviso ? 'sticky top-20 z-10' : ''} hidden={!salvo.aviso}>
            <SalvoComDesfazer controle={salvo} />
          </div>
          {pagina.multiplayerControls ? (
            <PedidosDeJogo profileId={crianca.id} name={crianca.name} />
          ) : null}
          {mudou ? (
            <PrecisaDeVoce
              item={mudou}
              revisao={revisao}
              name={crianca.name}
              onDecidir={() => abrir(mudou)}
            />
          ) : null}
          {visao.state === 'ok' ? (
            <TudoOQuePode itens={itens} name={crianca.name} onLer={abrir} />
          ) : (
            <section
              aria-labelledby="autorizacoes-todas"
              className="sz-card flex min-w-0 flex-col gap-3 p-5 max-md:p-4"
            >
              <h2 id="autorizacoes-todas" className="sz-h2">
                Tudo o que {crianca.name} pode fazer
              </h2>
              <NaoDeuParaLer onRetry={() => void lerDeNovo()} retrying={relendo}>
                As autorizações continuam como estavam.
              </NaoDeuParaLer>
            </section>
          )}
        </div>
        <aside className="flex min-w-0 flex-col gap-5">
          <QuemVe
            name={crianca.name}
            responsaveis={autorizacoes?.responsaveis ?? null}
            escola={pagina.escola !== null}
            suporte={suporte ?? null}
          />
          <div className="sz-flat flex flex-col gap-1.5 p-4">
            <b className="text-[0.9rem]">Mudou de ideia?</b>
            <p className="text-[0.9rem]">
              Retirar uma autorização vale a partir daquele momento. Você pode autorizar de novo
              depois, aqui mesmo.
            </p>
          </div>
        </aside>
        <MesaDialogo
          open={aberta !== null}
          onClose={fechar}
          tinted
          icon={<ShieldCheck className="size-7 shrink-0" aria-hidden />}
          closeLabel="Fechar janela"
          footer={
            <button
              className="sz-btn-outline min-h-11 max-sm:w-full"
              type="button"
              disabled={gravando}
              onClick={fechar}
            >
              Fechar
            </button>
          }
          wide
          style={tone}
          title={aberta?.titulo ?? ''}
        >
          {aberta ? (
            <ParentConsentCard
              profileId={crianca.id}
              purpose={aberta.purpose}
              onSaved={confirmar}
              onSaving={setGravando}
              context={aberta.context}
              crianca={crianca.name}
            />
          ) : null}
        </MesaDialogo>
      </div>
    </>
  )
}

/** "Precisa de você": a autorização que mudou depois que você permitiu, com o antes e o agora. */
function PrecisaDeVoce({
  item,
  revisao,
  name,
  onDecidir,
}: {
  item: ParentConsentOverviewItem
  revisao: Read<ParentConsentReview> | null
  name: string
  onDecidir: () => void
}) {
  const review = revisao?.state === 'ok' ? revisao.value : null
  const mudanca = review?.versionChange ?? null
  const agora = review?.policy ?? null
  return (
    <section
      aria-labelledby="autorizacoes-mudou"
      className="sz-card sz-parte-familia flex min-w-0 flex-col overflow-hidden p-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 bg-(--parte-suave) px-5 py-4 max-md:px-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="sz-kicker text-(--parte)">Precisa de você</span>
          <h2 id="autorizacoes-mudou" className="sz-h2 [overflow-wrap:anywhere]">
            {item.purposeLabel} mudou
          </h2>
          <span className="sz-tinta-parte-escura text-[0.85rem]">
            Veja o que mudou antes de decidir.
          </span>
        </div>
        <Etiqueta tom="atencao">Aguardando sua decisão</Etiqueta>
      </div>
      <div className="flex flex-col gap-4 px-5 py-5 max-md:px-4">
        {revisao?.state === 'falhou' ? (
          <NaoDeuParaLer>O texto novo continua esperando por você.</NaoDeuParaLer>
        ) : null}
        {mudanca && agora ? (
          <div
            className={cn(
              'grid gap-3.5',
              mudanca.previousTextBody ? 'md:grid-cols-2' : 'md:grid-cols-1',
            )}
          >
            {mudanca.previousTextBody ? (
              <Versao
                titulo={`Antes · ${versaoRotulo(mudanca.previousPublishedAt, mudanca.previousTextVersion)}`}
                partes={paragrafos(mudanca.previousTextBody).map((texto) => ({
                  texto,
                  novo: false,
                }))}
              />
            ) : null}
            <Versao
              agora
              titulo={`Agora · ${versaoRotulo(mudanca.publishedAt ?? item.policy?.publishedAt, agora.textVersion)}`}
              partes={paragrafosNovos(mudanca.previousTextBody, agora.textBody)}
            />
          </div>
        ) : null}
        {mudanca?.changeSummary && !mudanca.previousTextBody ? (
          <p className="text-[0.9rem]">
            <b>O que mudou:</b> {mudanca.changeSummary}
          </p>
        ) : null}
        {item.purpose === 'social_publication' ? (
          <p className="text-[0.85rem] text-muted-foreground">
            Nome completo, escola, foto e onde {name} mora nunca aparecem, em nenhuma das versões.
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BotaoDeAbertura aviso="Abrindo a permissão…" className="sz-btn" onAbrir={onDecidir}>
            Ler e decidir
          </BotaoDeAbertura>
          <span className="text-[0.85rem] text-muted-foreground">
            Até você decidir de novo, esta autorização fica pendente.
          </span>
        </div>
      </div>
    </section>
  )
}

function Versao({
  titulo,
  partes,
  agora = false,
}: {
  titulo: string
  partes: { texto: string; novo: boolean }[]
  agora?: boolean
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-2 rounded-[14px] p-4',
        agora ? 'bg-(--parte-aprender-suave)' : 'bg-(--chao-2)',
      )}
    >
      <span className={cn('sz-kicker', agora && 'text-(--parte-aprender)')}>{titulo}</span>
      {/* O texto inteiro pode ser longo: a caixa rola por dentro e recebe o foco do teclado. */}
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: região que rola precisa do teclado. */}
      <div tabIndex={0} className="flex max-h-72 flex-col gap-2 overflow-y-auto text-[0.9rem]">
        {partes.map((parte, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: os parágrafos não têm outra identidade.
          <p key={index} className="whitespace-pre-line [overflow-wrap:anywhere]">
            {parte.novo ? (
              <b>
                {parte.texto}
                <span className="sr-only"> (novo)</span>
              </b>
            ) : (
              parte.texto
            )}
          </p>
        ))}
      </div>
    </div>
  )
}

/** "Tudo o que X pode fazer": as linhas com o para quê, onde vale e a sua decisão. */
function TudoOQuePode({
  itens,
  name,
  onLer,
}: {
  itens: ParentConsentOverviewItem[]
  name: string
  onLer: (item: ParentConsentOverviewItem) => void
}) {
  const [filtro, setFiltro] = useState<FiltroDasAutorizacoes>('todas')
  const filtros = filtrosDisponiveis(itens)
  const visiveis = filtrarAutorizacoes(itens, filtros.includes(filtro) ? filtro : 'todas')
  return (
    <section
      aria-labelledby="autorizacoes-todas"
      // As três colunas dependem do espaço do cartão: no notebook ele divide a tela com a lateral.
      className="sz-card @container flex min-w-0 flex-col p-5 max-md:p-4"
    >
      <div className="mb-1.5 flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="autorizacoes-todas" className="sz-h2 [overflow-wrap:anywhere]">
            Tudo o que {name} pode fazer
          </h2>
          <p className="text-[0.85rem] text-muted-foreground">
            Cada linha diz para que serve. Você pode mudar quando quiser.
          </p>
        </div>
        {filtros.length > 1 ? (
          <div role="group" aria-label="Mostrar" className="flex flex-wrap gap-2">
            {filtros.map((opcao) => (
              <button
                key={opcao}
                type="button"
                aria-pressed={filtro === opcao}
                onClick={() => setFiltro(opcao)}
                className="sz-filtro min-h-11 text-[0.85rem]"
              >
                {FILTRO_ROTULO[opcao]}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {itens.length === 0 ? (
        <p className="py-3 text-[0.9rem] text-muted-foreground">
          Nenhuma autorização para decidir agora.
        </p>
      ) : (
        <>
          <div
            aria-hidden
            className="grid grid-cols-[minmax(0,1fr)_11rem_12rem] gap-4 pt-1.5 pb-2 @max-[600px]:hidden"
          >
            <span className="sz-kicker">Para quê</span>
            <span className="sz-kicker">Onde vale</span>
            <span className="sz-kicker">Sua decisão</span>
          </div>
          <ul className="flex flex-col">
            {visiveis.map((item) => {
              const estado = estadoDaAutorizacao(item)
              const chave = `${item.purpose}:${item.context.kind}:${
                item.context.kind === 'workshop_session'
                  ? item.context.sessionId
                  : item.context.kind === 'institution'
                    ? item.context.institutionId
                    : ''
              }`
              return (
                <li
                  key={chave}
                  className="grid items-center gap-x-4 gap-y-1.5 border-border border-t py-3.5 @min-[600px]:grid-cols-[minmax(0,1fr)_11rem_12rem]"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <b className="[overflow-wrap:anywhere]">{item.purposeLabel}</b>
                    <span className="text-[0.85rem] text-muted-foreground">
                      {paraQueServe(item.purpose, name)}{' '}
                      <BotaoDeAbertura
                        aviso="Abrindo a permissão…"
                        onAbrir={() => onLer(item)}
                        // O alvo de 44 px pelo enchimento, sem esticar a linha do texto.
                        className="-my-3 inline-block py-3 font-bold text-(--link) underline-offset-4 hover:underline"
                      >
                        {item.state === 'pending' ? 'Decidir agora' : 'Ver permissão'}
                        <span className="sr-only">: {item.purposeLabel}</span>
                      </BotaoDeAbertura>
                    </span>
                  </div>
                  <span className="text-[0.9rem]">
                    <span className="sr-only">Onde vale: </span>
                    {ondeVale(item)}
                  </span>
                  <span className="flex flex-col items-start gap-1">
                    <Etiqueta tom={estado.tom}>{estado.rotulo}</Etiqueta>
                    {item.lastDecision && item.lastDecision.decidedBy !== 'you' ? (
                      <span className="text-[0.85rem] text-muted-foreground">
                        {item.lastDecision.decidedBy === 'other_guardian'
                          ? 'Decisão de outro responsável'
                          : 'Registrada pelo suporte'}
                        , {dataDaDecisao(item.lastDecision.decidedAt)}
                      </span>
                    ) : null}
                  </span>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

/** O que cada responsável pode, em palavras. */
function oQuePode(responsavel: OutroResponsavel, name: string): string {
  const pode = (permissao: ProfileGuardianPermission) => responsavel.permissions.includes(permissao)
  const partes = [
    responsavel.role === 'principal' ? 'É responsável principal.' : null,
    pode('read_progress') ? `Vê a Semana de ${name}.` : `Não vê a Semana de ${name}.`,
    pode('manage_consents') ? 'Decide autorizações e limites.' : 'Não decide autorizações.',
    pode('organize_activities') ? 'Organiza aparelhos e cadastro.' : null,
  ]
  return partes.filter(Boolean).join(' ')
}

/** "Quem vê o quê": os outros responsáveis, a escola e o suporte. */
function QuemVe({
  name,
  responsaveis,
  escola,
  suporte,
}: {
  name: string
  responsaveis: Read<OutroResponsavel[]> | null
  escola: boolean
  suporte: ParentConsentOverviewItem | null
}) {
  const blocos = [
    responsaveis ? (
      <div key="responsaveis" className="flex flex-col gap-3">
        {responsaveis.state === 'falhou' ? (
          <NaoDeuParaLer>Os outros responsáveis continuam como estavam.</NaoDeuParaLer>
        ) : responsaveis.value.length === 0 ? (
          <p className="text-[0.9rem] text-muted-foreground">Só você acompanha {name} por aqui.</p>
        ) : (
          responsaveis.value.map((responsavel) => (
            <div key={responsavel.label} className="flex items-start gap-3">
              <span aria-hidden className="sz-av sz-av-sm bg-(--topo) text-(--pen-cartao)">
                {childInitial(responsavel.label)}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <b className="text-[0.9rem] [overflow-wrap:anywhere]">{responsavel.label}</b>
                <span className="text-[0.85rem] text-muted-foreground">
                  {oQuePode(responsavel, name)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    ) : null,
    escola ? (
      <div key="escola" className="flex flex-col gap-2">
        <b className="text-[0.9rem]">A escola</b>
        <div className="flex flex-col gap-1 rounded-[14px] bg-(--ok-suave) p-3">
          <span className="sz-kicker text-(--ok)">A escola vê</span>
          <span className="text-[0.85rem]">
            As atividades da turma (também as feitas em casa depois que a professora manda) e os
            recados da professora.
          </span>
        </div>
        <div className="sz-flat flex flex-col gap-1 p-3">
          <span className="sz-kicker">A escola não vê</span>
          <span className="text-[0.85rem]">
            Os projetos de casa, os limites da família e as suas perguntas.
          </span>
        </div>
      </div>
    ) : null,
    suporte ? (
      <div key="suporte" className="flex items-start gap-3">
        <span className="sz-ico sz-parte-conta">
          <ShieldCheck aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <b className="text-[0.9rem]">O suporte</b>
          <span className="text-[0.85rem] text-muted-foreground">
            {suporte.state === 'allowed'
              ? `Pode ver o que ${name} vê quando você pede ajuda, por no máximo 30 minutos a cada entrada.`
              : `Hoje não entra na área de ${name}. Ajuda você pela sua própria área.`}
          </span>
        </div>
      </div>
    ) : null,
  ].filter(Boolean)
  if (blocos.length === 0) return null
  return (
    <section
      aria-labelledby="autorizacoes-quem"
      className="sz-card flex min-w-0 flex-col gap-3.5 p-5 max-md:p-4"
    >
      <h2 id="autorizacoes-quem" className="sz-h3">
        Quem vê o quê
      </h2>
      {blocos.map((bloco, index) => (
        <div key={(bloco as { key: string }).key} className="flex flex-col gap-3.5">
          {index > 0 ? <hr className="border-border" /> : null}
          {bloco}
        </div>
      ))}
    </section>
  )
}
