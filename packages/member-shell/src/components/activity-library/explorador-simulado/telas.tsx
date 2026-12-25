'use client'

import type { CSSProperties, ReactNode } from 'react'
import { BALOO, FONTE_BALOO } from '../games/explorador/m1-pecas'
import { FiguraDaProva } from './figuras/ilustracao'
import {
  type Correcao,
  chaveDoTreino,
  type Questao,
  rotuloDaMissao,
  type Simulado,
  textoDosPontos,
} from './modelo'
import type { AcaoDaProva } from './outra-prova'
import {
  alternativasEmFrase,
  Botao3,
  CartaoDaAlternativa,
  ConteudoDaAlternativa,
  DedeEDebinha,
  FraseDaAlternativa,
  Rotulo,
  T,
} from './pecas'
import { rotuloDoJogo } from './treino-computacao'

/** As seis telas do simulado (abertura, questão, pausa, as questões, resultado e correção). */

/** Os quatro cartões da abertura e a linha do relógio, com os números da prova. */
export function textosDaAbertura(simulado: Simulado, retrato: boolean) {
  const total = simulado.questoes.length
  const trechos = simulado.trechos.length
  const tamanho = simulado.trechos[0] ? simulado.trechos[0].fim + 1 : total
  const iguais = simulado.trechos.every((t) => t.fim - t.inicio + 1 === tamanho)
  const computacao = simulado.materia === 'computacao'
  const cartoes: [string, string][] = [
    [
      trechos > 1
        ? `${total} questões, em ${trechos} trechos${iguais ? ` de ${tamanho}` : ''}`
        : `${total} questões`,
      trechos > 1
        ? 'Entre um trecho e outro, uma pausa.'
        : computacao
          ? 'Você vai no seu tempo.'
          : 'Uma de cada vez, no seu tempo.',
    ],
    ['Eu leio para você', 'Toque em Ouvir quando quiser.'],
    ['Pode pular e voltar', 'Antes de entregar, você vê todas.'],
    ['Ninguém diz se acertou', 'A correção vem depois de entregar.'],
  ]
  const relogio = `Não tem relógio na tela. Leva uns ${simulado.minutos} minutos${retrato || computacao ? '.' : ', com as pausas.'}`
  const convite = computacao
    ? 'Você mostra o que já sabe de Computação. Escolha uma resposta ou deixe em branco.'
    : 'É como a prova da olimpíada, com as questões no mesmo jeito do cartão de desafio dos jogos.'
  const ouvir = [
    'Hoje é dia de simulado!',
    ...(computacao ? [convite] : []),
    ...cartoes.map(([a, b]) => `${a}. ${b}`),
    relogio,
  ]
  return { cartoes, relogio, ouvir, convite }
}

/** "A, a certa!" / "B. Trocou dezenas e unidades…" / "ficou em branco. Tudo bem!" */
export function textoDaSuaResposta(questao: Questao, corr: Correcao) {
  if (!corr.escolha) return 'ficou em branco. Tudo bem!'
  const letra = questao.alternativas.find((a) => a.id === corr.escolha)?.letra ?? corr.escolha
  if (corr.acertou) return `${letra}, a certa!`
  return `${letra}. ${corr.porque || 'Essa não é a certa.'}`
}

export function Palco({
  retrato,
  folha,
  children,
}: Readonly<{ retrato: boolean; folha: boolean; children: ReactNode }>) {
  return (
    <section
      className="relative flex min-h-0 flex-1 flex-col"
      style={{
        background: folha ? T.folha : T.papel,
        borderRadius: retrato ? 22 : 32,
        boxShadow: `0 0 0 3px ${T.linha}, 0 ${retrato ? 6 : 8}px 0 3px ${T.linha}`,
        padding: retrato ? 14 : '24px 32px',
        minHeight: retrato ? 0 : 552,
      }}
    >
      {children}
    </section>
  )
}

const titulo = (retrato: boolean, grande: number, pequeno: number): CSSProperties => ({
  ...BALOO,
  fontSize: retrato ? pequeno : grande,
  lineHeight: 1.05,
  margin: 0,
})
const textoCinza = (retrato: boolean, grande: number, pequeno: number): CSSProperties => ({
  fontSize: retrato ? pequeno : grande,
  fontWeight: 700,
  color: T.cinza,
})
const caixaDeAviso: CSSProperties = {
  background: T.avisoFundo,
  borderRadius: 18,
  padding: '12px 14px',
  boxShadow: `0 0 0 2px ${T.avisoLinha}`,
}

