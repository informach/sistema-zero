'use client'

import {
  type EtapaDoCon,
  etapaDoCon,
  etapasDoCon,
  type JogadaDoCon,
} from '@sistemazero/core/activity-games'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import { semQuebra } from './con-etapa'
import { CON_ALTURA, CON_LARGURA, Encaixa, Numero } from './con-pecas'
import { DesenhoDoCon } from './con-quadros'
import { LinhasDoPainel, TecladoCon, useRegistro } from './con-registro'
import { lacunaAberta } from './k1-comum'
import { QuadroAula, temaAula } from './kit-aulas'
import { BALOO, COR, em, SOMBRA_BOTAO, SOMBRA_CERTO, SOMBRA_ERRADO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

const PAINEL_LARGURA = 384
const PAINEL_ESQUERDA = 720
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
  return (
    <div data-con={config.quadro.tipo} data-etapa={passou ? 'fim' : etapa}>
      <QuadroAula
        config={config}
        play={SEM_FECHO}
        marks={marks}
        disabled={passou}
        passo={etapasDoCon(config).indexOf(etapa)}
        onPlay={() => {}}
      >
        <div style={{ ...em(22, 80, CON_LARGURA, CON_ALTURA), opacity: daEstimativa ? 0.55 : 1 }}>
          <fieldset disabled={travado} className="m-0 min-w-0 border-0 p-0">
            <legend className="sr-only">O material</legend>
            <Encaixa largura={CON_LARGURA} altura={CON_ALTURA}>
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
            ...em(PAINEL_ESQUERDA, 76, PAINEL_LARGURA + 28, 462),
            borderRadius: 26,
            background: '#ffffff',
            boxShadow: `0 0 0 3px ${tema.edge}`,
          }}
        >
          <Encaixa largura={PAINEL_LARGURA} altura={434} noAlto style={{ margin: '14px 14px 0' }}>
            <div className="flex flex-col gap-3">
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
                  onEscolher={(i) => decide(comCarta(play, etapa, i))}
                />
              ) : null}
            </div>
          </Encaixa>
        </div>
      </QuadroAula>
    </div>
  )
}

const comCarta = (play: JogadaDoCon, etapa: EtapaDoCon, i: number): JogadaDoCon =>
  etapa === 'antes' ? { ...play, antes: i } : { ...play, resposta: i }

/** A pergunta da etapa e as cartas dela, uma embaixo da outra. */
function Cartas({
  pergunta,
  escolha,
  marca,
  marks,
  passou,
  disabled,
  onEscolher,
}: Readonly<{
  pergunta: Readonly<{ pergunta: string; cartas: readonly string[] }>
  escolha: number | null
  marca: 'antes' | 'carta'
  marks: ReadonlySet<string>
  passou: boolean
  disabled: boolean
  onEscolher: (i: number) => void
}>) {
  return (
    <div className="flex flex-col gap-3 pt-1" role="group" aria-label="Respostas">
      <div className="flex items-center gap-2">
        <Numero tamanho={20} cor={COR.cinzaTexto} style={{ flex: 1 }}>
          {semQuebra(pergunta.pergunta)}
        </Numero>
        <ZappyOuvirButton
          textos={[pergunta.pergunta, `${pergunta.cartas.join('. ')}.`]}
          rotulo="Ouvir as respostas"
          className="min-h-14 min-w-14"
        />
      </div>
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
            className={cn('w-full border-0 text-left active:translate-y-1', ruim && 'fg-wrong')}
            style={{
              ...BALOO,
              fontWeight: 700,
              lineHeight: 1.12,
              minHeight: 58,
              padding: '8px 16px',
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
