'use client'

import { Botao, Campo as CampoDaAula, Selo } from '@sistemazero/member-shell/components/kids'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { Plus } from 'lucide-react'
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  CAMPO_MAX,
  chaveDoDiario,
  type EntradaDoDiario,
  ESTADO_TEXTO,
  gravarNoDiario,
  lerDiario,
  ROTULO_TEXTO,
  ROTULOS,
  type Rotulo,
} from '@/lib/diario-de-testes'
import { sincronizarDiario } from '@/lib/diario-na-conta'
import { PassoDoProjeto, QuadroDaAula } from '../aula/quadro'

/**
 * A aula do Inventor (11–12 anos, proposta visual de 11/12/2026, pranchas P5 a P7). No lugar do
 * plano e da previsão do Construtor, a investigação em quatro passos, como o guia pede ("reproduzir
 * o erro, formular uma hipótese, alterar uma parte e testar novamente"):
 *
 *  1. Reproduza o erro: qual caso falha.
 *  2. Escreva sua hipótese (ou fale), com o rótulo Sei, Suponho ou Vou verificar.
 *  3. Mude uma coisa só: o que você mudou.
 *  4. Teste o mesmo caso: a verificação do projeto (quem confere é o servidor).
 *
 * Quando a verificação chega com uma hipótese escrita, a entrada vai para o diário de testes DESTE
 * aparelho (`lib/diario-de-testes.ts`) com o resultado: confirmada quando todos os casos batem,
 * "ainda não" quando algum falha. O Início mostra a hipótese em aberto.
 */

/** O prefixo das entradas de uma parte da aula no diário. */
export function idDaInvestigacao(lessonId: string, sectionId: string | null | undefined) {
  return `${lessonId}:${sectionId ?? 'aula'}`
}

/** O resultado de uma verificação em palavras, para o diário. */
export function resultadoDaVerificacao(verificacao: ProjectCheckOutcome) {
  const casos = verificacao.objectives.filter((objetivo) => !objetivo.optional)
  const batem = casos.filter((caso) => caso.passed).length
  const falha =
    casos.find((caso) => !caso.passed)?.label?.trim() || 'Confira os objetivos do projeto'
  const frase = /[.!?…]$/.test(falha) ? falha : `${falha}.`
  return {
    estado: verificacao.passed ? ('confirmada' as const) : ('ainda-nao' as const),
    texto: verificacao.passed
      ? casos.length === 1
        ? 'O caso bateu.'
        : `Os ${casos.length} casos bateram.`
      : `O jogo passou em ${batem} de ${casos.length} ${casos.length === 1 ? 'teste' : 'testes'}. Falta conferir “${frase}”`.slice(
          0,
          CAMPO_MAX,
        ),
  }
}

/** Quantos testes a aula teve e quantas hipóteses se confirmaram (as placas do fim). */
export function investigacaoDaAula(diario: readonly EntradaDoDiario[], lessonId: string) {
  const daAula = diario.filter((entrada) => entrada.id.startsWith(`${lessonId}:`))
  return {
    testes: daAula.filter((entrada) => entrada.estado !== 'aberta').length,
    confirmadas: daAula.filter((entrada) => entrada.estado === 'confirmada').length,
  }
}

type Rascunho = Pick<EntradaDoDiario, 'caso' | 'esperava' | 'hipotese' | 'rotulo' | 'mudanca'>
const VAZIO: Rascunho = { caso: '', esperava: '', hipotese: '', rotulo: 'suponho', mudanca: '' }

function lerDoAparelho(chave: string | null) {
  try {
    return lerDiario(window.localStorage, chave)
  } catch {
    return []
  }
}

