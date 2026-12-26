'use client'

import { Balao, Botao } from '@sistemazero/ui/kids'
import {
  Alternativas,
  ComPlano,
  FiguraParaRiscar,
  Folha,
  Folhas,
  Frases,
  LegendaDoPlano,
  type LugarDoPalco,
  Palco,
  Pilha,
  PlanoDaProva,
  type Risco,
  Teclas,
  type TrechoNoPlano,
  Visor,
} from '@sistemazero/ui/kids/jogo'
import { Check, Eye, List, Pencil, Trash2, Undo2, X } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Zappy } from '../../../kids'
import type { ZappyExpression } from '../../../lesson-ui/mascot'
import { AlternativaDesenho } from '../figuras'
import { FiguraDaProva } from '../figuras/ilustracao'
import { ALGARISMOS_MAXIMOS, type Alternativa, type Correcao, type Questao } from '../modelo'
import { comUnidade, tocarTecla } from '../modelo-construtor'
import { type Leitura, OuvirDaProva } from './tela'

/** O balão da prova: a pergunta com o Ouvir ao lado. O que não deu certo entra embaixo dela. */
export function BalaoDaProva({
  leitura,
  pose = 'speaking',
  aviso,
  dica,
  children,
}: Readonly<{
  leitura: Leitura
  pose?: ZappyExpression
  /** "Não deu para guardar agora." */
  aviso?: string | null
  /** O que a pessoa precisa saber agora: "Responda primeiro. Depois diga se conferiu." */
  dica?: string | null
  children: ReactNode
}>) {
  return (
    <Balao
      largo
      quem={<Zappy pose={aviso ? 'thinking' : pose} />}
      ouvir={<OuvirDaProva {...leitura} />}
      resposta={
        aviso ? { tipo: 'quase', texto: aviso } : dica ? { tipo: 'dica', texto: dica } : null
      }
    >
      {children}
    </Balao>
  )
}

// ── A figura ──────────────────────────────────────────────────────────────────────────────

/**
 * A folha da figura. Do Construtor em diante dá para rabiscar por cima: o rabisco fica só nesta
 * tela, some ao trocar de questão (quem chama troca a `key`) e nunca vai para a correção. No
 * Realizador, "Ler em partes" põe o que a pessoa sabe e o que a pergunta pede no lugar dela.
 */
export function FolhaDaFigura({
  questao,
  rabisco = false,
  emPartes,
  apoio,
}: Readonly<{
  questao: Questao
  rabisco?: boolean
  emPartes?: Readonly<{ aberta: boolean; onAlternar: () => void }>
  /** Embaixo da figura: quanto vale cada item. */
  apoio?: ReactNode
}>) {
  const [riscando, setRiscando] = useState(false)
  const [riscos, setRiscos] = useState<readonly Risco[]>([])
  const { leitura } = questao
  if (emPartes?.aberta && leitura)
    return (
      <Pilha aria-label="O enunciado em partes" cresce data-partes="">
        <Folha titulo="O que eu sei" cresce>
          <Frases itens={leitura.sei} />
        </Folha>
        <Folha titulo="O que pede">
          <p>{leitura.pede}</p>
          <span className="kz-acoes">
            <Botao papel="outro" icone={Eye} aria-expanded onClick={emPartes.onAlternar}>
              {questao.figura ? 'Ver a figura' : 'Fechar as partes'}
            </Botao>
          </span>
        </Folha>
      </Pilha>
    )
  const lerEmPartes =
    emPartes && leitura ? (
      <Botao
        papel="outro"
        icone={List}
        aria-expanded={false}
        data-ler-em-partes=""
        onClick={emPartes.onAlternar}
      >
        Ler em partes
      </Botao>
    ) : null
  if (!questao.figura)
    return lerEmPartes || apoio ? (
      <Folha>
        {apoio}
        {lerEmPartes}
      </Folha>
    ) : null
  return (
    <Folha cresce>
      <FiguraParaRiscar
        riscando={riscando}
        riscos={riscos}
        onRisco={(risco) => setRiscos((antes) => [...antes, risco])}
      >
        <FiguraDaProva figure={questao.figura} />
      </FiguraParaRiscar>
      {rabisco || lerEmPartes ? (
        <span className="kz-acoes">
          {rabisco ? (
            <Botao
              papel="outro"
              icone={riscando ? Check : Pencil}
              aria-pressed={riscando}
              onClick={() => setRiscando(!riscando)}
            >
              {riscando ? 'Parar de rabiscar' : 'Rabiscar na figura'}
            </Botao>
          ) : null}
          {riscos.length ? (
            <Botao papel="outro" icone={Trash2} onClick={() => setRiscos([])}>
              Apagar rabiscos
            </Botao>
          ) : null}
          {riscando ? null : lerEmPartes}
        </span>
      ) : null}
      {riscando ? <p className="kz-apoio">Risque por cima do desenho.</p> : null}
      {apoio}
    </Folha>
  )
}