// ── 1 · Abertura ──────────────────────────────────────────────────────────────────────────

export function TelaAbertura({
  retrato,
  cartoes,
  relogio,
  convite,
  acao,
  outraProva,
  mensagem,
}: Readonly<{
  retrato: boolean
  cartoes: readonly (readonly [string, string])[]
  relogio: string
  /** A frase embaixo do título (no computador). */
  convite: string
  acao: AcaoDaProva | null
  /** A prova já entregue: refazer, ou a outra forma, ao lado de "Ver o resultado". */
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
}>) {
  const lista = (
    <div
      className="grid"
      style={{
        gridTemplateColumns: retrato ? '1fr' : 'repeat(2, minmax(0, 1fr))',
        gap: retrato ? 10 : 14,
      }}
    >
      {cartoes.map(([a, b]) => (
        <div
          key={a}
          className="flex flex-col"
          style={{
            gap: retrato ? 2 : 4,
            background: '#fff',
            borderRadius: retrato ? 16 : 22,
            padding: retrato ? '10px 12px' : '16px 20px',
            boxShadow: retrato
              ? `0 0 0 2px ${T.claro}`
              : `0 0 0 2px ${T.claro}, 0 4px 0 2px ${T.linha}`,
          }}
        >
          <b style={{ ...BALOO, fontSize: retrato ? 18 : 24, lineHeight: 1.1, color: T.noite }}>
            {a}
          </b>
          <span style={textoCinza(retrato, 17, 14)}>{b}</span>
        </div>
      ))}
    </div>
  )
  const aviso = mensagem ? (
    <p role="alert" style={{ ...textoCinza(retrato, 17, 14), color: T.vermelhoEscuro, margin: 0 }}>
      {mensagem}
    </p>
  ) : null
  const botao = acao ? (
    <Botao3
      primario
      onClick={acao.onClick}
      disabled={acao.disabled}
      altura={retrato ? 72 : 96}
      fonte={retrato ? 28 : 36}
      largura={retrato ? '100%' : 300}
    >
      {acao.rotulo}
    </Botao3>
  ) : null
  const segundo =
    acao && outraProva ? (
      <Botao3
        onClick={outraProva.onClick}
        disabled={outraProva.disabled}
        altura={retrato ? 64 : 72}
        fonte={retrato ? 22 : 26}
        largura={retrato ? '100%' : 300}
      >
        {outraProva.rotulo}
      </Botao3>
    ) : null
  if (retrato)
    return (
      <div className="flex flex-1 flex-col gap-[10px]">
        <h1 style={titulo(true, 44, 28)}>Hoje é dia de simulado!</h1>
        {lista}
        <span style={textoCinza(true, 17, 14)}>{relogio}</span>
        <div className="flex-1" />
        {aviso}
        {botao}
        {segundo}
      </div>
    )
  return (
    <div className="flex flex-1 gap-7">
      <div className="flex min-w-0 flex-1 flex-col gap-[14px]">
        <h1 style={titulo(false, 44, 28)}>Hoje é dia de simulado!</h1>
        <span style={textoCinza(false, 19, 15)}>{convite}</span>
        {lista}
        <span style={textoCinza(false, 17, 14)}>{relogio}</span>
        {aviso}
      </div>
      <div className="flex w-[300px] shrink-0 flex-col items-center justify-end gap-5">
        <DedeEDebinha altura={250} />
        {botao}
        {segundo}
      </div>
    </div>
  )
}

// ── 2 · A questão ─────────────────────────────────────────────────────────────────────────

function tamanhoDoEnunciado(texto: string, retrato: boolean) {
  const n = texto.length
  if (retrato) return n > 130 ? 16 : n > 90 ? 18 : 20
  return n > 130 ? 24 : n > 90 ? 27 : 30
}

function Figura({ questao, largura }: Readonly<{ questao: Questao; largura: number }>) {
  if (!questao.figura) return null
  return (
    <div className="mx-auto w-full" style={{ maxWidth: largura, aspectRatio: '520 / 300' }}>
      <FiguraDaProva figure={questao.figura} />
    </div>
  )
}

