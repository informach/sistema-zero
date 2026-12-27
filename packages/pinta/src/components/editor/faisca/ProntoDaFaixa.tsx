/**
 * O "Pronto!" do Pinta nas telas de faixa.
 *
 * - Fora da aula, na Faísca e no Explorador: guarda e abre a festa, com "Meus desenhos".
 * - Fora da aula, do Construtor em diante: guarda e volta para "Meus desenhos".
 * - Na aula com o envio do bloco (`useFaixaNaAula().aoTerminar`): guarda, envia e só com `true` abre
 *   a festa, sem "Meus desenhos". Com `false`, o bloco já disse o porquê.
 * - Na aula sem envio (o bloco de experimentar): guarda e abre a festa, sem "Meus desenhos".
 */
import { Botao, desde } from '@sistemazero/ui/kids'
import { JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import { Clapperboard, Palette, Play } from 'lucide-react'
import { type JSX, type ReactNode, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { useToast } from '../../ui/Toast'
import { useEditor, useEditorStores } from '../editorContext'
import { useVectorEditor } from '../vector/VectorEditorScope'
import type { FaixaDoEditor } from './faiscaEditor'
import { useFaixaNaAula } from './faixaNaAula'

export interface ProntoDaFaixa {
  /** O toque no "Pronto!". */
  pronto: () => void
  /** Guardando ou enviando: o botão fica ocupado. */
  finishing: boolean
  festa: boolean
  festaCurta: boolean
  fecharFesta: () => void
  /** "Meus desenhos". Na aula não há para onde ir. */
  sair: (() => void) | null
  /** O bloco da aula mandou o desenho para a equipe. */
  enviado: boolean
}

export function Festa({
  pronto: { festa, festaCurta, fecharFesta, sair, enviado },
  onReturn,
  obra,
}: {
  pronto: ProntoDaFaixa
  /** "Voltar à Cena Viva": a criança veio de lá só para fazer uma pose. */
  onReturn?: () => void
  /** O desenho grande. Sem ele, o quadro de vetor de agora. */
  obra?: ReactNode
}): JSX.Element | null {
  const nome = useEditor((state) => state.asset.name)
  if (!festa) return null
  return (
    <JanelaDoZappy
      festaCurta={festaCurta}
      semX={festaCurta}
      titulo={COPY.faisca.festaTitulo}
      frase={
        enviado
          ? COPY.faisca.festaEnviado
          : sair
            ? COPY.faisca.festaFala
            : COPY.faisca.festaFalaNaAula
      }
      jeito="celebrating"
      foto={
        <span role="img" aria-label={COPY.faisca.drawingAlt(nome)} className="pin-pronto">
          {obra ?? <ObraDoVetor />}
        </span>
      }
      onFechar={fecharFesta}
      acoes={(fechar) => (
        <>
          <Botao papel="seguir" grande icone={Play} onClick={fechar}>
            {COPY.faisca.continuar}
          </Botao>
          {onReturn ? (
            <Botao papel="outro" grande icone={Clapperboard} onClick={onReturn}>
              Voltar à Cena Viva
            </Botao>
          ) : sair ? (
            <Botao papel="outro" grande icone={Palette} onClick={sair}>
              {COPY.faisca.meusDesenhos}
            </Botao>
          ) : null}
        </>
      )}
    />
  )
}

/** O quadro de vetor de agora (só dentro do `VectorEditorScope`). */
function ObraDoVetor(): JSX.Element {
  const { doc } = useVectorEditor()
  return <VectorFrameSvg width={doc.width} height={doc.height} shapes={doc.shapes} />
}

export function useProntoDaFaixa(faixa: FaixaDoEditor, onBack: (() => void) | null): ProntoDaFaixa {
  const { editor } = useEditorStores()
  const { showToast } = useToast()
  const { naAula, aoTerminar } = useFaixaNaAula()
  const [festa, setFesta] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const ocupado = useRef(false)
  const sair = naAula ? null : onBack

  function pronto(): void {
    if (ocupado.current) return
    ocupado.current = true
    setFinishing(true)
    void (async () => {
      try {
        const result = await editor.getState().flush()
        if (!result.ok) {
          showToast(result.error)
          return
        }
        // Na aula, o envio é o do bloco (impressão do conteúdo e "envio em dia" inclusos).
        const enviado = aoTerminar ? await aoTerminar().catch(() => false) : true
        if (!enviado) return
        if (sair && desde(faixa, 'construtor')) sair()
        else setFesta(true)
      } finally {
        ocupado.current = false
        setFinishing(false)
      }
    })()
  }

  return {
    pronto,
    finishing,
    festa,
    festaCurta: faixa === 'faisca' && !naAula && Boolean(sair),
    fecharFesta: () => setFesta(false),
    sair,
    enviado: Boolean(aoTerminar),
  }
}
