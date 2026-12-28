'use client'

import type { MoldeDoVestuario } from '@sistemazero/arquipelago-contracts'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { Camera, Coins, Gift, Shirt, Sparkles, Undo2 } from 'lucide-react'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { type AvatarReturnPath, rotuloDaVolta } from '../../../lib/avatar-return'
import {
  CHAO_DO_PERSONAGEM,
  FUNDOS_DA_FOTO,
  fraseDoQueSaiu,
  nomeDaRoupa,
  PARTES_DO_PERSONAGEM,
  parteDaPeca,
} from '../../../lib/personagem'
import { EsperaDaFaixa, NaoAbriuDaFaixa } from '../../estados/estados-da-faixa'
import { AvisoCurto, Botao, BotaoComFigura } from '../../kids'
import { faixaDaMesa } from '../kids/faixa'
import {
  type EstadoDaMesa,
  JanelaDaCompra,
  JanelaNaoGuardou,
  MesaDoKids,
  MesaFechada,
} from '../kids/mesa'
import { AVATAR_MESSAGES } from '../skin'
import { AvatarScene } from './avatar-scene'
import { FiguraDaPeca, Foto, Pecas, QuaisPecas } from './configurator-partes'
import { type AvatarEditor, type SaveStatus, useAvatarEditor } from './use-avatar-editor'

const ESTADO: Record<SaveStatus, EstadoDaMesa> = {
  saved: 'guardado',
  waiting: 'guardando',
  saving: 'guardando',
  preview: 'prova',
  error: 'falhou',
}
const TITULO = 'Meu personagem'

/**
 * O "Meu personagem" do Kids, o mesmo nas sete faixas: o personagem 3D e, ao lado, as partes e as
 * peças. Quem manda na lógica é o `use-avatar-editor` (as regras do pack, a prévia, o guardar
 * sozinho e a foto), o mesmo da comunidade adulta, que tem a tela dela (`configurator-adult`).
 *
 * A compra passa sempre pela pergunta: tocar de novo na peça experimentada não gasta moeda.
 */
export function AvatarConfigurator(props: PropsDoPersonagem) {
  return (
    <TelaDoPersonagem {...props} editor={useAvatarEditor({ messages: AVATAR_MESSAGES.kids })} />
  )
}

interface PropsDoPersonagem {
  faixa?: AgeBand | null
  returnTo: AvatarReturnPath
  /** Dentro do jogo do Arquipélago: volta para ele, dizendo se algo foi guardado. */
  onReturn?: (saved: boolean) => void
  festa?: MoldeDoVestuario['festa']
  /** Os rostos da pergunta "Quais roupas você quer ver?" (as imagens moram no app). */
  rostos?: { menina: string; menino: string }
}

