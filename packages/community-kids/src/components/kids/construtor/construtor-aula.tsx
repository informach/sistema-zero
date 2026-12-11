'use client'

import type { LessonLearnerNote } from '@sistemazero/core/learning/lesson-learner-notes'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { Check, ClipboardList, Eye, RotateCcw } from 'lucide-react'
import { type CSSProperties, useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import type { PassoDoPlano } from '../explorador/explorador-aula'
import {
  ContarNoFim,
  RecadoDoTexto,
  TEXTO_DA_CRIANCA_MAX,
  useTextoDaCrianca,
} from '../texto-da-crianca'

export { TEXTO_DA_CRIANCA_MAX } from '../texto-da-crianca'

/**
 * A chave da previsão da parte NESTE aparelho, por perfil, aula e parte: a reserva quando a
 * gravação na conta falha (11/12/2026).
 */
export function chaveDaPrevisao(
  viewerId: string | null,
  lessonId: string,
  sectionId: string | null | undefined,
) {
  return viewerId && sectionId ? `sz:previsao:${viewerId}:${lessonId}:${sectionId}` : null
}

/**
 * O plano da parte do Construtor (proposta visual de 11/12/2026, prancha P5): os objetivos
 * obrigatórios em três colunas, A fazer, Fazendo e Feito. O guia: "plano em A fazer, Fazendo e
 * Feito; marque o que concluiu".
 */
export function ConstrutorPlano({ passos }: { passos: readonly PassoDoPlano[] }) {
  if (!passos.length) return null
  const coluna = (titulo: string, estado: PassoDoPlano['estado'], destaque = false) => {
    const itens = passos.filter((passo) => passo.estado === estado)
    return (
      <div
        className="fx-kan-col"
        style={destaque ? { background: 'var(--sz-over-action)' } : undefined}
      >
        <h3
          className={cn(
            'font-black text-sm uppercase tracking-[0.06em]',
            destaque ? 'text-(--sz-action)' : 'text-(--sz-ink-muted)',
          )}
        >
          {titulo} <span className="opacity-70">· {itens.length}</span>
        </h3>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {itens.map((passo) => (
            <li
              key={passo.texto}
              className="fx-tarefa"
              data-estado={
                estado === 'agora' ? 'fazendo' : estado === 'feito' ? 'feito' : undefined
              }
              aria-current={estado === 'agora' ? 'step' : undefined}
            >
              {estado === 'feito' ? (
                <Check className="mr-1 inline size-4" strokeWidth={3} aria-hidden />
              ) : null}
              {passo.texto}
            </li>
          ))}
        </ul>
      </div>
    )
  }
  return (
    <section
      aria-label="Seu plano"
      className="fx-carta-plana mx-auto flex w-full max-w-[1100px] flex-col gap-3 p-4 md:p-5"
    >
      <h2 className="font-black text-(--sz-ink-muted) text-sm uppercase tracking-[0.08em]">
        Seu plano
      </h2>
      <div className="fx-kan max-sm:grid-cols-1!">
        {coluna('A fazer', 'depois')}
        {coluna('Fazendo', 'agora', true)}
        {coluna('Feito', 'feito')}
      </div>
    </section>
  )
}

/**
 * "Antes de rodar" (prancha P5): a criança escreve ou fala o que espera que aconteça, a previsão
 * fica na conta (11/12/2026) e volta na lista de casos depois da verificação.
 */
export function ConstrutorPrevisao({
  chave,
  lessonId,
  sectionId,
  viewerId,
  contexto,
  voz,
  inicial = '',
  aoGuardar,
}: {
  /** A reserva neste aparelho (`chaveDaPrevisao`); `null` sem perfil ou sem parte. */
  chave: string | null
  lessonId: string
  sectionId: string | null | undefined
  viewerId: string | null
  contexto: string
  /** A fala ligada pelos pais (a mesma capacidade do "Preciso de ajuda"). */
  voz: boolean
  /** A previsão já guardada na conta (lida ao abrir a aula). */
  inicial?: string
  aoGuardar?: (nota: LessonLearnerNote) => void
}) {
  const id = useId()
  const previsao = useTextoDaCrianca({
    destino: sectionId ? { lessonId, sectionId, kind: 'previsao' } : null,
    viewerId,
    inicial,
    reserva: chave,
    aoGuardar,
  })
  const [ocupado, setOcupado] = useState(false)
  if (!chave || !sectionId) return null
  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className="mx-auto flex w-full max-w-[1100px] flex-col gap-3 rounded-[1.25rem] bg-[#fff6e2] p-4 md:p-5"
    >
      <h2
        id={`${id}-titulo`}
        className="font-black text-[#8a6100] text-sm uppercase tracking-[0.08em]"
      >
        Antes de rodar
      </h2>
      <label htmlFor={`${id}-texto`} className="font-extrabold">
        O que vai acontecer quando você rodar o jogo?
      </label>
      <textarea
        id={`${id}-texto`}
        value={previsao.texto}
        maxLength={TEXTO_DA_CRIANCA_MAX}
        rows={2}
        onChange={(event) => previsao.mudar(event.target.value)}
        placeholder="Minha previsão"
        className="w-full resize-none rounded-xl bg-white px-3 py-2.5 font-bold shadow-[inset_0_0_0_2px_#e8c98a] outline-none focus-visible:shadow-[inset_0_0_0_3px_var(--sz-action)]"
      />
      <div className="flex flex-wrap items-center gap-3">
        {voz ? (
          <VoiceInputButton
            viewerId={viewerId}
            context={contexto}
            value={previsao.texto}
            maxLength={TEXTO_DA_CRIANCA_MAX}
            onChange={previsao.mudar}
            onSpoken={previsao.falou}
            onBusyChange={setOcupado}
            textareaId={`${id}-texto`}
          />
        ) : null}
        <button
          type="button"
          disabled={ocupado || previsao.estado === 'guardando' || !previsao.texto.trim()}
          onClick={() => void previsao.guardar()}
          className="fx-botao fx-botao--co min-h-11 px-4 text-base disabled:opacity-55"
          style={
            { '--fx-cor': '#ffc02e', '--fx-degrau': '#c98c00', color: '#3d2c00' } as CSSProperties
          }
        >
          Guardar previsão
        </button>
        <RecadoDoTexto
          estado={previsao.estado}
          guardadoTexto="Previsão guardada. Agora rode e compare."
        />
      </div>
    </section>
  )
}

