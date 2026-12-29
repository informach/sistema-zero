'use client'

import { Botao, Campo, Escolhas, Janela } from '@sistemazero/member-shell/components/kids'
import {
  VistaDaGravacao,
  VoiceInputButton,
} from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import {
  Blocks,
  BookOpen,
  CircleHelp,
  Coins,
  Mail,
  MessageCircle,
  Pencil,
  RefreshCw,
  Route,
  Send,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useId, useState } from 'react'
import { PARTES_DA_AJUDA, textoDaAjuda } from '@/lib/ajuda-em-tres-partes'
import { apiSend } from '@/lib/api'
import { CampoComFala } from '../convivio/campo-com-fala'
import { comoOpcoes, type RespostaComFigura } from '../convivio/respostas'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useCrianca, useFaixa, useJovem } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { GravandoPedido } from '../moldura/gravando'
import { RECADOS } from './assuntos'
import { motivoDaFalha, type RascunhoDoPedido, type RespostaDoPedido } from './pedido'

/**
 * "Preciso de ajuda": a pergunta que vai para a equipe. A Faísca toca numa figura e, se quiser,
 * fala; o Explorador escolhe o assunto e conta; do Construtor em diante a pergunta é aberta, e a do
 * Inventor vem em três partes.
 */
const DA_FAISCA: readonly RespostaComFigura[] = [
  { id: 'jogo', texto: 'Meu jogo', icone: Blocks, cor: 'azul' },
  { id: 'aula', texto: 'Minha aula', icone: Route, cor: 'verde' },
  { id: 'outra', texto: 'Outra coisa', icone: CircleHelp, cor: 'laranja' },
]
const DO_EXPLORADOR: readonly RespostaComFigura[] = [
  { id: 'jogo', texto: 'Meu jogo', icone: Blocks, cor: 'azul' },
  { id: 'desenho', texto: 'Meu desenho', icone: Pencil, cor: 'roxo' },
  { id: 'aula', texto: 'Minha aula', icone: BookOpen, cor: 'verde' },
  { id: 'moedas', texto: 'Moedas e prêmios', icone: Coins, cor: 'amarelo' },
  { id: 'abrir', texto: 'Algo não abre', icone: RefreshCw, cor: 'laranja' },
  { id: 'outra', texto: 'É outra coisa', icone: MessageCircle, cor: 'teal' },
]
const RESPONDE = 'A equipe responde aqui em Recados.'

/** O que a equipe lê: o que a criança contou e o assunto tocado. Só o assunto já é um pedido. */
export function textoDoPedido(assunto: string | null, conto: string): string {
  const texto = conto.trim()
  if (!assunto) return texto
  return texto ? `${texto}\n\nAssunto: ${assunto}` : `Preciso de ajuda. Assunto: ${assunto}`
}

