'use client'
import { ArrowRight, Check, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import { useFaiscaDrag } from '../faisca-game-kit'
import art from '../vila/art.json'
import bilhetes from './bilhetes-vila.json'
import bolsa from './bolsa-vila.json'
import educa from './educa-vila.json'
import escudos from './escudos-vila.json'
import juros from './juros-vila.json'
import metade from './metade-vila.json'
import mochila from './mochila-vila.json'
import moedas from './moedas-vila.json'
import noticias from './noticias-vila.json'
import parcelas from './parcelas-vila.json'
import planos from './planos-vila.json'
import porcentagem from './porcentagem-vila.json'
import poupar from './poupar-vila.json'
import producao from './producao-vila.json'
import sorveteria from './sorveteria-vila.json'
import tesouro from './tesouro-vila.json'
import type { ExploradorGameProps } from './tipos'
import trocas from './trocas-vila.json'
import { useMoverFicha } from './use-mover-ficha'

type Props = ExploradorGameProps<'aula_exp_financas'>
const grupos = {
  ...mochila,
  ...bolsa,
  ...sorveteria,
  ...escudos,
  ...educa,
  ...tesouro,
  ...trocas,
  ...moedas,
  ...planos,
  ...metade,
  ...porcentagem,
  ...juros,
  ...parcelas,
  ...noticias,
  ...producao,
  ...poupar,
  ...bilhetes,
}
const figuras = { ...art, ...grupos }
function imagem(nome: string) {
  const svg = Object.hasOwn(figuras, nome) ? figuras[nome as keyof typeof figuras] : art.wallet
  if (svg.startsWith('data:image/webp;base64,')) return svg
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
const moeda = imagem('coin')

export function AulaExpFinancas({ play, config, marks, disabled, onPlay, onDecide }: Props) {
  const { painel: t } = config
  const { quadro, lembrar } = useMoverFicha()
  const [escolha, selecionar] = useState<number | null>(null)
  const [demo, mostrar] = useState(0)
  const feito = marks.has('concluida')
  const segunda = feito || marks.has('etapa-2') || (play.fim !== null && !marks.has('ajustar'))
  // Demonstre o gesto com outros cartões. Não classifique um cartão real no grupo errado.
  const exemplo = demo > 0 && demo < 3 && t.tipo === 'pares'
  const mudanca = segunda && t.tipo === 'quadro' ? t.mudanca : undefined
  const novoGrupo = segunda ? (t.tipo === 'quadro' ? t.cenaFinal : t.mudanca) : undefined
  const contagemFinal = segunda && t.tipo === 'moedas' ? t.contagemFinal : undefined
  const travado = segunda || disabled || demo > 0
  const coluna = demo === 2 ? 1 : play.coluna
  const proximaColuna = t.tipo === 'quadro' ? t.colunas[coluna + 1] : undefined
  const pecas =
    demo === 2
      ? t.tipo === 'pares'
        ? play.pecas.map((x, i) => (i === 0 ? 0 : x))
        : [0]
      : play.pecas
  const selecionado = demo === 1 ? 0 : escolha
  const pronto = t.tipo === 'pares' ? !pecas.includes(-1) : pecas.length > 0
  const vazio =
    !play.coluna && (t.tipo === 'pares' ? play.pecas.every((i) => i < 0) : !play.pecas.length)
  useEffect(() => {
    if (!demo) return
    const timer = setTimeout(
      () => {
        if (demo !== 3) lembrar(0)
        mostrar(demo === 3 ? 0 : demo + 1)
      },
      demo === 2 ? 1550 : 850,
    )
    return () => clearTimeout(timer)
  }, [demo, lembrar])
  function alterar(pecas: readonly number[], coluna = 0) {
    if (!travado) onPlay({ ...play, pecas, coluna, inicio: null, fim: null })
  }
  function mover(i: number, lado: number) {
    if (travado) return
    if (t.tipo === 'moedas') lembrar(i)
    if (t.tipo === 'moedas') alterar(lado ? [...play.pecas, i] : play.pecas.filter((v) => v !== i))
    if (t.tipo === 'pares') {
      alterar(play.pecas.map((v, j) => (j === i ? lado : v)))
      selecionar(null)
    }
  }
  const drag = useFaiscaDrag((id, destino) => {
    const i = Number(id),
      lado = Number(destino)
    if (t.tipo === 'moedas' && lado === Number(play.pecas.includes(i))) return
    mover(i, lado)
  })
  function decidir(inicio: readonly number[]) {
    if (!travado) (onDecide ?? onPlay)({ ...play, inicio, fim: null })
  }
  // O retorno marca só o cartão que precisa mudar; tocar em qualquer peça limpa a marca.
  const rever = (i: number) => marks.has(`cartao-${i}`)
  // O "Ver como" usa outros cartões, então eles aparecem sem os desenhos da cena.
  const cartoes = exemplo ? ['Maçã', 'Lápis'] : t.tipo === 'pares' ? t.itens : []
  const figura = (i: number) =>
    exemplo ? ['apple', 'pencil'][i] : t.tipo === 'pares' ? t.figuras?.[i] : undefined
  const legenda = demo
    ? demo === 3
      ? t.tipo === 'quadro'
        ? 'A coluna se fechou de novo. Agora é a sua vez.'
        : 'O exemplo voltou ao começo. Agora é a sua vez.'
      : t.tipo === 'pares'
        ? demo === 1
          ? 'Exemplo: toque no cartão Maçã.'
          : 'Depois toque no grupo Fruta. A maçã foi para lá.'
        : t.tipo === 'moedas'
          ? demo === 1
            ? 'Exemplo: toque numa ficha.'
            : `A ficha passou para ${t.lados[1]}. Outro toque a traz de volta.`
          : demo === 1
            ? `Exemplo: o botão ${t.colunas[1] ?? ''} abre a próxima coluna.`
            : 'A próxima coluna apareceu.'
    : t.tipo === 'pares'
      ? escolha !== null
        ? 'Toque no grupo para colocar o cartão.'
        : 'Toque num cartão e depois no grupo dele.'
      : t.tipo === 'moedas'
        ? 'Toque ou arraste. Para devolver, toque de novo.'
        : proximaColuna
          ? `Toque em ${proximaColuna} para abrir a próxima coluna.`
          : 'Compare os valores e toque na sua resposta.'
  function alternativas(opcoes: readonly string[], final: boolean) {
    if (!opcoes.length) return null
    return (
      <div className="ex-opcoes">
        {opcoes.map((op, i) => {
          const marcado = (final ? play.fim : play.inicio?.[0]) === i
          const erro = marcado && marks.has('ajustar')
          return (
            <span className="ex-opcao" key={op}>
              <button
                type="button"
                aria-pressed={marcado}
                data-erro={erro}
                disabled={disabled}
                onClick={() => (final ? (onDecide ?? onPlay)({ ...play, fim: i }) : decidir([i]))}
              >
                {marcado && (erro ? <X aria-hidden /> : feito ? <Check aria-hidden /> : null)}
                {op}
              </button>
              <ZappyOuvirButton rotulo={`Ouvir ${op}`} textos={[op]} compacto />
            </span>
          )
        })}
      </div>
    )
  }
  return (
    <div ref={quadro} className="ex-fin" data-painel={t.tipo}>
      <header>
        <img src={imagem(config.figura)} alt="" draggable={false} />
        <p>
          {contagemFinal?.consulta ?? mudanca?.consulta ?? novoGrupo?.consulta ?? config.consulta}
        </p>
        <ZappyOuvirButton
          rotulo={segunda ? 'Ouvir as escolhas' : 'Ouvir o quadro'}
          textos={[
            segunda
              ? config.leituras[1]
              : t.tipo === 'quadro'
                ? (t.narracao[coluna] ?? config.leituras[0])
                : config.leituras[0],
          ]}
          compacto
        />
      </header>
      {novoGrupo && (
        <img
          className="ex-novo-grupo max-h-[212px] w-full object-contain"
          src={imagem(novoGrupo.figura)}
          alt=""
          draggable={false}
        />
      )}
      {t.tipo === 'moedas' && !novoGrupo && (
        <div className="ex-lados">
          {t.lados.map((nome, lado) => {
            const grupo = Array.from({ length: t.total }, (_, i) => i).filter(
              (i) => Number(pecas.includes(i)) === lado,
            )
            return (
              <div key={nome} data-fg-drop={lado}>
                <div className="ex-saldo" aria-live="polite">
                  {nome}{' '}
                  <strong>{contagemFinal?.lado === lado && !feito ? '?' : grupo.length}</strong>
                </div>
                <div className="ex-fichas">
                  {grupo.map((i) => (
                    <button
                      type="button"
                      disabled={travado}
                      key={i}
                      data-ficha={i}
                      data-demo={demo === 1 && i === 0}
                      aria-label={`${lado ? 'Devolver' : 'Mover'} ficha ${i + 1}`}
                      {...drag.bind(String(i), travado)}
                      onClick={drag.tap(() => mover(i, 1 - lado))}
                    >
                      <img src={moeda} alt="" draggable={false} />
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {t.tipo === 'pares' && !novoGrupo && (
        <>
          {!segunda && (
            <div className="ex-cartoes">
              {cartoes.map((nome, i) => (
                <button
                  key={nome}
                  type="button"
                  disabled={travado}
                  aria-pressed={selecionado === i}
                  data-erro={rever(i)}
                  {...drag.bind(String(i), travado)}
                  onClick={drag.tap(() => selecionar(i === escolha ? null : i))}
                >
                  {rever(i) ? <X aria-hidden /> : pecas[i] !== -1 && <ArrowRight aria-hidden />}
                  {figura(i) && (
                    <img
                      data-dupla={Object.hasOwn(grupos, figura(i) ?? '')}
                      src={imagem(figura(i) ?? '')}
                      alt=""
                      draggable={false}
                    />
                  )}
                  {nome}
                  {rever(i) && <span className="sr-only"> Reveja este cartão.</span>}
                </button>
              ))}
            </div>
          )}
          <div className="ex-lados">
            {(exemplo ? ['Fruta', 'Material escolar'] : t.destinos).map((nome, destino) => (
              <button
                type="button"
                key={nome}
                data-fg-drop={destino}
                disabled={travado}
                aria-label={segunda ? `Grupo ${nome}` : nome}
                aria-description={
                  cartoes.filter((_, i) => pecas[i] === destino).join(', ') || 'Grupo vazio'
                }
                onClick={() => {
                  if (escolha !== null) mover(escolha, destino)
                  else if (pecas.includes(destino)) selecionar(pecas.indexOf(destino))
                }}
              >
                <b>{nome}</b>
                <span aria-live="polite">
                  {pecas.includes(destino) ? (
                    cartoes.map((item, i) =>
                      pecas[i] === destino ? (
                        <span key={item} data-erro={rever(i)}>
                          {item}
                        </span>
                      ) : null,
                    )
                  ) : (
                    <span className="ex-vazio">+</span>
                  )}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      {t.tipo === 'quadro' && !novoGrupo && (
        <>
          <table>
            <thead>
              <tr>
                <td />
                {t.colunas.map((nome, i) => (
                  <th key={nome} scope="col" data-atual={!mudanca && i === coluna}>
                    {t.figurasColunas?.[i] && (
                      <img
                        className="ex-estacao"
                        src={imagem(t.figurasColunas[i])}
                        alt=""
                        draggable={false}
                      />
                    )}
                    {nome}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(mudanca?.linhas ?? t.linhas).map((l, j) => (
                <tr key={l[0]}>
                  <th scope="row">
                    {t.figurasLinhas?.[j] && (
                      <img
                        className="ex-estacao"
                        src={imagem(t.figurasLinhas[j])}
                        alt=""
                        draggable={false}
                      />
                    )}
                    {l[0]}
                  </th>
                  {t.colunas.map((nome, i) => (
                    <td
                      key={nome}
                      data-atual={
                        mudanca
                          ? l[i + 1] !== t.linhas[j]?.[i + 1] && l[i + 1] !== '?'
                          : i === coluna
                      }
                    >
                      {i <= coluna ? <span>{l[i + 1]}</span> : '?'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {!segunda && coluna === t.colunas.length - 1 && (
            <>
              <p>{t.pergunta}</p>
              {alternativas(t.opcoes, false)}
            </>
          )}
        </>
      )}
      {segunda ? (
        <>
          {marks.has('ajustar') && <p>{config.depois}</p>}
          {alternativas(config.respostas, true)}
        </>
      ) : vazio || t.tipo !== 'quadro' || proximaColuna ? (
        <div className="ex-acoes">
          {vazio && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                selecionar(null)
                mostrar(demo ? 0 : 1)
              }}
            >
              {demo ? <X aria-hidden /> : <Play aria-hidden />}
              {demo ? 'Parar' : 'Ver como'}
            </button>
          )}
          {t.tipo === 'quadro' ? (
            proximaColuna && (
              <button
                type="button"
                className="ex-acao"
                disabled={travado}
                onClick={() => alterar([], coluna + 1)}
              >
                {proximaColuna}
                <ArrowRight aria-hidden />
              </button>
            )
          ) : (
            <button
              type="button"
              className="ex-acao"
              disabled={travado || !pronto}
              onClick={() => {
                selecionar(null)
                decidir(t.tipo === 'moedas' ? [pecas.length] : pecas)
              }}
            >
              Conferir
              <Check aria-hidden />
            </button>
          )}
        </div>
      ) : null}
      {!segunda && (
        <div className="ex-legenda">
          <small role="status">{legenda}</small>
          {/* Com um cartão na mão, o Ouvir diz o nome dele antes do próximo passo. */}
          <ZappyOuvirButton
            rotulo={
              escolha !== null && !demo ? 'Ouvir o cartão escolhido' : 'Ouvir o que fazer agora'
            }
            textos={
              t.tipo === 'pares' && escolha !== null && !demo
                ? [t.itens[escolha] ?? '', legenda]
                : [legenda]
            }
            compacto
          />
        </div>
      )}
    </div>
  )
}
