'use client'

import {
  type ActivityAttemptCard,
  ActivityAttemptCardSchema,
  type LearnerLibraryAccessSchema,
} from '@sistemazero/core/activity-attempts'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import {
  proximaProva,
  rotuloDaProxima,
} from '@sistemazero/member-shell/components/activity-library/outra-prova'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Button } from '@sistemazero/ui/button'
import { Puzzle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ehSimuladoDoArquiteto } from '@/components/kids/arquiteto/simulado'
import { SimuladoDoArquitetoNaFicha } from '@/components/kids/arquiteto/simulado-tela'
import { ehSimuladoDoConstrutor } from '@/components/kids/construtor/simulado'
import { SimuladoDoConstrutorNaFicha } from '@/components/kids/construtor/simulado-tela'
import { ehSimuladoDoExplorador } from '@/components/kids/explorador/simulado'
import { SimuladoNaFicha } from '@/components/kids/explorador/simulado-tela'
import { VilaSheet } from '@/components/kids/explorador/vila'
import { vilaGame } from '@/components/kids/explorador/vila-progress'
import {
  enderecoDaTentativa,
  origemDaAtividade,
  voltaDaAtividade,
} from '@/components/kids/explorador/volta-ao-mapa'
import { FaiscaVazio } from '@/components/kids/faisca/faisca-estados'
import {
  FaiscaJogoAbertura,
  FaiscaTelaDeJogo,
  faiscaGameMechanic,
  faiscaJogoNaTrilha,
} from '@/components/kids/faisca/faisca-jogos'
import { useFaixaDosEstados } from '@/components/kids/faixa/estados-da-faixa-kids'
import { ehSimuladoDoInventor } from '@/components/kids/inventor/simulado'
import { SimuladoDoInventorNaFicha } from '@/components/kids/inventor/simulado-tela'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { PedagogicalDifficultyBadges } from '@/components/kids/pedagogical-difficulty-badges'
import { ehSimuladoDoRealizador } from '@/components/kids/realizador/simulado'
import { SimuladoDoRealizadorNaFicha } from '@/components/kids/realizador/simulado-tela'
import { ehSimuladoDoVisionario } from '@/components/kids/visionario/simulado'
import { SimuladoDoVisionarioNaFicha } from '@/components/kids/visionario/simulado-tela'

type Sheet = {
  activityId: string
  libraryId: string
  libraryAccess: ReturnType<typeof LearnerLibraryAccessSchema.parse> | null
  revisionId: string
  withdrawn: boolean
  variants: { id: string; title: string }[]
  content: LearnerActivityContent
}
type HomeData = {
  attempts: {
    attemptId: string
    activityId: string
    state: ActivityAttemptCard['state']
    sharedSessionId: string | null
    variantId?: string
  }[]
}
const OPEN = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])
const DEVICE: Record<string, string> = { desktop: 'computador', tablet: 'tablet', phone: 'celular' }

/** A página comum da atividade: o cabeçalho "Bibliotecas · Atividade" e a ficha. */
/** As frases da Faísca na ficha (parte 2 dos estados, 16/12/2026): o que ela não resolve sozinha vai a um adulto. */
const FAISCA_ATIVIDADE_NAO_ABRIU = 'A atividade não abriu'
const FAISCA_ATIVIDADE_MUDOU = 'Esta atividade mudou.'
const FAISCA_ATIVIDADE_FECHADA = 'Esta atividade não abre agora.'

function PaginaComum({
  back,
  children,
}: {
  back: { href: string; label: string }
  children: ReactNode
}) {
  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader back={back} eyebrow="Bibliotecas" eyebrowIcon={Puzzle} title="Atividade" />
      </KidsBand>
      <KidsBand tone="ceu">{children}</KidsBand>
    </>
  )
}

