'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Camera,
  Grid3x3,
  type LucideIcon,
  Maximize2,
  Minus,
  Move,
  Plus,
  Pointer,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react'
import { Abas, AvisoCurto, Botao, desde, Lembrete } from '../../kids'
import type { RoomGuideStep } from './morada-editor-model'
import type { MoradaRoomControls } from './morada-room-controls'
import { fraseDoQuarto, ondeVai } from './quarto-textos'

/** O que fica por cima do quarto: a dica da primeira vez, as paredes, girar, chegar perto e o recado. */

const PAREDES = [
  { id: 'up', nome: 'De pé' },
  { id: 'cut', nome: 'Cortadas' },
  { id: 'down', nome: 'Baixas' },
] as const

const DICAS: Record<RoomGuideStep, { icone: LucideIcon; titulo: string; frase: string }> = {
  1: {
    icone: Pointer,
    titulo: 'Escolha uma peça na lista.',
    frase: 'Depois, toque no chão para pôr.',
  },
  2: {
    icone: Pointer,
    titulo: 'Toque no chão para pôr.',
    frase: 'Verde: cabe. Vermelho: escolha outro lugar.',
  },
  3: {
    icone: Move,
    titulo: 'Segure a peça e arraste para mudar de lugar.',
    frase: 'Solte em cima de um móvel para pôr lá em cima.',
  },
}

/** Só do Construtor em diante: até o Explorador os três passos vêm numa janela. */
export function EmCimaDoQuarto({ c, faixa }: { c: MoradaRoomControls; faixa: AgeBand }) {
  if (!desde(faixa, 'construtor')) return null
  const dica = c.passo ? DICAS[c.passo] : null
  return (
    <>
      {c.passo && dica ? (
        <Lembrete
          icone={dica.icone}
          tom="mudou"
          acoes={
            <Botao papel="outro" onClick={c.fecharGuia}>
              Pular
            </Botao>
          }
        >
          <b>
            {c.passo}. {dica.titulo}
          </b>{' '}
          {dica.frase}
        </Lembrete>
      ) : null}
      <Abas rotulo="Paredes" abas={PAREDES} aberta={c.paredes.agora} onAbrir={c.paredes.mudar} />
      <span className="kz-montar__ferramentas">
        <Botao papel="outro" icone={Grid3x3} aria-pressed={c.grade.aVista} onClick={c.grade.mudar}>
          Grade
        </Botao>
      </span>
    </>
  )
}

export function EmBaixoDoQuarto({
  c,
  faixa,
  recado,
  onFoto,
}: {
  c: MoradaRoomControls
  faixa: AgeBand
  recado: string | null
  /** Só no Explorador. */
  onFoto?: () => void
}) {
  const problema = c.naMao?.problema ? fraseDoQuarto(c.naMao.problema) : null
  // Com a peça na mão, o recado ("Agora é seu!") vem junto de onde ela vai.
  const aviso = problema ?? [recado, c.naMao && ondeVai(c.naMao.onde)].filter(Boolean).join(' ')
  const comTudo = desde(faixa, 'construtor')
  return (
    <>
      {aviso ? (
        <span className="flex basis-full justify-center">
          <AvisoCurto icone={problema || !c.naMao ? Move : Pointer}>{aviso}</AvisoCurto>
        </span>
      ) : null}
      {c.naMao ? (
        <>
          <Botao papel="outro" icone={RotateCw} aria-label="Girar a peça" onClick={c.virar}>
            Girar
          </Botao>
          <Botao papel="outro" icone={X} onClick={c.largar}>
            Parar
          </Botao>
        </>
      ) : comTudo ? (
        <span className="kz-montar__ferramentas">
          <Botao papel="outro" icone={RotateCcw} aria-label="Girar o quarto" onClick={c.girarVista}>
            Girar
          </Botao>
          <Botao papel="outro" icone={Plus} disabled={!c.aproximar} onClick={() => c.aproximar?.()}>
            Aproximar
          </Botao>
          <Botao papel="outro" icone={Minus} disabled={!c.afastar} onClick={() => c.afastar?.()}>
            Afastar
          </Botao>
          <Botao papel="outro" icone={Maximize2} onClick={c.verTudo}>
            Ver tudo
          </Botao>
        </span>
      ) : (
        <>
          <Botao papel="outro" icone={RotateCcw} onClick={c.girarVista}>
            Girar o quarto
          </Botao>
          {onFoto ? (
            <Botao papel="outro" icone={Camera} onClick={onFoto}>
              Tirar foto
            </Botao>
          ) : null}
          {/* Quem chegou perto com os dedos precisa de um jeito de voltar. */}
          {c.afastar ? (
            <Botao papel="outro" icone={Maximize2} onClick={c.verTudo}>
              Ver tudo
            </Botao>
          ) : null}
        </>
      )}
    </>
  )
}
