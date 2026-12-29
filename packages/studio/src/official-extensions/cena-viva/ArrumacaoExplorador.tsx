import { Botao, BotaoDePainel, Desenho, type Icone, Ouvir } from '@sistemazero/ui/kids'
import { Blocks, Box, BringToFront, Palette, Plus, SendToBack, Trash2 } from 'lucide-react'
import { type ComponentPropsWithoutRef, type JSX, lazy, type ReactNode, Suspense } from 'react'
import { speechAvailable } from '../../core/deviceSpeech'
import { cenaReadyArt } from './art'
import { isCenaPlatformName } from './assetPicture'
import {
  type Arrumacao,
  cap,
  type Figure,
  mostrarNaBandeja,
  nomeFalado,
  programs,
  say,
  useArrumacao,
} from './useArrumacao'

// A gaveta do Pinta e do Molda só baixa quando a criança a abre.
const TrazerExplorador = lazy(() =>
  import('./TrazerExplorador').then((m) => ({ default: m.TrazerExplorador })),
)

/**
 * Personagens e Cenários do Explorador, embaixo do palco (canvas do Explorador, página 7c,
 * 24/12/2026): cartões claros com a figura e o nome, cinco por linha, e no título o Ouvir e o Tirar
 * de quem está escolhido. Com a bandeja do Pôr aberta, os Cenários e o Tirar saem da frente.
 *
 * O que cada toque faz é o de sempre (`useArrumacao`).
 */
export function ArrumacaoExplorador(): JSX.Element | null {
  const a = useArrumacao()
  if (!a) return null
  const { chosenFigure, scene, table, readOnly } = a
  return (
    <section
      // `sz-cena-arrumacao`: por onde os roteiros de gravação das aulas acham os cartões.
      className="sz-cena-arrumacao sz-jogo__arrumacao"
      aria-label="Arrumar o palco"
      data-sz-cena-arrumacao=""
      ref={a.ancorar}
    >
      <Parte
        titulo="Personagens"
        acoes={
          chosenFigure && !scene && !a.trayOpen ? (
            <AcoesDoEscolhido arrumacao={a} figura={chosenFigure} titulo="Personagens" />
          ) : null
        }
      >
        <div className="sz-jogo__grade">
          {a.cast.map((figure) => (
            <Cartao
              key={figure.value}
              figura={figure}
              aria-pressed={figure.value === a.chosen}
              disabled={readOnly}
              onClick={() => a.choose(figure)}
            />
          ))}
          {readOnly ? null : (
            <Mais
              nome="Pôr"
              aria-label="Pôr um personagem"
              aria-expanded={a.trayOpen}
              disabled={a.full}
              onClick={a.toggleTray}
            />
          )}
        </div>
        {a.asking === chosenFigure?.value && !scene && a.usage && !readOnly ? (
          <Pergunta arrumacao={a} figura={chosenFigure} />
        ) : null}
        {a.trayOpen && !readOnly ? (
          <Bandeja titulo="Quem vai entrar?" figuras={a.offstage} onEscolher={a.place}>
            <Trazer icone={table ? Box : Palette} onClick={a.bringArt}>
              {table ? 'Trazer do Molda' : a.comGaveta ? 'Trazer do Pinta' : 'Desenhar no Pinta'}
            </Trazer>
          </Bandeja>
        ) : null}
      </Parte>
      {table || a.trayOpen ? null : (
        <Parte
          titulo="Cenários"
          acoes={
            scene && !a.sceneTrayOpen ? (
              <AcoesDoEscolhido arrumacao={a} figura={scene} titulo="Cenários" />
            ) : null
          }
        >
          <div className="sz-jogo__grade" data-sz-cenarios="">
            {a.visibleScenes.map((figure) => (
              <Cartao
                key={figure.value}
                figura={figure}
                cheia
                aria-pressed={figure.value === a.inicio}
                disabled={readOnly}
                onClick={() => a.chooseScene(figure)}
              />
            ))}
            {readOnly ? null : (
              <Mais
                nome="Trazer"
                aria-label="Trazer um cenário"
                aria-expanded={a.hiddenScenes.length > 0 ? a.sceneTrayOpen : undefined}
                data-sz-cena-trazer-cenario=""
                onClick={a.toggleSceneTray}
              />
            )}
          </div>
          {a.sceneTrayOpen && !readOnly && a.hiddenScenes.length > 0 ? (
            <Bandeja
              titulo="Qual cenário?"
              figuras={a.hiddenScenes}
              cheias
              onEscolher={a.restoreScene}
            >
              <Trazer icone={Palette} onClick={a.bringScene}>
                Trazer do Pinta
              </Trazer>
            </Bandeja>
          ) : null}
        </Parte>
      )}
      {a.gaveta ? (
        <Suspense fallback={null}>
          <TrazerExplorador {...a.gaveta} />
        </Suspense>
      ) : null}
    </section>
  )
}

/** O nome na tela: o da arte pronta, ou o que a criança deu ao desenho. */
const naTela = (figura: Figure) => cap(nomeFalado(figura.label))

/** As figuras da plataforma ditas com "a": as outras vão com "o". */
const COM_A = new Set(['estrela', 'lampada', 'praia', 'floresta', 'noite', 'lagoa'])