function Enunciado({ texto, tamanho }: Readonly<{ texto: string; tamanho: number }>) {
  return (
    <p
      style={{
        margin: 0,
        fontFamily: FONTE_BALOO,
        fontWeight: 700,
        fontSize: tamanho,
        lineHeight: tamanho <= 20 ? 1.18 : 1.15,
      }}
    >
      {texto}
    </p>
  )
}

/** As duas colunas do computador, na proporção do canvas (568 : 504): a questão e as alternativas. */
function DuasColunas({ esquerda, direita }: Readonly<{ esquerda: ReactNode; direita: ReactNode }>) {
  return (
    <div
      className="grid flex-1 items-start"
      style={{ gridTemplateColumns: 'minmax(0, 568fr) minmax(0, 504fr)', gap: 24 }}
    >
      <div className="flex min-w-0 flex-col gap-4">{esquerda}</div>
      <div className="flex min-w-0 flex-col gap-4">{direita}</div>
    </div>
  )
}

export function TelaQuestao({
  retrato,
  questao,
  rotulo,
  escolha,
  disabled,
  onEscolher,
}: Readonly<{
  retrato: boolean
  questao: Questao
  rotulo: string
  escolha: string | null
  disabled: boolean
  onEscolher: (id: string) => void
}>) {
  const topo = (
    <div className="flex flex-col" style={{ gap: retrato ? 4 : 8 }}>
      <Rotulo retrato={retrato}>{rotulo}</Rotulo>
      <Enunciado
        texto={questao.enunciado}
        tamanho={tamanhoDoEnunciado(questao.enunciado, retrato)}
      />
    </div>
  )
  const emFrase = alternativasEmFrase(questao.alternativas)
  const alternativas = (
    <div
      role="group"
      aria-label="Alternativas"
      className={
        !retrato
          ? 'flex flex-col'
          : emFrase
            ? 'grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))]'
            : 'flex flex-wrap justify-center'
      }
      style={{ gap: retrato ? '10px 9px' : 12 }}
    >
      {questao.alternativas.map((alternativa) => (
        <CartaoDaAlternativa
          key={alternativa.id}
          alternativa={alternativa}
          marcada={escolha === alternativa.id}
          retrato={retrato}
          emFrases={questao.emFrases}
          emFrase={emFrase}
          disabled={disabled}
          onEscolher={() => onEscolher(alternativa.id)}
        />
      ))}
    </div>
  )
  if (retrato)
    return (
      <div className="flex flex-col gap-3">
        {topo}
        <Figura questao={questao} largura={342} />
        {alternativas}
      </div>
    )
  return (
    <DuasColunas
      esquerda={
        <>
          {topo}
          <Figura questao={questao} largura={552} />
        </>
      }
      direita={alternativas}
    />
  )
}

// ── 3 · A pausa ───────────────────────────────────────────────────────────────────────────