/** Ficha da atividade: o que vai construir, em quanto tempo e em qual aparelho; começar ou continuar. */
export function ActivitySheet(props: {
  subjectKey: string
  activityId: string
  revisionId: string
  libraryId: string
  initialVariantId?: string | null
  from?: string
}) {
  const faisca = useFaixaDosEstados() === 'faisca'
  const router = useRouter()
  const sequence = useRef(0)
  const origin = origemDaAtividade(props.from)
  const scope = `${props.subjectKey}:${props.activityId}:${props.revisionId}:${props.libraryId}:${props.initialVariantId ?? ''}:${origin ?? ''}`
  const current = useRef<{
    scope: string
    epoch: number
    mounted: boolean
    request: AbortController | null
  }>({ scope, epoch: 0, mounted: false, request: null })
  if (current.current.scope !== scope) {
    current.current.scope = scope
    current.current.epoch++
  }
  const [read, setRead] = useState<{
    scope: string
    sheet: Sheet | null
    home: HomeData | null
    failure: string | null
  }>({ scope, sheet: null, home: null, failure: null })
  const [variant, setVariant] = useState<{ scope: string; id: string | null }>({
    scope,
    id: props.initialVariantId ?? null,
  })
  const variantId = variant.scope === scope ? variant.id : (props.initialVariantId ?? null)
  const [mutation, setMutation] = useState<{
    scope: string
    busy: boolean
    message: string | null
  }>({ scope, busy: false, message: null })
  const sheet = read.scope === scope ? read.sheet : null,
    home = read.scope === scope ? read.home : null,
    failure = read.scope === scope ? read.failure : null
  const busy = mutation.scope === scope && mutation.busy,
    message = mutation.scope === scope ? mutation.message : null
  useLayoutEffect(() => {
    current.current.mounted = true
    return () => {
      current.current.mounted = false
      current.current.epoch++
      current.current.request?.abort()
    }
  }, [])
  useLayoutEffect(() => {
    current.current.request?.abort()
    current.current.request = null
    setMutation({ scope, busy: false, message: null })
    setVariant({ scope, id: props.initialVariantId ?? null })
    setRead({ scope, sheet: null, home: null, failure: null })
  }, [scope, props.initialVariantId])

  const load = useCallback(async () => {
    const ticket = ++sequence.current
    setRead((old) =>
      old.scope === scope
        ? { ...old, failure: null }
        : { scope, sheet: null, home: null, failure: null },
    )
    try {
      const query = variantId ? `?variantId=${variantId}` : ''
      const [sheetResponse, attemptsResponse] = await Promise.all([
        fetch(`/api/bibliotecas/fichas/${props.activityId}/${props.revisionId}${query}`, {
          cache: 'no-store',
        }),
        // Com `history`, vêm também as entregas, da mais nova para a mais antiga.
        fetch(`/api/bibliotecas/tentativas?activityId=${props.activityId}&history=true`, {
          cache: 'no-store',
        }),
      ])
      const sheetBody = (await sheetResponse.json().catch(() => null)) as
        | (Sheet & { error?: { message?: string } })
        | null
      if (!sheetResponse.ok || !sheetBody?.content)
        throw new Error(sheetBody?.error?.message ?? 'Não deu para abrir a atividade agora.')
      if (!attemptsResponse.ok) throw new Error('Não deu para conferir a atividade iniciada agora.')
      const attempts = ActivityAttemptCardSchema.array().parse(await attemptsResponse.json())
      if (
        !current.current.mounted ||
        ticket !== sequence.current ||
        current.current.scope !== scope
      )
        return
      setRead({ scope, sheet: sheetBody, home: { attempts }, failure: null })
    } catch (error) {
      if (
        !current.current.mounted ||
        ticket !== sequence.current ||
        current.current.scope !== scope
      )
        return
      setRead({
        scope,
        sheet: null,
        home: null,
        failure: error instanceof Error ? error.message : 'Não deu para abrir a atividade agora.',
      })
    }
  }, [scope, props.activityId, props.revisionId, variantId])
  useEffect(() => {
    void load()
    return () => {
      sequence.current++
    }
  }, [load])

  const back = voltaDaAtividade(props.libraryId, origin)
  if (failure)
    return (
      <PaginaComum back={back}>
        <KidsAccessUnavailable
          title={failure}
          onRetry={load}
          faiscaTitulo={FAISCA_ATIVIDADE_NAO_ABRIU}
        />
      </PaginaComum>
    )
  if (!sheet || !home)
    return (
      <KidsBand tone="creme">
        <EsperaDaFaixa ferramenta="atividade" />
      </KidsBand>
    )
  const open = home.attempts.find(
    (attempt) =>
      attempt.activityId === sheet.activityId &&
      !attempt.sharedSessionId &&
      OPEN.has(attempt.state),
  )
  const license = sheet.libraryAccess
  const content = sheet.content
  const variantPending = variantId !== null && content.variantId !== variantId

  async function start(level?: number, forma = variantPending ? null : content.variantId) {
    if (!license || !forma || !current.current.mounted || current.current.scope !== scope) return
    const epoch = ++current.current.epoch,
      request = new AbortController()
    current.current.request?.abort()
    current.current.request = request
    const isCurrent = () =>
      current.current.mounted &&
      current.current.scope === scope &&
      current.current.epoch === epoch &&
      !request.signal.aborted
    setMutation({ scope, busy: true, message: null })
    try {
      const response = await fetch('/api/bibliotecas/tentativas', {
        method: 'POST',
        signal: request.signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationId: crypto.randomUUID(),
          revisionId: sheet?.revisionId,
          variantId: forma,
          origin: { kind: 'family_library', libraryLicenseId: license.libraryLicenseId },
        }),
      })
      const body = (await response.json().catch(() => null)) as {
        attempt?: { id: string }
        error?: { message?: string }
      } | null
      if (!isCurrent()) return
      if (!response.ok || !body?.attempt)
        throw new Error(body?.error?.message ?? 'Não deu para começar agora.')
      router.push(enderecoDaTentativa(body.attempt.id, origin, level))
    } catch (error) {
      if (isCurrent())
        setMutation({
          scope,
          busy: false,
          message: error instanceof Error ? error.message : 'Não deu para começar agora.',
        })
    }
  }

  // O Simulado do Explorador (e o do Construtor, o do Inventor, o do Arquiteto e o do Visionário, nas cascas deles): a ficha é a
  // abertura do protótipo. Começar e Continuar abrem já na questão (`?rodada=1`); a prova entregue
  // abre o resultado (uma tentativa só conta). Começar abre a primeira forma da prova. Depois da
  // entrega, o segundo botão abre a mesma prova ("Fazer de novo") ou a outra ("Fazer outra prova").
  const simuladoDoConstrutor = ehSimuladoDoConstrutor(content)
  const simuladoDoInventor = ehSimuladoDoInventor(content)
  const simuladoDoArquiteto = ehSimuladoDoArquiteto(content)
  const simuladoDoVisionario = ehSimuladoDoVisionario(content)
  const simuladoDoRealizador = ehSimuladoDoRealizador(content)
  if (
    simuladoDoConstrutor ||
    simuladoDoInventor ||
    simuladoDoArquiteto ||
    simuladoDoVisionario ||
    simuladoDoRealizador ||
    ehSimuladoDoExplorador(content)
  ) {
    const podeComecar = !!license && !sheet.withdrawn
    // Com uma prova aberta, o topo diz o nome dela, que pode ser a segunda forma.
    const aberta = open && sheet.variants.find(({ id }) => id === open.variantId)
    const daFicha = aberta ? { ...content, variantTitle: aberta.title } : content
    const entregue = home.attempts.find(
      (attempt) =>
        attempt.activityId === sheet.activityId &&
        !attempt.sharedSessionId &&
        attempt.state === 'completed',
    )
    const acao = open
      ? {
          rotulo: 'Continuar',
          onClick: () => router.push(enderecoDaTentativa(open.attemptId, origin, 0)),
        }
      : entregue
        ? {
            rotulo: 'Ver o resultado',
            onClick: () => router.push(enderecoDaTentativa(entregue.attemptId, origin)),
          }
        : podeComecar
          ? {
              rotulo: busy ? 'Abrindo…' : 'Começar',
              onClick: () => void start(0, sheet.variants[0]?.id),
              disabled: busy || variantPending,
            }
          : null
    const outra =
      !open && entregue && podeComecar ? proximaProva(sheet.variants, home.attempts) : null
    const outraProva = outra
      ? {
          rotulo: busy ? 'Abrindo…' : rotuloDaProxima(sheet.variants),
          onClick: () => void start(0, outra),
          disabled: busy,
        }
      : null
    const mensagem = message ?? (acao ? null : 'Este simulado não abre agora. Chame um adulto.')
    return simuladoDoConstrutor ? (
      <SimuladoDoConstrutorNaFicha
        content={daFicha}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        back={back.href}
      />
    ) : simuladoDoInventor ? (
      <SimuladoDoInventorNaFicha
        content={daFicha}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        back={back.href}
      />
    ) : simuladoDoArquiteto ? (
      <SimuladoDoArquitetoNaFicha
        content={daFicha}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        back={back.href}
      />
    ) : simuladoDoRealizador ? (
      <SimuladoDoRealizadorNaFicha
        content={daFicha}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        back={back.href}
      />
    ) : simuladoDoVisionario ? (
      <SimuladoDoVisionarioNaFicha
        content={daFicha}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        back={back.href}
      />
    ) : (
      <SimuladoNaFicha
        content={daFicha}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        back={back.href}
      />
    )
  }

  // Os jogos da Faísca (Matemática · Faísca · Básico) têm abertura própria: o desenho da
  // brincadeira, as rodadas e o "Vamos!" no lugar da ficha escrita.
  const mechanic = sheet.variants.length > 1 ? null : faiscaGameMechanic(content)
  const game = mechanic === 'vila' ? vilaGame(content) : undefined
  if (game)
    return (
      <VilaSheet
        game={game.game}
        tier={game.tier}
        attempt={open?.attemptId}
        back={back.href}
        pending={busy}
        locked={variantPending || (!open && (!license || sheet.withdrawn))}
        message={
          message ??
          (!open && (!license || sheet.withdrawn)
            ? 'Esta missão não está disponível agora. Volte ao mapa.'
            : null)
        }
        start={(level) =>
          open ? router.push(enderecoDaTentativa(open.attemptId, origin, level)) : void start(level)
        }
      />
    )
  if (
    mechanic &&
    mechanic !== 'vila' &&
    mechanic !== 'fin_construtor' &&
    mechanic !== 'fin_realizador' &&
    mechanic !== 'fin_visionario' &&
    mechanic !== 'fin_arquiteto' &&
    mechanic !== 'fin_inventor'
  )
    return (
      <FaiscaTelaDeJogo cores={faiscaJogoNaTrilha(content.title, mechanic).cores}>
        <FaiscaJogoAbertura
          back={{
            label: origin ? back.label : 'Voltar ao mapa da trilha',
            onExit: () => router.push(back.href),
          }}
          content={content}
          mechanic={mechanic}
          withdrawn={sheet.withdrawn}
          message={message}
          acao={
            open
              ? {
                  kind: 'continue',
                  onContinue: () => router.push(enderecoDaTentativa(open.attemptId, origin)),
                }
              : license && !sheet.withdrawn
                ? { kind: 'start', busy: busy || variantPending, onStart: () => void start() }
                : { kind: 'locked' }
          }
        />
      </FaiscaTelaDeJogo>
    )

  return (
    <PaginaComum back={back}>
      <article className="flex flex-col gap-4">
        <PedagogicalDifficultyBadges
          classifications={content.pedagogicalClassifications}
          ageBand={content.ageBand}
        />
        <h2 className="text-2xl font-semibold">{activityLearnerTitle(content.title)}</h2>
        {sheet.withdrawn && faisca ? (
          <FaiscaVazio frase={FAISCA_ATIVIDADE_MUDOU} adulto />
        ) : sheet.withdrawn ? (
          <p role="status" className="rounded-2xl border border-border p-3 text-sm">
            Esta versão foi substituída. Quem já começou continua; para começar, abra a atividade de
            novo pela biblioteca.
          </p>
        ) : null}
        <p>{content.startingInstructions}</p>
        <ul className="flex flex-wrap gap-2 text-sm">
          <li className="rounded-full border border-border px-3 py-1">
            Cerca de {content.estimatedMinutes} minutos
          </li>
          <li className="rounded-full border border-border px-3 py-1">
            Para {content.devices.map((device) => DEVICE[device] ?? device).join(', ')}
          </li>
          <li className="rounded-full border border-border px-3 py-1">
            {content.steps.length} etapas
          </li>
        </ul>
        {sheet.variants.length > 1 ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="font-semibold">Como você quer fazer</legend>
            {sheet.variants.map((variant) => (
              <label key={variant.id} className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="variante"
                  checked={(variantId ?? content.variantId) === variant.id}
                  disabled={busy}
                  onChange={() => setVariant({ scope, id: variant.id })}
                />
                {variant.title}
              </label>
            ))}
          </fieldset>
        ) : null}
        {variantPending ? <p role="status">Conferindo essa forma de fazer...</p> : null}
        <section aria-labelledby="objetivos-titulo">
          <h3 id="objetivos-titulo" className="font-semibold">
            O que você vai fazer
          </h3>
          <ul className="list-disc pl-5">
            {content.objectives.map((objective) => (
              <li key={objective.id}>{objective.observableResult}</li>
            ))}
          </ul>
        </section>
        {message ? (
          <p role="alert" className="rounded-2xl border border-border p-3 text-sm">
            {message}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {open ? (
            <Button onClick={() => router.push(enderecoDaTentativa(open.attemptId, origin))}>
              Continuar de onde parei
            </Button>
          ) : license && !sheet.withdrawn ? (
            <Button disabled={busy || variantPending} onClick={() => void start()}>
              Começar
            </Button>
          ) : faisca && !sheet.withdrawn ? (
            <FaiscaVazio frase={FAISCA_ATIVIDADE_FECHADA} adulto className="w-full" />
          ) : faisca ? null : (
            <p role="status" className="text-sm">
              Esta biblioteca não está liberada para você agora.
            </p>
          )}
        </div>
      </article>
    </PaginaComum>
  )
}
