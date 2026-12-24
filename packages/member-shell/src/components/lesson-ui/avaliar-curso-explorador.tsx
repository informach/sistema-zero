'use client'

import { Frown, Gamepad2, Lightbulb, type LucideIcon, Smile, Star } from 'lucide-react'
import { type CSSProperties, useState } from 'react'
import { cn } from '../../lib/cn'
import { VoiceInputButton } from '../voice-input/voice-input-button'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { ZappyStill } from './mascot'
import { ZappyAnimated } from './mascot-animated'

/** A palavra de cada estrela inteira: a criança lê o que a nota quer dizer. */
export const PALAVRA_DA_NOTA = [
  'Não gostei',
  'Mais ou menos',
  'Legal',
  'Muito legal!',
  'Adorei!',
] as const

export const PORQUES: readonly { texto: string; icone: LucideIcon; cor: string }[] = [
  { texto: 'Foi divertido', icone: Smile, cor: '#ffc02e' },
  { texto: 'Aprendi uma coisa nova', icone: Lightbulb, cor: '#6d3bf5' },
  { texto: 'Gostei do meu jogo', icone: Gamepad2, cor: '#1b5cf3' },
  { texto: 'Teve uma parte difícil', icone: Frown, cor: '#b55a00' },
]

/** O comentário que a equipe lê: as respostas tocadas e o que a criança contou. */
export function comentarioDaAvaliacao(porques: readonly string[], livre: string): string {
  const tocadas = porques.length ? `${porques.join('. ')}.` : ''
  return [tocadas, livre.trim()].filter(Boolean).join(' ')
}

const TITULOS = {
  1: 'O que você achou deste curso?',
  2: 'Por que você deu essas estrelas?',
  3: 'Valeu por ajudar a gente!',
} as const

/**
 * A avaliação do curso no Explorador (24/12/2026, pranchas CursoAvaliar, CursoPorque e CursoValeu):
 * estrelas inteiras com a palavra, quatro respostas de tocar e o agradecimento. Grava pela mesma
 * rota de sempre, passo a passo: fechar no meio não perde a nota.
 */