/** "Tirar o gato", "Tirar a praia". Do desenho da criança não se sabe o gênero: "Tirar meu castelo". */
export function fraseDeTirar({ value, label }: Figure): string {
  const nome = nomeFalado(label)
  if (!isCenaPlatformName(value)) return `Tirar ${nome}`
  const pronta = cenaReadyArt(value)
  return `Tirar ${pronta && COM_A.has(pronta.id) ? 'a' : 'o'} ${pronta ? nome : cap(nome)}`
}

function Parte({
  titulo,
  acoes,
  children,
}: {
  titulo: string
  acoes: ReactNode
  children: ReactNode
}) {
  return (
    <section className="sz-jogo__parte" aria-label={titulo}>
      <div className="sz-jogo__linha">
        <h3 className="sz-jogo__titulo">{titulo}</h3>
        {acoes ? <div className="sz-jogo__acoes">{acoes}</div> : null}
      </div>
      {children}
    </section>
  )
}

function AcoesDoEscolhido({
  arrumacao: a,
  figura,
  titulo,
}: {
  arrumacao: Arrumacao
  figura: Figure
  titulo: string
}) {
  const tirar = fraseDeTirar(figura)
  const cenario = a.scene === figura
  return (
    <>
      {speechAvailable() ? (
        <Ouvir
          redondo
          rotulo={`Ouvir: ${figura.label}`}
          onClick={() => say(`${titulo}: ${figura.label}`, figura.value)}
        />
      ) : null}
      {a.canLayer && !cenario ? (
        <BotaoDePainel
          icone={a.onTop ? SendToBack : BringToFront}
          className="sz-jogo__curto"
          onClick={() => a.changeLayer(figura)}
        >
          {a.onTop ? 'Pôr atrás' : 'Pôr na frente'}
        </BotaoDePainel>
      ) : null}
      {a.canRemove && (cenario || a.asking !== figura.value) ? (
        <BotaoDePainel
          icone={Trash2}
          className="sz-jogo__curto sz-jogo__tirar"
          aria-label={cenario ? tirar : `${tirar} da cena`}
          onClick={() => (cenario ? a.removeScene(figura) : a.askRemove(figura))}
        >
          Tirar<span className="sz-jogo__quem">{tirar.slice('Tirar'.length)}</span>
        </BotaoDePainel>
      ) : null}
    </>
  )
}

/** Quem tem programas não sai com um toque só: a criança vê os blocos dele ou tira tudo. */
function Pergunta({ arrumacao: a, figura }: { arrumacao: Arrumacao; figura: Figure }) {
  if (!a.usage) return null
  return (
    <fieldset ref={mostrarNaBandeja} className="sz-jogo__pergunta" aria-label="Tirar da cena">
      <p>
        {a.usage.citado
          ? `${naTela(figura)} aparece em outro programa.`
          : `${naTela(figura)} tem ${programs(a.usage.programas)}.`}
      </p>
      <Botao papel="outro" icone={Blocks} onClick={() => a.showBlocks(figura)}>
        Ver os blocos
      </Botao>
      {a.usage.citado ? null : (
        <Botao papel="tirar" onClick={() => a.remove(figura)}>
          Tirar tudo
        </Botao>
      )}
    </fieldset>
  )
}

function Cartao({
  figura,
  cheia = false,
  ...resto
}: {
  figura: Figure
  /** O cenário preenche o quadro; o personagem cabe inteiro nele. */
  cheia?: boolean
} & ComponentPropsWithoutRef<'button'>) {
  return (
    <button type="button" aria-label={figura.label} {...resto} className="sz-jogo__cartao">
      <span className="sz-jogo__figura" data-cheia={cheia || undefined}>
        {figura.src ? <img src={figura.src} alt="" draggable={false} /> : null}
      </span>
      <span className="sz-jogo__nome">{naTela(figura)}</span>
    </button>
  )
}

/** O cartão do mais: Pôr um personagem, Trazer um cenário. */
function Mais({ nome, ...resto }: { nome: string } & ComponentPropsWithoutRef<'button'>) {
  return (
    <button type="button" {...resto} className="sz-jogo__cartao">
      <span className="sz-jogo__figura">
        <Desenho icone={Plus} traco={3} />
      </span>
      <span className="sz-jogo__nome">{nome}</span>
    </button>
  )
}

function Bandeja({
  titulo,
  figuras,
  cheias,
  onEscolher,
  children,
}: {
  titulo: string
  figuras: readonly Figure[]
  cheias?: boolean
  onEscolher: (figura: Figure) => void
  children: ReactNode
}) {
  return (
    <fieldset ref={mostrarNaBandeja} className="sz-jogo__bandeja">
      <legend>{titulo}</legend>
      {figuras.map((figura) => (
        <Cartao
          key={figura.value}
          figura={figura}
          cheia={cheias}
          onClick={() => onEscolher(figura)}
        />
      ))}
      {children}
    </fieldset>
  )
}

function Trazer({
  icone,
  children,
  ...resto
}: { icone: Icone } & ComponentPropsWithoutRef<'button'>) {
  return (
    <button type="button" {...resto} className="sz-jogo__trazer">
      <Desenho icone={icone} />
      {children}
    </button>
  )
}