export function TelaPausa({
  retrato,
  titulo: texto,
  feitas,
  respire,
  trechos,
  feitosAte,
  onContinuar,
  onRevisar,
}: Readonly<{
  retrato: boolean
  titulo: string
  feitas: string
  respire: string
  trechos: number
  feitosAte: number
  onContinuar: () => void
  onRevisar: () => void
}>) {
  const conteudo = (
    <>
      <h1 style={titulo(retrato, 46, 30)}>{texto}</h1>
      <span style={{ ...BALOO, fontSize: retrato ? 20 : 26, color: T.noite }}>{feitas}</span>
      <ul
        className="m-0 flex max-w-full list-none flex-wrap justify-center p-0"
        style={{ gap: retrato ? 8 : 12 }}
      >
        {Array.from({ length: trechos }, (_, t) => {
          const feito = t <= feitosAte
          return (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: os trechos são fixos
              key={t}
              className="grid place-items-center"
              style={{
                ...BALOO,
                height: retrato ? 40 : 48,
                padding: retrato ? '0 12px' : '0 18px',
                borderRadius: 999,
                background: feito ? T.verde : '#fff',
                color: feito ? '#fff' : T.cinza,
                boxShadow: feito ? `0 4px 0 ${T.verdeEscuro}` : `0 0 0 2px ${T.borda}`,
                fontSize: retrato ? 16 : 20,
                whiteSpace: 'nowrap',
              }}
            >
              {`Trecho ${t + 1}${feito ? ' ✓' : ''}`}
            </li>
          )
        })}
      </ul>
      <span style={textoCinza(retrato, 19, 15)}>{respire}</span>
    </>
  )
  const botoes = (
    <div
      className="flex w-full justify-center"
      style={{ flexDirection: retrato ? 'column' : 'row', gap: 14 }}
    >
      <Botao3 primario onClick={onContinuar} altura={retrato ? 64 : 88} fonte={26}>
        Continuar
      </Botao3>
      <Botao3 onClick={onRevisar} altura={retrato ? 64 : 88} fonte={24}>
        Ver as questões
      </Botao3>
    </div>
  )
  if (retrato)
    return (
      <div className="flex flex-1 flex-col items-center gap-3 text-center">
        <DedeEDebinha altura={100} />
        {conteudo}
        <div className="flex-1" />
        {botoes}
      </div>
    )
  return (
    <div className="flex flex-1 items-center justify-center gap-14">
      <DedeEDebinha altura={270} />
      <div className="flex w-[600px] max-w-full flex-col items-center gap-[18px] text-center">
        {conteudo}
        {botoes}
      </div>
    </div>
  )
}

// ── 4 · As questões ───────────────────────────────────────────────────────────────────────

export type EstadoNoMapa = 'respondida' | 'pulada' | 'sem resposta'
const CURTO: Record<EstadoNoMapa, string> = {
  respondida: 'ok',
  pulada: 'pulou',
  'sem resposta': 'falta',
}

export function TelaRevisar({
  retrato,
  total,
  estados,
  confirmar,
  faltam,
  entrega,
  onAbrir,
  onEntregar,
  onEntregarAssim,
  onVoltar,
}: Readonly<{
  retrato: boolean
  total: number
  estados: readonly EstadoNoMapa[]
  confirmar: boolean
  /** "Faltam 3 questões." (em Computação, quais: "Faltam as questões 2 e 7.") */
  faltam: string
  entrega: Readonly<{ enviando: boolean; erro: string | null }>
  onAbrir: (i: number) => void
  onEntregar: () => void
  onEntregarAssim: () => void
  onVoltar: () => void
}>) {
  return (
    <div className="flex flex-1 flex-col" style={{ gap: retrato ? 12 : 18 }}>
      <h1 style={titulo(retrato, 38, 26)}>{`As ${total} questões`}</h1>
      <span style={textoCinza(retrato, 18, 15)}>
        Toque numa questão para ver ou mudar. Quando quiser, entregue.
      </span>
      <div
        className="grid"
        style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: retrato ? 8 : 14 }}
      >
        {estados.map((estado, i) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: a questão é a posição
            key={i}
            type="button"
            aria-label={`Questão ${i + 1}, ${estado}`}
            onClick={() => onAbrir(i)}
            disabled={entrega.enviando}
            className="flex cursor-pointer flex-col items-center justify-center active:translate-y-1"
            style={{
              height: retrato ? 62 : 80,
              border: 0,
              borderRadius: retrato ? 16 : 22,
              padding: 0,
              background: estado === 'respondida' ? T.marcado : '#fff',
              boxShadow:
                estado === 'pulada'
                  ? `0 0 0 3px ${T.laranjaLinha}, 0 5px 0 3px ${T.laranjaLinha}`
                  : `0 0 0 3px ${T.borda}, 0 5px 0 3px ${T.bordaFundo}`,
            }}
          >
            <span style={{ ...BALOO, fontSize: retrato ? 22 : 34, color: T.tinta }}>{i + 1}</span>
            <span
              aria-hidden="true"
              style={{
                fontSize: retrato ? 11 : 15,
                fontWeight: 900,
                color:
                  estado === 'respondida' ? T.degrau : estado === 'pulada' ? T.laranja : T.cinza,
              }}
            >
              {retrato ? CURTO[estado] : estado}
            </span>
          </button>
        ))}
      </div>
      <div className="flex-1" />
      {entrega.erro ? (
        <div role="alert" className="flex flex-col gap-[10px]" style={caixaDeAviso}>
          <b style={{ fontSize: retrato ? 16 : 19 }}>{entrega.erro}</b>
          <Botao3 primario onClick={onEntregarAssim} altura={60} fonte={18}>
            Tentar de novo
          </Botao3>
        </div>
      ) : confirmar ? (
        <div className="flex flex-col gap-[10px]" style={caixaDeAviso}>
          <b role="status" style={{ fontSize: retrato ? 16 : 19 }}>
            {`${faltam} Quer entregar mesmo assim?`}
          </b>
          <div className="flex flex-wrap gap-[10px]">
            <Botao3 onClick={onVoltar} altura={60} fonte={18}>
              Voltar às questões
            </Botao3>
            <Botao3 primario onClick={onEntregarAssim} altura={60} fonte={18}>
              Entregar assim
            </Botao3>
          </div>
        </div>
      ) : (
        <Botao3
          primario
          onClick={onEntregar}
          disabled={entrega.enviando}
          altura={retrato ? 72 : 84}
          fonte={retrato ? 24 : 28}
        >
          {entrega.enviando ? 'Entregando…' : 'Entregar o simulado'}
        </Botao3>
      )}
    </div>
  )
}

