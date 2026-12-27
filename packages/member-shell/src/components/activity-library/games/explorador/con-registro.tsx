'use client'

import { LACUNA_DO_CON, type LacunaDoCon, valorNaLacuna } from '@sistemazero/core/activity-games'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { semQuebra } from './con-etapa'
import { Fracao, Numero, Quadradinho } from './con-pecas'
import type { TemaAula } from './kit-aulas'
import { BALOO, COR } from './m1-pecas'

/**
 * O registro do Construtor (`aula_con_ano`): os números que a criança escreve dentro do texto do
 * painel, com o teclado de toque ao lado. A lacuna é um campo só, sem caixinhas, para não contar
 * quantos algarismos tem a resposta. Com `decimais`, o teclado ganha a vírgula, e o número anda
 * inteiro na jogada (6,45 vira 645).
 */

/** O número tocado, já inteiro: “6,4” com duas casas vira 640. */
export function inteiroDoTexto(texto: string, decimais: number): number {
  const [inteiro = '', resto = ''] = texto.split(',')
  return Number(`${inteiro || '0'}${resto.padEnd(decimais, '0')}`)
}
/** Os pontos do milhar entram sozinhos enquanto a criança toca. */
const comPontos = (texto: string) => {
  const [inteiro = '', ...resto] = texto.split(',')
  return [inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.'), ...resto].join(',')
}

export type RegistroTela = Readonly<{
  /** A lacuna aberta (`null` = nenhuma). */
  aberta: number | null
  texto: string
  abre: (i: number) => void
  tecla: (t: string) => void
  apaga: () => void
  pronto: () => void
}>

export function useRegistro({
  lacunas,
  aberta,
  onAbrir,
  onPronto,
  dizer,
}: Readonly<{
  lacunas: readonly LacunaDoCon[]
  aberta: number | null
  onAbrir: (i: number) => void
  onPronto: (i: number, valor: number) => void
  dizer: (texto: string) => void
}>): RegistroTela {
  const [estado, setEstado] = useState<{ i: number | null; texto: string }>({ i: null, texto: '' })
  const texto = estado.i === aberta ? estado.texto : ''
  const guarda = (novo: string) => setEstado({ i: aberta, texto: novo })
  const lacuna = aberta === null ? undefined : lacunas[aberta]
  return {
    aberta,
    texto,
    abre: onAbrir,
    tecla(t) {
      if (!lacuna) return
      const decimais = lacuna.decimais ?? 0
      const [inteiro = '', resto] = texto.split(',')
      if (t === ',') {
        if (resto === undefined) guarda(`${inteiro || '0'},`)
        return
      }
      if (resto !== undefined) {
        if (resto.length < decimais) guarda(texto + t)
        else
          dizer(
            decimais === 1
              ? 'Depois da vírgula cabe só 1 algarismo.'
              : `Depois da vírgula cabem só ${decimais} algarismos.`,
          )
        return
      }
      const cabem = Math.max(1, lacuna.max - decimais)
      if (inteiro.length >= cabem)
        dizer(cabem === 1 ? 'Cabe só 1 algarismo aqui.' : `Cabem só ${cabem} algarismos aqui.`)
      else guarda(inteiro === '0' ? t : inteiro + t)
    },
    apaga: () => guarda(texto.slice(0, -1)),
    pronto() {
      if (aberta === null || !lacuna) return
      if (!texto) {
        dizer('Toque nos números primeiro.')
        return
      }
      setEstado({ i: null, texto: '' })
      onPronto(aberta, inteiroDoTexto(texto, lacuna.decimais ?? 0))
    },
  }
}

function Lacuna({
  i,
  lacuna,
  valor,
  errada,
  registro,
  ativa,
  tema,
  tamanho,
}: Readonly<{
  i: number
  lacuna: LacunaDoCon
  valor: number | null
  errada: boolean
  registro: RegistroTela
  /** O registro está aberto: antes disso, a lacuna só espera. */
  ativa: boolean
  tema: TemaAula
  tamanho: number
}>) {
  const agora = ativa && registro.aberta === i
  const tocando = agora && (registro.texto !== '' || valor === null)
  const texto = tocando
    ? comPontos(registro.texto)
    : valor === null
      ? ''
      : valorNaLacuna(lacuna, valor)
  const ruim = errada && !tocando
  const certa = valor !== null && !errada && !tocando
  return (
    <button
      type="button"
      aria-label={`Lacuna ${i + 1}: ${texto || 'vazia'}`}
      aria-current={agora || undefined}
      disabled={!ativa || certa}
      onClick={() => registro.abre(i)}
      className={cn('inline-grid place-items-center border-0', ruim && 'fg-wrong')}
      style={{
        ...BALOO,
        verticalAlign: 'middle',
        minWidth: tamanho * 2.5,
        height: tamanho * 1.75,
        margin: '2px 3px',
        padding: '0 10px',
        borderRadius: 12,
        fontSize: tamanho * 1.15,
        color: tema.deep,
        cursor: ativa && !certa ? 'pointer' : 'default',
        background: ruim
          ? COR.vermelhoClaro
          : certa
            ? COR.verdeClaro
            : agora
              ? '#fffbe9'
              : '#ffffff',
        boxShadow: ruim
          ? `0 0 0 3px ${COR.vermelho}`
          : certa
            ? `0 0 0 3px ${COR.verde}`
            : agora
              ? `0 0 0 4px ${COR.amarelo}`
              : `0 0 0 3px ${tema.edge}`,
      }}
    >
      {texto || (agora ? '' : ativa ? '' : ' ')}
    </button>
  )
}

const PEDACOS = /(\[\]\/\d+|\[\]|\d+\/\d+|□)/
/** Os textos do painel, com as lacunas e as frações no lugar delas. */
export function LinhasDoPainel({
  linhas,
  lacunas,
  valores,
  marks,
  registro,
  ativo,
  tema,
  tamanho = 25,
}: Readonly<{
  linhas: readonly string[]
  lacunas: readonly LacunaDoCon[]
  valores: readonly (number | null)[]
  marks: ReadonlySet<string>
  registro: RegistroTela
  ativo: boolean
  tema: TemaAula
  tamanho?: number
}>) {
  let n = -1
  return (
    <div className="flex flex-col gap-1.5" data-painel>
      {linhas.map((linha, l) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: as linhas do painel são fixas
          key={l}
          style={{
            ...BALOO,
            fontWeight: 700,
            fontSize: tamanho,
            lineHeight: 1.25,
            color: COR.tinta,
          }}
        >
          {linha.split(PEDACOS).map((pedaco, p) => {
            const chave = `${l}-${p}`
            if (!pedaco) return null
            if (pedaco === '□') return <Quadradinho key={chave} tamanho={tamanho} />
            if (!pedaco.startsWith(LACUNA_DO_CON)) {
              return /^\d+\/\d+$/.test(pedaco) ? (
                <span key={chave} className="mx-0.5 inline-block align-middle">
                  <Fracao texto={pedaco} tamanho={tamanho} />
                </span>
              ) : (
                semQuebra(pedaco)
              )
            }
            n++
            const i = n
            const campo = (
              <Lacuna
                key={chave}
                i={i}
                lacuna={lacunas[i] ?? { max: 2 }}
                valor={valores[i] ?? null}
                errada={marks.has(`lacuna-${i}`)}
                registro={registro}
                ativa={ativo}
                tema={tema}
                tamanho={tamanho}
              />
            )
            const embaixo = pedaco.split('/')[1]
            return embaixo ? (
              <span key={chave} className="mx-1 inline-flex flex-col items-center align-middle">
                {campo}
                <span
                  aria-hidden="true"
                  style={{ width: tamanho * 2, height: 3, margin: '3px 0', background: COR.tinta }}
                />
                <Numero tamanho={tamanho}>{embaixo}</Numero>
              </span>
            ) : (
              campo
            )
          })}
        </div>
      ))}
    </div>
  )
}

