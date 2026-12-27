'use client'

import { type FraseDoMural, frasesDoMural } from '@sistemazero/core/mural/frases'
import {
  Botao,
  Cartao,
  type CorDeFuncao,
  Escolhas,
  Ladrilho,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { Heart, type LucideIcon, Smile, Sparkles, Star } from 'lucide-react'
import type { HubThreadView } from '@/lib/types'
import { MensagensDaConversa } from '../convivio/mensagem'
import type { EstadoDoEspaco, Reagir } from '../convivio/tipos'
import { useFaixa } from '../moldura/faixa'
import { Parte } from '../moldura/parte'

/**
 * O que a Faísca e o Explorador dizem de um jogo: frases prontas, sem escrever. Tocar de novo tira.
 * Do Construtor em diante a conversa é a de `comentarios.tsx`.
 */
const FIGURA: Readonly<Record<string, { icone: LucideIcon; cor: CorDeFuncao }>> = {
  gostei: { icone: Heart, cor: 'rosa' },
  amei: { icone: Heart, cor: 'rosa' },
  ideia: { icone: Sparkles, cor: 'roxo' },
  rir: { icone: Smile, cor: 'amarelo' },
  lindo: { icone: Star, cor: 'amarelo' },
  diverti: { icone: Smile, cor: 'laranja' },
}

const reacaoDe = (thread: HubThreadView, frase: FraseDoMural) =>
  thread.reactions.find(({ emoji }) => emoji === frase.emoji)

/** O "Gostei!" grande da Faísca, junto do Jogar. */
export function GosteiDaFaisca({ thread, onReagir }: { thread: HubThreadView; onReagir: Reagir }) {
  const [frase] = frasesDoMural('faisca') ?? []
  if (!onReagir || !frase || thread.gameOnly) return null
  const meu = reacaoDe(thread, frase)?.reactedByMe === true
  return (
    <Botao
      papel="outro"
      icone={Heart}
      cheio
      aria-pressed={meu}
      onClick={() => onReagir('threads', thread.id, frase.emoji, meu)}
    >
      {frase.texto}
    </Botao>
  )
}

/** As frases prontas. Sem poder reagir, o Explorador ainda vê os números. */
export function OQueAchou({ thread, onReagir }: { thread: HubThreadView; onReagir: Reagir }) {
  const faixa = useFaixa()
  const faisca = faixa === 'faisca'
  // Na Faísca o "Gostei!" já está junto do Jogar.
  const frases = (frasesDoMural(faixa) ?? []).slice(faisca ? 1 : 0)
  if (thread.gameOnly || frases.length === 0 || (!onReagir && faisca)) return null
  const titulo = faisca ? 'Mande um recadinho' : onReagir ? 'Diga o que achou' : 'O que acharam'
  return (
    <Cartao
      como="section"
      aria-labelledby="o-que-achou"
      className="flex flex-col gap-[calc(var(--fx-vao)*.6)]"
    >
      <TituloDaParte id="o-que-achou" ouvir={[`${titulo}.`, ...frases.map(({ texto }) => texto)]}>
        {titulo}
      </TituloDaParte>
      {onReagir ? (
        <Escolhas
          rotulo={titulo}
          emLinha={!faisca}
          className={faisca ? 'grid-cols-3' : undefined}
          opcoes={frases.map((frase) => {
            const total = reacaoDe(thread, frase)?.count ?? 0
            return {
              id: frase.id,
              texto:
                faisca || total === 0 ? (
                  frase.texto
                ) : (
                  <>
                    {frase.texto} <span className="kz-apoio">{total}</span>
                  </>
                ),
              figura: FIGURA[frase.id],
            }
          })}
          escolhidas={frases
            .filter((frase) => reacaoDe(thread, frase)?.reactedByMe)
            .map(({ id }) => id)}
          onEscolher={(id) => {
            const frase = frases.find((item) => item.id === id)
            if (!frase) return
            const minha = reacaoDe(thread, frase)?.reactedByMe === true
            onReagir('threads', thread.id, frase.emoji, minha)
          }}
        />
      ) : (
        <ul aria-labelledby="o-que-achou" className="kz-escolhas kz-escolhas--figura list-none">
          {frases.map((frase) => (
            <li key={frase.id} className="flex items-center gap-3 font-extrabold">
              <Ladrilho icone={FIGURA[frase.id]?.icone ?? Heart} cor={FIGURA[frase.id]?.cor} />
              {frase.texto}
              <span className="kz-apoio">{reacaoDe(thread, frase)?.count ?? 0}</span>
            </li>
          ))}
        </ul>
      )}
    </Cartao>
  )
}

/** As mensagens que outras faixas ou a equipe escreveram neste jogo. */
export function MensagensNoJogo({
  discussion,
  viewerId,
}: {
  discussion: EstadoDoEspaco['discussion']
  viewerId: string
}) {
  if (discussion.comments.length === 0) return null
  const titulo = 'Mensagens neste jogo'
  return (
    <Parte id="mural-mensagens" titulo={titulo} ouvir={[`${titulo}.`]}>
      <MensagensDaConversa discussion={discussion} viewerId={viewerId} />
    </Parte>
  )
}
