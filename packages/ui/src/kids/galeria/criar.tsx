'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { Archive, ArrowLeft, ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Botao } from '../botao'
import { ZappyDaCasa } from '../contexto'
import { Janela } from '../janela'
import { QualPasso } from '../passos'
import { Progresso } from '../progresso'
import { desde } from '../regua'
import type { Icone } from '../tipos'
import { type FerramentaDeCriar, frasesDaGaleria } from './assunto'
import { Dizer, JanelaDoZappy } from './partes'

/**
 * Uma pergunta por vez para começar uma criação: o que vai ser, o tamanho, as peças. Sempre há uma
 * escolha marcada, e quem não quer pensar só continua. Do Construtor em diante mostra em que passo
 * a pessoa está.
 */
export function JanelaDePasso({
  titulo,
  frases = [],
  passo,
  dica,
  botao = 'Continuar',
  icone = ArrowRight,
  desligado = false,
  larga = true,
  aoContinuar,
  aoVoltar,
  onFechar,
  children,
}: {
  titulo: string
  /** O que o Ouvir lê depois do título: o nome e a frase de cada opção. */
  frases?: readonly (string | null | undefined | false)[]
  /** O passo de agora e quantos são. */
  passo?: readonly [atual: number, total: number]
  /** Embaixo das opções: "A Média é um bom começo." */
  dica?: string
  botao?: string
  icone?: Icone
  desligado?: boolean
  larga?: boolean
  aoContinuar: () => void
  /** O passo anterior. Sem ele, é o primeiro. */
  aoVoltar?: () => void
  onFechar: () => void
  children: ReactNode
}) {
  return (
    <Janela
      titulo={titulo}
      largura={larga ? 'larga' : 'comum'}
      aEsquerda={false}
      ouvir={<Dizer frases={[titulo, ...frases, dica]} />}
      onFechar={onFechar}
      acoes={
        <>
          <Botao papel="seguir" grande icone={icone} disabled={desligado} onClick={aoContinuar}>
            {botao}
          </Botao>
          {aoVoltar ? (
            <Botao papel="outro" grande icone={ArrowLeft} onClick={aoVoltar}>
              Voltar
            </Botao>
          ) : null}
        </>
      }
    >
      {passo ? <QualPasso atual={passo[0]} total={passo[1]} /> : null}
      {children}
      {dica ? <p className="kz-apoio">{dica}</p> : null}
    </Janela>
  )
}

/** A criação nova não entrou agora. O nome escolhido volta no "Tentar de novo". */
export function JanelaNaoCriou({
  ferramenta,
  guardouONome = false,
  aoTentar,
  onFechar,
}: {
  ferramenta: FerramentaDeCriar
  guardouONome?: boolean
  aoTentar: () => void
  onFechar: () => void
}) {
  return (
    <JanelaDoZappy
      titulo={frasesDaGaleria(ferramenta).naoCriou}
      frase={`Confira a internet e tente de novo.${guardouONome ? ' O nome que você escolheu ficou guardado.' : ''}`}
      alerta
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao papel="denovo" grande onClick={aoTentar}>
            Tentar de novo
          </Botao>
          <Botao papel="outro" grande onClick={fechar}>
            Agora não
          </Botao>
        </>
      )}
    />
  )
}

/** Não cabe mais nada neste aparelho: o caminho é tirar uma criação. */
export function JanelaCheia({
  ferramenta,
  faixa,
  aoEscolher,
  onFechar,
}: {
  ferramenta: FerramentaDeCriar
  faixa: AgeBand
  /** Volta para a galeria, onde se escolhe o que sai. */
  aoEscolher: () => void
  onFechar: () => void
}) {
  const titulo = desde(faixa, 'construtor')
    ? 'Sua galeria chegou ao limite'
    : 'Seu espaço está cheio'
  const frase = frasesDaGaleria(ferramenta).cheia
  return (
    <Janela
      titulo={titulo}
      frase={frase}
      figura={<ZappyDaCasa jeito="thinking" />}
      ouvir={<Dizer frases={[titulo, frase]} />}
      alerta
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao papel="seguir" grande icone={Archive} onClick={aoEscolher}>
            Escolher o que tirar
          </Botao>
          <Botao papel="outro" grande onClick={fechar}>
            Agora não
          </Botao>
        </>
      )}
    >
      <Progresso feito={1} total={1} rotulo="Espaço cheio" cor="laranja" />
    </Janela>
  )
}
