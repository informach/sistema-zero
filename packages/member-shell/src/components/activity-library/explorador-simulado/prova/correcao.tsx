'use client'

import { Botao } from '@sistemazero/ui/kids'
import {
  FiguraParaRiscar,
  Folha,
  Folhas,
  type LugarDoPalco,
  Palco,
  Topico,
} from '@sistemazero/ui/kids/jogo'
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  Grid3x3,
  Lightbulb,
  RotateCcw,
  Target,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { FiguraDaProva } from '../figuras/ilustracao'
import type { Correcao, Questao } from '../modelo'
import { AlternativasCorrigidas, BalaoDaProva } from './questao'
import { type Leitura, PeDaProva, type TamanhoDaTela } from './tela'

/** A correção de uma questão: a figura e as alternativas de um lado, a explicação do outro. */
export type TreinoDaCorrecao = Readonly<{ rotulo: string; href: string }>

export function CorrecaoDaQuestao({
  leitura,
  lugar,
  questao,
  correcao,
  suaResposta,
  comoPensar,
  rotuloDoCaminho = 'Como pensar:',
  simbolos,
  rotuloDosSimbolos = 'Em símbolos:',
  antes,
  children,
  treino,
  onTreinar,
}: Readonly<{
  leitura: Leitura
  lugar: LugarDoPalco
  questao: Questao
  correcao: Correcao
  /** "B. Trocou dezenas e unidades de lugar." */
  suaResposta: string
  comoPensar: ReactNode
  /** Do Arquiteto em diante: "Um caminho: pelo caso". */
  rotuloDoCaminho?: string
  simbolos?: ReactNode
  rotuloDosSimbolos?: string
  /** Como a pessoa disse que conferiu e a estimativa dela. */
  antes?: ReactNode
  /** O "E se…?", o Investigue e onde a conta aparece. */
  children?: ReactNode
  treino: TreinoDaCorrecao | null
  onTreinar: (href: string) => void
}>) {
  return (
    <>
      <BalaoDaProva leitura={leitura} pose={correcao.acertou ? 'happy' : 'thinking'}>
        {questao.enunciado}
      </BalaoDaProva>
      <Palco lugar={lugar}>
        <Folhas>
          <Folha noMeio>
            {questao.figura ? (
              <FiguraParaRiscar menor>
                <FiguraDaProva figure={questao.figura} />
              </FiguraParaRiscar>
            ) : null}
            {questao.tipo === 'numero' ? (
              correcao.certaTexto ? (
                <Topico icone={Check} cor="verde" titulo={`A resposta: ${correcao.certaTexto}`} />
              ) : null
            ) : (
              <AlternativasCorrigidas questao={questao} correcao={correcao} />
            )}
          </Folha>
          <Folha noMeio>
            <Topico
              icone={correcao.acertou ? Check : RotateCcw}
              cor={correcao.acertou ? 'verde' : 'laranja'}
              titulo="Sua resposta:"
            >
              <p>{suaResposta}</p>
            </Topico>
            {antes}
            {comoPensar ? (
              <Topico icone={Lightbulb} cor="amarelo" titulo={rotuloDoCaminho}>
                <p>{comoPensar}</p>
              </Topico>
            ) : null}
            {simbolos ? (
              <Topico icone={Calculator} cor="azul" titulo={rotuloDosSimbolos}>
                <p>{simbolos}</p>
              </Topico>
            ) : null}
            {children}
            <BotaoDoTreino treino={treino} onTreinar={onTreinar} />
          </Folha>
        </Folhas>
      </Palco>
    </>
  )
}

/** "Treinar: jogo 04 · A fita em seis partes", o jogo da mesma ideia. */
export function BotaoDoTreino({
  treino,
  onTreinar,
}: Readonly<{ treino: TreinoDaCorrecao | null; onTreinar: (href: string) => void }>) {
  return treino ? (
    <Botao papel="outro" icone={Target} onClick={() => onTreinar(treino.href)}>
      {treino.rotulo}
    </Botao>
  ) : null
}

/** Uma por uma: a de antes, o resultado e a próxima. */
export function PeDaCorrecao({
  tamanho,
  primeira,
  ultima,
  onPasso,
  onResultado,
}: Readonly<{
  tamanho: TamanhoDaTela
  primeira: boolean
  ultima: boolean
  onPasso: (passo: 1 | -1) => void
  onResultado: () => void
}>) {
  return (
    <PeDaProva
      tamanho={tamanho}
      acao={
        <Botao
          papel="terminar"
          icone={ArrowRight}
          iconeNoFim
          grande
          disabled={ultima}
          onClick={() => onPasso(1)}
        >
          Próxima
        </Botao>
      }
    >
      <Botao papel="outro" icone={ArrowLeft} disabled={primeira} onClick={() => onPasso(-1)}>
        Anterior
      </Botao>
      <Botao papel="outro" icone={Grid3x3} onClick={onResultado}>
        Resultado
      </Botao>
    </PeDaProva>
  )
}
