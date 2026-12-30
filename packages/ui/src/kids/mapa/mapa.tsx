import { ArrowRight, Check, ChevronDown, Flag } from 'lucide-react'
import type { ElementType, ReactNode } from 'react'
import { Parada, PlacaDoLugar } from '../biblioteca'
import { Botao } from '../botao'
import { terraDoLugar } from './terra'
import type { FimDoMapa, LugarDoMapa, MapaMontado, Materia, ParadaDoMapa } from './tipos'

/** O que cada botão do mapa carrega: um endereço, um clique ou um `data-*` da tela do jogo. */
export type Ligacao = { como?: ElementType; [propriedade: string]: unknown }

const tresEstrelas = (p: ParadaDoMapa) => p.estrelas === 3
const contaDoLugar = (lugar: LugarDoMapa) =>
  lugar.paradas.some((p) => p.estrelas === null) ? null : lugar.paradas.filter(tresEstrelas).length

/**
 * O mapa pronto, na largura que `montarMapa` recebeu. Não guarda estado: serve tanto a uma página
 * (`MapaNaTela`) quanto à tela de um jogo, que o pede em texto.
 */
export function MapaDaBiblioteca({
  montado,
  materia,
  lugares,
  fim = null,
  abrir,
  abrirLugar,
  abrirFim,
  zappy,
}: {
  montado: MapaMontado
  materia: Materia
  lugares: readonly LugarDoMapa[]
  fim?: FimDoMapa | null
  abrir: (parada: ParadaDoMapa) => Ligacao
  /** No celular, só a ilha da parada de agora vem aberta. */
  abrirLugar?: (indice: number) => Ligacao
  abrirFim?: () => Ligacao
  /** O Zappy, que espera na parada de agora. */
  zappy?: ReactNode
}) {
  const { medida } = montado
  return (
    <div
      className="kz-mapa"
      data-band={medida ? 'faisca' : undefined}
      data-materia={materia}
      style={{
        width: `${montado.largura}px`,
        height: `${montado.altura}px`,
        ...(medida
          ? { '--fx-parada': `${medida.parada}px`, '--kz-letra-da-parada': `${medida.letra}px` }
          : {}),
      }}
    >
      <div
        aria-hidden
        className="kz-mapa__arte"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: desenho montado por `montarMapa`, sem texto de fora
        dangerouslySetInnerHTML={{ __html: montado.arte }}
      />
      {montado.placas.map((placa) => {
        const lugar = lugares[placa.lugar]
        if (!lugar?.nome) return null
        const conteudo = (
          <>
            <PlacaDoLugar
              nome={lugar.nome}
              feitas={contaDoLugar(lugar)}
              total={lugar.paradas.length}
              cor={terraDoLugar(placa.lugar)[2]}
              pequena={placa.pequena}
            />
            {placa.abre ? <ChevronDown aria-hidden strokeWidth={3} /> : null}
          </>
        )
        const estilo = {
          left: `${Math.round(placa.x)}px`,
          top: `${Math.round(placa.y)}px`,
          ...(placa.larguraMaxima ? { maxWidth: `${Math.round(placa.larguraMaxima)}px` } : {}),
        }
        if (placa.abre && abrirLugar) {
          const { como: _, ...ligacao } = abrirLugar(placa.lugar)
          return (
            <button
              key={lugar.nome}
              type="button"
              {...ligacao}
              aria-expanded={false}
              className="kz-mapa__placa kz-mapa__placa--abre"
              data-no-meio={placa.noMeio || undefined}
              style={estilo}
            >
              {conteudo}
            </button>
          )
        }
        return (
          <div
            key={lugar.nome}
            className="kz-mapa__placa"
            data-no-meio={placa.noMeio || undefined}
            style={estilo}
          >
            {conteudo}
          </div>
        )
      })}
      <ol className="kz-mapa__paradas" aria-label="Paradas do mapa">
        {montado.paradas.map(({ parada, cor, x, y, largura, larguraDoNome, agora }) => (
          <li
            key={parada.numero}
            data-apagada={parada.apagada || undefined}
            style={{
              left: `${x.toFixed(1)}px`,
              top: `${y.toFixed(1)}px`,
              width: `${largura.toFixed(1)}px`,
            }}
          >
            <Parada
              {...abrir(parada)}
              nome={parada.nome}
              numero={parada.numero}
              icone={parada.icone}
              cor={cor}
              estrelas={parada.estrelas}
              rodadas={parada.rodadas}
              falta={parada.falta}
              larguraDoNome={larguraDoNome}
              agora={agora}
            />
          </li>
        ))}
        {fim && montado.fim ? (
          <li
            style={{
              left: `${Math.round(montado.fim.x) - Math.round(montado.fim.largura) / 2}px`,
              top: `${Math.round(montado.fim.y)}px`,
              width: `${Math.round(montado.fim.largura)}px`,
            }}
            className="kz-mapa__fim"
          >
            {fim.tipo === 'parte' ? (
              <Botao {...abrirFim?.()} papel="outro" icone={ArrowRight} iconeNoFim>
                Ir para {fim.nome}
              </Botao>
            ) : (
              <Parada
                {...abrirFim?.()}
                nome={fim.nome}
                icone={fim.feito ? Check : Flag}
                cor="noite"
                agora={montado.fim.agora}
                larguraDoNome={montado.fim.largura}
              />
            )}
          </li>
        ) : null}
      </ol>
      {zappy && montado.zappy ? (
        <span
          aria-hidden
          className="kz-mapa__zappy"
          style={{
            left: `${Math.round(montado.zappy.x)}px`,
            top: `${Math.round(montado.zappy.y)}px`,
            width: `${Math.round(montado.zappy.lado)}px`,
          }}
        >
          {zappy}
        </span>
      ) : null}
    </div>
  )
}
