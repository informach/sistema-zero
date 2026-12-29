import {
  Botao,
  BotaoComFigura,
  Espera,
  Fechar,
  Janela,
  Recado,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { Dizer, useDialogoAberto } from '@sistemazero/ui/kids/galeria'
import { ArrowRight, Blocks, Check, Maximize, Play, RotateCcw, Square } from 'lucide-react'
import { type JSX, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { EditableStudioProject } from '../../core/editableProject'
import { buildProjectFromIR } from '../projectFromIR'
import type { JogoPronto } from './jogos-prontos'

const Tocador = lazy(async () => ({
  default: (await import('../../components/preview/StudioProjectPlayer')).StudioProjectPlayer,
}))
const Controle = lazy(async () => ({
  default: (await import('./controle-na-tela')).ControleNaTela,
}))

/** O jogo pronto rodando de verdade, com Rodar e Parar, antes de escolher. */
export function VerRodando({
  jogo,
  arte,
  aoUsar,
  aoVerOutro,
  onFechar,
}: {
  jogo: JogoPronto
  arte: string
  aoUsar: () => void
  aoVerOutro: (() => void) | null
  onFechar: () => void
}): JSX.Element {
  const [rodando, setRodando] = useState(true)
  // biome-ignore lint/correctness/useExhaustiveDependencies: outro jogo recomeça rodando.
  useEffect(() => setRodando(true), [jogo.nome])
  const projeto = useMemo(() => buildProjectFromIR(jogo.nome, jogo.ir), [jogo])
  const foto = <img src={arte} alt="" />
  return (
    <Janela
      titulo={jogo.nome}
      frase={`${jogo.frase} ${jogo.mudanca}`}
      largura="larga"
      aEsquerda={false}
      ouvir={<Dizer frases={[jogo.nome, jogo.frase, jogo.mudanca]} rotulo="Ouvir o jogo" />}
      onFechar={onFechar}
      acoes={
        <>
          <Botao papel="seguir" grande icone={Check} onClick={aoUsar}>
            Usar este
          </Botao>
          {aoVerOutro ? (
            <Botao papel="outro" grande icone={ArrowRight} onClick={aoVerOutro}>
              Ver outro
            </Botao>
          ) : null}
        </>
      }
    >
      <div className="kz-tela-do-jogo">
        {rodando ? (
          <Suspense fallback={foto}>
            <Tocador project={projeto} title={jogo.nome} />
          </Suspense>
        ) : (
          foto
        )}
      </div>
      <div className="kz-linha">
        <Botao papel="terminar" icone={Play} disabled={rodando} onClick={() => setRodando(true)}>
          Rodar
        </Botao>
        <Botao papel="tirar" icone={Square} disabled={!rodando} onClick={() => setRodando(false)}>
          Parar
        </Botao>
      </div>
    </Janela>
  )
}

/** "Só jogar": o jogo da criança na tela inteira, sem os blocos. */
export function SoJogar({
  id,
  nome,
  aoMudarOsBlocos,
  onFechar,
}: {
  id: string
  nome: string
  aoMudarOsBlocos: () => void
  onFechar: () => void
}): JSX.Element {
  const dialogo = useRef<HTMLDialogElement>(null)
  // Um `<dialog>` não pode ir para a tela cheia do navegador; o que está dentro dele, sim.
  const tudo = useRef<HTMLDivElement>(null)
  const quadro = useRef<HTMLIFrameElement>(null)
  const [projeto, setProjeto] = useState<EditableStudioProject | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [vez, setVez] = useState(0)
  useDialogoAberto(dialogo)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `vez` lê o jogo de novo.
  useEffect(() => {
    let vale = true
    setFalhou(false)
    void import('../../state/projectStore')
      .then(({ loadSanitizedProjectById }) => loadSanitizedProjectById(id))
      .then((lido) => {
        if (!vale) return
        if (lido) setProjeto(lido)
        else setFalhou(true)
      })
      .catch(() => {
        if (vale) setFalhou(true)
      })
    return () => {
      vale = false
    }
  }, [id, vez])
  const deNovo = () => setVez((antes) => antes + 1)
  return (
    <dialog
      ref={dialogo}
      aria-label={`Jogar ${nome}`}
      className="kz-jogar"
      onClose={(evento) => {
        if (!evento.currentTarget.open) onFechar()
      }}
    >
      <div ref={tudo} className="kz-jogar__tudo">
        <header className="kz-jogar__alto">
          <Fechar rotulo="Voltar para Meus jogos" onClick={() => dialogo.current?.close()} />
          <h2 className="kz-secao">{nome}</h2>
          <BotaoComFigura acao="recomecar" disabled={!projeto || falhou} onClick={deNovo}>
            Jogar de novo
          </BotaoComFigura>
          <Botao
            papel="outro"
            icone={Maximize}
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen?.()
              else void tudo.current?.requestFullscreen?.().catch(() => {})
            }}
          >
            Tela cheia
          </Botao>
          <Botao papel="outro" icone={Blocks} onClick={aoMudarOsBlocos}>
            Mudar os blocos
          </Botao>
        </header>
        {falhou ? (
          <Recado
            daPagina
            falha
            titulo="O jogo não abriu agora"
            figura={<ZappyDaCasa jeito="thinking" />}
            ouvir={
              <Dizer
                frases={['O jogo não abriu agora.', 'Ele continua guardado. Tente de novo.']}
                rotulo="Ouvir o recado"
              />
            }
            acoes={
              <Botao papel="denovo" grande onClick={deNovo}>
                Tentar de novo
              </Botao>
            }
          >
            Ele continua guardado. Tente de novo.
          </Recado>
        ) : projeto ? (
          <div className="kz-tela-do-jogo">
            <Suspense fallback={null}>
              <Tocador
                key={vez}
                ref={quadro}
                project={projeto}
                title={nome}
                onError={() => setFalhou(true)}
                onReady={() => quadro.current?.focus()}
              />
              <Controle projeto={projeto} quadro={quadro} />
            </Suspense>
          </div>
        ) : (
          <Espera
            titulo="Abrindo o jogo"
            zappy={<ZappyDaCasa jeito="thinking" />}
            icone={RotateCcw}
            cor="azul"
          />
        )}
      </div>
    </dialog>
  )
}
