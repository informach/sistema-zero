'use client'

import {
  type LessonLearnerNote,
  type LessonLearnerNoteKind,
  LessonLearnerNoteSavedSchema,
} from '@sistemazero/core/learning/lesson-learner-notes'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { Check, FlaskConical, NotebookPen, Plus } from 'lucide-react'
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react'
import { apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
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
import { type DestinoDoTexto, RecadoDoTexto, useTextoDaCrianca } from '../texto-da-crianca'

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

  const passos = useMemo(() => {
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
    <section
      aria-labelledby={`${formId}-titulo`}
      className="fx-carta mx-auto flex w-full max-w-[1100px] flex-col gap-4 p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#eee8fd] px-3 py-1 font-black text-[#4b2a9a] text-sm">
          <FlaskConical className="size-4" aria-hidden />
          Investigação
        </span>
        <h2 id={`${formId}-titulo`} className="sz-display text-2xl">
          {registrada ? 'Registrado no seu diário' : 'Uma mudança de cada vez'}
        </h2>
      </div>
      {registrada ? (
        <DiarioDoTeste entrada={registrada} onNovo={novoTeste} />
      ) : (
        <ol className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
          <Passo n={1} titulo="Reproduza o erro" estado={passos[0]}>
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
              <div role="group" aria-label="Isso você sabe ou supõe?" className="flex gap-2">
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
            <p className="font-bold text-(--sz-ink-muted) text-[0.9375rem]">
              Rode o jogo com o mesmo caso e use <b>Verificar projeto</b>. O resultado vai para o
              seu diário.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={ocupado || !rascunho.hipotese.trim()}
                onClick={guardarHipotese}
                className="fx-botao fx-botao--in fx-botao--branco min-h-11 px-4 text-base disabled:opacity-55"
              >
                <NotebookPen className="size-5" aria-hidden />
                Guardar a hipótese
              </button>
              {guardada ? (
                <span role="status" className="font-bold text-(--sz-ink-muted) text-sm">
                  Guardada no diário deste aparelho.
                </span>
              ) : null}
            </div>
            {guardada && mudou !== undefined ? (
              <p
                data-fx-teste-liberado={mudou ? '' : undefined}
                className="font-bold text-[0.9375rem] text-[#4b2a9a]"
              >
                {mudou
                  ? 'Você mudou o projeto. Agora teste o mesmo caso e use Verificar projeto.'
                  : 'Primeiro mude uma coisa no projeto: o teste só vale depois de uma mudança.'}
              </p>
            ) : null}
            {semMudanca ? (
              <p role="alert" className="font-bold text-[#8a6100] text-[0.9375rem]">
                Nada mudou desde a hipótese, então este teste não foi para o diário. Mude uma coisa
                e teste de novo.
              </p>
            ) : null}
          </Passo>
        </ol>
      )}
    </section>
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
  estado: string | undefined
  children: ReactNode
}) {
  return (
    <li
      aria-current={estado === 'agora' ? 'step' : undefined}
      className={cn(
        'flex flex-col gap-2.5 rounded-[1.25rem] p-4',
        estado === 'agora'
          ? 'bg-white shadow-[0_0_0_3px_#6b3fd1,0_5px_0_3px_#4a2a9c]'
          : estado === 'feito'
            ? 'bg-white shadow-[0_0_0_2px_var(--sz-line)]'
            : 'bg-(--sz-ground-alt) shadow-[0_0_0_2px_var(--sz-line)]',
      )}
    >
      <span className="flex items-center gap-2.5">
        <span
          aria-hidden
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-full font-black',
            estado === 'feito' && 'bg-[#2fbf71] text-white shadow-[0_3px_0_#0b7a54]',
            estado === 'agora' && 'bg-[#6b3fd1] text-white shadow-[0_3px_0_#4a2a9c]',
            estado === 'depois' &&
              'bg-white text-(--sz-ink-muted) shadow-[inset_0_0_0_3px_var(--sz-line)]',
          )}
        >
          {estado === 'feito' ? <Check className="size-4" strokeWidth={3} /> : n}
        </span>
        <span className="font-black text-[1.0625rem]">
          {titulo}
          {estado === 'feito' ? <span className="sr-only"> (feito)</span> : null}
        </span>
      </span>
      {children}
    </li>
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
    <label htmlFor={id} className="flex flex-col gap-1.5">
      <span className="font-extrabold text-[0.9375rem]">{rotulo}</span>
      <textarea
        id={id}
        value={valor}
        rows={linhas}
        maxLength={CAMPO_MAX}
        placeholder={exemplo}
        onChange={(event) => onChange(event.target.value)}
        className="w-full resize-none rounded-xl bg-white px-3 py-2 font-bold shadow-[inset_0_0_0_2px_#74829f] outline-none focus-visible:shadow-[inset_0_0_0_3px_#6b3fd1]"
      />
    </label>
  )
}

