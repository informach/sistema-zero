'use client'

import {
  AvisoDeFalha,
  Botao,
  BotaoComFigura,
  type CorDeFuncao,
  FamiliaDaCasa,
  Figura,
  Janela,
  Linha,
  Lista,
} from '@sistemazero/ui/kids'
import {
  ComATurma,
  FestaDaProva,
  Folha,
  Folhas,
  Frases,
  LegendaDoPlano,
  type LugarDoPalco,
  type NotaDaQuestao,
  NotasDaProva,
  Palco,
  Pilha,
  PlanoDaProva,
  Topico,
  type TrechoNoPlano,
  TrechosFeitos,
} from '@sistemazero/ui/kids/jogo'
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  Check,
  Clock,
  Eye,
  Flag,
  Grid3x3,
  Lightbulb,
  List,
  type LucideIcon,
  Mail,
  Map as Mapa,
  Pencil,
  Search,
  Target,
  Undo2,
  Volume2,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Zappy } from '../../../kids'
import type { AcaoDaProva } from '../outra-prova'
import type { Legenda } from './questao'
import { BalaoDaProva } from './questao'
import { type Leitura, OuvirDaProva, PeDaProva, type TamanhoDaTela } from './tela'

/** Os momentos da prova fora da questão: abertura, pausa, segunda volta, plano, entrega e resultado. */

// ── A abertura ────────────────────────────────────────────────────────────────────────────

/** O desenho de cada cartão da abertura, pelo assunto do título. */
const FIGURA_DO_CARTAO: readonly (readonly [RegExp, LucideIcon, CorDeFuncao])[] = [
  [/quest(ão|ões)/i, Flag, 'azul'],
  [/leio|lê quando/i, Volume2, 'verde'],
  [/pular com motivo/i, Flag, 'amarelo'],
  [/pular/i, Undo2, 'roxo'],
  [/revisar depois/i, Grid3x3, 'roxo'],
  [/calculadora/i, Calculator, 'laranja'],
  [/consulta/i, BookOpen, 'laranja'],
  [/ler em partes/i, List, 'azul'],
  [/riscar|escrever/i, Pencil, 'azul'],
  [/estim/i, Target, 'azul'],
  [/conferi/i, Check, 'verde'],
  [/verificar/i, Flag, 'amarelo'],
  [/relógio|pressa/i, Clock, 'cinza'],
  [/depois de entregar|ninguém diz/i, Mail, 'rosa'],
  [/dois caminhos/i, Mapa, 'roxo'],
]
const figuraDoCartao = (titulo: string) =>
  FIGURA_DO_CARTAO.find(([assunto]) => assunto.test(titulo)) ?? ([null, Search, 'roxo'] as const)

/**
 * A abertura: o convite e os cartões de um lado; do outro, a turma (até o Inventor) ou o plano que a
 * pessoa monta (do Arquiteto em diante), com o botão de começar embaixo.
 */
