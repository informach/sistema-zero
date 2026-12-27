'use client'

import type { LessonLearnerNote } from '@sistemazero/core/learning/lesson-learner-notes'
import { Botao, Campo } from '@sistemazero/member-shell/components/kids'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { Check } from 'lucide-react'
import { useId, useState } from 'react'
import { cn } from '@/lib/cn'
import { QuadroDaAula } from '../aula/quadro'
import type { PassoDoPlano } from '../explorador/explorador-aula'
import { RecadoDoTexto, TEXTO_DA_CRIANCA_MAX, useTextoDaCrianca } from '../texto-da-crianca'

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
  const coluna = (titulo: string, estado: PassoDoPlano['estado']) => {
    const itens = passos.filter((passo) => passo.estado === estado)
    return (
      <div className="flex min-w-0 flex-col gap-[.5em]">
        <h3 className="kz-nome">
          {titulo} <span className="kz-apoio">· {itens.length}</span>
        </h3>
        <ul className="flex flex-1 flex-col gap-[.5em]">
          {itens.map((passo, i) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: a lista de leitura pode repetir o texto
              key={i}
              className={cn(
                'flex-1 rounded-(--fx-raio) px-[.7em] py-[.6em] text-(length:--fx-apoio)',
                estado === 'agora'
                  ? 'bg-(--kz-quase-suave)'
                  : estado === 'feito'
                    ? 'bg-(--kz-guardado-suave)'
                    : 'bg-(--sz-ground)',
              )}
              aria-current={estado === 'agora' ? 'step' : undefined}
            >
              {passo.texto}
            </li>
          ))}
        </ul>
      </div>
    )
  }
  return (
    <QuadroDaAula titulo="Seu plano">
      <div className="kz-quadro-aula__colunas">
        {coluna('A fazer', 'depois')}
        {coluna('Fazendo', 'agora')}
        {coluna('Feito', 'feito')}
      </div>
    </QuadroDaAula>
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
    <QuadroDaAula titulo="Antes de rodar">
      <Campo
        rotulo="O que vai acontecer quando você rodar o jogo?"
        id={`${id}-texto`}
        value={previsao.texto}
        maxLength={TEXTO_DA_CRIANCA_MAX}
        linhas={2}
        onChange={(event) => previsao.mudar(event.target.value)}
        placeholder="Minha previsão"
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
        <Botao
          papel="terminar"
          disabled={ocupado || previsao.estado === 'guardando' || !previsao.texto.trim()}
          onClick={() => void previsao.guardar()}
        >
          Guardar previsão
        </Botao>
        <RecadoDoTexto
          estado={previsao.estado}
          guardadoTexto="Previsão guardada. Agora rode e compare."
        />
      </div>
    </QuadroDaAula>
  )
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
    <QuadroDaAula titulo="Lista de conferência">
      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="kz-apoio">
              <th className="px-1 py-2">Eu esperava</th>
              <th className="px-1 py-2">Aconteceu</th>
              <th className="px-1 py-2">Bate?</th>
            </tr>
          </thead>
          <tbody>
            {casos.map((caso) => (
              <tr key={caso.label} className="border-(--sz-line) border-t-2">
                <td className="px-1 py-2.5 font-extrabold">{caso.label}</td>
                <td
                  className={cn(
                    'px-1 py-2.5 font-black',
                    caso.passed ? 'text-(--kz-guardado-texto)' : 'text-(--kz-quase-texto)',
                  )}
                >
                  {caso.observado ?? (caso.passed ? 'Sim' : 'Ainda não')}
                </td>
                <td className="px-1 py-2.5">
                  <span
                    className={cn(
                      'inline-grid size-7 place-items-center rounded-lg font-black text-white',
                      caso.passed ? 'bg-(--kz-verde)' : 'bg-(--kz-amarelo) text-(--sz-ink)',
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
        <div className="grid gap-4 rounded-(--fx-raio) bg-(--kz-quase-suave) p-4">
          <div>
            <p className="kz-nome text-(--kz-quase-texto)">Minha previsão</p>
            <p className="font-extrabold">{previsao || 'Você não escreveu uma previsão.'}</p>
          </div>
          <div>
            <p className="kz-nome text-(--kz-quase-texto)">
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
    </QuadroDaAula>
  )
}