export function JanelaPedirAjuda({
  pedido,
  viewerId,
  voz,
  onFechar,
  onChegou,
}: {
  pedido: RascunhoDoPedido
  viewerId: string
  voz: boolean
  onFechar: () => void
  /** O servidor recebeu, entregue ou guardado: os Recados leem de novo. */
  onChegou: () => void
}) {
  const faixa = useFaixa()
  const [ocupado, setOcupado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const [chegou, setChegou] = useState<{ conversa: string | null } | null>(null)
  const { rascunho } = pedido
  const inventor = faixa === 'inventor'
  const assuntos = faixa === 'faisca' ? DA_FAISCA : faixa === 'explorador' ? DO_EXPLORADOR : []
  const tocado = assuntos.find(({ id }) => id === rascunho.assunto)?.texto ?? null
  const texto = inventor ? textoDaAjuda(rascunho.partes) : textoDoPedido(tocado, rascunho.conto)

  async function enviar() {
    if (!texto || enviando || ocupado) return
    setEnviando(true)
    try {
      const resposta = await apiSend<RespostaDoPedido>('/api/members/help-requests', 'POST', {
        operationId: pedido.chave(texto),
        purpose: 'general_help',
        origin: { kind: 'general' },
        body: texto,
        ...(rascunho.falado ? { spoken: true } : {}),
      })
      pedido.limpar()
      setFalha(null)
      setChegou({ conversa: resposta.state === 'delivered' ? resposta.conversationId : null })
      onChegou()
    } catch (causa) {
      setFalha(motivoDaFalha(causa, 'O que você contou está guardado.'))
    }
    setEnviando(false)
  }

  if (chegou) return <PedidoChegou conversa={chegou.conversa} onFechar={onFechar} />
  if (falha)
    return <PedidoNaoFoi frase={falha} enviando={enviando} onDeNovo={enviar} onFechar={onFechar} />

  const campos = { pedido, viewerId, voz, desligado: enviando, onOcupado: setOcupado }
  const botoes = (
    <Botao
      papel="terminar"
      icone={Send}
      disabled={!texto || ocupado}
      ocupado={enviando && 'Enviando'}
      onClick={() => void enviar()}
    >
      Enviar
    </Botao>
  )
  if (assuntos.length > 0)
    return (
      <ComFigura {...campos} assuntos={assuntos} onFechar={onFechar} presa={enviando}>
        {botoes}
      </ComFigura>
    )
  const titulo = inventor ? 'Conte em três partes' : 'Qual é a sua dúvida?'
  return (
    <Janela
      aEsquerda
      className="kz-ajuda kz-ajuda--pedido"
      simbolo={<Familia arte="rosto-helena" faixa={faixa} className="kz-ajuda__rosto" />}
      titulo={titulo}
      frase={RESPONDE}
      ouvir={[titulo, RESPONDE]}
      onFechar={onFechar}
      presa={enviando}
      acoes={botoes}
    >
      <VistaDaGravacao.Provider value={GravandoPedido}>
        {inventor ? <EmTresPartes {...campos} /> : <PerguntaAberta {...campos} />}
      </VistaDaGravacao.Provider>
    </Janela>
  )
}

interface DosCampos {
  pedido: RascunhoDoPedido
  viewerId: string
  voz: boolean
  desligado: boolean
  onOcupado: (ocupado: boolean) => void
}

/** Faísca e Explorador: o assunto é uma figura, e contar é opcional. */
function ComFigura({
  assuntos,
  pedido: { rascunho, mudar },
  viewerId,
  voz,
  desligado,
  onOcupado,
  onFechar,
  presa,
  children,
}: DosCampos & {
  assuntos: readonly RespostaComFigura[]
  onFechar: () => void
  presa: boolean
  children: ReactNode
}) {
  const id = useId()
  const faixa = useFaixa()
  const faisca = faixa === 'faisca'
  const titulo = faisca ? 'Com o que eu ajudo?' : 'O que você quer contar?'
  const campo = {
    rotulo: 'Conte o que aconteceu',
    linhas: 3,
    maxLength: 4000,
  }
  return (
    <Janela
      aEsquerda
      className="kz-ajuda kz-ajuda--pedido"
      largura={faisca ? 'comum' : 'larga'}
      simbolo={<Familia arte="rosto-helena" faixa={faixa} className="kz-ajuda__rosto" />}
      titulo={titulo}
      frase={faisca ? undefined : RESPONDE}
      ouvir={[titulo, ...assuntos.map(({ texto }) => texto), RESPONDE]}
      onFechar={onFechar}
      presa={presa}
      acoes={
        <>
          {children}
          <ChamarAdulto />
        </>
      }
    >
      <Escolhas
        rotulo={titulo}
        opcoes={comoOpcoes(assuntos)}
        escolhidas={rascunho.assunto ? [rascunho.assunto] : []}
        onEscolher={(novo) => mudar({ assunto: novo === rascunho.assunto ? null : novo })}
        desligada={desligado}
        className={faisca ? 'kz-ajuda__figuras' : 'w-full grid-cols-2 sm:grid-cols-3'}
      />
      <VistaDaGravacao.Provider value={GravandoPedido}>
        {faisca ? (
          <>
            {/* A Faísca ainda não escreve: o que ela falou aparece escrito, para um adulto conferir. */}
            {rascunho.conto ? (
              <Campo
                {...campo}
                id={id}
                className="w-full"
                value={rascunho.conto}
                readOnly={desligado}
                onChange={(evento: React.ChangeEvent<HTMLTextAreaElement>) =>
                  mudar({ conto: evento.target.value })
                }
              />
            ) : null}
            {voz ? (
              <VoiceInputButton
                teamMessage
                destaque
                label="Falar para a equipe"
                viewerId={viewerId}
                value={rascunho.conto}
                maxLength={campo.maxLength}
                onChange={(conto) => mudar({ conto })}
                onSpoken={() => mudar({ falado: true })}
                onBusyChange={onOcupado}
                textareaId={id}
                disabled={desligado}
              />
            ) : null}
          </>
        ) : (
          <CampoComFala
            paraEquipe
            rotulo={campo.rotulo}
            exemplo={voz ? 'Escreva ou fale' : 'Escreva aqui'}
            linhas={campo.linhas}
            maximo={campo.maxLength}
            valor={rascunho.conto}
            onMudar={(conto) => mudar({ conto })}
            onFalou={() => mudar({ falado: true })}
            onOcupado={onOcupado}
            viewerId={viewerId}
            voz={voz}
            desligado={desligado}
          />
        )}
      </VistaDaGravacao.Provider>
    </Janela>
  )
}

function PerguntaAberta({ pedido, viewerId, voz, desligado, onOcupado }: DosCampos) {
  const jovem = useJovem()
  return (
    <CampoComFala
      paraEquipe
      rotulo={jovem ? 'Conte o que você já tentou' : 'Conte o que aconteceu'}
      exemplo={voz ? 'Escreva ou fale' : 'Escreva do seu jeito'}
      linhas={4}
      maximo={8000}
      valor={pedido.rascunho.conto}
      onMudar={(conto) => pedido.mudar({ conto })}
      onFalou={() => pedido.mudar({ falado: true })}
      onOcupado={onOcupado}
      viewerId={viewerId}
      voz={voz}
      desligado={desligado}
    />
  )
}

/** O Inventor: o que queria, o que acontece e o que já tentou. */
function EmTresPartes({ pedido, viewerId, voz, desligado, onOcupado }: DosCampos) {
  const { partes } = pedido.rascunho
  // Uma gravação por vez: as outras partes esperam.
  const [gravando, setGravando] = useState<string | null>(null)
  return PARTES_DA_AJUDA.map(({ campo, rotulo }) => (
    <CampoComFala
      key={campo}
      paraEquipe
      rotulo={rotulo}
      exemplo={voz ? 'Escreva ou fale' : 'Escreva do seu jeito'}
      linhas={2}
      maximo={2000}
      valor={partes[campo]}
      onMudar={(valor) => pedido.mudar({ partes: { ...partes, [campo]: valor } })}
      onFalou={() => pedido.mudar({ falado: true })}
      onOcupado={(ocupado) => {
        setGravando(ocupado ? campo : null)
        onOcupado(ocupado)
      }}
      viewerId={viewerId}
      voz={voz}
      desligado={desligado || (gravando !== null && gravando !== campo)}
    />
  ))
}

function PedidoNaoFoi({
  frase,
  enviando,
  onDeNovo,
  onFechar,
}: {
  frase: string
  enviando: boolean
  onDeNovo: () => Promise<void>
  onFechar: () => void
}) {
  const crianca = useCrianca()
  const titulo = 'O pedido ainda não foi'
  return (
    <Janela
      key="falhou"
      alerta
      titulo={titulo}
      frase={frase}
      pose="thinking"
      ouvir={[`${titulo}.`, frase]}
      onFechar={onFechar}
      presa={enviando}
      acoes={(fechar) => (
        <>
          <Botao papel="denovo" ocupado={enviando && 'Enviando'} onClick={() => void onDeNovo()}>
            Tentar de novo
          </Botao>
          {crianca ? (
            <ChamarAdulto />
          ) : (
            <Botao papel="outro" disabled={enviando} onClick={fechar}>
              Agora não
            </Botao>
          )}
        </>
      )}
    />
  )
}

/** Foi para a equipe ou, sem ninguém escolhido para receber, ficou guardado para a família ver. */
function PedidoChegou({ conversa, onFechar }: { conversa: string | null; onFechar: () => void }) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const faisca = faixa === 'faisca'
  const adulta = faixa === 'realizador'
  const titulo = conversa ? 'Seu pedido foi!' : 'Seu pedido ficou guardado'
  const frase = conversa
    ? RESPONDE
    : adulta
      ? 'Ele ainda não foi enviado. Está guardado em Recados.'
      : 'Ele ainda não foi enviado. Um adulto da sua família consegue ver.'
  return (
    <Janela
      key="chegou"
      titulo={titulo}
      frase={<span role="status">{frase}</span>}
      figura={<Familia arte={conversa || adulta ? 'recado' : 'familia'} faixa={faixa} />}
      ouvir={[titulo, frase]}
      onFechar={onFechar}
      acoes={(fechar) =>
        conversa && !faisca ? (
          <Botao
            como={Link}
            papel="seguir"
            icone={Mail}
            href={`${RECADOS}/${conversa}`}
            prefetch={false}
          >
            {crianca ? 'Ver nos Recados' : 'Abrir o recado'}
          </Botao>
        ) : (
          <Botao papel="seguir" icone={conversa ? undefined : Mail} onClick={fechar}>
            {conversa ? 'Continuar' : 'Ver nos Recados'}
          </Botao>
        )
      }
    />
  )
}