const COR_DO_ROTULO: Record<Rotulo, { cor: string; fundo: string }> = {
  sei: { cor: '#0b7a54', fundo: '#dcf0e4' },
  suponho: { cor: '#4b2a9a', fundo: '#eee8fd' },
  'vou-verificar': { cor: '#8a6100', fundo: '#fff3c4' },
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
  const { cor, fundo } = COR_DO_ROTULO[rotulo]
  return (
    <button
      type="button"
      aria-pressed={marcado}
      onClick={onClick}
      className="min-h-10 rounded-full px-3.5 font-black text-sm"
      style={{
        color: cor,
        background: fundo,
        boxShadow: marcado ? `0 0 0 3px ${cor}` : undefined,
        opacity: marcado ? 1 : 0.8,
      }}
    >
      {ROTULO_TEXTO[rotulo]}
    </button>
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
      <span
        className={cn(
          'self-start rounded-full px-3 py-1 font-black text-sm',
          entrada.estado === 'confirmada'
            ? 'bg-[#dcf0e4] text-[#0b7a54]'
            : 'bg-[#fff3c4] text-[#8a6100]',
        )}
      >
        {ESTADO_TEXTO[entrada.estado]}
      </span>
      <dl className="m-0 grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-3">
        {linhas
          .filter(([, valor]) => valor.trim())
          .map(([rotulo, valor]) => (
            <div key={rotulo} className="contents">
              <dt className="border-(--sz-ground-alt) border-t-2 py-2.5 font-black text-(--sz-ink-muted) text-xs uppercase tracking-[0.08em]">
                {rotulo}
              </dt>
              <dd className="m-0 border-(--sz-ground-alt) border-t-2 py-2.5 font-bold">{valor}</dd>
            </div>
          ))}
      </dl>
      {onNovo ? (
        <button
          type="button"
          onClick={onNovo}
          className="fx-botao fx-botao--in fx-botao--branco min-h-11 self-start px-4 text-base"
        >
          <Plus className="size-5" aria-hidden />
          {entrada.estado === 'confirmada' ? 'Investigar outro caso' : 'Testar outra hipótese'}
        </button>
      ) : null}
    </div>
  )
}

/**
 * "Conte o que você aprendeu" no fim da aula do Inventor (prancha P7): o que sabe, o que supõe e o
 * que vai verificar, escrito ou falado, guardado neste aparelho. O guia: diferenciar o que sabe, o
 * que supõe e o que precisa verificar.
 */
export function InventorAprendi({
  viewerId,
  lessonId,
  contexto,
  voz,
  textoDe,
  aoGuardar,
}: {
  viewerId: string | null
  lessonId: string
  contexto: string
  voz: boolean
  /** O texto já guardado na conta de cada parte (lido ao abrir a aula). */
  textoDe: (kind: LessonLearnerNoteKind, sectionId: string | null) => string
  aoGuardar: (nota: LessonLearnerNote) => void
}) {
  const base = viewerId ? `sz:aprendi:${viewerId}:${lessonId}` : null
  const [pronto, setPronto] = useState(false)
  // A subida do aparelho (ela decidiu, 11/12/2026): o que a criança escreveu antes, quando o
  // "aprendi" ficava só no aparelho, vai para a conta na primeira abertura. A chave antiga vira a
  // reserva do campo: some quando a conta confirma; se falhar, o campo diz que ficou no aparelho.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a subida roda uma vez por aula e perfil
  useEffect(() => {
    setPronto(false)
    if (!base || !viewerId) return
    let vivo = true
    void subirAprendiDoAparelho({ viewerId, lessonId, base, textoDe, aoGuardar }).finally(() => {
      if (vivo) setPronto(true)
    })
    return () => {
      vivo = false
    }
  }, [base, viewerId, lessonId])
  if (!base || !pronto) return null
  return (
    <section className="fx-carta flex w-full max-w-4xl flex-col gap-3 p-5">
      <h3 className="font-black text-lg">Conte o que você aprendeu</h3>
      <div className="grid gap-3 md:grid-cols-3">
        {PARTES_DO_APRENDI.map((parte) => (
          <CampoAprendi
            key={parte.rotulo}
            reserva={`${base}:${parte.chave}`}
            destino={{ lessonId, sectionId: null, kind: parte.kind }}
            inicial={textoDe(parte.kind, null)}
            aoGuardar={aoGuardar}
            rotulo={parte.rotulo}
            titulo={parte.titulo}
            viewerId={viewerId}
            contexto={contexto}
            voz={voz}
          />
        ))}
      </div>
      <p className="font-bold text-(--sz-ink-muted) text-sm">
        Pode escrever ou falar. Fica guardado na sua conta.
      </p>
    </section>
  )
}