export function InventorInvestigacao({
  viewerId,
  lessonId,
  lessonTitle,
  lessonHref,
  parte,
  verificacao,
  voz,
  mudou,
  aoMarcarMudanca,
}: {
  viewerId: string | null
  lessonId: string
  lessonTitle: string
  lessonHref: string
  parte: { id: string; title: string } | null
  /** A última verificação do projeto desta parte (o passo 4). */
  verificacao: ProjectCheckOutcome | null
  /** A fala ligada pelos pais. */
  voz: boolean
  /**
   * O projeto mudou desde a marca (o aviso do Estúdio). Com a hipótese guardada, o teste só vale
   * depois de uma mudança (prancha P5). Ausente = sem o aviso, o teste vale sempre.
   */
  mudou?: boolean
  /** Zera a marca: chamado ao guardar a hipótese e ao começar outro teste. */
  aoMarcarMudanca?: () => void
}) {
  const formId = useId()
  const chave = chaveDoDiario(viewerId)
  const prefixo = idDaInvestigacao(lessonId, parte?.id)
  const [id, setId] = useState<string | null>(null)
  const [rascunho, setRascunho] = useState<Rascunho>(VAZIO)
  const [registrada, setRegistrada] = useState<EntradaDoDiario | null>(null)
  const [guardada, setGuardada] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [semMudanca, setSemMudanca] = useState(false)

  // Trocar de parte retoma a investigação aberta dela (ou começa uma nova).
  useEffect(() => {
    const aberta = lerDoAparelho(chave).find(
      (entrada) => entrada.id.startsWith(`${prefixo}:`) && entrada.estado === 'aberta',
    )
    setId(aberta?.id ?? null)
    setRascunho(
      aberta
        ? {
            caso: aberta.caso,
            esperava: aberta.esperava,
            hipotese: aberta.hipotese,
            rotulo: aberta.rotulo,
            mudanca: aberta.mudanca,
          }
        : VAZIO,
    )
    setRegistrada(null)
    setGuardada(Boolean(aberta))
  }, [chave, prefixo])

  function entrada(extra: Partial<EntradaDoDiario>): EntradaDoDiario {
    return {
      id: id ?? `${prefixo}:${Date.now()}`,
      quando: new Date().toISOString(),
      onde: `${lessonTitle}${parte ? ` · ${parte.title}` : ''}`.slice(0, CAMPO_MAX),
      href: lessonHref,
      ...rascunho,
      resultado: '',
      estado: 'aberta',
      ...extra,
    }
  }

  function guardarHipotese() {
    const nova = entrada({})
    setId(nova.id)
    try {
      gravarNoDiario(window.localStorage, chave, nova)
      // O diário vai para a conta (sem esperar: a tela segue com o do aparelho).
      void sincronizarDiario(viewerId)
      setGuardada(true)
      setSemMudanca(false)
      aoMarcarMudanca?.()
    } catch {
      setGuardada(false)
    }
  }

  // O passo 4: a verificação chega e, com uma hipótese escrita, vira uma entrada do diário.
  const ultimaVista = useRef<ProjectCheckOutcome | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: só uma verificação nova registra
  useEffect(() => {
    if (!verificacao || verificacao === ultimaVista.current) return
    ultimaVista.current = verificacao
    if (!rascunho.hipotese.trim()) return
    // Hipótese guardada e nada mudou no projeto: o mesmo teste de antes não confirma nada.
    if (guardada && mudou === false) {
      setSemMudanca(true)
      return
    }
    setSemMudanca(false)
    const { estado, texto } = resultadoDaVerificacao(verificacao)
    const feita = entrada({ estado, resultado: texto })
    try {
      gravarNoDiario(window.localStorage, chave, feita)
      void sincronizarDiario(viewerId)
    } catch {
      // Sem espaço no aparelho: a entrada aparece na tela mesmo assim.
    }
    setRegistrada(feita)
    setId(null)
    setGuardada(false)
  }, [verificacao])

  function novoTeste() {
    aoMarcarMudanca?.()
    setSemMudanca(false)
    setRegistrada(null)
    setRascunho((antes) => ({ ...VAZIO, caso: antes.caso }))
    setId(null)
  }

  const passos = useMemo<('feito' | 'agora' | 'depois')[]>(() => {
    const feito = [
      rascunho.caso.trim().length > 0,
      rascunho.hipotese.trim().length > 0,
      rascunho.mudanca.trim().length > 0,
      registrada !== null,
    ]
    const agora = feito.findIndex((f) => !f)
    return feito.map((f, index) => (f ? 'feito' : index === agora ? 'agora' : 'depois'))
  }, [rascunho, registrada])

  if (!chave) return null
  const mudar = (campo: keyof Rascunho) => (valor: string) => {
    setRascunho((antes) => ({ ...antes, [campo]: valor.slice(0, CAMPO_MAX) }))
    setGuardada(false)
  }
  return (
    <QuadroDaAula titulo="Investigação">
      <h2 className="kz-nome">
        {registrada ? 'Registrado no seu diário' : 'Uma mudança de cada vez'}
      </h2>
      {registrada ? (
        <DiarioDoTeste entrada={registrada} onNovo={novoTeste} />
      ) : (
        <ol className="grid gap-[.6em]">
          <Passo n={1} titulo="Reproduza o erro" estado={passos[0]}>
            <div className="kz-quadro-aula__campos">
              <Campo
                id={`${formId}-caso`}
                rotulo="Qual caso falha?"
                valor={rascunho.caso}
                onChange={mudar('caso')}
                exemplo="Ex.: com velocidade 6 o drone passa da parede"
              />
              <Campo
                id={`${formId}-esperava`}
                rotulo="O que você esperava?"
                valor={rascunho.esperava}
                onChange={mudar('esperava')}
              />
            </div>
          </Passo>
          <Passo n={2} titulo="Escreva sua hipótese" estado={passos[1]}>
            <Campo
              id={`${formId}-hipotese`}
              rotulo="Por que você acha que acontece?"
              valor={rascunho.hipotese}
              onChange={mudar('hipotese')}
              linhas={2}
            />
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Isso você sabe ou supõe?"
                className="flex flex-wrap gap-2"
              >
                {ROTULOS.map((rotulo) => (
                  <BotaoRotulo
                    key={rotulo}
                    rotulo={rotulo}
                    marcado={rascunho.rotulo === rotulo}
                    onClick={() => setRascunho((antes) => ({ ...antes, rotulo }))}
                  />
                ))}
              </div>
              {voz ? (
                <VoiceInputButton
                  viewerId={viewerId}
                  context={`${lessonTitle} · hipótese`}
                  value={rascunho.hipotese}
                  maxLength={CAMPO_MAX}
                  onChange={mudar('hipotese')}
                  onSpoken={() => {}}
                  onBusyChange={setOcupado}
                  textareaId={`${formId}-hipotese`}
                />
              ) : null}
            </div>
          </Passo>
          <Passo n={3} titulo="Mude uma coisa só" estado={passos[2]}>
            <Campo
              id={`${formId}-mudanca`}
              rotulo="O que você mudou?"
              valor={rascunho.mudanca}
              onChange={mudar('mudanca')}
              exemplo="Os outros blocos ficam como estão"
            />
          </Passo>
          <Passo n={4} titulo="Teste o mesmo caso" estado={passos[3]}>
            <p className="kz-apoio">
              Rode o jogo com o mesmo caso e use <b>Verificar projeto</b>. O resultado vai para o
              seu diário.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Botao
                papel="terminar"
                disabled={ocupado || !rascunho.hipotese.trim()}
                onClick={guardarHipotese}
              >
                Guardar a hipótese
              </Botao>
              {guardada ? (
                <span role="status" className="kz-apoio">
                  Guardada no diário deste aparelho.
                </span>
              ) : null}
            </div>
            {guardada && mudou !== undefined ? (
              <p data-teste-liberado={mudou ? '' : undefined} className="kz-apoio text-(--kz-roxo)">
                {mudou
                  ? 'Você mudou o projeto. Agora teste o mesmo caso e use Verificar projeto.'
                  : 'Primeiro mude uma coisa no projeto: o teste só vale depois de uma mudança.'}
              </p>
            ) : null}
            {semMudanca ? (
              <p role="alert" className="kz-apoio text-(--kz-quase-texto)">
                Nada mudou desde a hipótese, então este teste não foi para o diário. Mude uma coisa
                e teste de novo.
              </p>
            ) : null}
          </Passo>
        </ol>
      )}
    </QuadroDaAula>
  )
}

