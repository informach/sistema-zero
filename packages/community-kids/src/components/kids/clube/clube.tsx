'use client'

import {
  Abas,
  Botao,
  Escolhas,
  Filtro,
  Janela,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, Gamepad2, MessageCircle, Mic, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import type { HubChannelView } from '@/lib/types'
import { CartaoDoZappy } from '../convivio/cartao-do-zappy'
import { JanelaDaConversaNova } from '../convivio/conversa-nova'
import { JanelaIncomodou } from '../convivio/incomodou'
import type { ConversaNova, Enviado, EstadoDoEspaco, MensagemNova } from '../convivio/tipos'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useCrianca, useFaixa, useJovem } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { Parte } from '../moldura/parte'
import { AvisosDaEquipe } from '../mural/avisos'
import { MURAL } from '../mural/enderecos'
import { voltarPara } from '../nav'
import { figuraDoCanal, iconeDaAba, novidadeDoCanal, soDaEquipe } from './canais'
import { Combinados, CombinadosNoFim } from './combinados'
import { ConversaDoClube } from './conversa'
import { Conversas } from './lista'
import { SinoDoClube } from './sino'

/** Como a pessoa abriu a conversa nova. */
type Jeito = 'jogo' | 'escrever' | null

/**
 * O Clube dos Criadores, do Explorador em diante: os assuntos, as conversas e como começar uma. O
 * Explorador escolhe o assunto por figura e pode falar ou usar uma frase pronta; do Construtor em
 * diante os assuntos são abas e os combinados ficam à vista no fim.
 */
export function Clube({
  estado,
  voz,
  onResponder,
  onComecar,
}: {
  estado: EstadoDoEspaco
  voz: boolean
  onResponder: (mensagem: MensagemNova) => Promise<Enviado>
  onComecar: (conversa: ConversaNova) => Promise<Enviado>
}) {
  const { context, navigation, discussion, report } = estado
  const { channels, channel } = navigation
  const crianca = useCrianca()
  const jovem = useJovem()
  const assuntos = useRef<HTMLElement>(null)
  const [nova, setNova] = useState<Jeito>(null)
  const [foi, setFoi] = useState(false)
  const incomodou = (
    <JanelaIncomodou lugar="conversa" report={report} viewerId={context.viewerId} voz={voz} />
  )
  if (discussion.thread)
    return (
      <>
        <ConversaDoClube
          key={discussion.thread.id}
          estado={estado}
          thread={discussion.thread}
          voz={voz}
          onResponder={onResponder}
        />
        {incomodou}
      </>
    )

  // A conversa começa no assunto aberto; se ali só a equipe escreve, no primeiro em que dá.
  const abertos = context.space.canInteract
    ? channels.filter((item) => context.isStaff || !soDaEquipe(item))
    : []
  const ondeComecar = [
    ...abertos.filter((item) => item.id === channel?.id),
    ...abertos.filter((item) => item.id !== channel?.id),
  ]
  const podeAqui = ondeComecar[0]?.id === channel?.id && ondeComecar.length > 0
  // Sem conversas, a ação principal já aparece junto da mensagem de vazio.
  const comAcaoNoVazio =
    podeAqui && estado.feed.state === 'ready' && estado.feed.threads.length === 0
  const sino = (
    <SinoDoClube
      viewerId={context.viewerId}
      channelIds={context.spaceChannelIds}
      onOpenThread={context.onOpenThreadById}
    />
  )
  const respeito = jovem ? 'Converse com respeito' : 'Fale com carinho!'
  const equipe = crianca
    ? 'A equipe lê todas as conversas.'
    : 'A equipe acompanha todas as conversas.'
  return (
    <>
      <AltoDaPagina
        titulo="Clube dos Criadores"
        frase={
          context.space.description ||
          'Troque ideias, tire dúvidas e mostre o que você está criando.'
        }
        fala={[
          'Clube dos Criadores.',
          ...(crianca ? [respeito] : []),
          equipe,
          'Escolha um assunto para ver as conversas.',
        ]}
        voltar={crianca ? voltarPara(MURAL) : null}
        ladoDesce={!crianca}
      >
        {crianca ? sino : <AvisosDaEquipe />}
      </AltoDaPagina>
      {comAcaoNoVazio && !crianca ? null : (
        <CartaoDoZappy
          id="clube-respeito"
          titulo={respeito}
          frase={equipe}
          ouvir={crianca ? [respeito, equipe] : null}
        >
          {crianca ? <AvisosDaEquipe /> : null}
          <Combinados viewerId={context.viewerId} />
          {!crianca && ondeComecar.length > 0 ? (
            <Botao papel="seguir" icone={Plus} onClick={() => setNova('escrever')}>
              Começar conversa
            </Botao>
          ) : null}
        </CartaoDoZappy>
      )}
      {crianca ? (
        <section
          ref={assuntos}
          tabIndex={-1}
          aria-labelledby="clube-assuntos"
          className="flex scroll-mt-6 flex-col gap-[calc(var(--fx-vao)*.6)] outline-none"
        >
          <TituloDaParte id="clube-assuntos" ouvir={['Conversas.', 'Toque em um assunto.']}>
            Conversas
          </TituloDaParte>
          <Assuntos navigation={navigation} />
        </section>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {channels.length > 1 ? <AbasDosAssuntos navigation={navigation} /> : null}
          {comAcaoNoVazio ? <Combinados viewerId={context.viewerId} /> : null}
          {sino}
        </div>
      )}
      {channel ? (
        <section aria-label={channel.name} className="flex flex-col gap-[calc(var(--fx-vao)*.6)]">
          {crianca ? <TituloDaParte ouvir={[channel.name]}>{channel.name}</TituloDaParte> : null}
          {!crianca && channel.topic ? <p className="kz-apoio m-0">{channel.topic}</p> : null}
          <Conversas
            key={channel.id}
            estado={estado}
            canal={channel}
            onComecar={podeAqui ? () => setNova('escrever') : null}
            onOutroAssunto={() => {
              assuntos.current?.scrollIntoView({ block: 'start' })
              assuntos.current?.focus({ preventScroll: true })
            }}
          />
        </section>
      ) : null}
      {crianca && podeAqui && estado.feed.state === 'ready' && estado.feed.threads.length > 0 ? (
        <ComecarUmaConversa voz={voz} onNova={setNova} />
      ) : null}
      {crianca || comAcaoNoVazio ? null : <CombinadosNoFim />}
      {nova ? (
        <JanelaDaConversaNova
          estado={estado}
          canais={ondeComecar}
          figuraDe={(canal) => figuraDoCanal(canal.slug, channels.indexOf(canal))}
          comJogo={nova === 'jogo'}
          voz={voz}
          onFechar={() => setNova(null)}
          onComecar={async (conversa) => {
            const fim = await onComecar(conversa)
            if (fim.erro === null) {
              setNova(null)
              setFoi(fim.conferindo)
            }
            return fim
          }}
        />
      ) : null}
      {foi ? <ConversaEnviada onFechar={() => setFoi(false)} /> : null}
      {incomodou}
    </>
  )
}

