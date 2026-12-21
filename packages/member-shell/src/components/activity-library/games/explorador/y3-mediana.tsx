'use client'

import {
  REA_MEDIANA_LETRAS,
  REA_MEDIANA_PASSO,
  REA_MEDIANA_TOPO,
  reaMediana,
  reaMedianaFala,
  reaMedianaMaximos,
  reaMedianaRecusa,
} from '@sistemazero/core/activity-games/explorador/y3'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
  confirmadaN1,
  indiceN1,
  LacunaN1,
  N1_BRILHA,
  N1_PULA,
  N1Estilos,
  RotuloN1,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import { acertouQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useTremeW1 } from './w1-comum'

/**
 * Realizador · Aula 8 · A medida do centro (protótipo `R08-Mediana`). Três barras A, B e C num
 * gráfico com a escala de 2 em 2, fora de ordem. Momento 1: primeiro o registro “barra A = ☐☐”
 * (ler a escala; a escala acende no erro), depois tocar nas barras da menor para a maior (cada uma
 * entra na fila “menor · centro · maior”; fora de ordem a barra treme, com o porquê) e, com a fila
 * pronta, o centro acende e o registro pede “mediana = ☐☐”. Momento 2: sem rótulos e sem ler antes.
 * As coordenadas são as do quadro (1152 × 552): as do protótipo menos 24 e 112.
 */

const AX = 108
const Y0 = 480
const U = 30
const BW = 96
const BXS = [152, 282, 412] as const
const SX = [556, 670, 784] as const
const SY = 408
const SW = 100
const LARANJA = '#c2410c'
const ROTULOS_FILA = ['menor', 'centro', 'maior'] as const

