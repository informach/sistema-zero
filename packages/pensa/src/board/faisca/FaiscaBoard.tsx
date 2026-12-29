/**
 * A história da Faísca: o Zappy pergunta o próximo lugar e o quadro tem cinco (Quem?, Onde? e os três
 * passos de "O que acontece?"). Cada lugar tem UMA coisa: figura pronta, ação, desenho ou desenho do
 * Pinta, com o que a criança contou embaixo. Tocar na figura mostra Trocar, Contar e Apagar. Tudo
 * grava pelo quadro de sempre (`usePensaBoard`: desfazer, versões e a gravação sozinha).
 *
 * Vozes: o que a plataforma escreve sai na voz do Zappy; o que a criança escreveu, só na do aparelho
 * ou na que ela gravou (nunca num serviço de voz).
 */
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import {
  AvisoCurto,
  Balao,
  Botao,
  BotaoDeDesenho,
  Desenho,
  FiguraDaFerramenta,
  TelaDaFerramenta,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { Dizer, EsperaCheia, JanelaDoZappy, VozDaFerramenta } from '@sistemazero/ui/kids/galeria'
import {
  ArrowRight,
  Blocks,
  Image as ImageIcon,
  Lightbulb,
  Play,
  Trash2,
  Users,
} from 'lucide-react'
import { Fragment, lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react'
import { type PensaHostAdapter, PensaStudioOpenError } from '../../core/types'
import { BarraDoPensa } from '../BarraDoPensa'
import { LugarDaHistoria, type OuvirDoQuadro } from '../historia/LugarDaHistoria'
import { JanelaDasVersoes, ParaUmAdulto } from '../historia/ParaUmAdulto'
import type { usePensaBoard } from '../usePensaBoard'
import {
  ActionsSheet,
  BridgeSheet,
  ChooseSheet,
  DrawSheet,
  FiguresSheet,
  ResumoDaHistoria,
} from './FaiscaSheets'
import {
  clearFaiscaSlot,
  FAISCA_SLOT,
  FAISCA_SLOTS,
  type FaiscaBoardView,
  type FaiscaItemInput,
  type FaiscaSlotId,
  faiscaActionCaption,
  faiscaCaptionIsFree,
  faiscaItemName,
  faiscaNextSlot,
  setFaiscaCaption,
  setFaiscaItem,
} from './model'
import { StoryView } from './StoryView'

const MudarONome = lazy(() => import('../MudarONome'))

type Janela =
  | { tipo: 'escolher' | 'acoes' | 'desenhar' | 'prontas' | 'pinta'; lugar: FaiscaSlotId }
  | { tipo: 'pronta' | 'historia' | 'ponte' | 'adulto' | 'versoes' | 'nome' }

const ESTUDIO_NAO_ABRIU = {
  'board-save': [
    'Sua ideia ainda não foi guardada',
    'Seu quadro continua aberto. Toque em Tentar de novo para guardar e abrir o Estúdio.',
  ],
  'cloud-check': ['O Estúdio não conseguiu conferir seus jogos', 'Sua ideia continua no Pensa.'],
  failed: ['O Estúdio não abriu', 'Sua ideia continua no Pensa.'],
} as const

const PINTA_NAO_ABRIU = [
  'Seu desenho ainda não foi guardado',
  'Seu desenho continua no quadro. Toque em Tentar de novo para abrir o Pinta.',
] as const

/** Quanto tempo "Apagou o gato" fica na tela. */
const AVISO_MS = 6000

export function FaiscaBoard({
  estado,
  doc,
  view,
  avisos,
  parada,
  saindo,
  aula,
  aoMudar,
  aoAndar,
  adapter,
  listenBoard,
  onDraftChange,
  onBack,
  onOpenFree,
  onDownload,
  tirar,
  linked = false,
  pintaApplied = false,
  onOpenStudio,
  onOpenPinta,
}: {
  estado: ReturnType<typeof usePensaBoard>
  doc: PensaBoardDocument
  view: FaiscaBoardView
  avisos?: ReactNode
  /** Guardando agora ou parado num aviso: nada muda no quadro. */
  parada: boolean
  /** Guardando para voltar à galeria. */
  saindo: boolean
  aula: boolean
  /** `false` = o quadro não aceitou agora. */
  aoMudar(doc: PensaBoardDocument): boolean
  aoAndar(para: 'undo' | 'redo'): void
  adapter: PensaHostAdapter
  listenBoard?: OuvirDoQuadro
  /** Há algo escrito num lugar que ainda não foi para o quadro. */
  onDraftChange(editing: boolean): void
  /** Para a galeria. A aula não tem para onde voltar. */
  onBack?: () => void
  /** Para um adulto: o mesmo documento no quadro livre. */
  onOpenFree(): void
  onDownload(): void
  /** `guarda` = dá para trazer de volta. */
  tirar?: { guarda: boolean; onClick: () => void }
  /** A ideia já tem projeto no Estúdio deste aparelho: "Abrir no Estúdio" vai direto. */
  linked?: boolean
  /** O desenho que acabou de chegar do Pinta ainda é a última mudança. */
  pintaApplied?: boolean
  /** Guarda o quadro e abre a ideia no Estúdio (só com o host que sabe). */
  onOpenStudio?: () => Promise<void>
  onOpenPinta?: () => Promise<void>
}) {
  const [escolhido, setEscolhido] = useState<FaiscaSlotId | null>(null)
  const [contando, setContando] = useState<FaiscaSlotId | null>(null)
  const [janela, setJanela] = useState<Janela | null>(null)
  const [apagou, setApagou] = useState<string | null>(null)
  const [indo, setIndo] = useState<'estudio' | 'pinta' | null>(null)
  const [naoFoi, setNaoFoi] = useState<{
    para: 'estudio' | 'pinta'
    frases: readonly [string, string]
  } | null>(null)
  const soVer = adapter.readOnly === true
  const parado = parada || soVer || indo !== null
  const quem = view.items.quem
  const proximo = faiscaNextSlot(view)
  const completa = proximo === null
  // A gravação que falhou para o quadro, mas a nova tentativa precisa poder concluí-la.
  const livre = !soVer && contando === null && indo === null
  const podeEstudio = livre && Boolean(onOpenStudio) && (completa || linked)
  const podePinta = livre && Boolean(onOpenPinta) && Boolean(quem?.strokes?.length || quem?.image)
  const fechar = () => setJanela(null)
  const largar = () => {
    setEscolhido(null)
    setContando(null)
  }

  useEffect(() => {
    if (!apagou) return
    const relogio = setTimeout(() => setApagou(null), AVISO_MS)
    return () => clearTimeout(relogio)
  }, [apagou])
  useEffect(() => {
    onDraftChange(contando !== null)
    return () => onDraftChange(false)
  }, [contando, onDraftChange])

  const abrirEscolha = (lugar: FaiscaSlotId) => {
    setContando(null)
    setJanela({ tipo: 'escolher', lugar })
  }
  function por(lugar: FaiscaSlotId, input: FaiscaItemInput) {
    const atual = view.items[lugar]
    // O que a criança contou fica na troca; a frase que a plataforma montou sai junto.
    const dela = faiscaCaptionIsFree(atual, quem) ? (atual?.caption ?? '') : ''
    const caption =
      input.caption ?? (input.action && !dela ? faiscaActionCaption(input.action, quem) : dela)
    aoMudar(setFaiscaItem(doc, view, lugar, { ...input, caption }).doc)
    fechar()
    largar()
  }
  const porAgora = useRef(por)
  porAgora.current = por
  function apagar(lugar: FaiscaSlotId) {
    const item = view.items[lugar]
    if (!item) return
    aoMudar(clearFaiscaSlot(doc, view, lugar))
    largar()
    setApagou(`Apagou ${faiscaItemName(item, quem) || 'o balão'}`)
  }
  const andar = (para: 'undo' | 'redo') => {
    largar()
    setApagou(null)
    aoAndar(para)
  }

  async function ir(para: 'estudio' | 'pinta') {
    const abrir = para === 'estudio' ? onOpenStudio : onOpenPinta
    if (!abrir || !(para === 'estudio' ? podeEstudio : podePinta)) return
    largar()
    fechar()
    setNaoFoi(null)
    setIndo(para)
    try {
      await abrir()
    } catch (error) {
      const motivo = error instanceof PensaStudioOpenError ? error.reason : 'failed'
      setNaoFoi({
        para,
        frases: para === 'pinta' ? PINTA_NAO_ABRIU : ESTUDIO_NAO_ABRIU[motivo],
      })
    } finally {
      setIndo(null)
    }
  }
  const verHistoria = () => {
    largar()
    setJanela({ tipo: 'historia' })
  }
  const irAoEstudio = () => {
    largar()
    if (linked) void ir('estudio')
    else setJanela({ tipo: 'ponte' })
  }
  const pergunta = proximo ? proximo.ask : 'Que história legal!'
  const convite = onOpenStudio
    ? 'Você pode ver a sua história, ou fazer ela no Estúdio.'
    : 'Você pode ver a sua história.'
  const depoisDePronta = (grande: boolean) => (
    <>
      {completa ? (
        <Botao
          papel="seguir"
          grande={grande}
          icone={Play}
          disabled={contando !== null}
          onClick={verHistoria}
        >
          Ver minha história
        </Botao>
      ) : null}
      {onOpenStudio && !soVer && (completa || linked) ? (
        <Botao
          papel="outro"
          grande={grande}
          icone={Blocks}
          disabled={parada || !podeEstudio}
          onClick={irAoEstudio}
        >
          {linked ? 'Abrir no Estúdio' : 'Fazer no Estúdio'}
        </Botao>
      ) : grande && onBack ? (
        <Botao papel="outro" grande icone={Lightbulb} onClick={onBack}>
          Minhas ideias
        </Botao>
      ) : null}
    </>
  )
  const lugar = (id: FaiscaSlotId) => (
    <LugarDaHistoria
      lugar={FAISCA_SLOT[id]}
      item={view.items[id]}
      quem={quem}
      parado={parado}
      agora={proximo?.id === id}
      escolhido={escolhido === id}
      contando={contando === id}
      adapter={adapter}
      ouvirDoQuadro={listenBoard}
      aoPor={() => abrirEscolha(id)}
      aoEscolher={() => {
        setContando(null)
        setEscolhido(escolhido === id ? null : id)
      }}
      aoContar={() => {
        setEscolhido(id)
        setContando(id)
      }}
      aoApagar={() => apagar(id)}
      aoCaprichar={id === 'quem' && podePinta ? () => void ir('pinta') : undefined}
      aoGuardarOQueContou={(texto) => {
        aoMudar(setFaiscaCaption(doc, view, id, texto))
        largar()
      }}
      aoDesistir={largar}
    />
  )

  return (
    <VozDaFerramenta daAula={aula ? adapter.renderPlatformListen : undefined}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: Esc tira a escolha do lugar; o foco está nos botões de dentro. */}
      <div
        className="pz-aberto"
        onKeyDown={(e) => {
          if (e.key === 'Escape' && escolhido && !contando) setEscolhido(null)
        }}
      >
        <TelaDaFerramenta
          nome={doc.title || 'Minha ideia'}
          parada={saindo}
          avisos={avisos}
          barra={
            <BarraDoPensa
              faixa="faisca"
              estado={estado}
              nome={doc.title || 'Minha ideia'}
              porGuardar={contando !== null}
              soAqui={aula || adapter.boardStorage === 'temporary'}
              aoAndar={andar}
              parada={saindo || indo !== null}
              voltar={
                onBack
                  ? { rotulo: 'Voltar para Minhas ideias', ocupado: saindo, onClick: onBack }
                  : null
              }
              extra={
                <BotaoDeDesenho
                  rotulo="Mais coisas, para um adulto"
                  icone={Users}
                  aria-haspopup="dialog"
                  onClick={() => setJanela({ tipo: 'adulto' })}
                />
              }
              fim={
                onBack
                  ? {
                      rotulo: 'Pronto!',
                      ocupado: saindo && 'Guardando…',
                      // Com os cinco lugares cheios a história está pronta; antes disso ela fica guardada.
                      onClick: completa ? () => setJanela({ tipo: 'pronta' }) : onBack,
                    }
                  : null
              }
            />
          }
        >
          <div className="pz-historia">
            <div className="pz-historia__fala">
              <Balao
                quem={<ZappyDaCasa jeito={completa ? 'celebrating' : 'speaking'} />}
                ouvir={
                  <Dizer
                    frases={completa ? [pergunta, convite] : [pergunta]}
                    rotulo="Ouvir a pergunta"
                  />
                }
              >
                <span role="status">{pergunta}</span>
              </Balao>
              {depoisDePronta(false)}
            </div>
            <div className="pz-historia__quem">
              {lugar('quem')}
              {lugar('onde')}
            </div>
            <div className="pz-historia__titulo">
              <h2 className="kz-secao">O que acontece?</h2>
              <Dizer frases={['O que acontece?']} />
            </div>
            <ol className="pz-historia__passos">
              {FAISCA_SLOTS.filter((cada) => cada.kind === 'step').map((passo, i) => (
                <Fragment key={passo.id}>
                  {i ? (
                    <li aria-hidden>
                      <Desenho icone={ArrowRight} traco={3.4} />
                    </li>
                  ) : null}
                  <li>{lugar(passo.id)}</li>
                </Fragment>
              ))}
            </ol>
            {apagou || pintaApplied ? (
              <div className="pz-historia__aviso">
                <AvisoCurto
                  icone={apagou ? Trash2 : ImageIcon}
                  acao={
                    estado.canUndo && !parado
                      ? { nome: 'Desfazer', onClick: () => andar('undo') }
                      : undefined
                  }
                >
                  {apagou ?? 'Seu desenho está em Quem?'}
                </AvisoCurto>
              </div>
            ) : null}
          </div>
        </TelaDaFerramenta>
      </div>
      {indo ? (
        <EsperaCheia
          titulo={
            indo === 'estudio'
              ? 'Levando sua ideia para o Estúdio'
              : 'Levando seu desenho para o Pinta'
          }
          cor={indo === 'estudio' ? 'azul' : 'roxo'}
          figura={<FiguraDaFerramenta ferramenta={indo} />}
        />
      ) : null}
      {naoFoi ? (
        <JanelaDoZappy
          alerta
          titulo={naoFoi.frases[0]}
          frase={naoFoi.frases[1]}
          onFechar={() => setNaoFoi(null)}
          acoes={(sair) => (
            <>
              <Botao
                papel="denovo"
                grande
                disabled={estado.busy}
                onClick={() => void ir(naoFoi.para)}
              >
                Tentar de novo
              </Botao>
              <Botao papel="outro" grande onClick={sair}>
                Ficar no Pensa
              </Botao>
            </>
          )}
        />
      ) : null}
      {janela?.tipo === 'pronta' ? (
        <JanelaDoZappy
          jeito="celebrating"
          titulo="Que história legal!"
          frase={convite}
          festaCurta
          foto={<ResumoDaHistoria view={view} />}
          onFechar={fechar}
          acoes={depoisDePronta(true)}
        />
      ) : null}
      {janela?.tipo === 'historia' ? (
        <StoryView view={view} listenBoard={listenBoard} onClose={fechar} />
      ) : null}
      {janela?.tipo === 'ponte' ? (
        <BridgeSheet
          view={view}
          hasPinta={Boolean(adapter.pintaDrawings)}
          onClose={fechar}
          onOpen={() => void ir('estudio')}
        />
      ) : null}
      {janela?.tipo === 'adulto' ? (
        <ParaUmAdulto
          parada={parado || contando !== null}
          aoMudarONome={soVer ? undefined : () => setJanela({ tipo: 'nome' })}
          aoVerVersoes={aula ? undefined : () => setJanela({ tipo: 'versoes' })}
          aoBaixar={onDownload}
          aoAbrirQuadroLivre={onOpenFree}
          tirar={
            tirar && !soVer
              ? {
                  guarda: tirar.guarda,
                  onClick: () => {
                    fechar()
                    tirar.onClick()
                  },
                }
              : undefined
          }
          onFechar={fechar}
        />
      ) : null}
      {janela?.tipo === 'versoes' ? (
        <JanelaDasVersoes
          estado={estado}
          agora={doc}
          parada={parado}
          aoVoltar={(documento) => {
            aoMudar(documento)
            largar()
            fechar()
          }}
          onFechar={fechar}
        />
      ) : null}
      {janela?.tipo === 'nome' ? (
        <Suspense fallback={null}>
          <MudarONome
            faixa="faisca"
            atual={doc.title}
            usados={estado.items.flatMap(({ id, title }) =>
              id === estado.board?.id ? [] : [title],
            )}
            aoGuardar={(title) => aoMudar({ ...doc, title })}
            onFechar={fechar}
          />
        </Suspense>
      ) : null}
      {janela && 'lugar' in janela ? (
        <Escolher
          janela={janela}
          abrir={setJanela}
          view={view}
          desenhos={adapter.pintaDrawings}
          por={(input) => porAgora.current(janela.lugar, input)}
        />
      ) : null}
    </VozDaFerramenta>
  )
}

/** As janelas de escolher o que vai no lugar: cada uma leva à outra e volta. */
function Escolher({
  janela: { tipo, lugar },
  abrir,
  view,
  desenhos,
  por,
}: {
  janela: Extract<Janela, { lugar: FaiscaSlotId }>
  abrir: (janela: Janela | null) => void
  view: FaiscaBoardView
  desenhos: PensaHostAdapter['pintaDrawings']
  /** Sempre no quadro de agora: buscar um desenho do Pinta demora, e uma gravação pode ter chegado. */
  por: (input: FaiscaItemInput) => void
}) {
  const slot = FAISCA_SLOT[lugar]
  const doPinta = slot.kind === 'step' ? undefined : desenhos
  const fechar = () => abrir(null)
  const voltar = () => abrir({ tipo: 'escolher', lugar })
  if (tipo === 'acoes')
    return (
      <ActionsSheet
        slot={slot}
        who={view.items.quem}
        onBack={voltar}
        onClose={fechar}
        onAction={(action) => por({ action })}
      />
    )
  if (tipo === 'desenhar')
    return (
      <DrawSheet
        slot={slot}
        initial={view.items[lugar]?.strokes ?? null}
        onClose={fechar}
        onDone={(strokes) => por({ strokes })}
      />
    )
  if (tipo === 'prontas' || tipo === 'pinta')
    return (
      <FiguresSheet
        slot={slot}
        source={tipo}
        drawings={doPinta}
        onSource={(outra) => abrir({ tipo: outra, lugar })}
        onBack={voltar}
        onClose={fechar}
        onFigure={(figure) => por({ figure })}
        onPinta={async (id) => {
          if (!doPinta) return
          const image = await doPinta.image(
            id,
            new AbortController().signal,
            lugar === 'quem' ? 'character' : 'scene',
          )
          por({ image, source: id })
        }}
      />
    )
  return (
    <ChooseSheet
      slot={slot}
      hasPinta={Boolean(doPinta)}
      onClose={fechar}
      onPick={(oQue) => abrir({ tipo: oQue, lugar })}
    />
  )
}