/** Quantos dos objetivos obrigatórios da verificação aconteceram. */
export function casosQueBatem(resposta: ProjectCheckOutcome) {
  const casos = resposta.objectives.filter((objetivo) => !objetivo.optional)
  return { batem: casos.filter((caso) => caso.passed).length, total: casos.length }
}

/**
 * A lista de conferência da parte depois de cada verificação (prancha P6): cada objetivo como um
 * caso, o que se esperava (o objetivo), o que aconteceu e se bate; com a previsão escrita ao lado.
 * "Aconteceu" mostra o valor que o jogo mostrou no fim quando a verificação o leu (`observado`,
 * objetivos "O jogo faz algo" de JavaScript e de Python); nos outros, "Sim" ou "Ainda não".
 */
export function ConstrutorListaDeCasos({
  resposta,
  previsao,
}: {
  resposta: ProjectCheckOutcome
  previsao: string
}) {
  const casos = resposta.objectives.filter((objetivo) => !objetivo.optional)
  const naoBateu = casos.find((caso) => !caso.passed)
  if (!casos.length) return null
  return (
    <section
      aria-labelledby="construtor-casos"
      className="fx-carta mx-auto flex w-full max-w-[1100px] flex-col gap-4 p-5 md:p-6"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-[0.875rem] bg-(--sz-over-action) text-(--sz-action)"
        >
          <ClipboardList className="size-6" />
        </span>
        <h2 id="construtor-casos" className="sz-display text-2xl">
          Lista de conferência
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="font-black text-(--sz-ink-muted) text-xs uppercase tracking-[0.06em]">
              <th className="px-3 py-2">Eu esperava</th>
              <th className="px-3 py-2">Aconteceu</th>
              <th className="px-3 py-2">Bate?</th>
            </tr>
          </thead>
          <tbody>
            {casos.map((caso) => (
              <tr key={caso.label} className="border-(--sz-line) border-t-2">
                <td className="px-3 py-2.5 font-extrabold">{caso.label}</td>
                <td
                  className={cn(
                    'px-3 py-2.5 font-black',
                    caso.passed ? 'text-[#0b7a54]' : 'text-[#b98100]',
                  )}
                >
                  {caso.observado ?? (caso.passed ? 'Sim' : 'Ainda não')}
                </td>
                <td className="px-3 py-2.5">
                  <span
                    className={cn(
                      'inline-grid size-7 place-items-center rounded-lg font-black text-white',
                      caso.passed ? 'bg-[#2fbf71]' : 'bg-[#ffc02e] text-[#3d2c00]',
                    )}
                  >
                    {caso.passed ? (
                      <Check className="size-4" strokeWidth={3} aria-hidden />
                    ) : (
                      <span aria-hidden>!</span>
                    )}
                    <span className="sr-only">{caso.passed ? 'bate' : 'não bate'}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {previsao || naoBateu ? (
        <div className="grid gap-4 rounded-2xl bg-[#fffaf0] p-4 shadow-[0_0_0_2px_#f1d98a] md:grid-cols-2">
          <div>
            <p className="font-black text-[#8a6100] text-xs uppercase tracking-[0.06em]">
              Minha previsão
            </p>
            <p className="font-extrabold">{previsao || 'Você não escreveu uma previsão.'}</p>
          </div>
          <div>
            <p className="font-black text-[#8a6100] text-xs uppercase tracking-[0.06em]">
              {naoBateu ? 'O caso que não bateu' : 'Tudo bateu'}
            </p>
            <p className="font-extrabold">
              {naoBateu
                ? `${naoBateu.label}${naoBateu.hint ? ` ${naoBateu.hint}` : ''}`
                : 'Compare com a sua previsão: aconteceu o que você esperava?'}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  )
}

/**
 * A faixa de baixo depois da verificação do Construtor (prancha P6): "Isso! 4 de 4 batem." ou
 * "Quase! 3 de 4 batem.", com a dica do caso que não bateu.
 */
export function ConstrutorRespostaFaixa({
  resposta,
  onFechar,
  inventor = false,
}: {
  resposta: ProjectCheckOutcome
  onFechar: () => void
  /**
   * O Inventor (prancha P6 da proposta dele): a faixa fala da hipótese ("Sua hipótese se
   * confirmou" ou "Ainda não") e manda conferir as partes ligadas ou voltar à hipótese.
   */
  inventor?: boolean
}) {
  const faixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    faixa.current?.focus()
  }, [])
  const { batem, total } = casosQueBatem(resposta)
  const falta = resposta.objectives.find((objetivo) => !objetivo.optional && !objetivo.passed)
  const titulo = inventor
    ? resposta.passed
      ? 'Sua hipótese se confirmou'
      : `Ainda não: ${batem} de ${total} ${total === 1 ? 'caso bate' : 'casos batem'}`
    : `${resposta.passed ? 'Isso!' : 'Quase!'} ${batem} de ${total} ${total === 1 ? 'caso bate' : 'casos batem'}.`
  function seguir() {
    onFechar()
    const proximo = document.querySelector<HTMLButtonElement>(
      '.sz-lesson-nav-immersive .sz-lesson-nav-next, .sz-lesson-nav-immersive button.sz-btn-gradient',
    )
    if (proximo && !proximo.disabled) proximo.click()
    else proximo?.focus()
  }
  return (
    <div
      ref={faixa}
      tabIndex={-1}
      role="status"
      aria-live="polite"
      className={cn(
        'fixed inset-x-0 z-[45] flex flex-wrap items-center gap-4 px-6 py-4 outline-none md:px-10',
        resposta.passed
          ? 'bg-[#d7ffb8] shadow-[0_-2px_0_#a5e37a]'
          : 'bg-[#fff3c4] shadow-[0_-2px_0_#f1d98a]',
      )}
      style={{ bottom: 'var(--sz-lesson-nav-height, 0px)' }}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-14 shrink-0 place-items-center rounded-full bg-white',
          resposta.passed ? 'text-[#58a700]' : 'text-[#b98100]',
        )}
      >
        {resposta.passed ? (
          <Check className="size-8" strokeWidth={3.5} />
        ) : (
          <Eye className="size-8" strokeWidth={2.5} />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'sz-display text-2xl',
            resposta.passed ? 'text-[#2b7000]' : 'text-[#5c4400]',
          )}
        >
          {titulo}
        </p>
        <p className={cn('font-bold', resposta.passed ? 'text-[#2b7000]' : 'text-[#5c4400]')}>
          {inventor
            ? resposta.passed
              ? 'Confira as partes que usam o que você mudou e siga. O teste está no seu diário.'
              : `${falta?.hint ?? `O caso "${falta?.label ?? ''}" ainda falha.`} Volte à hipótese ou mude outra coisa.`
            : resposta.passed
              ? 'Compare com a sua previsão e siga para a próxima parte.'
              : `${falta?.hint ?? `Olhe o caso "${falta?.label ?? ''}".`} Mude uma coisa e teste de novo.`}
        </p>
      </div>
      {resposta.passed ? (
        <button
          type="button"
          onClick={seguir}
          className={`fx-botao ${inventor ? 'fx-botao--in' : 'fx-botao--co'} fx-botao--g`}
          style={{ '--fx-cor': '#58a700', '--fx-degrau': '#3f7a00' } as CSSProperties}
        >
          Continuar
        </button>
      ) : (
        <button
          type="button"
          onClick={onFechar}
          className={`fx-botao ${inventor ? 'fx-botao--in' : 'fx-botao--co'} fx-botao--g`}
          style={
            { '--fx-cor': '#ffc02e', '--fx-degrau': '#c98c00', color: '#3d2c00' } as CSSProperties
          }
        >
          <RotateCcw className="size-5" aria-hidden />
          {inventor ? 'Voltar à hipótese' : 'Testar de novo'}
        </button>
      )}
    </div>
  )
}

/**
 * "O que você aprendeu a fazer?" no fim da aula (prancha P7), escrito ou falado e guardado na conta
 * (11/12/2026); o aparelho fica só como reserva se a gravação falhar.
 */
export function ConstrutorAprendi({
  chave,
  lessonId,
  viewerId,
  contexto,
  voz,
  inicial = '',
  aoGuardar,
}: {
  /** A reserva neste aparelho; `null` sem perfil. */
  chave: string | null
  lessonId: string
  viewerId: string | null
  contexto: string
  voz: boolean
  inicial?: string
  aoGuardar?: (nota: LessonLearnerNote) => void
}) {
  return (
    <ContarNoFim
      titulo="O que você aprendeu a fazer?"
      destino={chave ? { lessonId, sectionId: null, kind: 'aprendi' } : null}
      reserva={chave}
      viewerId={viewerId}
      contexto={contexto}
      voz={voz}
      inicial={inicial}
      aoGuardar={aoGuardar}
    />
  )
}
