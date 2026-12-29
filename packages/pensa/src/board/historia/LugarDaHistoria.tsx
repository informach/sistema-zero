import { Ajuste, Ajustes, Botao, Campo, Desenho, Ladrilho } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { ArrowLeftRight, Map as Mapa, Mic, Paintbrush, Plus, Trash2, Users } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import type { PensaHostAdapter } from '../../core/types'
import { ActionArt, ItemArt } from '../faisca/FaiscaArt'
import {
  FAISCA_CAPTION_MAX,
  type FaiscaItem,
  type FaiscaSlotInfo,
  faiscaAction,
  faiscaCaptionIsFree,
  faiscaItemHasArt,
  faiscaItemName,
} from '../faisca/model'

/** Lê o que está guardado no quadro com a voz da criança. Sem ela, fala o aparelho. */
export type OuvirDoQuadro = (ids: string[], textos: string[], rotulo: string) => ReactNode

/** O desenho do lugar: o número do passo, ou o ladrilho de Quem? e Onde?. */
export function MarcaDoLugar({ lugar }: { lugar: FaiscaSlotInfo }) {
  if (lugar.num !== null)
    return (
      <span className="kz-letra" aria-hidden>
        {lugar.num}
      </span>
    )
  return lugar.id === 'quem' ? (
    <Ladrilho icone={Users} cor="rosa" />
  ) : (
    <Ladrilho icone={Mapa} cor="verde" />
  )
}

/** As três dicas do passo vazio: pular, ficar feliz e ganhar estrela. */
const DICAS = ['pular', 'feliz', 'estrela'] as const

/** O contorno de quem ou de onde vai ficar ali. */
function Contorno({ lugar }: { lugar: FaiscaSlotInfo }) {
  return (
    <svg className="pz-lugar__contorno" viewBox="0 0 24 24" aria-hidden="true">
      {lugar.id === 'quem' ? (
        <>
          <circle cx="12" cy="6" r="4.5" />
          <path d="M3 20c0-10 18-10 18 0" />
        </>
      ) : (
        <>
          <path d="M2 19 8 8l4 6 3-4 7 9z" />
          <circle cx="18" cy="4.5" r="2.5" />
        </>
      )}
    </svg>
  )
}