export function TelaDoPersonagem({
  editor,
  faixa: faixaDaPagina,
  returnTo,
  onReturn,
  festa,
  rostos,
}: PropsDoPersonagem & { editor: AvatarEditor }) {
  const faixa = faixaDaMesa(faixaDaPagina)
  const { mode, status, pending, notice } = editor
  const [fundo, setFundo] = useState<string>(FUNDOS_DA_FOTO[0].hex)
  const [comprando, setComprando] = useState(false)
  const [naoGuardou, setNaoGuardou] = useState(false)
  const [quaisPecas, setQuaisPecas] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const naFoto = mode === 'photo'

  // A gravação falhou: a janela abre uma vez por falha (o selo a reabre).
  const antes = useRef(status)
  useEffect(() => {
    if (status === 'error' && antes.current !== 'error') setNaoGuardou(true)
    if (status === 'saved') setNaoGuardou(false)
    if (status !== 'saving' && status !== 'waiting') antes.current = status
  }, [status])
  useEffect(() => {
    if (!pending) setComprando(false)
  }, [pending])

  const ir = (guardou: boolean, para: string = returnTo) => {
    if (onReturn) onReturn(guardou)
    // Navegação dura: a foto nova aparece no menu, que mora no layout e não é relido na navegação
    // do app.
    else window.location.assign(para)
  }
  const sair = async (para?: string) => {
    if (editor.busy || editor.photoBusy || saindo) return
    setSaindo(true)
    const fim = await editor.finishBeforeExit()
    if (fim.ok) return ir(fim.saved, para)
    setSaindo(false)
    setNaoGuardou(true)
  }
  const voltarPara = rotuloDaVolta(returnTo, Boolean(onReturn))
  const teclas = (evento: KeyboardEvent) => {
    if (evento.key !== 'Escape' || !onReturn || evento.defaultPrevented) return
    if (evento.target instanceof Element && evento.target.closest('dialog[open]')) return
    evento.preventDefault()
    void sair()
  }

  if (editor.loadState !== 'ready')
    return (
      <MesaFechada
        montando="personagem"
        titulo={TITULO}
        voltar={voltarPara}
        onVoltar={() => ir(false)}
        onKeyDown={teclas}
      >
        {editor.loadState === 'loading' ? (
          <EsperaDaFaixa ferramenta="personagem" />
        ) : (
          <NaoAbriuDaFaixa
            aoFecharJanela={() => ir(false)}
            titulo="O personagem não abriu"
            detalhe="Ele está guardado."
            tentarDeNovo={editor.retry}
            padrao={
              <Botao papel="denovo" onClick={editor.retry}>
                Tentar de novo
              </Botao>
            }
          />
        )}
      </MesaFechada>
    )

  const parte = pending ? PARTES_DO_PERSONAGEM[parteDaPeca(pending)] : null
  return (
    <MesaDoKids
      montando="personagem"
      onKeyDown={teclas}
      faixa={faixa}
      titulo={TITULO}
      ouvir={
        naFoto
          ? ['Faça uma pose!', 'Depois, toque em Tirar a foto.']
          : ['Meu personagem.', 'Escolha o rosto, o cabelo e a roupa.']
      }
      voltar={naFoto ? 'Voltar para as roupas' : voltarPara}
      onVoltar={() => (naFoto ? editor.setMode('customize') : void sair())}
      estado={ESTADO[status]}
      onTentar={() => setNaoGuardou(true)}
      saldo={editor.balance}
      semLimite={editor.coinsUnlimited}
      desfazer={{ fazer: editor.desfazer, pode: editor.podeDesfazer }}
      saindo={saindo}
      onPronto={() => void sair()}
      rotulo="O seu personagem"
      fundo={naFoto ? fundo : CHAO_DO_PERSONAGEM}
      cena={
        <>
          <div role="img" aria-label="O seu personagem" className="size-full">
            <AvatarScene
              slots={editor.slots}
              onReady={editor.onReady}
              dark={false}
              mode={mode}
              pose={naFoto ? editor.pose : undefined}
              framing={naFoto ? editor.photoFraming : undefined}
              poseTake={editor.poseTake}
              background={naFoto ? fundo : CHAO_DO_PERSONAGEM}
              photoBackground={fundo}
            />
          </div>
          {naFoto ? <span aria-hidden className="kz-montar__foto" /> : null}
        </>
      }
      emBaixo={
        naFoto ? null : pending?.tier === 'festa' ? (
          <AvisoCurto icone={Gift}>Esta peça vem na festa do Arquipélago.</AvisoCurto>
        ) : notice ? (
          <AvisoCurto icone={Shirt} acao={{ nome: 'Desfazer', onClick: editor.desfazer }}>
            {fraseDoQueSaiu(nomeDaRoupa({ label: notice.chosen }), notice.removed)}
          </AvisoCurto>
        ) : null
      }
      rotuloDoPainel="Escolhas do personagem"
      painel={
        naFoto ? (
          <Foto editor={editor} faixa={faixa} fundo={fundo} onFundo={setFundo} />
        ) : (
          <Pecas
            editor={editor}
            faixa={faixa}
            festa={festa}
            onQuais={() => setQuaisPecas(true)}
            onComprar={() => setComprando(true)}
          />
        )
      }
      pePreso={Boolean(pending) && !naFoto}
      pe={
        naFoto ? (
          <>
            <Botao
              papel="seguir"
              icone={Camera}
              ocupado={editor.photoBusy && 'Tirando a foto'}
              disabled={status === 'preview'}
              onClick={() => void editor.takePhoto({ framing: editor.photoFraming })}
            >
              Tirar a foto
            </Botao>
            <Botao papel="outro" onClick={() => editor.setMode('customize')}>
              Agora não
            </Botao>
          </>
        ) : pending ? (
          <>
            {pending.tier === 'festa' ? null : (
              <Botao
                papel="seguir"
                icone={Coins}
                disabled={Boolean(editor.busy)}
                onClick={() => setComprando(true)}
              >
                Quero por {pending.price}
              </Botao>
            )}
            <Botao
              papel="outro"
              icone={Undo2}
              disabled={Boolean(editor.busy)}
              onClick={editor.cancelBuy}
            >
              Tirar
            </Botao>
          </>
        ) : (
          <>
            <BotaoComFigura
              icone={Sparkles}
              cor="roxo"
              disabled={Boolean(editor.busy)}
              onClick={editor.randomize}
            >
              Me surpreenda
            </BotaoComFigura>
            <Botao papel="outro" icone={Camera} onClick={() => editor.setMode('photo')}>
              Tirar foto
            </Botao>
          </>
        )
      }
    >
      {editor.filter === null || quaisPecas ? (
        <QuaisPecas
          faixa={faixa}
          primeiraVez={editor.filter === null}
          agora={editor.filter ?? 'all'}
          rostos={rostos}
          onEscolher={(filtro) => {
            editor.chooseFilter(filtro)
            setQuaisPecas(false)
          }}
          onFechar={() => setQuaisPecas(false)}
        />
      ) : null}
      {comprando && pending && parte ? (
        <JanelaDaCompra
          faixa={faixa}
          pergunta={parte.quer}
          custa={parte.custa}
          preco={pending.price}
          saldo={editor.balance}
          semLimite={editor.coinsUnlimited}
          ocupado={Boolean(editor.busy)}
          figura={<FiguraDaPeca item={pending} className="kz-janela__peca" />}
          onQuero={() => editor.choose(pending)}
          onAula={onReturn ? undefined : () => void sair('/trilhas')}
          onFechar={() => setComprando(false)}
        />
      ) : null}
      {naoGuardou ? (
        <JanelaNaoGuardou
          faixa={faixa}
          titulo="Ainda não guardei o seu personagem"
          onTentar={() => {
            setNaoGuardou(false)
            antes.current = 'saved'
            editor.retrySave()
          }}
          onFechar={() => setNaoGuardou(false)}
        />
      ) : null}
    </MesaDoKids>
  )
}
