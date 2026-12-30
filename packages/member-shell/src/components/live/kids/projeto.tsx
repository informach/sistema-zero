'use client'

import type { LiveWorkspaceSaveStatus } from '@sistemazero/core/live'
import {
  Clock,
  CloudOff,
  Download,
  Hand,
  Monitor,
  RefreshCw,
  Save,
  TriangleAlert,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { friendlyWhen } from '../../../lib/live/schedule'
import { EsperaDaFaixa } from '../../estados/estados-da-faixa'
import {
  Botao,
  BotaoDePainel,
  Cartao,
  Filtro,
  Guardado,
  Janela,
  Lembrete,
  Recolhivel,
} from '../../kids'
import { DeNovo } from '../de-novo'

/** Uma cópia do projeto que ficou neste computador. */
interface Copia {
  id: string
  savedAt: number
}

export interface PropsDoProjeto {
  /** O Python da oficina, que chega antes do jogo. */
  preparo: { carregando: boolean; erro: string | null; tentar(): void }
  guardado: LiveWorkspaceSaveStatus
  ocupado: boolean
  mudo: boolean
  onSom(): void
  /** `null` enquanto a criança só acompanha. */
  onGuardar: (() => void) | null
  /** Quem conduz pediu para ajudar, ou já está ajudando. */
  ajuda: { nome: string; pedido: boolean } | null
  onAjuda(resposta: 'accept' | 'revoke'): void
  /** O prazo para mexer terminou: dá para ver e baixar. */
  soParaVer: boolean
  /** Outro computador está com o projeto. */
  emOutroLugar: boolean
  onContinuarAqui(): void
  erro: string | null
  copias: readonly Copia[]
  /** O que ficou neste computador e ainda não foi para a conta. */
  recuperacao: {
    escolhida: string | null
    onEscolher(id: string): void
    onGuardar(): void
    onDaConta(): void
  } | null
  /** Sem o id, o projeto que está na tela. */
  onBaixar(copia?: string): void
}

/** "Hoje, às 14h20", no relógio deste computador. */
const quando = (copia: Copia) =>
  friendlyWhen(
    new Date(copia.savedAt).toISOString(),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  )

/** O projeto da criança dentro da oficina: o que mora entre o título e o Estúdio. */
export function ProjetoDoKids(props: PropsDoProjeto) {
  const { preparo, ocupado, ajuda, onAjuda, erro, copias, recuperacao, onBaixar } = props
  return (
    <>
      {preparo.carregando ? <EsperaDaFaixa ferramenta="jogo" lugar="linha" /> : null}
      {preparo.erro ? (
        <Lembrete icone={TriangleAlert} urgente acoes={<DeNovo onClick={preparo.tentar} />}>
          {preparo.erro}
        </Lembrete>
      ) : null}
      <Barra {...props} />
      {ajuda && !ajuda.pedido ? (
        <Lembrete
          icone={Hand}
          tom="mudou"
          acoes={
            <Botao papel="outro" disabled={ocupado} onClick={() => onAjuda('revoke')}>
              Parar ajuda
            </Botao>
          }
        >
          {ajuda.nome} está mexendo no seu projeto. Você acompanha aqui.
        </Lembrete>
      ) : null}
      {props.soParaVer ? (
        <Lembrete icone={Clock} acoes={<Baixar onClick={() => onBaixar()} />}>
          O prazo para mexer neste projeto terminou. Você ainda pode ver e baixar uma cópia.
        </Lembrete>
      ) : null}
      {props.emOutroLugar ? (
        <Lembrete
          icone={Monitor}
          acoes={
            <Botao papel="seguir" disabled={ocupado} onClick={props.onContinuarAqui}>
              Continuar aqui
            </Botao>
          }
        >
          Seu projeto está aberto em outro computador ou aba.
        </Lembrete>
      ) : null}
      {recuperacao ? (
        <Recuperar {...props} recuperacao={recuperacao} />
      ) : (
        <>
          {erro ? (
            <Lembrete icone={CloudOff} urgente>
              {erro}
            </Lembrete>
          ) : null}
          {copias.length ? <Copias copias={copias} onBaixar={onBaixar} /> : null}
        </>
      )}
      {ajuda?.pedido ? <PedidoDeAjuda nome={ajuda.nome} {...props} /> : null}
    </>
  )
}

function Baixar({ onClick }: { onClick(): void }) {
  return (
    <Botao papel="outro" icone={Download} onClick={onClick}>
      Baixar uma cópia
    </Botao>
  )
}

/** Se está guardado, o som do jogo e o guardar. */
function Barra({ guardado, ocupado, mudo, onSom, onGuardar, recuperacao }: PropsDoProjeto) {
  const aqui = recuperacao || guardado === 'offline' || guardado === 'conflict'
  return (
    <div className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*.5)]">
      <Guardado
        estado={aqui ? 'aqui' : guardado === 'saved' ? 'guardado' : 'guardando'}
        className="mr-auto"
      />
      <BotaoDePainel
        className="kz-sala__som"
        icone={mudo ? VolumeX : Volume2}
        aria-pressed={!mudo}
        onClick={onSom}
      >
        {mudo ? 'Som do jogo desligado' : 'Som do jogo ligado'}
      </BotaoDePainel>
      {onGuardar ? (
        <BotaoDePainel
          icone={Save}
          disabled={ocupado}
          onClick={onGuardar}
          data-live-target="studio-save"
        >
          Guardar
        </BotaoDePainel>
      ) : null}
    </div>
  )
}

