'use client'

import {
  type ActivityAttemptCard,
  ActivityAttemptCardSchema,
  type LearnerLibraryAccessSchema,
} from '@sistemazero/core/activity-attempts'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { EsperaDoSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/simulado-do-explorador'
import {
  proximaProva,
  rotuloDaProxima,
} from '@sistemazero/member-shell/components/activity-library/outra-prova'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FichaDaAtividade } from '@/components/kids/bibliotecas/ficha-da-atividade'
import { VilaSheet } from '@/components/kids/explorador/vila'
import { vilaGame } from '@/components/kids/explorador/vila-progress'
import {
  enderecoDaTentativa,
  origemDaAtividade,
  voltaDaAtividade,
} from '@/components/kids/explorador/volta-ao-mapa'
import { AberturaDoJogoDaTrilha, type AcaoDaAbertura } from '@/components/kids/jogos/abertura'
import { mecanicaDoJogo } from '@/components/kids/jogos/na-trilha'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { AtividadeNaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { faixaDoSimuladoNaTela } from '@/components/kids/simulado/faixa'
import { SimuladoNaFicha } from '@/components/kids/simulado/tela'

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

/** Ficha da atividade: o que vai construir, em quanto tempo e em qual aparelho; começar ou continuar. */
export function ActivitySheet(props: {
  subjectKey: string
  activityId: string
  revisionId: string
  libraryId: string
  initialVariantId?: string | null
  from?: string
}) {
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
    failure: { motivo: string | null } | null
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
    const falhou = (motivo: string | null) => {
      if (current.current.mounted && ticket === sequence.current && current.current.scope === scope)
        setRead({ scope, sheet: null, home: null, failure: { motivo } })
    }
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
      if (!sheetResponse.ok || !sheetBody?.content) return falhou(sheetBody?.error?.message ?? null)
      if (!attemptsResponse.ok) return falhou(null)
      const attempts = ActivityAttemptCardSchema.array().parse(await attemptsResponse.json())
      if (
        !current.current.mounted ||
        ticket !== sequence.current ||
        current.current.scope !== scope
      )
        return
      setRead({ scope, sheet: sheetBody, home: { attempts }, failure: null })
    } catch {
      falhou(null)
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
      <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
        <AltoDaPagina titulo="Atividade" fala={['Atividade']} voltar={back} />
        <AtividadeNaoAbriu motivo={failure.motivo} volta={back} tentarDeNovo={() => void load()} />
      </KidsBand>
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

  // O roteador pode levar mais tempo para voltar do que a resposta para chegar.
  function voltarDuranteAbertura() {
    current.current.request?.abort()
    router.push(back.href)
  }

  // O simulado: a ficha é a abertura da prova. Começar e Continuar abrem já na questão (`?rodada=1`);
  // a prova entregue abre o resultado (uma tentativa só conta). Começar abre a primeira forma da
  // prova. Depois da entrega, o segundo botão abre a mesma prova ("Fazer de novo") ou a outra ("Fazer
  // outra prova").
  const faixaDaProva = faixaDoSimuladoNaTela(content)
  if (faixaDaProva) {
    const podeComecar = !!license && !sheet.withdrawn
    // Com uma prova aberta, o topo diz o nome dela, que pode ser a segunda forma.
    const aberta = open && sheet.variants.find(({ id }) => id === open.variantId)
    const daFicha = aberta ? { ...content, variantTitle: aberta.title } : content
    if (busy)
      return (
        <EsperaDoSimulado faixa={faixaDaProva} content={daFicha} onSair={voltarDuranteAbertura} />
      )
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
              rotulo: 'Começar',
              onClick: () => void start(0, sheet.variants[0]?.id),
              disabled: variantPending,
            }
          : null
    const outra =
      !open && entregue && podeComecar ? proximaProva(sheet.variants, home.attempts) : null
    const outraProva = outra
      ? {
          rotulo: rotuloDaProxima(sheet.variants),
          onClick: () => void start(0, outra),
        }
      : null
    const mensagem = message ?? (acao ? null : 'Este simulado não abre agora. Chame um adulto.')
    return (
      <SimuladoNaFicha
        faixa={faixaDaProva}
        content={daFicha}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        back={back.href}
      />
    )
  }

  const umaForma = sheet.variants.length <= 1
  const game = umaForma ? vilaGame(content) : undefined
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
  // Os jogos em que cada rodada é uma etapa abrem com a telinha "Veja como joga" e o "Vamos!".
  const mecanica = umaForma ? mecanicaDoJogo(content) : null
  if (mecanica) {
    const jaFez = home.attempts.some(
      (attempt) =>
        attempt.activityId === sheet.activityId &&
        !attempt.sharedSessionId &&
        attempt.state === 'completed',
    )
    const acao: AcaoDaAbertura = open
      ? {
          tipo: 'continuar',
          tentativa: open.attemptId,
          aoRecomecar: (id) => router.replace(enderecoDaTentativa(id, origin)),
          onClick: () => router.push(enderecoDaTentativa(open.attemptId, origin)),
        }
      : sheet.withdrawn
        ? { tipo: 'mudou' }
        : license
          ? {
              tipo: jaFez ? 'deNovo' : 'comecar',
              ocupado: busy || variantPending,
              onClick: () => void start(),
            }
          : { tipo: 'fechado' }
    return (
      <AberturaDoJogoDaTrilha
        content={content}
        mecanica={mecanica}
        voltarDuranteAbertura={busy ? voltarDuranteAbertura : undefined}
        recado={message}
        acao={acao}
        voltar={origin ? back : { ...back, label: 'Voltar ao mapa' }}
      />
    )
  }

  const forma = variantId ?? content.variantId
  return (
    <FichaDaAtividade
      content={content}
      formas={
        umaForma
          ? undefined
          : {
              opcoes: sheet.variants,
              escolhida: forma,
              desligadas: busy,
              onEscolher: (id) => setVariant({ scope, id }),
            }
      }
      acao={
        open
          ? {
              tipo: 'continuar',
              onClick: () => router.push(enderecoDaTentativa(open.attemptId, origin)),
            }
          : sheet.withdrawn
            ? { tipo: 'mudou' }
            : license
              ? {
                  tipo: 'comecar',
                  ocupado: busy || variantPending,
                  onClick: () => void start(),
                }
              : { tipo: 'fechada' }
      }
      recado={message}
      voltar={origin ? back : { ...back, label: 'Voltar para a biblioteca' }}
    />
  )
}
