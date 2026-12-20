'use client'
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calculator,
  Check,
  ClipboardList,
  Layers,
  Play,
  RotateCcw,
  Wallet,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import { CalculadoraDoRealizador } from '../../explorador-simulado/calculadora-realizador'
import { useFaiscaDrag } from '../faisca-game-kit'
import { CalculoFinancas } from './calculo-financas'
import type { ExploradorGameProps } from './tipos'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
function reais(valor: number) {
  return brl.format(valor / 100)
}
export function AulaCtFinancas({
  play,
  config,
  marks,
  disabled,
  onPlay,
  onDecide,
}: ExploradorGameProps<'aula_ct_financas'>) {
  const t = config.painel
  const [item, selecionar] = useState<number | null>(null)
  const [visor, digitar] = useState('')
  const [demo, mostrar] = useState(0)
  const treinoDuplo = !!config.revisao && 'unidade' in config.revisao && t.tipo !== 'extrato'
  const ultimoPasso = treinoDuplo ? 5 : 3
  useEffect(() => {
    if (!demo) return
    const timer = setTimeout(
      () => mostrar(demo === ultimoPasso ? 0 : demo + 1),
      demo === 2 || demo === 4 ? 1600 : 950,
    )
    return () => clearTimeout(timer)
  }, [demo, ultimoPasso])
  const prev = config.previsao
  const antes = prev && play.previsao == null
  const hipotese = prev && play.previsao != null ? prev.opcoes[play.previsao] : undefined
  const observado = prev?.opcoes.find((_, i) => marks.has(`observado-${i}`))
  const feito = marks.has('concluida')
  // A resposta do servidor é transitória. O registro confirmado mantém o quadro
  // estável durante o envio da variação e ao retomar uma tentativa salva.
  const etapa =
    feito ||
    marks.has('etapa-2') ||
    (play.confirmou && (play.fim !== null || play.revisao != null) && !marks.has('ajustar'))
  const mudanca = config.revisao
  const calculo = mudanca && 'unidade' in mudanca
  const revisar =
    mudanca &&
    etapa &&
    !feito &&
    !marks.has('revisada') &&
    (play.fim === null || marks.has('revisar'))
  const roteiro = mudanca
    ? ['Prever', 'Testar', calculo ? 'Calcular' : 'Variar', 'Explicar']
    : ['Prever', 'Testar', 'Explicar']
  const passo = antes ? 0 : !etapa ? 1 : revisar || !mudanca ? 2 : 3
  // O botão usado deixa de existir ao avançar. Mantenha o teclado perto do próximo passo.
  const painelRef = useRef<HTMLDivElement>(null)
  const passoAnterior = useRef(passo)
  useEffect(() => {
    if (!mudanca || disabled || passoAnterior.current === passo) return
    passoAnterior.current = passo
    const alvo =
      passo === 1
        ? '.ct-recibos, .ct-itens'
        : passo === 2
          ? '.ct-alternativas, .ct-resultado'
          : '.ct-escolhas'
    const proximo = painelRef.current
      ?.querySelector(alvo)
      ?.querySelector<HTMLElement>('input:enabled, button:enabled')
    proximo?.focus({ preventScroll: true })
    if (calculo) proximo?.scrollIntoView?.({ block: 'nearest' })
  }, [calculo, mudanca, passo, disabled])
  const locked = etapa || disabled || demo > 0
  const decide = onDecide ?? onPlay
  const vazio = play.pecas.every((v) => v === -1)
  const pronto = play.pecas.length > 0 && !play.pecas.includes(-1)
  const ativo = demo === 1 ? 0 : treinoDuplo && demo === 3 ? 1 : item
  const pecas =
    treinoDuplo && (demo === 3 || demo === 4)
      ? [0, demo === 4 ? 1 : -1]
      : demo === 2
        ? t.tipo === 'extrato'
          ? [0]
          : play.pecas.map((v, i) => (i === 0 ? 0 : v))
        : play.pecas
  function salvar(pecas: readonly number[]) {
    if (locked) return
    selecionar(null)
    onPlay({ ...play, pecas, ...(mudanca ? { revisao: null } : {}), confirmou: false, fim: null })
  }
  function mover(i: number, d: number) {
    if (t.tipo === 'extrato' || locked || !Number.isInteger(d) || d < 0 || d >= t.alvos.length)
      return
    const antes = play.pecas.indexOf(i)
    const nova = play.pecas.slice()
    if (antes !== -1) nova[antes] = nova[d] ?? -1
    nova[d] = i
    salvar(nova)
  }
  const drag = useFaiscaDrag((i, d) => mover(Number(i), Number(d)))
  const orcamento = t.tipo === 'extrato' && t.base > 0 && t.valores.every((v) => v < 0)
  const saldo = t.tipo === 'extrato' ? pecas.reduce((v, i) => v + (t.valores[i] ?? 0), t.base) : 0
  const exemplo = demo > 0 && demo < ultimoPasso
  const praticarEtapas = mudanca && t.tipo === 'etapas'
  const itens =
    exemplo && t.tipo !== 'extrato'
      ? praticarEtapas
        ? ['R$ 60', 'R$ 72']
        : ['R$ 6', 'R$ 10']
      : t.itens
  const Icon = t.tipo === 'extrato' ? Wallet : t.tipo === 'etapas' ? Layers : ClipboardList
  return (
    <div
      ref={painelRef}
      className="ct-painel"
      data-painel={t.tipo}
      data-investigar={!!prev}
      data-revisao={!!mudanca}
      data-calculo={!!calculo}
      data-apoio={!!config.apoio}
    >
      {prev && (
        <ol className="ct-plano" aria-label="Investigação">
          {roteiro.map((nome, i) => (
            <li key={nome} aria-current={i === passo ? 'step' : undefined}>
              <span>{i + 1} · </span>
              {nome}
            </li>
          ))}
        </ol>
      )}
      <header>
        <Icon aria-hidden />
        <strong>{config.titulo}</strong>
        <ZappyOuvirButton
          textos={[
            revisar && mudanca
              ? 'modelo' in mudanca
                ? mudanca.modelo
                : mudanca.opcoes.join(' ou ') + '.'
              : config.leituras[etapa ? 1 : 0],
          ]}
          rotulo={
            revisar
              ? calculo
                ? 'Ouvir a fórmula'
                : 'Ouvir alternativas da mudança'
              : etapa
                ? 'Ouvir as opções'
                : 'Ouvir os dados'
          }
          compacto
        />
      </header>
      <p>
        {exemplo && praticarEtapas
          ? demo >= 3
            ? 'Agora some o frete de R$ 12 aos R$ 60 dos itens.'
            : 'Treino. Primeiro some os itens. O frete entra na próxima etapa.'
          : exemplo && t.tipo !== 'extrato'
            ? treinoDuplo
              ? 'Treino. Ligue cada metade ao seu total. Depois o quadro volta ao início.'
              : 'Exemplo de treino. Veja como colocar uma peça e soltá-la de novo.'
            : config.consulta}
      </p>
      {config.apoio && !exemplo && (
        <div className="ct-recursos">
          <details>
            <summary>
              <BookOpen aria-hidden size={18} /> Ver exemplo resolvido
            </summary>
            <div className="ct-exemplo">
              <p>{config.apoio}</p>
              <ZappyOuvirButton textos={[config.apoio]} rotulo="Ouvir o exemplo" compacto />
            </div>
          </details>
          {!etapa && !antes && (
            <details className="ct-rascunho">
              <summary>
                <Calculator aria-hidden size={18} /> Calculadora
              </summary>
              <CalculadoraDoRealizador retrato visor={visor} onVisor={digitar} />
            </details>
          )}
        </div>
      )}
      {prev && antes ? (
        <div className="ct-hipotese">
          <p>
            {config.apoio
              ? 'Registre uma hipótese sem nota. Use apenas os dados do caso.'
              : 'Qual é sua hipótese? Você vai testá-la no quadro. A previsão não vale nota.'}
          </p>
          <div className="ct-escolhas">
            {prev.opcoes.map((op, i) => (
              <button
                key={op}
                type="button"
                disabled={disabled}
                onClick={() => onPlay({ ...play, previsao: i })}
              >
                {op}
              </button>
            ))}
          </div>
          <ZappyOuvirButton
            textos={[`${prev.opcoes.join(' ou ')}.`]}
            rotulo="Ouvir previsões"
            compacto
          />
        </div>
      ) : (
        <>
          {hipotese && (
            <div className="ct-registro" role="status">
              <p>{prev?.pergunta}</p>
              <span>Minha previsão</span>
              <strong>{hipotese}</strong>
              {marks.has('previsao-certa') && <p>O registro confirma sua previsão.</p>}
              {marks.has('previsao-diferente') && (
                <p>
                  O resultado foi diferente. <b>Resultado · {observado}</b>
                </p>
              )}
            </div>
          )}
          {t.tipo === 'extrato' ? (
            <>
              <div className="ct-recibos">
                {itens.map((nome, i) => {
                  const v = t.valores[i] ?? 0
                  const P = v < 0 ? ArrowUpRight : ArrowDownLeft
                  const inclui = pecas.includes(i)
                  if (etapa && !inclui) return null
                  return (
                    <button
                      key={nome}
                      type="button"
                      disabled={locked}
                      aria-pressed={inclui}
                      aria-label={`${nome}, ${v < 0 ? 'menos' : 'mais'} ${reais(Math.abs(v))}`}
                      data-exemplo={ativo === i}
                      onClick={() => salvar(inclui ? pecas.filter((x) => x !== i) : [...pecas, i])}
                    >
                      <P aria-hidden />
                      <span>{nome}</span>
                      <b>
                        {v < 0 ? '−' : '+'} {reais(Math.abs(v))}
                      </b>
                      <span className="ct-tick">{inclui && <Check aria-hidden />}</span>
                    </button>
                  )
                })}
              </div>
              <div
                className="ct-total"
                data-falta={saldo < 0}
                aria-live="polite"
                aria-atomic="true"
              >
                <span>
                  Início <b>{reais(t.base)}</b>
                </span>
                {orcamento && (
                  <span>
                    Usado <b>{reais(t.base - saldo)}</b>
                  </span>
                )}
                <span>
                  {saldo < 0
                    ? mudanca && !orcamento
                      ? 'Resultado'
                      : 'Faltam'
                    : orcamento
                      ? 'Sobra'
                      : 'Resultado'}{' '}
                  <b key={saldo}>{reais(mudanca && !orcamento ? saldo : Math.abs(saldo))}</b>
                </span>
              </div>
            </>
          ) : (
            <>
              {!etapa && (
                <div className="ct-itens">
                  {itens.map((nome, i) => (
                    <button
                      type="button"
                      key={nome}
                      {...drag.bind(String(i), locked)}
                      disabled={locked}
                      aria-pressed={ativo === i}
                      data-emuso={pecas.includes(i)}
                      onClick={drag.tap(() => selecionar(item === i ? null : i))}
                    >
                      {nome}
                    </button>
                  ))}
                </div>
              )}
              <div className="ct-alvos" data-linha={t.tipo === 'etapas'}>
                {(exemplo
                  ? praticarEtapas
                    ? ['Preço de 3 itens a R$ 20', 'Com frete de R$ 12']
                    : ['Metade de R$ 12', 'Metade de R$ 20']
                  : t.alvos
                ).map((nome, d) => {
                  const i = pecas[d] ?? -1
                  const valor = itens[i]
                  return (
                    <button
                      type="button"
                      key={nome}
                      disabled={locked}
                      data-fg-drop={d}
                      data-cheio={i !== -1}
                      onClick={() => {
                        if (item !== null) mover(item, d)
                        else if (i !== -1) salvar(pecas.map((v, k) => (k === d ? -1 : v)))
                      }}
                    >
                      <span>
                        {t.tipo === 'etapas' && <em>{d + 1}</em>}
                        {nome}
                      </span>
                      <b key={valor} aria-live="polite">
                        {valor ?? 'Colocar aqui'}
                        {valor && !locked && <RotateCcw aria-hidden />}
                      </b>
                    </button>
                  )
                })}
              </div>
            </>
          )}
          {etapa && mudanca && (
            <section className="ct-revisao" aria-label="Mudança de condição">
              <strong>Nova condição</strong>
              <p className={revisar ? 'ct-lembrete' : undefined}>{mudanca.pergunta}</p>
              {revisar ? (
                'unidade' in mudanca ? (
                  <CalculoFinancas
                    unidade={mudanca.unidade}
                    modelo={mudanca.modelo}
                    inicial={play.revisao}
                    rascunho={visor}
                    disabled={!!disabled}
                    conferir={(revisao) => decide({ ...play, revisao, fim: null })}
                  />
                ) : (
                  <div className="ct-alternativas">
                    {mudanca.opcoes.map((op, i) => (
                      <button
                        type="button"
                        key={op}
                        disabled={disabled}
                        aria-pressed={play.revisao === i}
                        data-erro={marks.has('ajustar') && play.revisao === i}
                        onClick={() => decide({ ...play, revisao: i, fim: null })}
                      >
                        {play.revisao === i && marks.has('ajustar') && <X aria-hidden />}
                        {op}
                      </button>
                    ))}
                  </div>
                )
              ) : (
                play.revisao != null && (
                  <b>
                    <Check aria-hidden />{' '}
                    {'opcoes' in mudanca
                      ? mudanca.opcoes[play.revisao]
                      : mudanca.unidade === 'R$'
                        ? reais(play.revisao)
                        : (play.revisao / 100).toLocaleString('pt-BR') +
                          (mudanca.unidade === '%'
                            ? '%'
                            : mudanca.unidade === 'mil R$'
                              ? ' mil reais'
                              : ' ' + mudanca.unidade)}
                  </b>
                )
              )}
            </section>
          )}
          {revisar ? null : etapa ? (
            <>
              {mudanca ? (
                <p className={feito ? undefined : 'ct-lembrete'}>{config.depois}</p>
              ) : (
                play.fim !== null && !marks.has('etapa-2') && !feito && <p>{config.depois}</p>
              )}
              <div className="ct-escolhas">
                {config.respostas.map((op, i) => (
                  <button
                    key={op}
                    type="button"
                    disabled={disabled}
                    aria-pressed={play.fim === i}
                    data-erro={marks.has('ajustar') && play.fim === i}
                    onClick={() => decide({ ...play, fim: i })}
                  >
                    {play.fim === i &&
                      (feito ? (
                        <Check aria-hidden />
                      ) : marks.has('ajustar') ? (
                        <X aria-hidden />
                      ) : null)}
                    {op}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <small role="status">
                {demo
                  ? demo === ultimoPasso
                    ? 'Agora experimente.'
                    : t.tipo === 'extrato'
                      ? 'Veja o total mudar e voltar.'
                      : treinoDuplo && demo === 4
                        ? 'As duas peças estão no lugar. Agora o exemplo será desfeito.'
                        : 'Exemplo com outras peças.'
                  : t.tipo === 'extrato'
                    ? 'Toque para incluir ou retirar um valor.'
                    : item !== null
                      ? 'Escolha onde colocar a peça.'
                      : 'Toque na peça e no espaço. Para soltar, toque no espaço de novo.'}
              </small>
              <div className="ct-acoes">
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
                <button
                  type="button"
                  className="ct-confirmar"
                  disabled={!pronto || locked}
                  onClick={() => {
                    selecionar(null)
                    decide({ ...play, confirmou: true, fim: null })
                  }}
                >
                  Conferir
                  <Check aria-hidden />
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