// ── 5 · O resultado ───────────────────────────────────────────────────────────────────────

export function TelaResultado({
  retrato,
  total,
  acertos,
  correcao,
  treinar,
  onVer,
  outraProva,
}: Readonly<{
  retrato: boolean
  total: number
  acertos: number
  correcao: readonly Correcao[]
  treinar: string
  onVer: (i?: number) => void
  outraProva?: AcaoDaProva | null
}>) {
  const lado = retrato ? 56 : 64
  const pontosDaProva = textoDosPontos(correcao)
  return (
    <div className="flex flex-1 flex-col" style={{ gap: retrato ? 10 : 16 }}>
      <h1 style={titulo(retrato, 40, 26)}>Você entregou o simulado!</h1>
      <span style={{ ...BALOO, fontSize: retrato ? 24 : 32, color: T.noite }}>
        {`Acertou ${acertos} de ${total}`}
        {pontosDaProva && <span> · {pontosDaProva}</span>}
      </span>
      <span style={textoCinza(retrato, 17, 14)}>
        Verde é a que você acertou. Toque numa questão para ver a correção.
      </span>
      <div
        role="group"
        aria-label={`As ${total} questões`}
        // Em tela deitada e baixa, dez por linha: com cinco, os botões do fim saíam da tela.
        className={
          retrato
            ? 'grid grid-cols-[repeat(5,minmax(0,56px))] justify-center min-[700px]:grid-cols-[repeat(10,minmax(0,56px))]'
            : 'flex flex-wrap'
        }
        style={{ gap: retrato ? 10 : 8 }}
      >
        {correcao.map((c, i) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: a questão é a posição
            key={i}
            type="button"
            aria-label={`Questão ${i + 1}, ${c.acertou ? 'acertou' : 'vale treinar'}`}
            onClick={() => onVer(i)}
            className="cursor-pointer active:translate-y-1"
            style={{
              ...BALOO,
              width: retrato ? '100%' : lado,
              height: retrato ? 'auto' : lado,
              aspectRatio: 1,
              border: 0,
              borderRadius: retrato ? 16 : 18,
              padding: 0,
              fontSize: retrato ? 22 : 26,
              background: c.acertou ? T.verde : '#fff',
              color: c.acertou ? '#fff' : T.tinta,
              boxShadow: c.acertou
                ? `0 5px 0 ${T.verdeEscuro}`
                : `0 0 0 3px ${T.borda}, 0 5px 0 3px ${T.bordaFundo}`,
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div
        className="flex flex-col gap-[6px]"
        style={{
          background: '#fff',
          borderRadius: 18,
          padding: retrato ? '10px 12px' : '14px 18px',
          boxShadow: `0 0 0 2px ${T.avisoLinha}`,
        }}
      >
        <b style={{ ...BALOO, fontSize: retrato ? 19 : 24, color: T.laranja }}>Vale treinar</b>
        <span
          style={{
            fontSize: retrato ? 14 : 17,
            fontWeight: 800,
            lineHeight: 1.35,
            whiteSpace: 'pre-line',
          }}
        >
          {treinar}
        </span>
      </div>
      <div className="flex-1" />
      <Botao3 primario onClick={() => onVer()} altura={retrato ? 64 : 80} fonte={retrato ? 22 : 28}>
        Ver a correção
      </Botao3>
      {outraProva ? (
        <Botao3
          onClick={outraProva.onClick}
          disabled={outraProva.disabled}
          altura={retrato ? 64 : 72}
          fonte={retrato ? 22 : 26}
        >
          {outraProva.rotulo}
        </Botao3>
      ) : null}
    </div>
  )
}

// ── 6 · A correção ────────────────────────────────────────────────────────────────────────

function AlternativaCorrigida({
  alternativa,
  correcao,
  retrato,
  emFrases,
  emFrase,
}: Readonly<{
  alternativa: Questao['alternativas'][number]
  correcao: Correcao
  retrato: boolean
  emFrases?: boolean
  emFrase: boolean
}>) {
  const certa = alternativa.id === correcao.certa
  const sua = alternativa.id === correcao.escolha
  const tag = certa ? (sua ? 'sua · certa' : 'certa') : sua ? 'sua' : ''
  const linha = retrato && emFrase && !emFrases
  const corDaTag = certa ? T.verdeEscuro : T.vermelhoEscuro
  const caixa: CSSProperties = {
    background: certa ? T.verdeClaro : sua ? T.vermelhoClaro : '#fff',
    boxShadow: certa
      ? `0 0 0 4px ${T.verde}`
      : sua
        ? `0 0 0 4px ${T.vermelho}`
        : `0 0 0 2px ${T.borda}`,
  }
  const letra = (
    <span
      aria-hidden="true"
      className="absolute grid place-items-center"
      style={{
        ...BALOO,
        left: linha ? 8 : retrato ? 3 : 12,
        top: linha ? 10 : retrato ? 3 : 8,
        width: linha ? 24 : retrato ? 18 : 36,
        height: linha ? 24 : retrato ? 18 : 36,
        borderRadius: '50%',
        background: T.tinta,
        color: '#fff',
        fontSize: retrato ? 12 : 20,
      }}
    >
      {alternativa.letra}
    </span>
  )
  const nome = `${alternativa.letra}: ${alternativa.label}${tag ? ` (${tag})` : ''}`
  if (emFrases)
    return (
      <li
        aria-label={nome}
        className="relative flex items-center gap-3"
        style={{
          minHeight: 52,
          borderRadius: 16,
          padding: retrato ? '8px 12px 8px 30px' : '8px 16px 8px 66px',
          ...caixa,
        }}
      >
        {letra}
        <span className="min-w-0 flex-1">
          <FraseDaAlternativa texto={alternativa.label} tamanho={retrato ? 16 : 20} />
        </span>
        {tag ? (
          <span
            aria-hidden="true"
            className="shrink-0"
            style={{ fontSize: retrato ? 13 : 16, fontWeight: 900, color: corDaTag }}
          >
            {tag}
          </span>
        ) : null}
      </li>
    )
  if (retrato && !emFrase)
    return (
      <li aria-label={nome} className="flex flex-col items-center gap-[3px]" style={{ width: 62 }}>
        <div
          className="relative grid place-items-center"
          // O valor desce um pouco: "R$ 12" ocupa a largura toda e ficaria embaixo da letra.
          style={{
            width: 62,
            height: 52,
            borderRadius: 14,
            paddingTop: alternativa.visual ? 6 : 16,
            ...caixa,
          }}
        >
          {letra}
          <ConteudoDaAlternativa alternativa={alternativa} tamanho={30} fonte={22} largura={58} />
        </div>
        <span
          aria-hidden="true"
          style={{
            height: 14,
            fontSize: 11,
            fontWeight: 900,
            lineHeight: '14px',
            whiteSpace: 'nowrap',
            color: corDaTag,
          }}
        >
          {certa ? (sua ? 'sua ✓' : 'certa') : sua ? 'sua' : ''}
        </span>
      </li>
    )
  return (
    <li
      aria-label={nome}
      className="relative flex items-center"
      style={{
        height: linha ? 44 : 52,
        borderRadius: 16,
        paddingLeft: linha ? 40 : 66,
        paddingRight: linha ? 92 : 110,
        ...caixa,
      }}
    >
      {letra}
      <ConteudoDaAlternativa alternativa={alternativa} tamanho={40} fonte={linha ? 24 : 28} />
      {tag ? (
        <span
          aria-hidden="true"
          className="absolute"
          style={{ right: 16, fontSize: 16, fontWeight: 900, color: corDaTag }}
        >
          {tag}
        </span>
      ) : null}
    </li>
  )
}

export function TelaCorrecao({
  retrato,
  questao,
  total,
  correcao,
  suaResposta,
  treino,
  onTreinar,
}: Readonly<{
  retrato: boolean
  questao: Questao
  total: number
  correcao: Correcao
  suaResposta: string
  treino: string | null
  onTreinar: (href: string) => void
}>) {
  // "R$ 120,00" não cabe na ficha estreita: vai em linha, com a letra ao lado do valor.
  const emFrase =
    alternativasEmFrase(questao.alternativas) ||
    questao.alternativas.some(({ label }) => label.startsWith('R$'))
  const corDaSua = !correcao.escolha ? T.cinza : correcao.acertou ? T.verdeEscuro : T.vermelhoEscuro
  const alternativas = (
    <ul
      aria-label="Alternativas"
      className={
        !retrato || questao.emFrases
          ? 'm-0 flex list-none flex-col p-0'
          : emFrase
            ? 'm-0 grid list-none grid-cols-[repeat(auto-fit,minmax(230px,1fr))] p-0'
            : 'm-0 flex list-none justify-between p-0'
      }
      style={{ gap: retrato && !questao.emFrases ? (emFrase ? 10 : 4) : 6 }}
    >
      {questao.alternativas.map((alternativa) => (
        <AlternativaCorrigida
          key={alternativa.id}
          alternativa={alternativa}
          correcao={correcao}
          retrato={retrato}
          emFrases={questao.emFrases}
          emFrase={emFrase}
        />
      ))}
    </ul>
  )
  const fonte = retrato ? 13 : 17
  const caixa = (
    <div
      className="flex flex-col"
      style={{
        gap: retrato ? 5 : 8,
        background: '#fff',
        borderRadius: retrato ? 16 : 20,
        padding: retrato ? '8px 10px' : '12px 16px',
        boxShadow: `0 0 0 2px ${T.claro}`,
      }}
    >
      <span style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3 }}>
        <b style={{ color: corDaSua, marginRight: 5 }}>Sua resposta:</b>
        {suaResposta}
      </span>
      {correcao.comoPensar ? (
        <span style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3 }}>
          <b style={{ color: T.degrau, marginRight: 5 }}>Como pensar:</b>
          {correcao.comoPensar}
        </span>
      ) : null}
      {treino && chaveDoTreino(correcao) ? (
        <button
          type="button"
          onClick={() => onTreinar(treino)}
          className="cursor-pointer active:translate-y-1"
          style={{
            ...BALOO,
            alignSelf: retrato ? 'stretch' : 'flex-start',
            minHeight: 56,
            marginTop: 2,
            border: 0,
            borderRadius: retrato ? 14 : 16,
            padding: '0 18px',
            background: T.fundo,
            color: T.noite,
            fontSize: retrato ? 16 : 19,
          }}
        >
          {correcao.jogo
            ? rotuloDoJogo(correcao.jogo)
            : correcao.missao
              ? rotuloDaMissao(correcao.missao)
              : `Treinar: jogo ${String(correcao.aula).padStart(2, '0')} do Explorador`}
        </button>
      ) : null}
    </div>
  )
  const topo = (
    <div className="flex flex-col" style={{ gap: retrato ? 4 : 8 }}>
      <Rotulo retrato={retrato}>{`Correção · Questão ${questao.numero} de ${total}`}</Rotulo>
      <Enunciado texto={questao.enunciado} tamanho={retrato ? 15 : 24} />
    </div>
  )
  if (retrato)
    return (
      <div className="flex flex-col gap-2">
        {topo}
        <Figura questao={questao} largura={280} />
        {alternativas}
        {caixa}
      </div>
    )
  return (
    <DuasColunas
      esquerda={
        <>
          {topo}
          <Figura questao={questao} largura={520} />
        </>
      }
      direita={
        <>
          {alternativas}
          {caixa}
        </>
      }
    />
  )
}