export function AberturaDaProva({
  leitura,
  convite,
  cartoes,
  apoio,
  tempo,
  plano,
  acao,
  outraProva,
  mensagem,
  rodape,
}: Readonly<{
  leitura: Leitura
  convite: ReactNode
  cartoes: readonly (readonly [string, string])[]
  /** "Sem relógio na tela. Leva uns 45 minutos." */
  apoio: string
  tempo?: ReactNode
  plano?: ReactNode
  acao: AcaoDaProva | null
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
  /** Realizador: a sondagem. */
  rodape?: ReactNode
}>) {
  return (
    <Folhas divisao={plano ? 'plano' : 'abertura'}>
      <Pilha noMeio>
        <BalaoDaProva leitura={leitura} pose="happy" aviso={mensagem}>
          {convite}
        </BalaoDaProva>
        <Lista juntas emPar>
          {cartoes.map(([titulo, frase]) => {
            const [, icone, cor] = figuraDoCartao(titulo)
            return <Linha key={titulo} icone={icone} cor={cor} nome={titulo} frase={frase} />
          })}
        </Lista>
        <span className="kz-linha">
          {tempo}
          <p className="kz-apoio">{apoio}</p>
        </span>
        {rodape}
      </Pilha>
      <Pilha>
        {plano ? (
          <Palco lugar="lab">
            <Folhas divisao="uma">
              <Folha titulo="O seu plano">{plano}</Folha>
            </Folhas>
          </Palco>
        ) : (
          <Palco lugar="praca" noChao>
            <FamiliaDaCasa cena="turma" />
          </Palco>
        )}
        {acao ? (
          <Botao papel="seguir" grande cheio disabled={acao.disabled} onClick={acao.onClick}>
            {acao.rotulo}
          </Botao>
        ) : null}
        {outraProva ? (
          <Botao papel="outro" cheio disabled={outraProva.disabled} onClick={outraProva.onClick}>
            {outraProva.rotulo}
          </Botao>
        ) : null}
      </Pilha>
    </Folhas>
  )
}

// ── A pausa ───────────────────────────────────────────────────────────────────────────────

export function PausaDaProva({
  titulo,
  leitura,
  feitas,
  feitos,
  trechos,
  texto,
  children,
}: Readonly<{
  titulo: string
  /** O Ouvir ao lado do título, até o Inventor. Depois ele fica na barra. */
  leitura?: Leitura | null
  /** "Você já passou por 5 das 15 questões." */
  feitas: string
  /** Quantos trechos já acabaram. */
  feitos: number
  trechos: number
  /** "Respire fundo e estique os braços." */
  texto: string
  /** As marcas, o ritmo ou o plano da pessoa. */
  children?: ReactNode
}>) {
  return (
    <Palco lugar="praca" noChao>
      <ComATurma turma={<FamiliaDaCasa cena="turma" />}>
        <Folha conversa>
          <span className="kz-linha">
            <h2 className="kz-secao">{titulo}</h2>
            {leitura ? <OuvirDaProva {...leitura} /> : null}
          </span>
          <p>{feitas}</p>
          <TrechosFeitos feitos={feitos} total={trechos} />
          {children}
          <p className="kz-apoio">{texto}</p>
        </Folha>
      </ComATurma>
    </Palco>
  )
}

// ── A segunda volta ───────────────────────────────────────────────────────────────────────

export function SegundaVolta({
  titulo,
  frase,
  pendentes,
  porque,
  texto,
}: Readonly<{
  titulo: string
  /** "4 questões ficaram para a segunda volta:" */
  frase: string
  pendentes: TrechoNoPlano['questoes']
  /** "5: a conta é longa": por que a pessoa pulou, do Visionário em diante. */
  porque: readonly string[]
  texto: string
}>) {
  return (
    <Palco lugar="lab">
      <Folha conversa className="kz-segunda-volta">
        <Figura className="kz-segunda-volta__figura">
          <Zappy pose="happy" />
        </Figura>
        <h2 className="kz-titulo">{titulo}</h2>
        <p>{frase}</p>
        <PlanoDaProva grande trechos={[{ questoes: pendentes }]} />
        {porque.length ? <Frases itens={porque} /> : null}
        <p className="kz-apoio">{texto}</p>
      </Folha>
    </Palco>
  )
}

// ── O plano na tela inteira ───────────────────────────────────────────────────────────────

