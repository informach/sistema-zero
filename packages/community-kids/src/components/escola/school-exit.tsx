'use client'

import { Botao, Espera, Linha, Lista, Selo } from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, Check, CloudUpload, DoorOpen, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  flushSchoolWork,
  pendingSchoolWork,
  resetSchoolWork,
  SCHOOL_WORK_LABELS,
  type SchoolWorkItem,
  schoolWorkSnapshot,
  subscribeSchoolWork,
} from '@/lib/school-tablet-work'
import { RecadoDaPorta } from '../kids/entrada/porta'
import { SchoolFullFrame } from './school-full-frame'
import { useSchoolApi } from './school-session'

type ExitState =
  | { kind: 'checking' }
  | { kind: 'pending'; items: SchoolWorkItem[] }
  | { kind: 'leaving' }
  | { kind: 'done'; items: SchoolWorkItem[] }
  | { kind: 'offline' }

/** Espera as gravações em andamento voltarem (até `limitMs`; sem prazo, decide na hora). */
function settled(limitMs: number): Promise<void> {
  return new Promise((resolve) => {
    const busy = () => schoolWorkSnapshot().some((item) => item.state === 'saving')
    if (!busy() || limitMs <= 0) return resolve()
    const timer = setTimeout(finish, limitMs)
    const stop = subscribeSchoolWork(() => {
      if (!busy()) finish()
    })
    function finish() {
      clearTimeout(timer)
      stop()
      resolve()
    }
  })
}

/**
 * Lote K (K6): sair do tablet da escola. Antes de encerrar, confere o que a criança fez nesta vez:
 * o que ainda está gravando espera um pouco; o que não salvou ou não foi mandado aparece com o
 * estado em texto, e a criança volta para terminar ou sai mesmo assim. Com tudo salvo, encerra a
 * sessão do crachá no Auth, mostra o que ficou guardado e devolve o tablet para o próximo colega
 * (a página carrega de novo, sem nada da vez anterior na memória).
 *
 * `now` (o relógio do prazo) e `navigate` existem para o teste; a página usa os de sempre.
 */
export function SchoolExit({
  nickname,
  institutionName,
  deviceLabel,
  waitMs = 5_000,
  now = Date.now,
  navigate = (href: string) => window.location.replace(href),
}: {
  nickname: string
  institutionName: string | null
  deviceLabel: string | null
  waitMs?: number
  now?: () => number
  navigate?: (href: string) => void
}) {
  const { call } = useSchoolApi()
  const router = useRouter()
  const [state, setState] = useState<ExitState>({ kind: 'checking' })
  const started = useRef(false)

  /**
   * "Voltar e terminar" (revisão do K). Com a sessão viva, volta sem carregar a página: a lista e os
   * rascunhos da memória da página continuam para a criança terminar, e a volta renova a sessão (o
   * "Sair" não renova). Com a sessão encerrada, o Início levaria ao crachá sem carregar, e a
   * `Permissions-Policy` desta página (sem câmera) continuaria valendo lá: o crachá abre como
   * documento novo.
   */
  const backToWork = useCallback(async () => {
    const renewed = await call('/api/escola/sessao/renovar', { method: 'POST' })
    if (renewed.status === 401 || renewed.code === 'SESSION_CHANGED') {
      resetSchoolWork()
      return navigate('/escola/entrar?saiu=fim')
    }
    router.push('/escola')
  }, [call, navigate, router])

  const leave = useCallback(async () => {
    setState({ kind: 'leaving' })
    const items = schoolWorkSnapshot().filter(
      (item) => item.state === 'saved' || item.state === 'sent',
    )
    const result = await call('/api/escola/sair', { method: 'POST' })
    // Outra sessão já está no tablet (página antiga): esta já acabou, só volta ao crachá.
    if (result.code === 'SESSION_CHANGED') {
      resetSchoolWork()
      return navigate('/escola/entrar')
    }
    if (result.status !== 200) return setState({ kind: 'offline' })
    setState({ kind: 'done', items })
  }, [call, navigate])

  useEffect(() => {
    if (started.current) return
    started.current = true
    // C2: o rascunho do editor da aula sobe antes de conferir. Revisão: um prazo só para subir e
    // para esperar as gravações em andamento (nunca o dobro).
    const deadline = now() + waitMs
    void flushSchoolWork(waitMs)
      .then(() => settled(Math.max(0, deadline - now())))
      .then(() => {
        const pending = pendingSchoolWork()
        if (pending.length) setState({ kind: 'pending', items: pending })
        else void leave()
      })
  }, [leave, now, waitMs])

  return (
    <SchoolFullFrame institutionName={institutionName} deviceLabel={deviceLabel}>
      {state.kind === 'checking' || state.kind === 'leaving' ? (
        <Espera icone={CloudUpload} titulo="Conferindo se está tudo salvo" ouvir={null} />
      ) : state.kind === 'pending' ? (
        <RecadoDaPorta
          titulo="Ainda não está tudo salvo"
          ouvir={null}
          acoes={
            <>
              <Botao
                como={Link}
                papel="seguir"
                icone={ArrowLeft}
                href="/escola"
                prefetch={false}
                onClick={(event) => {
                  event.preventDefault()
                  void backToWork()
                }}
              >
                Voltar e terminar
              </Botao>
              <Botao papel="outro" icone={DoorOpen} onClick={() => void leave()}>
                Sair mesmo assim
              </Botao>
            </>
          }
        >
          <Trabalhos itens={state.items} />
        </RecadoDaPorta>
      ) : state.kind === 'offline' ? (
        <RecadoDaPorta
          titulo="A internet caiu"
          ouvir={null}
          acoes={
            <Botao papel="denovo" onClick={() => void leave()}>
              Tentar de novo
            </Botao>
          }
        >
          <p>O tablet não conseguiu sair agora. Tente de novo ou chame a professora.</p>
        </RecadoDaPorta>
      ) : (
        <RecadoDaPorta
          pose="celebrating"
          titulo={`Tudo salvo, ${nickname}!`}
          ouvir={null}
          acoes={
            <Botao
              papel="terminar"
              grande
              onClick={() => {
                resetSchoolWork()
                navigate('/escola/entrar')
              }}
            >
              Pronto, pode passar o tablet
            </Botao>
          }
        >
          <p>
            Seu trabalho está guardado na nuvem. Na próxima aula ele estará aqui, em qualquer tablet
            da escola.
          </p>
          {state.items.length ? <Trabalhos itens={state.items} /> : <p>Nada ficou pela metade.</p>}
        </RecadoDaPorta>
      )}
      <p className="kz-texto text-center text-balance">
        Se a internet cair, o tablet avisa antes de sair. O próximo colega não vê nada seu.
      </p>
    </SchoolFullFrame>
  )
}

/** O que a criança fez nesta vez e como cada coisa ficou. */
function Trabalhos({ itens }: { itens: readonly SchoolWorkItem[] }) {
  return (
    <Lista juntas className="kz-entrada__lista">
      {itens.map(({ key, label, state }) => {
        const pronto = state === 'saved' || state === 'sent'
        return (
          <Linha
            key={key}
            icone={pronto ? Check : TriangleAlert}
            cor={pronto ? 'verde' : 'amarelo'}
            nome={label}
            lado={<Selo tipo={pronto ? 'feito' : 'novo'}>{SCHOOL_WORK_LABELS[state]}</Selo>}
          />
        )
      })}
    </Lista>
  )
}
