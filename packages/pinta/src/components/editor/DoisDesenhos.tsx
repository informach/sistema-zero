import { Botao, DuasVersoes, Janela } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Palette } from 'lucide-react'
import type { JSX } from 'react'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { COPY } from '../../core/copy'
import { drawingTitle } from '../../core/freeName'
import { usePintaGallery } from '../appContext'
import { FotoDoDesenho } from '../gallery/miniatura'

/**
 * O mesmo desenho mudou em outra janela. O que foi feito aqui já virou uma cópia, que é a que segue
 * aberta: a janela mostra as duas, para ninguém achar que perdeu.
 */
export default function DoisDesenhos({
  daqui,
  deLa,
  aoVerTodos,
  onFechar,
}: {
  daqui: PintaWorkshopAsset
  /** O id do desenho que ficou com a mudança da outra janela. */
  deLa: string
  /** Na aula não há galeria para onde ir. */
  aoVerTodos: (() => void) | null
  onFechar: () => void
}): JSX.Element | null {
  const outro = usePintaGallery((state) => state.assets.find(({ id }) => id === deLa))
  const C = COPY.editor.doisDesenhos
  return (
    <Janela
      titulo={C.titulo}
      aEsquerda={false}
      semX={!!aoVerTodos}
      frase={C.frase}
      ouvir={<Dizer frases={[C.titulo, C.frase]} />}
      largura={outro ? 'larga' : 'comum'}
      onFechar={onFechar}
      acoes={
        <>
          <Botao papel="seguir" onClick={onFechar}>
            {C.continuar}
          </Botao>
          {aoVerTodos ? (
            <Botao papel="outro" icone={Palette} onClick={aoVerTodos}>
              {C.verTodos}
            </Botao>
          ) : null}
        </>
      }
    >
      {outro ? (
        <DuasVersoes
          versoes={[
            { nome: drawingTitle(daqui), apoio: C.este, foto: <FotoDoDesenho asset={daqui} /> },
            {
              nome: drawingTitle(outro),
              apoio: aoVerTodos ? C.outro : C.outroNaAula,
              foto: <FotoDoDesenho asset={outro} />,
            },
          ]}
        />
      ) : null}
    </Janela>
  )
}
