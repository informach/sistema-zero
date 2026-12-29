import { Botao } from '@sistemazero/ui/kids'
import { JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import { Blocks, Box, Play } from 'lucide-react'
import type { JSX } from 'react'
import { COPY } from '../../../core/copy'
import { FAISCA_SCENE_COPY, INVENTOR_SCENE_COPY } from '../../../core/faiscaSceneCopy'
import { ArteDoMolda } from '../../gallery/figuras'

const copy = FAISCA_SCENE_COPY.party
const jogo = INVENTOR_SCENE_COPY.conferir

/** "Seu modelo ficou pronto!", com a foto da mesa como ela está. */
export function FestaDoModelo({
  festaCurta = false,
  foto,
  enviado,
  aoContinuar,
  aoSair,
}: {
  festaCurta?: boolean
  /** `null` quando o palco não pôde fotografar. */
  foto: string | null
  /** O bloco da aula mandou o modelo para a equipe. */
  enviado: boolean
  aoContinuar: () => void
  /** "Meus modelos". Na aula não há para onde ir. */
  aoSair?: () => void
}): JSX.Element {
  return (
    <JanelaDoZappy
      festaCurta={festaCurta}
      semX={festaCurta}
      titulo={copy.title}
      frase={enviado ? copy.sent : aoSair ? copy.saved : copy.savedInLesson}
      jeito="celebrating"
      foto={foto ? <img src={foto} alt={copy.picture} /> : <ArteDoMolda nome="m-mesa3d" />}
      onFechar={aoContinuar}
      acoes={(fechar) => (
        <>
          <Botao papel="seguir" grande icone={Play} onClick={fechar}>
            {copy.keep}
          </Botao>
          {aoSair ? (
            <Botao papel="outro" grande icone={Box} onClick={aoSair}>
              {copy.gallery}
            </Botao>
          ) : null}
        </>
      )}
    />
  )
}

/** "Usar no jogo" deu certo: o modelo entrou no jogo, ou está guardado para o Estúdio trazer. */
export function ModeloNoJogo({
  foto,
  foi,
  camera,
  aoFicar,
  aoAbrirEstudio,
}: {
  foto: string | null
  /** O jogo já usa este modelo. */
  foi: boolean
  /** "em perspectiva". */
  camera: string
  aoFicar: () => void
  /** Na aula, e para quem não tem o Estúdio, não há para onde ir. */
  aoAbrirEstudio?: () => void
}): JSX.Element {
  return (
    <JanelaDoZappy
      somenteFoto
      titulo={foi ? jogo.foi : jogo.guardou}
      frase={foi ? jogo.foiCamera(camera) : jogo.guardouComo}
      jeito="celebrating"
      foto={foto ? <img src={foto} alt={copy.picture} /> : <ArteDoMolda nome="m-mesa3d" />}
      onFechar={aoFicar}
      acoes={(fechar) => (
        <>
          {aoAbrirEstudio ? (
            <Botao papel="seguir" grande icone={Blocks} onClick={aoAbrirEstudio}>
              {COPY.gallery.openStudio}
            </Botao>
          ) : null}
          <Botao papel="outro" grande icone={Box} onClick={fechar}>
            {jogo.ficar}
          </Botao>
        </>
      )}
    />
  )
}