function Passo({
  n,
  titulo,
  estado,
  children,
}: {
  n: number
  titulo: string
  estado: 'agora' | 'feito' | 'depois' | undefined
  children: ReactNode
}) {
  return (
    <PassoDoProjeto numero={n} estado={estado}>
      <h3 className="kz-nome">{titulo}</h3>
      {children}
    </PassoDoProjeto>
  )
}

function Campo({
  id,
  rotulo,
  valor,
  onChange,
  exemplo,
  linhas = 1,
}: {
  id: string
  rotulo: string
  valor: string
  onChange: (valor: string) => void
  exemplo?: string
  linhas?: number
}) {
  return (
    <CampoDaAula
      rotulo={rotulo}
      id={id}
      value={valor}
      linhas={linhas}
      maxLength={CAMPO_MAX}
      placeholder={exemplo}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

function BotaoRotulo({
  rotulo,
  marcado,
  onClick,
}: {
  rotulo: Rotulo
  marcado: boolean
  onClick: () => void
}) {
  return (
    <Botao papel="outro" aria-pressed={marcado} onClick={onClick} className="kz-rotulo-teste">
      {ROTULO_TEXTO[rotulo]}
    </Botao>
  )
}

/** A entrada do diário depois do teste (prancha P6): caso, esperava, hipótese, mudança e resultado. */
export function DiarioDoTeste({
  entrada,
  onNovo,
}: {
  entrada: EntradaDoDiario
  onNovo?: () => void
}) {
  const linhas: [string, string][] = [
    ['Caso', entrada.caso],
    ['Esperava', entrada.esperava],
    ['Hipótese', `${entrada.hipotese} (${ROTULO_TEXTO[entrada.rotulo]})`],
    ['Mudança', entrada.mudanca],
    ['Resultado', entrada.resultado],
  ]
  return (
    <div className="flex flex-col gap-3">
      <Selo className="self-start" tipo={entrada.estado === 'confirmada' ? 'feito' : 'premio'}>
        {ESTADO_TEXTO[entrada.estado]}
      </Selo>
      <dl className="m-0 grid grid-cols-[min(35%,7.5rem)_minmax(0,1fr)] gap-x-3">
        {linhas
          .filter(([, valor]) => valor.trim())
          .map(([rotulo, valor]) => (
            <div key={rotulo} className="contents">
              <dt className="border-(--sz-ground-alt) border-t-2 py-2.5 kz-apoio">{rotulo}</dt>
              <dd className="m-0 border-(--sz-ground-alt) border-t-2 py-2.5 font-bold">{valor}</dd>
            </div>
          ))}
      </dl>
      {onNovo ? (
        <Botao papel="outro" icone={Plus} onClick={onNovo} className="self-start">
          {entrada.estado === 'confirmada' ? 'Investigar outro caso' : 'Testar outra hipótese'}
        </Botao>
      ) : null}
    </div>
  )
}
