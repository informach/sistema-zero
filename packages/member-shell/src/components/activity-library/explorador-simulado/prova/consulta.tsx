'use client'

import { Botao, Janela, Ladrilho } from '@sistemazero/ui/kids'
import { Frases, Pilha, Teclas, Visor } from '@sistemazero/ui/kids/jogo'
import { ArrowLeft, BookOpen, Calculator, Delete } from 'lucide-react'
import { useState } from 'react'
import { TECLAS_DA_CALCULADORA, teclarNaCalculadora } from '../modelo-realizador'
import type { CartaoDaConsulta } from '../modelo-visionario'

/**
 * A folha de consulta, do Visionário em diante: a gaveta com os cartões, os mesmos em todas as
 * questões. No Realizador a calculadora vem antes deles. Não tem voz: o Ouvir continua lendo a
 * questão.
 */
export type CalculadoraDaConsulta = Readonly<{
  /** O visor mora na prova: ele fica ao fechar e abrir a gaveta. */
  visor: string
  onVisor: (visor: string) => void
  /** O "=" que deu conta. */
  onCalculou: () => void
}>

export function FolhaDeConsulta({
  titulo,
  aviso,
  cartoes,
  lembrete,
  calculadora,
  onFechar,
}: Readonly<{
  /** "Folha de consulta" ou "Calculadora e consulta". */
  titulo: string
  /** "Consultar não tira ponto." */
  aviso: string
  cartoes: readonly Omit<CartaoDaConsulta, 'id'>[]
  /** "Questão 4: …", para não perder o fio. */
  lembrete?: string | null
  calculadora?: CalculadoraDaConsulta | null
  onFechar: () => void
}>) {
  return (
    <Janela
      largura="gaveta"
      titulo={titulo}
      frase={aviso}
      figura={<Ladrilho icone={calculadora ? Calculator : BookOpen} cor="laranja" />}
      figuraEhZappy={false}
      onFechar={onFechar}
      acoes={(fechar) => (
        <Botao papel="outro" icone={ArrowLeft} cheio onClick={fechar}>
          Voltar à questão
        </Botao>
      )}
    >
      <Pilha data-consulta="">
        {lembrete ? (
          <p className="kz-apoio" data-lembrete-da-questao="">
            {lembrete}
          </p>
        ) : null}
        {calculadora ? <CalculadoraDaProva {...calculadora} /> : null}
        <Frases
          itens={cartoes.map(({ titulo: nome, texto }) => (
            <>
              <b>{nome}</b>
              <br />
              {texto}
            </>
          ))}
        />
      </Pilha>
    </Janela>
  )
}

/** Cinco colunas: os números de um lado, as contas do outro e o "=" na linha inteira. */
const ORDEM = '789÷(456×)123−%0,⌫+C='
const SINAIS = '÷×−+='
const teclado = (ordem: string) =>
  [...ordem].flatMap((tecla) =>
    TECLAS_DA_CALCULADORA.filter((t) => t.tecla === tecla).map(({ aria }) => ({
      id: tecla,
      rotulo: aria,
      conteudo: tecla,
      tipo: SINAIS.includes(tecla) ? ('sinal' as const) : undefined,
      larga: tecla === '=' && ordem === ORDEM,
    })),
  )

const TECLAS = teclado(ORDEM)
const TECLAS_SONDAGEM = teclado('789÷456×123−0,=+')

/** A calculadora do Realizador: na gaveta da prova e ao lado das perguntas da sondagem. */
export function CalculadoraDaProva({
  visor,
  onVisor,
  onCalculou,
  sondagem = false,
}: { sondagem?: boolean } & Omit<CalculadoraDaConsulta, 'onCalculou'> &
  Partial<Pick<CalculadoraDaConsulta, 'onCalculou'>>) {
  const [conta, setConta] = useState('')
  function teclar(tecla: string) {
    const reiniciar = sondagem && conta && /^[0-9,]$/.test(tecla)
    const { visor: novo, calculou } = teclarNaCalculadora(reiniciar ? '' : visor, tecla)
    setConta(sondagem && calculou ? visor : '')
    onVisor(novo)
    if (calculou) onCalculou?.()
  }
  return (
    <div
      role="group"
      aria-label="Calculadora"
      data-calculadora={sondagem ? 'sondagem' : 'prova'}
      className="kz-folhas__pilha"
    >
      <div className="kz-linha">
        {sondagem && (
          <button
            type="button"
            className="kz-tecla shrink-0"
            aria-label="Apagar o último dígito"
            onClick={() => teclar('⌫')}
          >
            <Delete aria-hidden="true" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <Visor aDireita aria-live="polite" data-visor-da-calculadora="">
            {conta ? `${conta.replaceAll(/([÷×+−])/g, ' $1 ')} = ${visor}` : visor || '0'}
          </Visor>
        </div>
      </div>
      <Teclas
        colunas={sondagem ? 4 : 5}
        rotulo="Teclas da calculadora"
        teclas={sondagem ? TECLAS_SONDAGEM : TECLAS}
        onTecla={teclar}
      />
    </div>
  )
}