export function AvaliarCursoExplorador({
  curso,
  capa,
  notaInicial,
  salvando,
  voz,
  viewerId,
  onNota,
  onPorque,
  onFechar,
  trilhaHref,
}: {
  curso: string
  capa: string | null
  notaInicial: number
  salvando: boolean
  voz: boolean
  viewerId: string | null
  /** Guarda a nota; `false` = não guardou, e a criança continua no passo. */
  onNota: (nota: number) => Promise<boolean>
  onPorque: (comentario: string) => Promise<boolean>
  onFechar: () => void
  trilhaHref: string
}) {
  const [passo, setPasso] = useState<1 | 2 | 3>(1)
  const [nota, setNota] = useState(Math.round(notaInicial))
  const [porques, setPorques] = useState<string[]>([])
  const [livre, setLivre] = useState('')
  const [ouvindo, setOuvindo] = useState(false)
  const palavra = PALAVRA_DA_NOTA[nota - 1] ?? null
  const titulo = TITULOS[passo]
  return (
    <div className="flex flex-col items-center gap-5 px-1 py-2 text-center">
      {passo === 3 ? (
        <ZappyAnimated expression="celebrating" className="size-36" />
      ) : (
        <ZappyStill expression={passo === 1 ? 'happy' : 'thinking'} className="size-32" />
      )}
      <div className="flex items-center justify-center gap-4">
        <h3 className="sz-display m-0 text-3xl leading-tight md:text-4xl">{titulo}</h3>
        <ZappyOuvirButton
          compacto
          textos={
            passo === 1
              ? [titulo, ...(palavra ? [palavra] : [])]
              : passo === 2
                ? [titulo, ...PORQUES.map(({ texto }) => texto)]
                : [titulo, 'Sua opinião deixa os cursos mais legais.']
          }
          className="fx-ouvir shrink-0"
        />
      </div>
      {passo === 1 ? (
        <>
          <p className="m-0 flex items-center gap-4 rounded-2xl bg-(--sz-ground-alt) p-2 pr-6 font-black text-lg">
            {capa ? <img src={capa} alt="" className="h-16 w-24 rounded-xl object-cover" /> : null}
            {curso}
          </p>
          <div role="radiogroup" aria-label="Sua nota" className="flex gap-2 sm:gap-3.5">
            {PALAVRA_DA_NOTA.map((rotulo, index) => {
              const acesa = index < nota
              return (
                <button
                  key={rotulo}
                  type="button"
                  role="radio"
                  aria-checked={nota === index + 1}
                  aria-label={`${index + 1} ${index ? 'estrelas' : 'estrela'}: ${rotulo}`}
                  disabled={salvando}
                  onClick={() => setNota(index + 1)}
                  className={cn(
                    'grid size-14 place-items-center rounded-2xl sm:size-20 sm:rounded-3xl',
                    acesa ? 'bg-[#fff0b8] text-[#ffb400]' : 'bg-(--sz-ground-alt) text-[#a9b7cd]',
                  )}
                >
                  <Star className="size-9 sm:size-12" fill="currentColor" aria-hidden />
                </button>
              )
            })}
          </div>
          <p className="sz-display m-0 min-h-8 text-2xl text-[#7a5600]" aria-live="polite">
            {palavra}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={!nota || salvando}
              onClick={async () => {
                if (await onNota(nota)) setPasso(2)
              }}
              className="fx-botao fx-botao--ex disabled:opacity-55"
              style={VERDE}
            >
              {salvando ? 'Guardando…' : 'Continuar'}
            </button>
            <button
              type="button"
              onClick={onFechar}
              className="fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)"
            >
              Agora não
            </button>
          </div>
        </>
      ) : null}
      {passo === 2 ? (
        <>
          <div
            role="group"
            aria-label={titulo}
            className="grid w-full gap-3 text-left sm:grid-cols-2"
          >
            {PORQUES.map(({ texto, icone: Icone, cor }) => {
              const marcada = porques.includes(texto)
              return (
                <button
                  key={texto}
                  type="button"
                  aria-pressed={marcada}
                  onClick={() =>
                    setPorques((antes) =>
                      marcada ? antes.filter((item) => item !== texto) : [...antes, texto],
                    )
                  }
                  className={cn(
                    'flex min-h-18 items-center gap-3.5 rounded-[1.25rem] px-4 py-2.5 text-left font-black text-lg',
                    marcada
                      ? 'bg-[#eaf0ff] shadow-[0_0_0_4px_var(--sz-action),0_5px_0_4px_var(--sz-action-step)]'
                      : 'bg-white shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)]',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'grid size-11 shrink-0 place-items-center rounded-2xl',
                      cor === '#ffc02e' ? 'text-(--sz-ink)' : 'text-white',
                    )}
                    style={{ background: cor }}
                  >
                    <Icone className="size-6" strokeWidth={2.4} />
                  </span>
                  {texto}
                </button>
              )
            })}
          </div>
          <div className="flex w-full flex-wrap items-stretch gap-3">
            <textarea
              id="avaliar-curso-livre"
              aria-label="Quer contar mais?"
              placeholder="Quer contar mais?"
              value={livre}
              maxLength={2000}
              rows={2}
              onChange={(event) => setLivre(event.target.value)}
              className="min-h-24 min-w-0 flex-[1_1_14rem] resize-none rounded-[1.25rem] bg-white px-5 py-4 font-extrabold text-lg shadow-[inset_0_0_0_3px_#b9c6d9] outline-none focus-visible:shadow-[inset_0_0_0_4px_var(--sz-action)]"
            />
            {voz ? (
              <VoiceInputButton
                viewerId={viewerId}
                context={curso}
                value={livre}
                maxLength={2000}
                onChange={setLivre}
                onSpoken={() => {}}
                onBusyChange={setOuvindo}
                textareaId="avaliar-curso-livre"
              />
            ) : null}
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={salvando || ouvindo || !comentarioDaAvaliacao(porques, livre)}
              onClick={async () => {
                if (await onPorque(comentarioDaAvaliacao(porques, livre))) setPasso(3)
              }}
              className="fx-botao fx-botao--ex disabled:opacity-55"
              style={VERDE}
            >
              {salvando ? 'Enviando…' : 'Enviar'}
            </button>
            <button
              type="button"
              onClick={() => setPasso(3)}
              disabled={salvando}
              className="fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)"
            >
              Pular
            </button>
          </div>
        </>
      ) : null}
      {passo === 3 ? (
        <>
          <p className="m-0 font-extrabold text-xl">Sua opinião deixa os cursos mais legais.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href={trilhaHref} className="fx-botao fx-botao--ex" style={VERDE}>
              Voltar à trilha
            </a>
            <button
              type="button"
              onClick={onFechar}
              className="fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)"
            >
              Fechar
            </button>
          </div>
        </>
      ) : null}
    </div>
  )
}

const VERDE = { '--fx-cor': '#0b7a54', '--fx-degrau': '#005639' } as CSSProperties