function Copias({ copias, onBaixar }: Pick<PropsDoProjeto, 'copias' | 'onBaixar'>) {
  return (
    <Recolhivel titulo={`Cópias guardadas neste computador (${copias.length})`}>
      <div className="flex flex-wrap gap-[calc(var(--fx-vao)*.5)]">
        {copias.map((copia) => (
          <Botao key={copia.id} papel="outro" icone={Download} onClick={() => onBaixar(copia.id)}>
            Baixar a cópia de {quando(copia).toLowerCase()}
          </Botao>
        ))}
      </div>
    </Recolhivel>
  )
}

/** A internet caiu e o projeto ficou neste computador: guardar na conta ou ficar com o que há nela. */
function Recuperar({
  erro,
  ocupado,
  copias,
  recuperacao,
  onBaixar,
}: PropsDoProjeto & { recuperacao: NonNullable<PropsDoProjeto['recuperacao']> }) {
  const { escolhida, onEscolher, onGuardar, onDaConta } = recuperacao
  return (
    <Cartao como="section" className="flex flex-col gap-[calc(var(--fx-vao)*.6)]">
      <p className="m-0">
        <b>
          A internet caiu por um tempo, mas nada se perdeu: seu projeto ficou guardado neste
          computador.
        </b>
      </p>
      {erro ? (
        <p role="alert" className="kz-apoio m-0">
          {erro}
        </p>
      ) : null}
      {copias.length > 1 ? (
        <Filtro
          emLista
          rotulo="Qual versão guardar"
          opcoes={copias.map((copia) => ({ id: copia.id, nome: quando(copia) }))}
          aberta={escolhida ?? ''}
          onAbrir={onEscolher}
          className="self-start"
        />
      ) : null}
      <div className="kz-acoes">
        <Botao papel="seguir" ocupado={ocupado && 'Guardando'} onClick={onGuardar}>
          Guardar na minha conta
        </Botao>
        <Botao papel="outro" icone={RefreshCw} disabled={ocupado} onClick={onDaConta}>
          Usar a versão da conta
        </Botao>
        <Baixar onClick={() => onBaixar()} />
      </div>
    </Cartao>
  )
}

/** Ninguém mexe no projeto sem a criança deixar, e a janela espera a resposta. */
function PedidoDeAjuda({ nome, ocupado, onAjuda }: { nome: string } & PropsDoProjeto) {
  return (
    <Janela
      pose="speaking"
      titulo={`${nome} quer ajudar no seu projeto`}
      frase="Você acompanha tudo aqui e pode parar a ajuda quando quiser."
      ouvir={[
        'Quem conduz a oficina quer ajudar no seu projeto.',
        'Você acompanha tudo aqui e pode parar a ajuda quando quiser.',
      ]}
      soPede
      presa={ocupado}
      onFechar={() => onAjuda('revoke')}
      acoes={
        <>
          <Botao papel="seguir" disabled={ocupado} onClick={() => onAjuda('accept')}>
            Sim, pode ajudar
          </Botao>
          <Botao papel="outro" disabled={ocupado} onClick={() => onAjuda('revoke')}>
            Agora não
          </Botao>
        </>
      }
    />
  )
}
