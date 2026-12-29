'use client'

import {
  type EtapaDoCon,
  etapaDoCon,
  etapasDoCon,
  type JogadaDoCon,
} from '@sistemazero/core/activity-games'
import { useContext, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import { type Formato, FormatoDoPalco } from '../formato-do-palco'
import { semQuebra } from './con-etapa'
import { CON_ALTURA, CON_LARGURA, Encaixa, Numero } from './con-pecas'
import { DesenhoDoCon } from './con-quadros'
import { LinhasDoPainel, TecladoCon, useRegistro } from './con-registro'
import { lacunaAberta } from './k1-comum'
import { AULA_ALTURA, AULA_LARGURA, PassosDoPlano, QuadroAula, temaAula } from './kit-aulas'
import { BALOO, COR, em, SOMBRA_BOTAO, SOMBRA_CERTO, SOMBRA_ERRADO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

type Caixa = readonly [left: number, top: number, largura: number, altura: number]
/**
 * Onde ficam o material e o painel em cada lugar. Na aula, no quadro comum. Na biblioteca, um ao lado
 * do outro num quadro mais baixo ou, com o aparelho em pé, um embaixo do outro (e, no painel, o
 * teclado e as cartas ao lado do texto): assim a letra não encolhe junto com o palco.
 */
const ARRUMA: Readonly<
  Record<Formato, Readonly<{ largura: number; altura: number; material: Caixa; painel: Caixa }>>
> = {
  aula: {
    largura: AULA_LARGURA,
    altura: AULA_ALTURA,
    material: [22, 80, CON_LARGURA, CON_ALTURA],
    painel: [720, 76, 412, 462],
  },
  deitado: {
    largura: 1204,
    altura: 404,
    material: [18, 18, CON_LARGURA, 368],
    painel: [724, 16, 464, 372],
  },
  emPe: {
    largura: 730,
    altura: 684,
    material: [20, 16, CON_LARGURA, 344],
    painel: [16, 372, 698, 296],
  },
}
/** A folga entre a beirada do painel e o texto. */
const FOLGA = 14
/** A altura do título e das folgas do painel, e a de cada linha com espaço de escrever. */
const ALTO_DO_TEXTO = 80
const ALTO_DA_LINHA = 52
/** As perguntas que fecham a aula são deste painel, e não as do quadro comum. */
const SEM_FECHO = {}

/**
 * O conteúdo do ano do Construtor (`aula_con_ano`): à esquerda o material que a criança mexe
 * (`con-quadros.tsx`), à direita o painel, que muda com a etapa. Na estimativa e na pergunta, as
 * cartas; no registro, o teclado. O texto do painel fica sempre à vista, e o Conferir do palco só
 * aparece na etapa do quadro (`faisca-game-stage.tsx`).
 */
export function AulaConAno({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_ano'>) {
  const tema = temaAula(config.tema)
  const passou = marks.has('concluida')
  const decide = onDecide ?? onPlay
  const etapa = etapaDoCon(config, play, marks)
  const lacunas = config.lacunas ?? []
  const registrando = etapa === 'registro' && !passou
  const [pedida, pedir] = useState<number | null>(null)
  const daVez = lacunaAberta(play.registro, registrando ? lacunas.length : 0, marks, passou)
  // Só dá para voltar a uma lacuna que ainda não está certa.
  const aberta =
    pedida !== null &&
    registrando &&
    (play.registro[pedida] == null || marks.has(`lacuna-${pedida}`))
      ? pedida
      : daVez
  const registro = useRegistro({
    lacunas,
    aberta,
    onAbrir: pedir,
    onPronto(i, valor) {
      pedir(null)
      decide({
        ...play,
        registro: lacunas.map((_, k) => (k === i ? valor : (play.registro[k] ?? null))),
      })
    },
    dizer: onSay,
  })
  const parado = passou || etapa === 'registro' || etapa === 'cartas' || mode === 'still'
  const travado = disabled || etapa === 'antes' || mode === 'still'
  const pergunta =
    etapa === 'antes' ? config.antes : etapa === 'cartas' || passou ? config.depois : undefined
  const daEstimativa = etapa === 'antes'
  const formato = useContext(FormatoDoPalco)
  const { largura, altura, material, painel } = ARRUMA[formato]
  // De pé, enquanto a criança mexe no material, o painel só tem o texto: a altura que sobra é do material.
  const cede =
    formato === 'emPe' && etapa === 'quadro' && !passou
      ? Math.max(0, painel[3] - ALTO_DO_TEXTO - config.painel.linhas.length * ALTO_DA_LINHA)
      : 0
  const [, , materialLargura] = material
  const materialAltura = material[3] + cede
  const [, , painelLargura] = painel
  const painelAltura = painel[3] - cede
  const passo = etapasDoCon(config).indexOf(etapa)
  const lado = formato === 'emPe' && (registrando || Boolean(pergunta))
  return (
    <div data-con={config.quadro.tipo} data-etapa={passou ? 'fim' : etapa}>
      <QuadroAula
        config={config}
        play={SEM_FECHO}
        marks={marks}
        disabled={passou}
        passo={passo}
        onPlay={() => {}}
        medidas={formato === 'aula' ? undefined : { largura, altura }}
      >
        <div
          style={{
            ...em(material[0], material[1], materialLargura, materialAltura),
            opacity: daEstimativa ? 0.55 : 1,
          }}
        >
          <fieldset disabled={travado} className="m-0 min-w-0 border-0 p-0">
            <legend className="sr-only">O material</legend>
            <Encaixa largura={materialLargura} altura={materialAltura}>
              <DesenhoDoCon
                q={config.quadro}
                v={play.valores}
                travado={travado}
                parado={parado}
                marks={marks}
                mudar={(valores) => onPlay({ ...play, valores })}
                dizer={onSay}
              />
            </Encaixa>
          </fieldset>
        </div>
        <div
          style={{
            ...em(painel[0], painel[1] + cede, painelLargura, painelAltura),
            borderRadius: 26,
            background: '#ffffff',
            boxShadow: `0 0 0 3px ${tema.edge}`,
          }}
        >
          <Encaixa
            largura={painelLargura - 2 * FOLGA}
            altura={painelAltura - 2 * FOLGA}
            noAlto
            style={{ margin: `${FOLGA}px ${FOLGA}px 0` }}
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <span
                  style={{
                    ...BALOO,
                    fontSize: 21,
                    lineHeight: 1.1,
                    color: tema.step,
                  }}
                >
                  {config.painel.titulo}
                </span>
                {/* Na biblioteca a pergunta está no balão: aqui fica só o Ouvir das respostas. */}
                {pergunta && mode !== 'still' && formato !== 'aula' ? (
                  <OuvirRespostas de={pergunta} />
                ) : null}
                {formato === 'aula' || !config.plano ? null : (
                  <PassosDoPlano
                    passos={config.plano}
                    passo={passou ? config.plano.length : passo}
                    tema={tema}
                  />
                )}
              </div>
              <div className={lado ? 'grid grid-cols-2 gap-6' : 'flex flex-col gap-3'}>
                <div className="flex flex-col gap-3">
                  <LinhasDoPainel
                    linhas={config.painel.linhas}
                    lacunas={lacunas}
                    valores={play.registro}
                    marks={marks}
                    registro={registro}
                    ativo={registrando && !disabled}
                    tema={tema}
                    tamanho={pergunta && lacunas.length > 2 ? 21 : 25}
                  />
                  {pergunta && mode !== 'still' && formato === 'aula' ? (
                    <Pergunta de={pergunta} />
                  ) : null}
                </div>
                {registrando ? (
                  <fieldset disabled={disabled} className="m-0 min-w-0 border-0 p-0 pt-2">
                    <legend className="sr-only">Escreva o número</legend>
                    <TecladoCon
                      registro={registro}
                      comVirgula={Boolean(lacunas[aberta ?? 0]?.decimais)}
                      tema={tema}
                    />
                  </fieldset>
                ) : null}
                {pergunta && mode !== 'still' ? (
                  <Cartas
                    pergunta={pergunta}
                    escolha={daEstimativa ? play.antes : play.resposta}
                    marca={daEstimativa ? 'antes' : 'carta'}
                    marks={marks}
                    passou={passou}
                    disabled={disabled}
                    formato={formato}
                    onEscolher={(i) => decide(comCarta(play, etapa, i))}
                  />
                ) : null}
              </div>
            </div>
          </Encaixa>
        </div>
      </QuadroAula>
    </div>
  )
}

const comCarta = (play: JogadaDoCon, etapa: EtapaDoCon, i: number): JogadaDoCon =>
  etapa === 'antes' ? { ...play, antes: i } : { ...play, resposta: i }

type PerguntaDaEtapa = Readonly<{ pergunta: string; cartas: readonly string[] }>

const OuvirRespostas = ({ de }: Readonly<{ de: PerguntaDaEtapa }>) => (
  <ZappyOuvirButton
    textos={[de.pergunta, `${de.cartas.join('. ')}.`]}
    rotulo="Ouvir as respostas"
    className="min-h-14 min-w-14"
  />
)

/** A pergunta da etapa, com o Ouvir dela e das respostas. */
const Pergunta = ({ de }: Readonly<{ de: PerguntaDaEtapa }>) => (
  <div className="flex items-center gap-2 pt-1">
    <Numero tamanho={20} cor={COR.cinzaTexto} style={{ flex: 1 }}>
      {semQuebra(de.pergunta)}
    </Numero>
    <OuvirRespostas de={de} />
  </div>
)

/** Até quantas letras a carta cabe numa coluna estreita ("São iguais"). */
const CARTA_CURTA = 10

/**
 * Na aula, as cartas ficam uma embaixo da outra. Na biblioteca, as curtas ficam lado a lado, e quatro
 * no palco deitado, duas a duas: assim o painel cabe inteiro sem encolher a letra.
 */
function quantasColunas(formato: Formato, cartas: number, maior: number): number {
  if (formato === 'deitado')
    return maior <= (cartas > 3 ? 6 : CARTA_CURTA) ? cartas : cartas > 3 ? 2 : 1
  return formato === 'emPe' && cartas > 3 && maior <= CARTA_CURTA ? 2 : 1
}

/** As cartas de resposta. */
function Cartas({
  pergunta,
  escolha,
  marca,
  marks,
  passou,
  disabled,
  formato,
  onEscolher,
}: Readonly<{
  pergunta: PerguntaDaEtapa
  escolha: number | null
  marca: 'antes' | 'carta'
  marks: ReadonlySet<string>
  passou: boolean
  disabled: boolean
  formato: Formato
  onEscolher: (i: number) => void
}>) {
  const n = pergunta.cartas.length
  const maior = Math.max(...pergunta.cartas.map((texto) => texto.length))
  const colunas = quantasColunas(formato, n, maior)
  const noMeio = colunas > 1 && maior <= CARTA_CURTA
  return (
    <div
      className="grid gap-3"
      style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}
      role="group"
      aria-label="Respostas"
    >
      {pergunta.cartas.map((texto, i) => {
        const on = escolha === i
        const ruim = on && marks.has(`${marca}-${i}`)
        const boa = on && passou
        return (
          <button
            key={texto}
            type="button"
            aria-label={texto}
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onEscolher(i)}
            className={cn(
              'w-full border-0 active:translate-y-1',
              noMeio ? 'text-center' : 'text-left',
              ruim && 'fg-wrong',
            )}
            style={{
              ...BALOO,
              fontWeight: 700,
              lineHeight: 1.12,
              minHeight: 58,
              padding: noMeio ? '8px 10px' : '8px 16px',
              borderRadius: 18,
              fontSize: texto.length > 26 ? 20 : 23,
              cursor: disabled ? 'default' : 'pointer',
              color: COR.tinta,
              background: boa
                ? COR.verdeClaro
                : ruim
                  ? COR.vermelhoClaro
                  : on
                    ? COR.amareloClaro
                    : '#fff',
              boxShadow: boa ? SOMBRA_CERTO : ruim ? SOMBRA_ERRADO : SOMBRA_BOTAO,
            }}
          >
            {semQuebra(texto)}
          </button>
        )
      })}
    </div>
  )
}