/** Todas as questões, antes de entregar. */
export function PlanoInteiro({
  leitura,
  frase,
  aviso,
  lugar,
  trechos,
  legenda,
  rotulo,
  abrir,
  dica,
}: Readonly<{
  leitura: Leitura
  frase: ReactNode
  aviso?: string | null
  lugar: LugarDoPalco
  trechos: readonly TrechoNoPlano[]
  legenda: Legenda
  /** "As 15 questões". */
  rotulo: string
  abrir?: (indice: number) => void
  /** A regra da prova, do Arquiteto em diante: errar não desconta. */
  dica?: ReactNode
}>) {
  return (
    <>
      <BalaoDaProva leitura={leitura} aviso={aviso}>
        {frase}
      </BalaoDaProva>
      <Palco lugar={lugar}>
        <Folhas divisao="uma">
          <Folha conversa>
            <PlanoDaProva grande trechos={trechos} abrir={abrir} rotulo={rotulo} />
            <LegendaDoPlano itens={legenda} noMeio />
          </Folha>
          {dica ? (
            <Folha>
              <Topico icone={Lightbulb} cor="amarelo" titulo="Antes de entregar">
                <p>{dica}</p>
              </Topico>
            </Folha>
          ) : null}
        </Folhas>
      </Palco>
    </>
  )
}

/** O fim do aviso é o título da janela. */
const QUER_ENTREGAR = 'Quer entregar mesmo assim?'

/** Entregar com questão sem resposta (ou para revisar): quantas são, quais são e a escolha. */
export function JanelaDeEntrega({
  leitura,
  aviso,
  faltam,
  abrir,
  onVoltar,
  onEntregar,
}: Readonly<{
  leitura: Leitura
  /** "Faltam 3 questões e 2 marcadas para revisar. Quer entregar mesmo assim?" */
  aviso: string
  faltam: TrechoNoPlano['questoes']
  abrir: (indice: number) => void
  onVoltar: () => void
  onEntregar: () => void
}>) {
  return (
    <Janela
      titulo={QUER_ENTREGAR}
      frase={aviso.replace(QUER_ENTREGAR, '').replace(/\s+/g, ' ').trim()}
      figura={<Zappy pose="thinking" />}
      figuraEhZappy
      ouvir={<OuvirDaProva {...leitura} />}
      onFechar={onVoltar}
      acoes={
        <>
          <Botao papel="seguir" icone={ArrowLeft} onClick={onVoltar}>
            Voltar às questões
          </Botao>
          <Botao papel="outro" icone={Check} onClick={onEntregar}>
            Entregar assim
          </Botao>
        </>
      }
    >
      {faltam.length ? (
        <PlanoDaProva rotulo="As que faltam" trechos={[{ questoes: faltam }]} abrir={abrir} />
      ) : null}
    </Janela>
  )
}

/** O pé do plano: entregar. Se não deu certo, o azul tenta de novo. */
export function PeDaEntrega({
  tamanho,
  entrega,
  onEntregar,
  onTentar,
  children,
}: Readonly<{
  tamanho: TamanhoDaTela
  entrega: Readonly<{ enviando: boolean; erro: string | null }>
  onEntregar: () => void
  onTentar: () => void
  /** A segunda volta, com pendentes. */
  children?: ReactNode
}>) {
  return (
    <PeDaProva
      tamanho={tamanho}
      emPilha
      acao={
        entrega.erro ? (
          <Botao papel="denovo" grande onClick={onTentar}>
            Tentar de novo
          </Botao>
        ) : (
          <Botao
            papel="terminar"
            grande
            ocupado={entrega.enviando && 'Entregando…'}
            onClick={onEntregar}
          >
            Entregar o simulado
          </Botao>
        )
      }
    >
      {children}
    </PeDaProva>
  )
}

// ── O resultado ───────────────────────────────────────────────────────────────────────────

export type FolhaDoResultado = Readonly<{
  titulo: string
  frases: readonly ReactNode[]
}>

/**
 * O resultado. Até o Inventor, a festa de um lado e as folhas do outro; do Arquiteto em diante, a
 * festa e as notas no alto e as folhas da análise em fila.
 */