type DosAssuntos = Pick<EstadoDoEspaco, 'navigation'>

/** No Explorador, cada assunto é um cartão com figura e o que há de novo nele. */
function Assuntos({ navigation }: DosAssuntos) {
  const { channels, channel, onSelectChannel } = navigation
  const deNovo = (canal: HubChannelView) =>
    novidadeDoCanal(canal) ?? (soDaEquipe(canal) ? 'Só a equipe escreve' : 'Nada novo')
  // Com dois assuntos da turma, preservar a outra metade para os avisos da equipe.
  const separarEquipe = channels.length === 3 && channels.filter(soDaEquipe).length === 1
  const opcoes = channels.map((canal, i) => ({
    equipe: soDaEquipe(canal),
    id: canal.id,
    texto: (
      <>
        {canal.name}
        <span className="kz-apoio block">{deNovo(canal)}</span>
      </>
    ),
    figura: figuraDoCanal(canal.slug, i),
  }))
  const ordenadas = separarEquipe
    ? [...opcoes.filter((opcao) => !opcao.equipe), ...opcoes.filter((opcao) => opcao.equipe)]
    : opcoes
  return (
    <Escolhas
      rotulo="Assuntos"
      emLinha
      className={
        separarEquipe
          ? 'kz-assuntos-com-equipe sm:grid-cols-2'
          : channels.length >= 3
            ? 'sm:grid-cols-2 min-[88rem]:grid-cols-3'
            : 'sm:grid-cols-2'
      }
      opcoes={ordenadas}
      escolhidas={channel ? [channel.id] : []}
      onEscolher={(id) => {
        const canal = channels.find((item) => item.id === id)
        if (canal) onSelectChannel(canal)
      }}
    />
  )
}

/** Mais assuntos do que cabem numa linha de abas viram a lista do aparelho no celular. */
const ABAS_NA_LINHA = 3

function AbasDosAssuntos({ navigation }: DosAssuntos) {
  const { channels, channel, onSelectChannel } = navigation
  if (channels.length < 2 || !channel) return <span />
  const abas = channels.map((canal) => {
    const novidade = canal.id === channel.id ? null : novidadeDoCanal(canal)
    return {
      id: canal.id,
      nome: novidade ? `${canal.name}, ${novidade.toLowerCase()}` : canal.name,
      icone: iconeDaAba(canal),
    }
  })
  const abrir = (id: string) => {
    const canal = channels.find((item) => item.id === id)
    if (canal) onSelectChannel(canal)
  }
  return channels.length > ABAS_NA_LINHA ? (
    <Filtro rotulo="Assuntos" opcoes={abas} aberta={channel.id} onAbrir={abrir} />
  ) : (
    <Abas
      rotulo="Assuntos"
      abas={abas}
      aberta={channel.id}
      onAbrir={abrir}
      className="max-sm:[&_svg]:hidden"
    />
  )
}

/** Três jeitos de começar no Explorador: um jogo, a voz ou uma frase pronta. */
function ComecarUmaConversa({ voz, onNova }: { voz: boolean; onNova: (jeito: Jeito) => void }) {
  const titulo = 'Começar uma conversa'
  return (
    <Parte id="clube-comecar" titulo={titulo} ouvir={[`${titulo}.`]}>
      <div className="flex flex-wrap gap-3">
        <Botao papel="seguir" icone={Gamepad2} onClick={() => onNova('jogo')}>
          Mostrar um jogo
        </Botao>
        {voz ? (
          <Botao papel="outro" icone={Mic} onClick={() => onNova('escrever')}>
            Falar
          </Botao>
        ) : null}
        <Botao papel="outro" icone={MessageCircle} onClick={() => onNova('escrever')}>
          Usar uma frase pronta
        </Botao>
      </div>
    </Parte>
  )
}

function ConversaEnviada({ onFechar }: { onFechar: () => void }) {
  const faixa = useFaixa()
  const titulo = 'Sua conversa foi!'
  const frase = 'A equipe olha antes de ela aparecer para todo mundo.'
  return (
    <Janela
      titulo={titulo}
      frase={frase}
      figura={<Familia arte="recado" faixa={faixa} />}
      ouvir={[titulo, frase]}
      onFechar={onFechar}
      acoes={(fechar) => (
        <Botao papel="seguir" icone={ArrowLeft} onClick={fechar}>
          Voltar para o Clube
        </Botao>
      )}
    />
  )
}