/** As três partes do "aprendi" do Inventor: o rótulo, o tipo na conta e a chave antiga do aparelho. */
const PARTES_DO_APRENDI = [
  { rotulo: 'sei', titulo: 'Sei', kind: 'aprendi_sei', chave: 'sei' },
  { rotulo: 'suponho', titulo: 'Suponho', kind: 'aprendi_suponho', chave: 'suponho' },
  {
    rotulo: 'vou-verificar',
    titulo: 'Vou verificar',
    kind: 'aprendi_verificar',
    chave: 'verificar',
  },
] as const satisfies readonly {
  rotulo: Rotulo
  titulo: string
  kind: LessonLearnerNoteKind
  chave: string
}[]

/**
 * Sobe para a conta o "aprendi" que estava só no aparelho (a parte que ainda não tem texto na conta).
 * A chave do aparelho sai quando a conta confirma; falhou, fica para a próxima abertura.
 */
export async function subirAprendiDoAparelho({
  viewerId,
  lessonId,
  base,
  textoDe,
  aoGuardar,
}: {
  viewerId: string
  lessonId: string
  base: string
  textoDe: (kind: LessonLearnerNoteKind, sectionId: string | null) => string
  aoGuardar: (nota: LessonLearnerNote) => void
}) {
  for (const parte of PARTES_DO_APRENDI) {
    const chave = `${base}:${parte.chave}`
    let texto = ''
    try {
      texto = (window.localStorage.getItem(chave) ?? '').trim().slice(0, CAMPO_MAX)
    } catch {
      return
    }
    if (!texto || textoDe(parte.kind, null)) continue
    try {
      const body = await apiSend<unknown>(
        `/api/members/lessons/${encodeURIComponent(lessonId)}/learner-notes`,
        'PUT',
        { kind: parte.kind, sectionId: null, text: texto, spoken: false },
        { 'x-sz-viewer': viewerId },
      )
      const salvo = LessonLearnerNoteSavedSchema.safeParse(body)
      if (!salvo.success) return
      window.localStorage.removeItem(chave)
      aoGuardar(salvo.data.note)
    } catch {
      return
    }
  }
}

function CampoAprendi({
  reserva,
  destino,
  inicial,
  aoGuardar,
  rotulo,
  titulo,
  viewerId,
  contexto,
  voz,
}: {
  reserva: string
  destino: DestinoDoTexto
  inicial: string
  aoGuardar: (nota: LessonLearnerNote) => void
  rotulo: Rotulo
  titulo: string
  viewerId: string | null
  contexto: string
  voz: boolean
}) {
  const id = useId()
  const texto = useTextoDaCrianca({ destino, viewerId, inicial, reserva, aoGuardar })
  const [ocupado, setOcupado] = useState(false)
  const { cor, fundo } = COR_DO_ROTULO[rotulo]
  return (
    <div className="flex flex-col gap-2 rounded-2xl p-3" style={{ background: fundo }}>
      <label
        htmlFor={`${id}-texto`}
        className="font-black text-xs uppercase tracking-[0.08em]"
        style={{ color: cor }}
      >
        {titulo}
      </label>
      <textarea
        id={`${id}-texto`}
        value={texto.texto}
        maxLength={CAMPO_MAX}
        rows={2}
        onChange={(event) => texto.mudar(event.target.value)}
        className="w-full resize-none rounded-xl bg-white px-3 py-2 font-bold outline-none focus-visible:shadow-[inset_0_0_0_3px_#6b3fd1]"
      />
      <div className="flex flex-wrap items-center gap-2">
        {voz ? (
          <VoiceInputButton
            viewerId={viewerId}
            context={`${contexto} · ${titulo}`}
            value={texto.texto}
            maxLength={CAMPO_MAX}
            onChange={texto.mudar}
            onSpoken={texto.falou}
            onBusyChange={setOcupado}
            textareaId={`${id}-texto`}
          />
        ) : null}
        <RecadoDoTexto estado={texto.estado} guardadoTexto="Guardado na sua conta." />
        <button
          type="button"
          disabled={ocupado || !texto.texto.trim() || texto.estado === 'guardando'}
          onClick={() => void texto.guardar()}
          className="ml-auto min-h-10 rounded-xl bg-white px-3 font-black text-sm disabled:opacity-55"
          style={{ color: cor }}
        >
          {texto.estado === 'guardado' ? 'Guardado' : 'Guardar'}
        </button>
      </div>
    </div>
  )
}
