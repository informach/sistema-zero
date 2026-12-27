import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import {
  AvisoDaBarra,
  BarraDoEditor,
  Botao,
  BotaoComFigura,
  BotaoDeDesenho,
  BotaoDePainel,
  Guardado,
  Opcao,
  Opcoes,
  Selo,
  Voltar,
} from '@sistemazero/ui/kids'
import {
  CircleHelp,
  Ellipsis,
  History,
  Redo2,
  Share2,
  Sparkles,
  TriangleAlert,
  Undo2,
} from 'lucide-react'
import { type JSX, lazy, type MouseEvent, type ReactNode, Suspense, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import type { IDEMode } from '#core'
import type { MenuSection } from '#ui'
import { useUIStore, useUIStoreApi } from '../../../state/uiStore'
import { useStudioConfig } from '../../../studio/config'
import {
  type StudioHostChromeHelp,
  type StudioHostChromeStatus,
  useStudioHostChrome,
} from '../../../studio/host-chrome'
import { useT } from '../../../studio/i18n'
import { useStudioLayout } from '../../../studio/layoutContext'
import { OuvirFrase } from '../../OuvirFrase'
import {
  STUDIO_BAR_LABELS_MIN_PX,
  STUDIO_PHONE_BAR_MAX_PX,
  STUDIO_TABLET_BAR_MAX_PX,
} from '../layoutBreakpoints'
import { BotaoDasVersoes, useTemVersoes } from '../VersoesDoProjeto'
import { MaisOpcoes } from './MaisOpcoes'
import { DESENHO_DO_MODO, ModeSegment } from './ModeSegment'
import type { UndoRedoState } from './UndoRedo'

const JanelaDoNome = lazy(() =>
  import('@sistemazero/ui/kids/galeria').then((m) => ({ default: m.JanelaDoNome })),
)

const MiniaturaDaCena = lazy(() =>
  import('../../../official-extensions/cena-viva/MiniaturaDaCena').then((m) => ({
    default: m.MiniaturaDaCena,
  })),
)

const NAO_GUARDOU = ['Ainda não guardei o seu jogo.', 'Ele continua aqui na tela.'] as const

export interface BarraDaFaixaProps {
  nome: string
  onMudarNome: (nome: string) => void
  /** Volta a "Meus projetos". Dentro da aula não há para onde voltar. */
  onSair?: () => void
  /** O jogo tem a Cena Viva: a miniatura é o cenário do começo. */
  cenaViva: boolean
  guardar: { erro: string | null; pendente: boolean; tentar: () => void }
  desfazer: UndoRedoState | null
  /** As seções do menu "⋯" (`menuLayout.ts`). */
  secoes: readonly MenuSection[]
  /** Desfazer com a palavra ao lado e sempre à vista (Faísca). */
  porExtenso?: boolean
  compartilhar: { rotulo: string; porQueNao: string | null; abrir: () => void } | null
  /** Rodar e Parar, quando o palco não os tem. */
  rodar?: ReactNode
  /** Blocos e Ponte. */
  modos?: {
    todos: readonly IDEMode[]
    atual: IDEMode
    trocar: (modo: IDEMode) => void
  } | null
  /** O Zappy, do Construtor em diante. */
  zappy?: { aberto: boolean; abrir: (aberto: boolean) => void } | null
  /** Onde "Mais opções" abre: ao lado dos blocos, embaixo da barra. */
  lugarDoPainel: HTMLElement | null
}

/** O que a barra diz sobre guardar: primeiro este computador, depois a conta. */
function estaGuardado(pendente: boolean, conta: StudioHostChromeStatus | null) {
  if (pendente || conta?.icon === 'upload') return 'guardando'
  return conta?.tone === 'warn' ? 'aqui' : 'guardado'
}

function EstadoDoJogo({
  erro,
  pendente,
  conta,
}: {
  erro: string | null
  pendente: boolean
  conta: StudioHostChromeStatus | null
}) {
  if (erro) return <Guardado naBarra estado="falhou" />
  // A cópia da conta falhou, e a deste computador está guardada: a frase do host conta o que houve.
  if (!pendente && conta?.tone === 'danger')
    return (
      <span role="status" aria-live="off" title={conta.text}>
        <Selo tipo="lembrete" icone={TriangleAlert}>
          {conta.label}
        </Selo>
      </span>
    )
  return <Guardado naBarra estado={estaGuardado(pendente, conta)} />
}

/** Ctrl, Cmd e o botão do meio ficam com o navegador: a ajuda abre em outra aba. */
const cliqueSimples = (e: MouseEvent) =>
  e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey

function MeAjuda({ ajuda, onAbrir }: { ajuda: StudioHostChromeHelp; onAbrir: () => void }) {
  return (
    <BotaoComFigura
      como="a"
      acao="ajuda"
      href={ajuda.href}
      aria-expanded={ajuda.onNavigate ? Boolean(ajuda.open) : undefined}
      onClick={(e: MouseEvent) => {
        if (!ajuda.onNavigate || !cliqueSimples(e)) return
        e.preventDefault()
        onAbrir()
      }}
    >
      {ajuda.label}
    </BotaoComFigura>
  )
}

/**
 * A barra do alto do Estúdio no design system, nas sete faixas. A `Topbar` guarda o que
 * cada botão faz; aqui só está a ordem, que é a das quatro ferramentas. A ajuda é o "Me ajuda" até o
 * Explorador e o Zappy do Construtor em diante. Sem espaço, os botões entram no painel "Mais
 * opções": primeiro Versões, Apoios e a ajuda (tablet em pé), depois Desfazer e Refazer (celular).
 */
export function BarraDaFaixa({
  nome,
  onMudarNome,
  onSair,
  cenaViva,
  guardar,
  desfazer,
  secoes,
  porExtenso = false,
  compartilhar,
  rodar,
  modos = null,
  zappy = null,
  lugarDoPainel,
}: BarraDaFaixaProps): JSX.Element {
  const ui = useUIStoreApi()
  const opcoes = useUIStore((s) => s.maisOpcoes)
  const nomeDaFaisca = useStudioConfig().faisca && Boolean(onSair)
  const [mudandoNome, setMudandoNome] = useState(false)
  // Tocou em Compartilhar antes da hora: a barra conta o que falta, enquanto faltar.
  const [recusou, setRecusou] = useState(false)
  const host = useStudioHostChrome()
  const temVersoes = useTemVersoes()
  const { width } = useStudioLayout()
  const celular = width < STUDIO_PHONE_BAR_MAX_PX
  // Na aula não há Voltar nem nome comprido: o lugar só aperta no celular.
  const estreita = celular || (onSair !== undefined && width < STUDIO_TABLET_BAR_MAX_PX)
  const id = useId()
  // Onde há Zappy, a ajuda da barra é ele.
  const ajuda = zappy ? null : (host?.askHelp ?? null)
  const conta = host?.status ?? null
  const t = useT()
  const fechar = () => ui.setState({ maisOpcoes: false })
  // O Zappy e "Mais opções" abrem no mesmo lugar: um fecha o outro.
  const alternarZappy = () => {
    fechar()
    zappy?.abrir(!zappy.aberto)
  }
  // A ajuda e "Mais opções" abrem no mesmo lugar: uma fecha a outra.
  const abrirAjuda = () => {
    fechar()
    if (ajuda?.onNavigate) ajuda.onNavigate()
    else if (ajuda) window.location.assign(ajuda.href)
  }
  const abrirOpcoes = () => {
    if (!opcoes && ajuda?.open) ajuda.onNavigate?.()
    if (!opcoes && zappy?.aberto) zappy.abrir(false)
    ui.setState({ maisOpcoes: !opcoes })
  }
  const porQueNao = compartilhar?.porQueNao ?? null
  // Na Faísca o menu só existe quando algum botão não coube na barra.
  const temOpcoes = secoes.length > 0 || celular || (estreita && onSair !== undefined)
  // No celular, o Refazer das outras faixas já vem nas seções.
  const refazer = celular && secoes.length === 0 ? desfazer : null
  return (
    <>
      <BarraDoEditor
        curto
        voltar={
          onSair ? (
            <Voltar
              como="button"
              type="button"
              rotulo="Voltar para Meus projetos"
              title="Voltar à lista de projetos"
              onClick={onSair}
            />
          ) : (
            <>
              <CreatorPresentationControls so="apoios" />
              <CreatorPresentationControls so="ouvir" />
            </>
          )
        }
        miniatura={
          cenaViva && onSair ? (
            <Suspense fallback={null}>
              <MiniaturaDaCena />
            </Suspense>
          ) : undefined
        }
        nome={nome}
        onAbrirNome={nomeDaFaisca ? () => setMudandoNome(true) : undefined}
        onMudarNome={onMudarNome}
        campoDoNome="Nome do projeto"
        // Ao expandir, a barra também assume os botões de envio da aula.
        guardado={
          onSair || host?.actions ? (
            <EstadoDoJogo erro={guardar.erro} pendente={guardar.pendente} conta={conta} />
          ) : (
            host?.lessonStatus
          )
        }
        meio={rodar}
        daAula={host?.actions}
        fim={
          compartilhar ? (
            <Botao
              papel="seguir"
              icone={Share2}
              // Sem `disabled`: quem toca precisa saber por que ainda não dá.
              aria-disabled={porQueNao ? true : undefined}
              onClick={() => (porQueNao ? setRecusou(true) : compartilhar.abrir())}
            >
              {compartilhar.rotulo}
            </Botao>
          ) : null
        }
        aviso={
          guardar.erro ? (
            <AvisoDaBarra
              estado="falhou"
              titulo={NAO_GUARDOU[0]}
              ouvir={<OuvirFrase texto={NAO_GUARDOU.join(' ')} />}
              acao={
                <Botao papel="denovo" onClick={guardar.tentar}>
                  Tentar de novo
                </Botao>
              }
            >
              {NAO_GUARDOU[1]}
            </AvisoDaBarra>
          ) : recusou && porQueNao ? (
            <AvisoDaBarra estado="falta" titulo={porQueNao} />
          ) : null
        }
      >
        {modos && !celular ? (
          <ModeSegment
            modes={modos.todos}
            active={modos.atual}
            onSelect={modos.trocar}
            iconOnly={width < STUDIO_BAR_LABELS_MIN_PX}
            doKids
          />
        ) : null}
        {estreita ? null : (
          <>
            <BotaoDasVersoes />
            {zappy ? (
              <BotaoDePainel
                emPe
                icone={Sparkles}
                aberto={zappy.aberto}
                aria-controls="sz-zappy-panel"
                aria-label={zappy.aberto ? 'Fechar Zappy' : 'Abrir Zappy'}
                onClick={alternarZappy}
              >
                Zappy
              </BotaoDePainel>
            ) : null}
            {onSair ? <CreatorPresentationControls so="apoios" /> : null}
            {ajuda ? <MeAjuda ajuda={ajuda} onAbrir={abrirAjuda} /> : null}
          </>
        )}
        {desfazer && porExtenso && !estreita ? (
          <BotaoComFigura
            acao="desfazer"
            disabled={!desfazer.canUndo}
            onClick={() => desfazer.adapter?.undo()}
          />
        ) : desfazer && (porExtenso || !celular) ? (
          <BotaoDeDesenho
            rotulo="Desfazer"
            icone={Undo2}
            disabled={!desfazer.canUndo}
            onClick={() => desfazer.adapter?.undo()}
          />
        ) : null}
        {desfazer && porExtenso && !estreita ? (
          <BotaoComFigura
            acao="refazer"
            disabled={!desfazer.canRedo}
            onClick={() => desfazer.adapter?.redo()}
          />
        ) : desfazer && !celular ? (
          <BotaoDeDesenho
            rotulo="Refazer"
            icone={Redo2}
            disabled={!desfazer.canRedo}
            onClick={() => desfazer.adapter?.redo()}
          />
        ) : null}
        {temOpcoes ? (
          <BotaoDeDesenho
            rotulo="Mais opções"
            icone={Ellipsis}
            aria-expanded={opcoes}
            aria-controls={opcoes ? id : undefined}
            onClick={abrirOpcoes}
          />
        ) : null}
      </BarraDoEditor>
      {nomeDaFaisca && mudandoNome ? (
        <Suspense fallback={null}>
          <JanelaDoNome
            ferramenta="estudio"
            tema="jogo"
            titulo="Que nome ele vai ter?"
            rotulo="Nome do jogo"
            atual={nome}
            usados={[]}
            comSugestoes={false}
            comCancelar
            figuraAcima
            figura={cenaViva ? <MiniaturaDaCena /> : undefined}
            botao="Guardar o nome"
            onFechar={() => setMudandoNome(false)}
            onGuardar={(novo) => {
              if (novo !== nome) onMudarNome(novo)
              setMudandoNome(false)
            }}
          />
        </Suspense>
      ) : null}
      {opcoes && temOpcoes && lugarDoPainel
        ? createPortal(
            <MaisOpcoes
              id={id}
              secoes={secoes}
              onFechar={fechar}
              antes={
                <>
                  {celular && modos ? (
                    <Opcoes nome={t('topbar.modes')}>
                      {modos.todos.map((modo) => (
                        <Opcao
                          key={modo}
                          icone={DESENHO_DO_MODO[modo]}
                          nome={t(`mode.${modo}`)}
                          ligada={modos.atual === modo}
                          onClick={() => {
                            fechar()
                            modos.trocar(modo)
                          }}
                        />
                      ))}
                    </Opcoes>
                  ) : null}
                  {refazer ? (
                    <Opcoes nome="O meu jogo">
                      <Opcao
                        icone={Redo2}
                        nome="Refazer"
                        disabled={!refazer.canRedo}
                        onClick={() => refazer.adapter?.redo()}
                      />
                    </Opcoes>
                  ) : null}
                  {estreita && (onSair || zappy) ? (
                    <Opcoes nome="Ajuda e versões">
                      {zappy ? (
                        <Opcao icone={Sparkles} nome="Zappy" onClick={alternarZappy} />
                      ) : null}
                      {ajuda ? (
                        <Opcao icone={CircleHelp} nome={ajuda.label} onClick={abrirAjuda} />
                      ) : null}
                      {temVersoes ? (
                        <Opcao
                          icone={History}
                          nome="Versões"
                          onClick={() => ui.setState({ maisOpcoes: false, versoesAbertas: true })}
                        />
                      ) : null}
                      {onSair ? <CreatorPresentationControls so="apoios" /> : null}
                    </Opcoes>
                  ) : null}
                </>
              }
            />,
            lugarDoPainel,
          )
        : null}
    </>
  )
}
