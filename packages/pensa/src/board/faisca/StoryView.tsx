/**
 * "Ver minha história": as páginas da ideia em ordem, uma por vez, com a figura grande e a frase. A
 * frase é da plataforma. O que a criança escreveu aparece à parte, com a voz dela ou a do aparelho.
 */
import { Botao, Janela, Passos } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import type { OuvirDoQuadro } from '../historia/LugarDaHistoria'
import { ItemArt } from './FaiscaArt'
import { type FaiscaBoardView, faiscaItemHasArt, faiscaItemName, faiscaStory } from './model'

export function StoryView({
  view,
  listenBoard,
  onClose,
}: {
  view: FaiscaBoardView
  listenBoard?: OuvirDoQuadro
  onClose(): void
}) {
  const pages = faiscaStory(view)
  const [index, setIndex] = useState(0)
  const at = Math.min(index, pages.length - 1)
  const page = pages[at]
  if (!page) return null
  const who = view.items.quem
  const items = page.slots.flatMap((slot) => view.items[slot] ?? [])
  const told = items.filter((item) => item.caption.trim())
  const said = 'Ouvir o que você contou'
  return (
    <Janela
      titulo={who ? `A história d${faiscaItemName(who, null)}` : 'A minha história'}
      largura="larga"
      aEsquerda={false}
      onFechar={onClose}
      acoes={
        <>
          {at === pages.length - 1 ? (
            <Botao papel="denovo" onClick={() => setIndex(0)}>
              Contar de novo
            </Botao>
          ) : (
            <Botao papel="seguir" onClick={() => setIndex(at + 1)}>
              Próximo
            </Botao>
          )}
          <Botao
            papel="outro"
            icone={ArrowLeft}
            disabled={at === 0}
            onClick={() => setIndex(at - 1)}
          >
            Voltar
          </Botao>
        </>
      }
    >
      <Passos nomes={pages.map(({ label }) => label)} atual={at} />
      <section className="pz-pagina" aria-live="polite" aria-label={page.label}>
        <div className="pz-pagina__figuras">
          {items.filter(faiscaItemHasArt).map((item) => (
            <ItemArt key={item.nodeId} item={item} who={who} />
          ))}
        </div>
        <div className="kz-linha">
          <p className="kz-secao">{page.text}</p>
          <Dizer frases={[page.text]} rotulo="Ouvir esta página" />
        </div>
        {page.freeText ? (
          <div className="kz-linha">
            <p>{page.freeText}</p>
            {listenBoard?.(
              told.map((item) => item.nodeId),
              told.map((item) => item.caption),
              said,
            ) ?? <Dizer frases={[page.freeText]} rotulo={said} daCrianca />}
          </div>
        ) : null}
      </section>
    </Janela>
  )
}