/** Um dos cinco lugares da história: vazio com o "+", ou a figura dela e o que ela contou. */
export function LugarDaHistoria({
  lugar,
  item,
  quem,
  parado,
  agora,
  escolhido,
  contando,
  adapter,
  ouvirDoQuadro,
  aoPor,
  aoEscolher,
  aoContar,
  aoApagar,
  aoCaprichar,
  aoGuardarOQueContou,
  aoDesistir,
}: {
  lugar: FaiscaSlotInfo
  item: FaiscaItem | null
  quem: FaiscaItem | null
  parado: boolean
  /** É o próximo da história: o Zappy pergunta por ele. */
  agora: boolean
  escolhido: boolean
  contando: boolean
  adapter: PensaHostAdapter
  ouvirDoQuadro?: OuvirDoQuadro
  /** O "+" e "Trocar". */
  aoPor: () => void
  aoEscolher: () => void
  aoContar: () => void
  aoApagar: () => void
  aoCaprichar?: () => void
  aoGuardarOQueContou: (texto: string) => void
  aoDesistir: () => void
}) {
  const passo = lugar.kind === 'step'
  const moldura = {
    'aria-label': lugar.label,
    className: 'kz-carta pz-lugar',
    'data-passo': passo || undefined,
    'data-agora': agora || undefined,
    'data-escolhido': escolhido || contando || undefined,
  }
  const titulo = (
    <span className="pz-lugar__titulo">
      <MarcaDoLugar lugar={lugar} />
      <span className="kz-secao">{lugar.label}</span>
    </span>
  )
  const mais = (
    <span className="pz-lugar__mais" aria-hidden>
      <Desenho icone={Plus} traco={3.4} />
    </span>
  )
  if (!item)
    return (
      <section {...moldura}>
        <button
          type="button"
          className="pz-lugar__por"
          aria-label={`Pôr algo em ${lugar.label}`}
          disabled={parado}
          onClick={aoPor}
        >
          {titulo}
          {passo ? (
            <span className="pz-lugar__dicas" aria-hidden>
              {DICAS.map((id) => {
                const acao = faiscaAction(id)
                return acao ? <ActionArt key={id} action={acao} /> : null
              })}
            </span>
          ) : (
            <Contorno lugar={lugar} />
          )}
          {mais}
        </button>
      </section>
    )
  const nome = faiscaItemName(item, quem)
  const daCrianca = faiscaCaptionIsFree(item, quem)
  return (
    <section {...moldura} data-cheio>
      {titulo}
      {faiscaItemHasArt(item) ? (
        <button
          type="button"
          className="pz-lugar__figura"
          aria-label={`${lugar.label}: ${nome}. Toque para mudar.`}
          aria-pressed={escolhido}
          disabled={parado}
          onClick={aoEscolher}
        >
          <ItemArt item={item} who={quem} />
        </button>
      ) : (
        <button
          type="button"
          className="pz-lugar__figura"
          aria-label={`Pôr uma figura em ${lugar.label}`}
          disabled={parado}
          onClick={aoPor}
        >
          {mais}
        </button>
      )}
      <div className="pz-lugar__pe">
        {contando ? (
          <Contar
            inicial={item.caption}
            adapter={adapter}
            aoGuardar={aoGuardarOQueContou}
            aoDesistir={aoDesistir}
          />
        ) : escolhido && !parado ? (
          <Ajustes nome={`O que fazer com ${nome}`} escrito={false} colunas={passo ? 3 : 2}>
            <Ajuste
              nome="Trocar"
              jeito="embaixo"
              desenho={<Desenho icone={ArrowLeftRight} />}
              onClick={aoPor}
            />
            {aoCaprichar ? (
              <Ajuste
                nome="Caprichar"
                jeito="embaixo"
                desenho={<Desenho icone={Paintbrush} />}
                aria-label="Caprichar no Pinta"
                onClick={aoCaprichar}
              />
            ) : null}
            <Ajuste
              nome="Contar"
              jeito="embaixo"
              desenho={<Desenho icone={Mic} />}
              onClick={aoContar}
            />
            <Ajuste
              nome="Apagar"
              jeito="embaixo"
              tirar
              desenho={<Desenho icone={Trash2} />}
              onClick={aoApagar}
            />
          </Ajustes>
        ) : item.caption ? (
          <div className="pz-lugar__contou">
            <button
              type="button"
              aria-label={`Mudar o que você contou: ${item.caption}`}
              disabled={parado}
              onClick={aoContar}
            >
              {item.caption}
            </button>
            {(daCrianca
              ? ouvirDoQuadro?.([item.nodeId], [item.caption], 'Ouvir o que você contou')
              : null) ?? (
              <Dizer
                frases={[item.caption]}
                rotulo={`Ouvir: ${item.caption}`}
                daCrianca={daCrianca}
              />
            )}
          </div>
        ) : (
          <Botao
            papel="outro"
            icone={Mic}
            aria-label={`Contar o que acontece em ${lugar.label}`}
            disabled={parado}
            onClick={aoContar}
          >
            Contar
          </Botao>
        )}
      </div>
    </section>
  )
}

/** Escrever ou falar ali mesmo, no lugar. Esc desiste. */
function Contar({
  inicial,
  adapter,
  aoGuardar,
  aoDesistir,
}: {
  inicial: string
  adapter: PensaHostAdapter
  aoGuardar: (texto: string) => void
  aoDesistir: () => void
}) {
  const [texto, setTexto] = useState(inicial)
  const [ouvindo, setOuvindo] = useState(false)
  const id = useId()
  const campo = useRef<HTMLTextAreaElement>(null)
  useEffect(() => campo.current?.focus(), [])
  return (
    <div className="pz-lugar__contar">
      <Campo
        ref={campo}
        id={id}
        linhas={2}
        rotulo="O que você contou"
        placeholder="Fale ou peça a um adulto"
        value={texto}
        maxLength={FAISCA_CAPTION_MAX}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          e.stopPropagation()
          aoDesistir()
        }}
      />
      <div className="kz-linha">
        {adapter.renderVoiceInput?.({
          value: texto,
          onChange: setTexto,
          onBusyChange: setOuvindo,
          disabled: false,
          textareaId: id,
        })}
        <Botao papel="terminar" disabled={ouvindo} onClick={() => aoGuardar(texto)}>
          Pronto
        </Botao>
      </div>
    </div>
  )
}