export function ResultadoDaProva({
  titulo,
  leitura,
  conta,
  apoio,
  notas,
  abrir,
  frase,
  folhas,
  emFila = false,
  falha,
  tamanho,
}: Readonly<{
  titulo: string
  leitura?: Leitura | null
  /** "Acertou 9 de 15". */
  conta: string
  /** Embaixo da conta: o tempo, a frase dos itens explicados. */
  apoio?: ReactNode
  notas: readonly NotaDaQuestao[]
  abrir: (indice: number) => void
  /** "Verde é a que você acertou. Toque numa questão para ver a correção." */
  frase: string
  folhas: readonly FolhaDoResultado[]
  emFila?: boolean
  /** A outra prova não abriu. */
  falha?: string | null
  tamanho: TamanhoDaTela
}>) {
  const festa = (
    <FestaDaProva
      cena={<FamiliaDaCasa cena="vitoria" />}
      titulo={titulo}
      ouvir={leitura ? <OuvirDaProva {...leitura} /> : null}
      conta={conta}
    >
      {apoio}
      {falha ? <AvisoDeFalha>{falha}</AvisoDeFalha> : null}
    </FestaDaProva>
  )
  const quadro = (
    <Folha>
      <NotasDaProva
        notas={notas}
        abrir={abrir}
        colunas={emFila && notas.length > 10 && tamanho !== 'celular' ? 10 : 5}
        rotulo={`As ${notas.length} questões`}
      />
      <p className="kz-apoio">{frase}</p>
    </Folha>
  )
  const analise = folhas.map((folha) => (
    <Folha key={folha.titulo} titulo={folha.titulo}>
      <Frases itens={folha.frases} />
    </Folha>
  ))
  return (
    <Palco lugar="festival">
      {emFila ? (
        <Pilha>
          <Folhas divisao="resultado">
            {festa}
            {quadro}
          </Folhas>
          <Folhas divisao="fila">{analise}</Folhas>
        </Pilha>
      ) : (
        <Folhas divisao="plano">
          {festa}
          <Pilha noMeio>
            {quadro}
            {analise}
          </Pilha>
        </Folhas>
      )}
    </Palco>
  )
}

/** O pé do resultado. "Fazer de novo" fica ao lado de quem volta ao mapa. */
export function PeDoResultado({
  tamanho,
  onVer,
  outraProva,
  onMapa,
  children,
}: Readonly<{
  tamanho: TamanhoDaTela
  onVer: () => void
  outraProva?: AcaoDaProva | null
  onMapa: () => void
  /** Quem vê o resultado, do Arquiteto em diante. */
  children?: ReactNode
}>) {
  return (
    <PeDaProva
      tamanho={tamanho}
      emPilha
      acao={
        <Botao papel="seguir" icone={Eye} grande onClick={onVer}>
          Ver a correção
        </Botao>
      }
    >
      <Botao papel="outro" icone={Mapa} onClick={onMapa}>
        Voltar ao mapa
      </Botao>
      {children}
      {outraProva ? (
        <Botao papel="outro" disabled={outraProva.disabled} onClick={outraProva.onClick}>
          {outraProva.rotulo}
        </Botao>
      ) : null}
    </PeDaProva>
  )
}

/** "Mostrar o tempo": o relógio só aparece se a pessoa pedir. */
export function BotaoDoTempo({
  aVista,
  minutos,
  de,
  tamanho,
  onAlternar,
}: Readonly<{
  aVista: boolean
  /** Os minutos de agora; null antes de começar. */
  minutos: number | null
  /** Os minutos da prova. No Realizador não aparecem: o tempo não entra no resultado. */
  de?: number
  tamanho: TamanhoDaTela
  onAlternar: () => void
}>) {
  const texto = !aVista
    ? 'Mostrar o tempo'
    : minutos === null
      ? 'Tempo à vista'
      : de === undefined
        ? `${minutos} min`
        : `${minutos} min de ${de}`
  return (
    <BotaoComFigura
      icone={Clock}
      cor="cinza"
      aria-pressed={aVista}
      data-tempo-na-barra=""
      aria-label={texto}
      onClick={onAlternar}
    >
      {!aVista && tamanho === 'celular' ? 'Tempo' : texto}
    </BotaoComFigura>
  )
}