/** O teclado de toque ao lado do quadro; a vírgula só aparece quando a resposta tem casas decimais. */
export function TecladoCon({
  registro,
  comVirgula,
  tema,
}: Readonly<{ registro: RegistroTela; comVirgula: boolean; tema: TemaAula }>) {
  const tecla = (
    conteudo: ReactNode,
    rotulo: string,
    acao: () => void,
    lugar: string,
    tipo?: 'ok' | 'apaga',
  ) => (
    <button
      key={rotulo}
      type="button"
      aria-label={rotulo}
      onClick={acao}
      className="grid cursor-pointer place-items-center border-0 p-0 active:translate-y-1"
      style={{
        ...BALOO,
        gridArea: lugar,
        minHeight: 54,
        borderRadius: 16,
        fontSize: 32,
        background: tipo === 'ok' ? COR.verde : tipo === 'apaga' ? '#eef2f7' : '#ffffff',
        color: tipo === 'ok' ? '#ffffff' : tema.deep,
        boxShadow:
          tipo === 'ok'
            ? `0 5px 0 ${COR.verdeEscuro}`
            : `inset 0 0 0 3px ${tema.edge}, 0 5px 0 ${tema.edge}`,
      }}
    >
      {conteudo}
    </button>
  )
  return (
    <div
      role="group"
      aria-label="Teclado de números"
      className="grid w-full"
      style={{ gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px 8px', paddingBottom: 5 }}
    >
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) =>
        tecla(
          d,
          String(d),
          () => registro.tecla(String(d)),
          `${Math.ceil(d / 3)} / ${((d - 1) % 3) + 1}`,
        ),
      )}
      {tecla(
        <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5"
            fill="none"
            stroke={tema.deep}
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>,
        'Apagar',
        registro.apaga,
        '1 / 4',
        'apaga',
      )}
      {tecla(0, '0', () => registro.tecla('0'), comVirgula ? '2 / 4' : '2 / 4 / span 2')}
      {comVirgula ? tecla(',', 'Vírgula', () => registro.tecla(','), '3 / 4') : null}
      {tecla(
        <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke="#ffffff"
            strokeWidth="3.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>,
        'Pronto',
        registro.pronto,
        '1 / 5 / span 3',
        'ok',
      )}
    </div>
  )
}
