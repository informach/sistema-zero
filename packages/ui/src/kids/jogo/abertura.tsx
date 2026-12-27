import { clsx } from 'clsx'
import { ArrowRight, Check, RotateCcw } from 'lucide-react'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { Botao } from '../botao'
import { Desenho } from '../icone'
import { Numero } from '../passos'
import type { CorDeFuncao } from '../regua'
import { tinta } from '../tipos'
import type { LugarDoPalco } from './fundos'
import { LugarAtras } from './tela'

/**
 * A abertura do jogo: de um lado o convite do Zappy e as rodadas; do outro, a telinha que mostra
 * como se joga e, embaixo dela, um botão só. Em tela menor vira uma coluna.
 */
export function AberturaDoJogo({
  convite,
  telinha,
  acao,
  mao,
  chamando = false,
  children,
}: {
  /** O `Balao` com o convite. */
  convite: ReactNode
  /** A `Telinha`, quando o jogo tem o que mostrar. */
  telinha?: ReactNode
  acao: ReactNode
  /** A mãozinha que aponta o botão depois que a telinha acabou. */
  mao?: ReactNode
  /** A telinha acabou: o botão chama a criança. */
  chamando?: boolean
  /** As rodadas, embaixo do convite. */
  children?: ReactNode
}) {
  return (
    <div className="kz-abertura" data-sem-telinha={telinha ? undefined : ''}>
      <div className="kz-abertura__convite">
        {convite}
        {children}
      </div>
      <div className="kz-abertura__mostra">
        {telinha}
        <div className="kz-abertura__acao" data-chamando={chamando || undefined}>
          {acao}
          {chamando && mao ? (
            <span className="kz-abertura__mao" aria-hidden>
              {mao}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  )
}

/** O que o botão da telinha faz ou, no jogo em texto, os atributos dele. */
type AoTocar = (() => void) | Readonly<Record<string, unknown>>
const aoTocar = (toque: AoTocar) => (typeof toque === 'function' ? { onClick: toque } : toque)

/**
 * "Veja como joga": o jogo de verdade numa tela pequena, que joga sozinho uma vez. Do Construtor em
 * diante ela mostra um exemplo, e a pessoa passa os passos no tempo dela.
 */
export function Telinha({
  titulo = 'Veja como joga',
  legenda,
  lugar,
  deNovo,
  proximo,
  className,
  children,
  ...resto
}: {
  titulo?: string
  /** O que a mãozinha está fazendo agora. */
  legenda?: ReactNode
  /** O mesmo lugar do palco da rodada. */
  lugar?: LugarDoPalco
  /** "Ver de novo". */
  deNovo?: AoTocar
  /** "Próximo passo", no lugar dele enquanto o exemplo não acabou. */
  proximo?: AoTocar
  children: ReactNode
} & Omit<ComponentPropsWithoutRef<'figure'>, 'children'>) {
  return (
    <figure {...resto} aria-label={titulo} className={clsx('kz-telinha', className)}>
      <figcaption className="kz-telinha__alto">
        <b className="kz-nome">{titulo}</b>
        {proximo ? (
          <Botao {...aoTocar(proximo)} papel="outro" icone={ArrowRight} iconeNoFim>
            Próximo passo
          </Botao>
        ) : deNovo ? (
          <Botao {...aoTocar(deNovo)} papel="outro" icone={RotateCcw}>
            Ver de novo
          </Botao>
        ) : null}
      </figcaption>
      <div className="kz-telinha__palco">
        <LugarAtras lugar={lugar} />
        {children}
      </div>
      {legenda ? <p className="kz-telinha__legenda">{legenda}</p> : null}
    </figure>
  )
}

/** As rodadas do jogo pelo nome. Ao voltar, mostra as feitas e onde a pessoa parou. */
export function NomesDasRodadas({
  cor = 'azul',
  nomes,
  feitas = [],
}: {
  cor?: CorDeFuncao
  nomes: readonly string[]
  /** Uma por rodada: já ganhou a estrela? */
  feitas?: readonly boolean[]
}) {
  const parou = feitas.some(Boolean) ? nomes.findIndex((_, i) => !feitas[i]) : -1
  return (
    <ol className="kz-nomes-das-rodadas" style={tinta(cor)}>
      {nomes.map((nome, i) => (
        <li key={nome} data-feita={feitas[i] || undefined}>
          {feitas[i] ? (
            <span className="kz-passos__bola" aria-hidden>
              <Desenho icone={Check} />
            </span>
          ) : (
            <Numero numero={i + 1} />
          )}
          <b>{nome}</b>
          {feitas[i] ? (
            <span className="kz-apoio">Feita</span>
          ) : i === parou ? (
            <span className="kz-apoio">Você parou aqui</span>
          ) : null}
        </li>
      ))}
    </ol>
  )
}
