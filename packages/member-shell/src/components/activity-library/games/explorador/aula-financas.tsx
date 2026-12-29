'use client'
import { ArrowLeft, ArrowRight, Check, Play, X } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { FaiscaFinArt } from '../faisca-fin-art'
import { useFaiscaDrag } from '../faisca-game-kit'
import { type Traco, Tracos } from './a3-comum'
import { BARRACA_LUA, BARRACA_SOL, LUGARES_DA_TRILHA, TRILHA_DA_BOLA } from './aula-financas-arte'
import {
  CADEADO,
  CADEADO_ABERTO,
  CAIXA_FRENTE,
  CAIXA_FRENTE_LISA,
  CAIXA_FUNDO,
  CAIXA_TAMPA,
  CALENDARIO,
  SOIS_DO_CALENDARIO,
  SOL_DO_DIA,
  VAGAS_DA_CAIXA,
} from './aula-financas-caixas-arte'
import type { ExploradorGameProps } from './tipos'
import { useMoverFicha } from './use-mover-ficha'

type Props = ExploradorGameProps<'aula_financas'>
type Cena = Props['config']['cena']
type Escolher = (valor: number, nome: string, arte: ReactNode) => ReactNode
const numeros = [0, 1, 2, 3, 4, 5]
/** Nos lugares pequenos entra só o `rosto`: de corpo inteiro a criança não reconhece quem é. */
function Pessoa({ dede = false, rosto = false }: { dede?: boolean; rosto?: boolean }) {
  return (
    <img
      className="ef-person"
      src={`/ilustra/${dede ? 'dede' : 'debinha'}-flat${rosto ? '-rosto' : ''}.webp`}
      alt=""
      draggable={false}
    />
  )
}
function Icone({ tipo }: { tipo: 'lapis' | 'picole' | 'loja' | 'celular' }) {
  return (
    <svg
      viewBox="0 0 120 110"
      aria-hidden="true"
      className="ef-picture"
      stroke="#142747"
      strokeWidth="4"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none"
    >
      {tipo === 'lapis' && (
        <g transform="rotate(39 60 55)">
          <rect x="44" y="6" width="32" height="77" rx="6" fill="#f58098" />
          <path d="M44 21h32v56L60 102 44 77Z" fill="#ffce49" />
          <path d="M44 77h32L60 102Z" fill="#ffe0bc" />
          <path d="M55 94h10l-5 8Z" fill="#142747" />
          <path d="M44 21h32v10H44z" fill="#aad9ee" />
          <path d="M55 36v34" stroke="#fff5a3" />
        </g>
      )}
      {tipo === 'picole' && (
        <g>
          <rect x="53" y="65" width="14" height="40" rx="7" fill="#dc9352" />
          <rect x="28" y="5" width="64" height="77" rx="24" fill="#ef5a87" />
          <path d="M40 42V28q0-8 7-10" stroke="#ffb2ca" strokeWidth="7" />
          <path d="M79 29v16" stroke="#c03664" strokeWidth="6" />
          <path d="M48 57v1m24-1v1M55 64q5 7 10 0" />
        </g>
      )}
      {tipo === 'loja' && (
        <>
          <path d="M20 34h80v62H20z" fill="#ffce49" />
          <path d="M30 44h60v30H30z" fill="#beefff" />
          <path d="M14 75h92v10H14z" fill="#fb957b" />
          <path d="M20 14h80l12 20H8Z" fill="#fff" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M${20 + 16 * i} 14h16L${8 + 20.8 * (i + 1)} 34v3a10.4 11 0 0 1-20.8 0v-3Z`}
              fill={i % 2 ? '#fff' : '#ff7a6a'}
            />
          ))}
        </>
      )}
      {tipo === 'celular' && (
        <>
          <rect x="30" y="4" width="60" height="102" rx="10" fill="#459aea" />
          <rect x="37" y="17" width="46" height="70" rx="4" fill="#d3f5ff" />
          <path d="M55 96h10M50 52l7 7 14-16" />
        </>
      )}
    </svg>
  )
}
function Fichas({ n, doVideo = false }: { n: number; doVideo?: boolean }) {
  return (
    <span
      className="ef-minis"
      data-n={n}
      role="img"
      aria-label={n === 1 ? 'Uma ficha' : `${n} fichas`}
    >
      {numeros
        .slice(0, n)
        .map((i) =>
          doVideo ? <Arte nome="ficha" key={i} /> : <FaiscaFinArt name="moeda" key={i} />,
        )}
    </span>
  )
}

/** O desenho do vídeo. O fundo fica atrás do que a criança toca. */
function Desenho({ tracos, w, h }: { tracos: readonly Traco[]; w: number; h: number }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="ef-desenho">
      <Tracos tracos={tracos} />
    </svg>
  )
}
const Arte = ({ nome }: { nome: 'lapis' | 'ficha' | 'bola' | 'picole' | 'suco' }) => (
  <img className={`ef-${nome}`} src={`/ilustra/fin-${nome}.webp`} alt="" draggable={false} />
)

/** A barraca com o preço em pé. Na segunda rodada a placa começa virada e mostra o preço novo. */
function Barraca({ qual, preco, virou }: { qual: 'sol' | 'lua'; preco: number; virou: boolean }) {
  return (
    <span className="ef-barraca" data-qual={qual}>
      <Desenho tracos={qual === 'sol' ? BARRACA_SOL : BARRACA_LUA} w={760} h={860} />
      <Arte nome="lapis" />
      <span className="ef-placa" data-virou={virou}>
        <span className="ef-frente">
          {numeros.slice(0, preco).map((i) => (
            <Arte nome="ficha" key={i} />
          ))}
        </span>
        {virou && <span className="ef-verso">?</span>}
      </span>
    </span>
  )
}

const Sol = () => <Desenho tracos={SOL_DO_DIA} w={120} h={120} />

/**
 * A caixa do vídeo da aula 4, em camadas: o fundo com a tampa levantada, o que está dentro e a
 * frente. Fechada, a tampa entra por cima e nada do que está dentro aparece.
 */
function Caixa({
  aberta,
  tranca,
  children,
}: {
  aberta: boolean
  tranca?: 'fechada' | 'abriu'
  children?: ReactNode
}) {
  return (
    <span className="ef-caixa">
      {aberta ? (
        <>
          <Desenho tracos={CAIXA_FUNDO} w={560} h={560} />
          {children}
        </>
      ) : (
        tranca && (
          <span className="ef-calendario">
            <Desenho tracos={CALENDARIO} w={440} h={220} />
            {SOIS_DO_CALENDARIO.map(([x, y], i) => (
              <span
                key={x}
                className="ef-dia"
                data-passou={tranca === 'abriu'}
                style={{ left: `${x / 4.4}%`, top: `${y / 2.2}%`, animationDelay: `${i * 0.6}s` }}
              >
                <Sol />
              </span>
            ))}
          </span>
        )
      )}
      <Desenho tracos={tranca ? CAIXA_FRENTE_LISA : CAIXA_FRENTE} w={560} h={560} />
      {!aberta && (
        <span className="ef-tampa">
          <Desenho tracos={CAIXA_TAMPA} w={560} h={560} />
        </span>
      )}
      {!aberta && tranca && (
        <span className="ef-cadeado" data-sai={tranca === 'abriu'}>
          <Desenho tracos={CADEADO} w={150} h={190} />
        </span>
      )}
      {!aberta && tranca === 'abriu' && (
        <span className="ef-cadeado" data-entra="true">
          <Desenho tracos={CADEADO_ABERTO} w={150} h={190} />
        </span>
      )}
    </span>
  )
}
function Vaga({ de, i, children }: { de: 1 | 3; i: number; children: ReactNode }) {
  const [x, y] = VAGAS_DA_CAIXA[de][i] ?? [280, 236]
  return (
    <span className="ef-vaga" style={{ left: `${x / 5.6}%`, top: `${y / 5.6}%` }}>
      {children}
    </span>
  )
}

const grupos = {
  loja: [5, 0, 3, 'Carteira', 'Loja', 'Pagar'],
  celular: [5, 0, 2, 'Celular', 'Loja', 'Enviar'],
  sobrou: [5, 0, 2, 'Carteira', 'Loja', 'Comparar'],
  caminho: [2, 2, 6, 'Chegaram', 'Trilha da bola', 'Conferir'],
  guardar: [1, 2, 3, 'Debinha', 'Na caixa', 'Guardar'],
} as const

function Transferir({
  props,
  escolha,
  segunda,
  feito,
  cena,
}: {
  props: Props
  escolha: Escolher
  segunda: boolean
  feito: boolean
  cena: keyof typeof grupos
}) {
  const { play, disabled, onPlay, onDecide } = props
  const origemDaFicha = cena === 'guardar' && !props.config.versaoCaixas
  const [total, base, alvo, fonte, destino, verbo] = grupos[cena]
  const [demo, setDemo] = useState(0)
  const { quadro, lembrar } = useMoverFicha()
  // A demonstração usa as duas bandejas reais, sem enviar uma tentativa.
  useEffect(() => {
    if (!demo) return
    const timer = setTimeout(
      () => {
        lembrar(0)
        setDemo(demo === 3 ? 0 : demo + 1)
      },
      demo === 2 ? 1450 : 850,
    )
    return () => clearTimeout(timer)
  }, [demo, lembrar])
  const moved = demo === 2 ? [0] : play.movidas
  const bloqueado = !!demo || disabled || segunda
  function mover(id: number) {
    if (bloqueado) return
    lembrar(id)
    onPlay({
      ...play,
      movidas: moved.includes(id) ? moved.filter((v) => v !== id) : [...moved, id],
      inicio: null,
      fim: null,
    })
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      const id = Number(item)
      if (target === (moved.includes(id) ? 'fonte' : 'destino')) mover(id)
    },
    { pode: (item, alvo) => alvo === (moved.includes(Number(item)) ? 'fonte' : 'destino') },
  )
  const soltas = numeros.slice(0, total).filter((i) => !moved.includes(i))
  function ficha(id: number) {
    const devolver = moved.includes(id)
    const nome = cena === 'celular' ? 'bolinha' : 'ficha'
    return (
      <button
        key={id}
        type="button"
        className="ef-coin"
        data-ficha={id}
        disabled={bloqueado}
        aria-label={`${(devolver ? 'Devolver ' : 'Mover ') + nome} ${id + 1}`}
        {...drag.bind(String(id), bloqueado)}
        onClick={drag.tap(() => mover(id))}
      >
        {cena === 'celular' ? (
          <span className="ef-dot" />
        ) : cena === 'caminho' || cena === 'guardar' ? (
          <Arte nome="ficha" />
        ) : (
          <FaiscaFinArt name="moeda" />
        )}
      </button>
    )
  }
  if (segunda && cena === 'sobrou') {
    const carteira = (produto: 'lapis' | 'picole', quantidade: number) => (
      <>
        <div className="ef-label">
          <FaiscaFinArt name="carteira" />
          <Icone tipo={produto} />
        </div>
        <Fichas n={quantidade} />
      </>
    )
    return (
      <div className="ef-pair ef-saldos">
        {escolha(1, 'Antes', carteira('lapis', 2))}
        {escolha(2, 'Agora', carteira('picole', soltas.length))}
      </div>
    )
  }
  const extra = feito && cena === 'caminho' ? 2 : 0
  const naTrilha = [
    ...numeros
      .slice(0, base)
      .map((i) => ({ id: `b${i}`, arte: <Arte nome="ficha" />, nova: false })),
    ...moved.map((i) => ({ id: `m${i}`, arte: ficha(i), nova: false })),
    ...numeros
      .slice(0, extra)
      .map((i) => ({ id: `n${i}`, arte: <Arte nome="ficha" />, nova: true })),
  ]
  return (
    <>
      <div ref={quadro} className="ef-trays" data-demonstracao={demo}>
        <div className="ef-bin" data-fg-drop="fonte">
          <div className="ef-label">
            {cena === 'guardar' || cena === 'caminho' ? (
              <Pessoa rosto />
            ) : cena === 'celular' ? (
              <Icone tipo="celular" />
            ) : (
              <FaiscaFinArt name="carteira" />
            )}
            {fonte}
            {segunda && cena === 'loja' && <Icone tipo="lapis" />}
            {segunda && cena === 'celular' && <Icone tipo="picole" />}
          </div>
          <div
            className="ef-slots"
            role="group"
            aria-label={`${fonte}, ${soltas.length} ${cena === 'celular' ? 'bolinhas' : 'fichas'}`}
          >
            {soltas.map(ficha)}
            {!soltas.length && <span className="ef-empty">0</span>}
          </div>
        </div>
        {cena === 'caminho' ? (
          <div
            className="ef-trilha"
            data-fg-drop="destino"
            role="group"
            aria-label={`${destino}, ${naTrilha.length} de ${alvo} fichas`}
          >
            <Desenho tracos={TRILHA_DA_BOLA} w={800} h={480} />
            {naTrilha.map(({ id, arte, nova }, i) => {
              const [x, y] = LUGARES_DA_TRILHA[i] ?? [0, 0]
              return (
                <span
                  key={id}
                  className={nova ? 'ef-lugar fg-pop' : 'ef-lugar'}
                  style={{ left: `${x / 8}%`, top: `${y / 4.8}%` }}
                >
                  {arte}
                </span>
              )
            })}
            <span className="ef-chegada" data-chegou={feito}>
              <Arte nome="bola" />
            </span>
          </div>
        ) : cena === 'guardar' ? (
          <div
            className="ef-guarda"
            data-fg-drop="destino"
            role="group"
            aria-label={
              segunda && !feito && !origemDaFicha
                ? `${destino}, com a tampa fechada`
                : `${destino}, ${base + moved.length} de ${alvo} fichas`
            }
          >
            <Caixa aberta={!segunda || feito || origemDaFicha}>
              {numeros.slice(0, base).map((i) => (
                <Vaga de={3} i={i} key={`b${i}`}>
                  <Arte nome="ficha" />
                </Vaga>
              ))}
              <Vaga de={3} i={base}>
                {moved.length ? moved.map(ficha) : <span className="ef-hole" />}
              </Vaga>
            </Caixa>
          </div>
        ) : (
          <div className="ef-bin" data-fg-drop="destino">
            <div className="ef-label">
              {cena === 'loja' && !segunda ? (
                <Icone tipo="lapis" />
              ) : cena === 'celular' && !segunda ? (
                <Icone tipo="picole" />
              ) : cena === 'sobrou' ? (
                <Icone tipo="picole" />
              ) : (
                <Icone tipo="loja" />
              )}
              {destino}
            </div>
            <div
              className="ef-slots"
              role="group"
              aria-label={`${destino}, ${base + moved.length} de ${alvo} ${cena === 'celular' ? 'bolinhas' : 'fichas'}`}
            >
              {numeros.slice(0, base).map((i) => (
                <span className="ef-saved" key={`b${i}`}>
                  <FaiscaFinArt name="moeda" />
                </span>
              ))}
              {moved.map(ficha)}
              {numeros.slice(0, Math.max(0, alvo - moved.length - base)).map((i) => (
                <span key={`v${i}`} className="ef-hole" />
              ))}
            </div>
          </div>
        )}
      </div>
      {!segunda ? (
        <div className="ef-actions">
          {!moved.length || demo ? (
            <button
              type="button"
              className="ef-demo"
              disabled={disabled}
              onClick={() => {
                if (demo === 2) lembrar(0)
                setDemo(demo ? 0 : 1)
              }}
            >
              {demo ? <X /> : <Play />}
              {demo ? 'Parar' : 'Ver como'}
            </button>
          ) : null}
          {demo ? (
            <span role="status">
              {demo === 1
                ? cena === 'celular'
                  ? 'Observe uma bolinha.'
                  : 'Observe uma ficha.'
                : demo === 2
                  ? 'Ela foi para lá.'
                  : 'E voltou!'}
            </span>
          ) : (
            <button
              type="button"
              className="ef-send"
              disabled={disabled || !moved.length}
              onClick={() => (onDecide ?? onPlay)({ ...play, inicio: moved.length })}
            >
              <Check />
              {verbo}
            </button>
          )}
        </div>
      ) : (
        <div className="ef-pair" data-compact="true">
          {origemDaFicha ? (
            <>
              {escolha(1, 'Debinha', <Pessoa rosto />)}
              {escolha(
                2,
                'Caixa',
                <img
                  className="ef-picture"
                  src="/ilustra/fin-guardar.webp"
                  alt=""
                  draggable={false}
                />,
              )}
            </>
          ) : (
            (cena === 'celular' ? [1, 2, 3] : [2, 3, 4]).map((n) =>
              escolha(
                n,
                String(n),
                cena === 'celular' ? (
                  <span className="ef-minis">
                    {numeros.slice(0, n).map((i) => (
                      <span key={i} className="ef-mark" />
                    ))}
                  </span>
                ) : (
                  <Fichas n={n} doVideo={cena === 'caminho' || cena === 'guardar'} />
                ),
              ),
            )
          )}
        </div>
      )}
    </>
  )
}

function CarteiraEmprestimo({ comFicha }: { comFicha: boolean }) {
  return (
    <span
      className="ef-carteira"
      role="img"
      aria-label={comFicha ? 'Carteira com uma ficha' : 'Carteira vazia'}
    >
      <img src="/ilustra/fin-vazia.webp" alt="" draggable={false} />
      {comFicha && <Arte nome="ficha" />}
    </span>
  )
}

function Comparar({
  cena,
  segunda,
  feito,
  escolha,
}: {
  cena: Cena
  segunda: boolean
  feito: boolean
  escolha: Escolher
}) {
  const bola = <FaiscaFinArt name="bola" />
  const lapis = <Icone tipo="lapis" />
  const pessoa = <Pessoa />
  const rosto = <Pessoa rosto />
  const desenho = (nome: 'estrela' | 'feira' | 'solzinho' | 'chuvinha', alt: string) => (
    <img className="ef-picture" src={`/ilustra/fin-${nome}.webp`} draggable={false} alt={alt} />
  )
  const cartao = desenho('estrela', 'Cartão com estrela')
  const feira = desenho('feira', 'Feira dos cartões')

  const dupla = (esquerda: ReactNode, direita: ReactNode) => (
    <div className="ef-pair" key={segunda ? 'depois' : 'antes'}>
      {esquerda}
      {direita}
    </div>
  )
  const barraca = (id: number, nome: 'Sol' | 'Lua', preco: number) =>
    escolha(
      id,
      nome,
      <Barraca qual={nome === 'Sol' ? 'sol' : 'lua'} preco={preco} virou={segunda} />,
    )
  const governo = (
    <img
      className="ef-picture"
      src="/ilustra/fin-governo.webp"
      draggable={false}
      alt="Prédio azul do governo"
    />
  )
  switch (cena) {
    case 'desenho':
      return (
        <>
          <div className="ef-summary">
            {rosto}
            {segunda ? (
              <>
                <img className="ef-mission" src="/ilustra/fin-gol.webp" alt="Gol no quintal" />
                {feito ? bola : <Pessoa dede rosto />}
              </>
            ) : (
              <img
                className="ef-mission"
                src="/ilustra/fin-casa.webp"
                alt="Desenho de uma casa sem telhado"
              />
            )}
          </div>
          {dupla(escolha(1, 'Lápis', lapis), escolha(2, 'Bola', bola))}
        </>
      )
    case 'precos':
      return dupla(barraca(1, 'Sol', segunda ? 4 : 2), barraca(2, 'Lua', 3))
    case 'prazo': {
      const guardada = (
        <Vaga de={1} i={0}>
          <Arte nome="ficha" />
        </Vaga>
      )
      return (
        <>
          <div className="ef-summary ef-pedido">
            {rosto}
            <Arte nome={segunda ? 'suco' : 'picole'} />
            {!segunda && <Sol />}
          </div>
          {dupla(
            escolha(
              1,
              segunda ? 'Ficou vazia' : 'Abre hoje',
              <Caixa aberta>{!segunda && guardada}</Caixa>,
            ),
            escolha(
              2,
              segunda ? 'Cadeado abriu' : 'Em três dias',
              <Caixa aberta={feito} tranca={segunda ? 'abriu' : 'fechada'}>
                {guardada}
              </Caixa>,
            ),
          )}
        </>
      )
    }
    case 'devolver':
      return (
        <>
          <div className="ef-summary">
            {segunda ? (
              <>
                <ArrowLeft size={40} /> Devolver
              </>
            ) : (
              <>
                Emprestar <ArrowRight size={40} />
              </>
            )}
          </div>
          {dupla(
            escolha(
              1,
              'Debinha',
              <>
                {pessoa}
                <CarteiraEmprestimo comFicha={!segunda || feito} />
              </>,
            ),
            escolha(
              2,
              'Dedé',
              <>
                <Pessoa dede />
                <CarteiraEmprestimo comFicha={segunda && !feito} />
              </>,
            ),
          )}
        </>
      )
    case 'governo':
      // A segunda pergunta ainda é sobre quem recebeu. A volta só ocorre depois.
      return (
        <>
          <div
            className="ef-summary"
            role="img"
            aria-label="Debinha envia duas fichas para o prédio azul do governo"
          >
            {rosto}
            <Fichas n={2} doVideo />
            <ArrowRight size={40} />
            {governo}
          </div>
          {segunda
            ? dupla(escolha(1, 'Governo', governo), escolha(2, 'Debinha', pessoa))
            : dupla(
                escolha(
                  1,
                  'Caixa',
                  <img
                    className="ef-picture"
                    src="/ilustra/fin-guardar.webp"
                    alt=""
                    draggable={false}
                  />,
                ),
                escolha(2, 'Governo', governo),
              )}
        </>
      )
    case 'valor':
      return (
        <>
          <div className="ef-summary">
            Antes{cartao}
            <Fichas n={5} doVideo />
          </div>
          {dupla(
            escolha(
              1,
              '6',
              <>
                {desenho('solzinho', 'Sol')}
                <Fichas n={6} doVideo />
              </>,
            ),
            escolha(
              2,
              '4',
              <>
                {desenho('chuvinha', 'Chuva')}
                <Fichas n={4} doVideo />
              </>,
            ),
          )}
        </>
      )
    case 'feira':
      return (
        <>
          <div className="ef-summary">
            {rosto}
            {feira}
            <Pessoa dede rosto />
          </div>
          {dupla(escolha(1, 'Cartão', cartao), escolha(2, 'Feira', feira))}
        </>
      )
  }
}

export function AulaFinancas(props: Props) {
  const { play, config, marks, disabled, onDecide, onPlay } = props
  const { cena } = config
  const segunda = marks.has('etapa-2') || (play.fim !== null && !marks.has('ajustar'))
  const feito = marks.has('concluida')
  const escolha: Escolher = (v, nome, arte) => {
    const marcado = (segunda ? play.fim : play.inicio) === v && (feito || marks.has('ajustar'))
    return (
      <button
        type="button"
        key={v}
        disabled={disabled}
        aria-label={nome}
        aria-description={
          cena === 'valor'
            ? v === 1
              ? 'Sol, seis fichas'
              : 'Chuva, quatro fichas'
            : cena === 'precos'
              ? `Lápis por ${v === 2 ? 3 : segunda ? 4 : 2} fichas`
              : cena === 'sobrou'
                ? v === 1
                  ? 'Lápis. Sobraram duas fichas.'
                  : 'Picolé. Sobraram três fichas.'
                : cena === 'prazo' && config.versaoCaixas === 2
                  ? v === 1
                    ? segunda
                      ? 'Caixa aberta, sem ficha.'
                      : 'Caixa aberta, com uma ficha.'
                    : segunda
                      ? 'Os três sóis passaram.'
                      : 'Caixa com cadeado. Abre depois de três sóis.'
                  : undefined
        }
        aria-pressed={marcado}
        className="ef-choice"
        data-erro={marcado && marks.has('ajustar')}
        onClick={() =>
          (onDecide ?? onPlay)(segunda ? { ...play, fim: v } : { ...play, inicio: v, fim: null })
        }
      >
        {arte}
        <span>{nome}</span>
        {marcado &&
          (marks.has('ajustar') ? (
            <X className="ef-check" />
          ) : feito ? (
            <Check className="ef-check" />
          ) : null)}
      </button>
    )
  }
  return (
    <div className="ef-scene" data-cena={cena}>
      {cena === 'loja' ||
      cena === 'celular' ||
      cena === 'caminho' ||
      cena === 'guardar' ||
      cena === 'sobrou' ? (
        <Transferir props={props} cena={cena} segunda={segunda} feito={feito} escolha={escolha} />
      ) : cena === 'prazo' && !config.versaoCaixas ? (
        <>
          <div className="ef-summary">{segunda ? 'Passaram três dias' : 'Preciso amanhã'}</div>
          <div className="ef-pair" key={segunda ? 'depois' : 'antes'}>
            {escolha(1, segunda ? 'Aberta desde o início' : 'Abre hoje', <Caixa aberta />)}
            {escolha(
              2,
              segunda ? 'Já abriu' : 'Em três dias',
              <Caixa aberta={segunda} tranca="fechada" />,
            )}
          </div>
        </>
      ) : (
        <Comparar cena={cena} segunda={segunda} feito={feito} escolha={escolha} />
      )}
    </div>
  )
}