// ── As respostas ──────────────────────────────────────────────────────────────────────────

const conteudoDa = ({ visual, label }: Alternativa) =>
  visual ? <AlternativaDesenho visual={visual} tamanho={52} /> : label

/** As alternativas da questão aberta. `riscadas`: do Arquiteto em diante. */
export function AlternativasDaQuestao({
  questao,
  valor,
  desligada,
  onEscolher,
  riscadas,
  onRiscar,
}: Readonly<{
  questao: Questao
  valor: string | null
  desligada: boolean
  onEscolher: (id: string) => void
  riscadas?: readonly string[]
  onRiscar?: (id: string) => void
}>) {
  return (
    <Alternativas
      itens={questao.alternativas.map((a) => ({
        id: a.id,
        letra: a.letra,
        rotulo: `${a.letra}: ${a.label}`,
        conteudo: conteudoDa(a),
        escolhida: a.id === valor,
        riscada: riscadas?.includes(a.id),
      }))}
      desligada={desligada}
      onEscolher={onEscolher}
      onRiscar={onRiscar}
    />
  )
}

/** As alternativas depois de entregar: a certa com o visto e a da pessoa com o contorno laranja. */
export function AlternativasCorrigidas({
  questao,
  correcao,
}: Readonly<{ questao: Questao; correcao: Correcao }>) {
  return (
    <Alternativas
      itens={questao.alternativas.map((a) => {
        const certa = a.id === correcao.certa
        const minha = a.id === correcao.escolha
        const dito = certa ? (minha ? 'sua · certa' : 'certa') : minha ? 'sua' : ''
        return {
          id: a.id,
          letra: a.letra,
          rotulo: `${a.letra}: ${a.label}${dito ? ` (${dito})` : ''}`,
          conteudo: conteudoDa(a),
          resposta: certa ? 'certa' : minha ? 'quase' : undefined,
        }
      })}
    />
  )
}

const NUMEROS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

/** A resposta em número: o visor, com a unidade ao lado, e o teclado da tela. */
export function RespostaEmNumero({
  valor,
  unidade,
  desligada,
  onMudar,
}: Readonly<{
  valor: string
  unidade: string | null
  desligada: boolean
  onMudar: (valor: string) => void
}>) {
  const cheio = desligada || valor.length >= ALGARISMOS_MAXIMOS
  const numero = (n: string) => ({ id: n, rotulo: n, conteudo: n, desligada: cheio })
  const vazio = desligada || !valor
  return (
    <>
      <b>Sua resposta</b>
      <Visor
        role="status"
        data-visor=""
        data-vazio={valor ? undefined : ''}
        aria-label={valor ? `Sua resposta: ${comUnidade(valor, unidade)}` : 'Sem resposta ainda'}
        unidade={unidade}
      >
        {valor || '?'}
      </Visor>
      <Teclas
        colunas={3}
        rotulo="Teclado de números"
        onTecla={(tecla) => onMudar(tocarTecla(valor, tecla))}
        teclas={[
          ...NUMEROS.map(numero),
          {
            id: 'limpar',
            rotulo: 'Limpar',
            conteudo: (
              <>
                <X aria-hidden /> Limpar
              </>
            ),
            tipo: 'palavra',
            desligada: vazio,
          },
          numero('0'),
          {
            id: 'apagar',
            rotulo: 'Apagar o último número',
            conteudo: (
              <>
                <Undo2 aria-hidden /> Apagar
              </>
            ),
            tipo: 'palavra',
            desligada: vazio,
          },
        ]}
      />
    </>
  )
}

// ── O palco da questão ────────────────────────────────────────────────────────────────────

/** A figura à esquerda e as respostas à direita. Sem figura, uma folha só no meio do palco. */
export function PalcoDaQuestao({
  lugar,
  plano,
  esquerda,
  children,
}: Readonly<{
  lugar: LugarDoPalco
  plano?: ReactNode
  esquerda?: ReactNode
  children: ReactNode
}>) {
  return (
    <ComPlano plano={plano}>
      <Palco lugar={lugar}>
        <Folhas divisao={esquerda ? 'iguais' : 'uma'}>
          {esquerda ? <Pilha>{esquerda}</Pilha> : null}
          <Folha noMeio>{children}</Folha>
        </Folhas>
      </Palco>
    </ComPlano>
  )
}

export type Legenda = Parameters<typeof LegendaDoPlano>[0]['itens']

/** O plano ao lado da questão, no computador. */
export function PlanoAoLado({
  trechos,
  legenda,
  abrir,
}: Readonly<{
  trechos: readonly TrechoNoPlano[]
  legenda: Legenda
  abrir?: (indice: number) => void
}>) {
  return (
    <>
      <PlanoDaProva trechos={trechos} abrir={abrir} />
      <LegendaDoPlano itens={legenda} />
    </>
  )
}