export function ReaMedianaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_rea_mediana'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const d = config.medidas
  const ler = config.ler
  const temLer = ler !== undefined
  const nLer = temLer ? 1 : 0
  const maximos = reaMedianaMaximos(config)
  const { mediana, soma, valores } = reaMediana(config)
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const [treme, tremer] = useTremeW1(700)

  // Ler a escala: o número da barra `ler` está certo (a altura dela é pública).
  const lido = !temLer || acertou || play.registro[0] === d[ler]
  const lidoOk = !temLer || acertou || (lido && !marks.has('lacuna-0'))
  const ordem = play.ordem
  const filaPronta = ordem.length === 3
  const centro = filaPronta ? ordem[1] : undefined
  const errouCentro = marks.has(`lacuna-${nLer}`)
  const valorErrado = errouCentro ? play.registro[nLer] : null
  // A escala acende no erro de leitura e quando o número da mediana não é média, soma nem ponta.
  const escalaOn =
    (temLer && marks.has('lacuna-0')) ||
    (valorErrado != null &&
      valorErrado !== soma / 3 &&
      valorErrado !== soma &&
      valorErrado !== valores[0] &&
      valorErrado !== valores[2])

  const aberta = parado || acertou ? null : !lidoOk ? 0 : filaPronta ? nLer : null
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, 2)

  function tocaBarra(i: number) {
    if (parado || acertou) return
    if (!lido) {
      tremer(`barra-${ler ?? 0}`)
      return onSay(reaMedianaFala.lerPrimeiro(config))
    }
    if (filaPronta) return onSay(reaMedianaFala.filaPronta)
    const recusa = reaMedianaRecusa(config, ordem, i)
    if (recusa) {
      if (!ordem.includes(i)) tremer(`barra-${i}`)
      return onSay(recusa)
    }
    const nova = [...ordem, i]
    if (nova.length === 3) return decide({ ...play, ordem: nova })
    onPlay({ ...play, ordem: nova })
    onSay(reaMedianaFala.entrou(nova.length, i))
  }

  const passo = temLer ? (!lidoOk ? 0 : filaPronta ? 2 : 1) : filaPronta ? 1 : 0
  const lendo = temLer && !lidoOk && !acertou
  const medindo = filaPronta || acertou
  const valorMediana = acertou ? mediana : play.registro[nLer]
  const ajuda = lendo
    ? `Cada linha da escala vale ${REA_MEDIANA_PASSO} cm.`
    : medindo
      ? 'A mediana é a medida do centro da fila.'
      : 'Toque nas barras, da menor para a maior.'
  const linhas = Array.from({ length: REA_MEDIANA_TOPO / REA_MEDIANA_PASSO + 1 }, (_, k) => k)

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      <N1Estilos />
      {/* O gráfico: a grade e o eixo da escala */}
      <svg
        aria-hidden="true"
        width={1152}
        height={552}
        viewBox="0 0 1152 552"
        className="pointer-events-none absolute inset-0"
      >
        {linhas.map((k) => (
          <path
            key={k}
            d={`M${AX} ${Y0 - REA_MEDIANA_PASSO * k * U} H536`}
            stroke={tema.edge}
            strokeWidth={k === 0 ? 3 : 2}
            strokeDasharray={k === 0 ? undefined : '6 6'}
          />
        ))}
        <path
          d={`M${AX} ${Y0} V${Y0 - REA_MEDIANA_TOPO * U - 18}`}
          stroke={COR.tinta}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </svg>
      <RotuloN1 left={38} top={74} tamanho={22} cor={tema.deep} style={{ ...BALOO }}>
        Medidas (em cm)
      </RotuloN1>
      {linhas.map((k) => (
        <span
          key={k}
          data-escala={REA_MEDIANA_PASSO * k}
          aria-hidden="true"
          style={{
            ...em(48, Y0 - REA_MEDIANA_PASSO * k * U - 14, 48),
            ...BALOO,
            textAlign: 'right',
            fontSize: 22,
            lineHeight: '28px',
            color: escalaOn ? LARANJA : COR.cinzaTexto,
            animation: escalaOn ? N1_PULA : 'none',
            zIndex: 5,
          }}
        >
          {REA_MEDIANA_PASSO * k}
        </span>
      ))}

      {/* As barras */}
      {d.map((v, i) => {
        const h = v * U
        const pos = ordem.indexOf(i)
        const naFila = pos >= 0
        const ehCentro = centro === i
        const mostra = temLer && (i !== ler || lido)
        const rotulo = mostra ? String(v) : temLer ? '?' : ''
        const tremendo = treme === `barra-${i}`
        const nome = REA_MEDIANA_LETRAS[i] ?? '?'
        return (
          <div key={nome}>
            <button
              type="button"
              aria-label={`Barra ${nome}${mostra ? `, ${v} cm` : ''}${naFila ? ', na fila' : ''}`}
              disabled={parado}
              onClick={() => tocaBarra(i)}
              className={cn('border-0 p-0', tremendo && 'fg-wrong')}
              style={{
                ...em(BXS[i] ?? 0, Y0 - h, BW, h),
                borderRadius: '12px 12px 0 0',
                background: ehCentro ? COR.amarelo : tema.main,
                boxShadow: ehCentro
                  ? `0 0 0 5px ${COR.amareloEscuro}`
                  : tremendo
                    ? `0 0 0 5px ${COR.vermelho}`
                    : 'none',
                opacity: naFila && !ehCentro ? 0.55 : 1,
                cursor: parado ? 'default' : 'pointer',
                zIndex: 6,
              }}
            />
            <span
              aria-hidden="true"
              data-rotulo={nome}
              style={{
                ...em(BXS[i] ?? 0, Y0 - h - 38, BW),
                ...BALOO,
                textAlign: 'center',
                fontSize: 30,
                lineHeight: '34px',
                color: i === ler && !lido ? LARANJA : COR.tinta,
                pointerEvents: 'none',
                zIndex: 6,
              }}
            >
              {rotulo}
            </span>
            <span
              aria-hidden="true"
              style={{
                ...em(BXS[i] ?? 0, Y0 + 6, BW),
                ...BALOO,
                textAlign: 'center',
                fontSize: 26,
                lineHeight: '32px',
                color: COR.tinta,
                pointerEvents: 'none',
                zIndex: 6,
              }}
            >
              {nome}
            </span>
            {naFila ? (
              <span
                aria-hidden="true"
                className="grid place-items-center"
                style={{
                  ...em((BXS[i] ?? 0) + 30, Y0 - 44, 36, 36),
                  ...BALOO,
                  borderRadius: '50%',
                  background: '#ffffff',
                  color: COR.tinta,
                  fontSize: 20,
                  pointerEvents: 'none',
                  zIndex: 7,
                }}
              >
                {pos + 1}
              </span>
            ) : null}
          </div>
        )
      })}

      {/* O registro: “barra A = ☐☐” (momento 1) e depois “mediana = ☐☐” */}
      {lendo || medindo ? (
        <>
          <RotuloN1 left={556} top={80} cor={tema.deep}>
            Registro
          </RotuloN1>
          <TextoN1 left={556} top={108} altura={70} tamanho={36}>
            {lendo ? `barra ${REA_MEDIANA_LETRAS[ler ?? 0]} =` : 'mediana ='}
          </TextoN1>
          <LacunaN1
            teclado={teclado}
            alvo={`lacuna-${lendo ? 0 : nLer}`}
            caixas={2}
            max={2}
            valor={lendo ? play.registro[0] : valorMediana}
            errada={marks.has(`lacuna-${lendo ? 0 : nLer}`)}
            certa={lendo ? false : acertou || confirmadaN1(play.registro, nLer, marks)}
            tema={tema}
            left={728}
            top={108}
            disabled={parado || aberta === null}
            rotulo={lendo ? `Leitura da barra ${REA_MEDIANA_LETRAS[ler ?? 0]}` : 'A mediana'}
          />
        </>
      ) : null}
      <RotuloN1
        left={556}
        top={200}
        largura={286}
        tamanho={19}
        style={{ fontWeight: 800, lineHeight: 1.35 }}
      >
        {ajuda}
      </RotuloN1>

      {/* A fila em ordem */}
      <RotuloN1 left={556} top={374} cor={tema.deep}>
        Em ordem, da menor para a maior
      </RotuloN1>
      {[0, 1, 2].map((k) => {
        const i = ordem[k]
        const tem = i !== undefined
        const acende = k === 1 && filaPronta
        const nome = tem ? (REA_MEDIANA_LETRAS[i] ?? '') : ''
        return (
          <div key={ROTULOS_FILA[k]}>
            <span
              role="group"
              aria-label={`${k === 1 ? 'Centro da fila' : k === 0 ? 'Começo da fila' : 'Fim da fila'}${tem ? `: barra ${nome}` : ', vazio'}`}
              className="flex items-end justify-center"
              style={{
                ...em(SX[k] ?? 0, SY, SW, 84),
                boxSizing: 'border-box',
                gap: 10,
                paddingBottom: 12,
                borderRadius: 20,
                background: acende ? COR.amareloClaro : tem ? '#ffffff' : tema.bg,
                boxShadow: acende
                  ? `0 0 0 5px ${COR.amarelo}`
                  : tem
                    ? `0 0 0 3px ${tema.main}`
                    : `0 0 0 3px ${tema.edge}`,
                animation: acende && errouCentro ? N1_BRILHA : 'none',
                zIndex: 6,
              }}
            >
              {tem ? (
                <>
                  <span
                    style={{
                      width: 20,
                      height: (d[i] ?? 0) * 5,
                      borderRadius: '4px 4px 0 0',
                      background: tema.main,
                    }}
                  />
                  <span className="flex flex-col items-center" style={{ lineHeight: 1 }}>
                    <span style={{ ...BALOO, fontSize: 30, color: COR.tinta }}>{nome}</span>
                    {temLer ? (
                      <span style={{ ...BALOO, fontSize: 20, color: tema.deep }}>
                        {`${d[i]} cm`}
                      </span>
                    ) : null}
                  </span>
                </>
              ) : null}
            </span>
            <span
              aria-hidden="true"
              style={{
                ...em(SX[k] ?? 0, SY + 90, SW),
                ...NUNITO,
                textAlign: 'center',
                fontSize: 17,
                color: acende ? '#8a5a00' : tema.deep,
                zIndex: 6,
              }}
            >
              {ROTULOS_FILA[k]}
            </span>
          </div>
        )
      })}
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={856}
        top={80}
      />
    </QuadroAula>
  )
}
