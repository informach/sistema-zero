import { SONORA } from '@sistemazero/core/activity-games/sonora'
import { Botao, BotaoDeDesenho, useLargura } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import {
  ArrowUpFromLine,
  AudioLines,
  Bot,
  Bubbles,
  ChevronLeft,
  ChevronRight,
  Coins,
  Drum,
  Headphones,
  Minus,
  Music,
  Music2,
  Plus,
  SlidersHorizontal,
  Star,
  Trash2,
  Volume2,
  WandSparkles,
  Zap,
} from 'lucide-react'
import { memo, useEffect, useRef, useState } from 'react'
import { Espaco } from './arte'
import { EscolherSom } from './escolha'
import {
  canais,
  duracao,
  duracaoMaxima,
  efeitos,
  mudarDuracao,
  notas,
  paleta,
  tambores,
  tipos,
} from './motor.js'

/** Na ordem dos canais do motor: Melodia, Ritmo, Efeitos, Baixo e a Mixagem. */
export const ICONES = [Music, Drum, WandSparkles, AudioLines, SlidersHorizontal]
export const ICONES_DOS_EFEITOS = [ArrowUpFromLine, Coins, Zap, Bubbles, Star, Bot]
/** A letra do teclado que toca cada som. */
export const TECLAS = 'asdfghjk'
const TONS_DAS_PISTAS = ['#1b5cf3', '#c8246f', '#6d3bf5', '#0e7c86']
/** Do Construtor em diante, tambores e efeitos têm as seis cores da grade. */
const CORES_DA_GRADE = [5, 0, 1, 6, 3, 4].map((i) => paleta[i])
/** Os tons em que a letra escura ficaria apagada, mais claros. */
const CLAROS = {
  '#8452ec': '#b39bff',
  '#2586f5': '#5ba8ff',
  '#f04858': '#ff7a83',
  '#ed52a3': '#ff86c4',
}
const comLetra = (cor) => CLAROS[cor] ?? cor

export const corDoSom = (sequencia, i) => (sequencia ? paleta[i] : CORES_DA_GRADE[i])
export const sonsDoCanal = (canal) => (canal === 1 ? tambores : canal === 2 ? efeitos : notas)
export const iconeDoSom = (canal, i) =>
  canal === 1 ? Drum : canal === 2 ? ICONES_DOS_EFEITOS[i] : Music2
/** O segundo Dó é o agudo. */
const comSeta = (canal, n) =>
  sonsDoCanal(canal)[n] + ((canal === 0 || canal === 3) && n === 7 ? ' ↑' : '')
const dito = (canal, n) =>
  sonsDoCanal(canal)[n] + ((canal === 0 || canal === 3) && n === 7 ? ' agudo' : '')

/** As notas ou os sons na altura e o tempo na largura. Cada casa tem o tamanho do dedo. */
export function Grade({
  demo,
  p,
  canal,
  parte,
  play,
  editar,
  ouvir,
  fx,
  selecionar,
  pagina,
  compacto,
  casa,
  escolher,
}) {
  const ehNota = canal === 0 || canal === 3
  const sons = sonsDoCanal(canal)
  const valores = p.partes[parte][tipos[canal]]
  const [pedido, pedir] = useState(null)
  const gesto = useRef(null)
  const mouse = useRef(false)
  const hoje = play.pos >= 0 && Math.floor(play.pos / 16) === parte ? play.pos % 16 : -1
  const vezes = compacto ? 8 : 16
  const passos = Array.from({ length: vezes }, (_, i) => i + (compacto ? pagina * 8 : 0))
  const b = p.partes[parte]
  const [arraste, arrastar] = useState(null)
  // Índice das casas cobertas. Durante o gesto, só a prévia muda.
  const inicio = new Map()
  for (const x of valores) {
    const d = arraste?.x === x ? arraste.d : (duracao(b, canal, x) ?? 1)
    for (let i = 0; i < d; i++) inicio.set(x + 8 * i, x)
  }
  function marca(n, t, colocar = true, arrasta = false) {
    const x = n + t * 8
    const anterior = inicio.get(x)
    if (ehNota && anterior !== undefined) {
      if (!arrasta) escolher(anterior)
      return
    }
    if (canal === 2 && colocar && !arrasta && anterior === undefined) {
      const mesmos = valores.filter((v) => v >> 3 === t)
      if (mesmos.length) {
        gesto.current = null
        play.parar()
        ouvir(canal, n)
        pedir({
          onde: `no passo ${t + 1}`,
          novo: sons[n],
          antes: mesmos.map((v) => ({ id: v, nome: sons[v % 8] })),
          aplicar: (antigo) => {
            selecionar(n)
            editar((q) => {
              const a = q.partes[parte]
              a.fx = [...a.fx.filter((v) => v !== antigo), x]
            })
          },
        })
        return
      }
    }
    if (canal === 2) selecionar(n)
    if (!arrasta) escolher(ehNota ? x : null)
    if (colocar && !play.tocando) ouvir(canal, n)
    editar((q) => {
      const b = q.partes[parte]
      const k = tipos[canal]
      if (colocar && !b[k].includes(x)) {
        b[k].push(x)
        if (ehNota) mudarDuracao(b, canal, x, 1)
      }
      if (!colocar) b[k] = b[k].filter((y) => y !== x)
    }, arrasta)
  }
  function iniciar(e, x) {
    if (e.button !== 0) return
    e.stopPropagation()
    // A alça pode sair da casa inicial. O clique sintetizado ao soltar não é outro toque.
    mouse.current = true
    play.parar()
    escolher(x)
    const botao = e.currentTarget.closest('button')
    botao.setPointerCapture(e.pointerId)
    arrastar({
      x,
      origem: e.clientX,
      largura: botao.getBoundingClientRect().width,
      d: duracao(b, canal, x) ?? 1,
    })
  }
  function redimensionar(e, soltou) {
    if (!arraste || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const { x, origem, largura } = arraste
    const d = Math.max(
      1,
      Math.min(
        duracaoMaxima(b, canal, x),
        (duracao(b, canal, x) ?? 1) + Math.round((e.clientX - origem) / largura),
      ),
    )
    if (!soltou) {
      if (d !== arraste.d) arrastar({ ...arraste, d })
      return
    }
    arrastar(null)
    if (d !== (duracao(b, canal, x) ?? 1)) editar((q) => mudarDuracao(q.partes[parte], canal, x, d))
  }
  useEffect(() => {
    const off = () => {
      gesto.current = null
    }
    window.addEventListener('pointerup', off)
    window.addEventListener('pointercancel', off)
    return () => {
      window.removeEventListener('pointerup', off)
      window.removeEventListener('pointercancel', off)
    }
  }, [])
  function navegar(e, r, i) {
    const dir = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    }[e.key]
    if (!dir) return
    e.preventDefault()
    e.currentTarget
      .closest('.son-grade')
      .querySelector(`[data-casa="${r + dir[0]}-${i + dir[1]}"]`)
      ?.focus()
  }
  return (
    <div
      className="son-grade"
      data-canal={tipos[canal]}
      style={{ '--son-passos': vezes, '--son-linhas': sons.length }}
    >
      <EscolherSom pedido={pedido} fechar={() => pedir(null)} />
      <span className="son-grade__titulo">{ehNota ? 'Notas' : 'Sons'}</span>
      {passos.map((t) => (
        <button
          type="button"
          key={t}
          className="son-passo"
          data-demo={demo === t || undefined}
          data-agora={t === hoje || undefined}
          aria-label={`Tocar a partir do passo ${t + 1}`}
          onClick={() => play.comecar(parte * 16 + t)}
        >
          {t + 1}
        </button>
      ))}
      {sons.map((_, r) => {
        const n = ehNota ? sons.length - 1 - r : r
        const nome = comSeta(canal, n)
        const Icone = iconeDoSom(canal, n)
        return (
          <div
            className="son-linha"
            key={nome}
            style={{ '--cor': ehNota ? paleta[n] : corDoSom(false, n) }}
          >
            <button
              type="button"
              className="son-nome"
              data-soando={inicio.has(hoje * 8 + n) || undefined}
              data-escolhida={(casa !== undefined && casa % 8 === n) || undefined}
              aria-pressed={canal === 2 ? fx === n : undefined}
              onClick={() => {
                if (canal === 2) selecionar(n)
                ouvir(canal, n)
              }}
              aria-label={`Ouvir ${dito(canal, n)}`}
              title={`Tecla ${TECLAS[n].toUpperCase()}`}
            >
              {ehNota ? <i /> : <Icone aria-hidden="true" />}
              <span>{nome}</span>
            </button>
            {passos.map((t, i) => {
              const x = t * 8 + n
              const dono = inicio.get(x)
              const ativa = dono !== undefined
              const fim = ativa && inicio.get(x + 8) !== dono
              return (
                <button
                  type="button"
                  key={t}
                  data-casa={`${r}-${i}`}
                  aria-label={`${dito(canal, n)}, passo ${t + 1}`}
                  aria-pressed={ativa}
                  className="son-casa"
                  data-selecionada={(ativa && dono === casa) || undefined}
                  data-continua={(ativa && dono !== x) || undefined}
                  data-longa={(ativa && !fim) || undefined}
                  onPointerMove={(e) => redimensionar(e, false)}
                  onPointerUp={(e) => redimensionar(e, true)}
                  onPointerCancel={() => arrastar(null)}
                  data-demo={demo === t || undefined}
                  data-agora={t === hoje || undefined}
                  data-tocando={(ativa && inicio.get(hoje * 8 + n) === dono) || undefined}
                  data-linha={(casa !== undefined && casa % 8 === n) || undefined}
                  data-par={Math.floor(t / 4) % 2 ? '' : undefined}
                  onClick={(e) => {
                    if (!e.detail || !mouse.current) marca(n, t, !ativa)
                    mouse.current = false
                  }}
                  onPointerDown={(e) => {
                    mouse.current = e.pointerType === 'mouse'
                    if (!mouse.current || e.button !== 0) return
                    if (!ativa || !ehNota)
                      gesto.current = { add: !ativa, seen: new Set([n + 8 * t]) }
                    marca(n, t, !ativa)
                  }}
                  onPointerEnter={(e) => {
                    const g = gesto.current
                    if (g && e.buttons === 1 && !g.seen.has(n + 8 * t)) {
                      g.seen.add(n + t * 8)
                      marca(n, t, g.add, true)
                    }
                  }}
                  onKeyDown={(e) => navegar(e, r, i)}
                >
                  <span>
                    {dono === x ? <Icone aria-hidden="true" strokeWidth={2.8} /> : null}
                    {ehNota && fim && (
                      <i
                        className="son-alca"
                        aria-hidden="true"
                        onPointerDown={(e) => iniciar(e, dono)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

/** Da Faísca e do Explorador: as barras coloridas no espaço e a sequência embaixo. */
export function Brinquedo({
  p,
  canal,
  play,
  adicionar,
  b,
  visitar,
  flash,
  alvo,
  escolha,
  pagina,
  pag,
  trocar,
  detalhe,
}) {
  const cabem = SONORA[p.band].sequencia
  const [ref, w] = useLargura()
  const max = Math.max(2, Math.floor((w - (w >= 610 ? 136 : 74)) / 52))
  const porPagina = Math.ceil(cabem / Math.ceil(cabem / max))
  const inicio = Math.floor(pagina / porPagina) * porPagina
  const passos = Array.from({ length: Math.min(porPagina, cabem - inicio) }, (_, i) => inicio + i)
  return (
    <>
      <div className="son-palco">
        <Espaco playing={play.tocando} />
        <div className="son-barras" data-sons={sonsDoCanal(canal).length}>
          {sonsDoCanal(canal).map((_, i) => {
            const Icone = iconeDoSom(canal, i)
            return (
              <button
                type="button"
                key={paleta[i]}
                className="son-barra"
                data-flash={flash === i || undefined}
                data-soando={b[tipos[canal]].includes(play.pos * 8 + i) || undefined}
                style={{ '--cor': comLetra(paleta[i]), '--son-lugar': i }}
                onClick={() => adicionar(canal, i)}
                aria-label={`Pôr ${dito(canal, i)}`}
              >
                <Icone aria-hidden="true" strokeWidth={2.8} />
                {comSeta(canal, i)}
                {canal !== 0 && (
                  <i className="maisPalco">
                    <Plus size={15} strokeWidth={3} />
                  </i>
                )}
              </button>
            )
          })}
        </div>
      </div>
      {detalhe}
      <section aria-label="Minha sequência" className="son-sequencia">
        <div className="kz-linha">
          <h2 className="kz-nome">Minha sequência</h2>
          <Dizer
            frases={[
              'Minha sequência.',
              'Escolha uma casa e toque em um som para colocar ou trocar. Para apagar, escolha Tirar.',
            ]}
            rotulo="Ouvir como editar"
          />
          <span className="kz-apoio kz-solto destino" aria-live="polite">
            {alvo === undefined
              ? 'Escolha uma casa'
              : (escolha !== null && b[tipos[canal]].some((x) => x >> 3 === alvo)
                  ? 'Trocar'
                  : 'Pôr') +
                ' · Casa ' +
                (alvo + 1)}
          </span>
        </div>
        {porPagina < cabem && (
          <div className="son-folhas">
            <BotaoDeDesenho
              icone={ChevronLeft}
              rotulo="Casas anteriores"
              disabled={!inicio}
              onClick={() => pag(inicio - 1)}
            />
            Casas {inicio + 1} a {inicio + passos.length}
            <BotaoDeDesenho
              icone={ChevronRight}
              rotulo="Próximas casas"
              disabled={inicio + porPagina >= cabem}
              onClick={() => pag(inicio + porPagina)}
            />
          </div>
        )}
        <div className="son-camadas" ref={ref} style={{ '--son-colunas': passos.length }}>
          <span />
          {passos.map((t) => (
            <button
              type="button"
              key={t}
              className="son-passo"
              aria-label={`Escolher casa ${t + 1} de ${canais[canal]}`}
              data-agora={t === play.pos || undefined}
              onClick={() => visitar(canal, t)}
            >
              {t + 1}
            </button>
          ))}
          {tipos.slice(0, 3).map((k, c) => {
            const Icone = ICONES[c]
            return (
              <div className="son-linha" key={k} style={{ '--tom': TONS_DAS_PISTAS[c] }}>
                <button
                  type="button"
                  className="son-faixa"
                  aria-label={`Editar ${canais[c]}`}
                  aria-pressed={c === canal}
                  onClick={() => trocar(c)}
                >
                  <Icone aria-hidden="true" />
                  <span>{canais[c]}</span>
                </button>
                {passos.map((t) => {
                  const x = b[k].find((x) => x >> 3 === t)
                  const n = x % 8
                  const Som = iconeDoSom(c, n)
                  const tem = x !== undefined
                  return (
                    <button
                      key={t}
                      type="button"
                      className="son-guardado"
                      aria-label={`${canais[c]}, casa ${t + 1}, ${tem ? dito(c, n) : 'vazia'}`}
                      aria-pressed={c === canal && escolha === t}
                      data-alvo={(c === canal && alvo === t) || undefined}
                      data-agora={t === play.pos || undefined}
                      data-vazio={!tem || undefined}
                      style={{ '--cor': comLetra(paleta[n]) }}
                      onClick={() => visitar(c, t)}
                    >
                      {!tem ? (
                        <Plus aria-hidden="true" />
                      ) : c === 0 ? (
                        <>
                          <Music2 aria-hidden="true" />
                          {comSeta(c, n)}
                          <i
                            style={{
                              width: `${(duracao(b, c, x) ?? 1) * 23}%`,
                            }}
                          />
                        </>
                      ) : (
                        <Som aria-hidden="true" />
                      )}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </section>
    </>
  )
}

export function Detalhe({ p, b, canal, casa, ajustarNota, ouvir }) {
  const pequena = SONORA[p.band].sequencia
  const nota = canal === 0 || canal === 3
  const d = duracao(b, canal, casa) ?? 1
  const opcoes =
    p.band === 'faisca'
      ? [
          [1, 'Curtinha'],
          [3, 'Comprida'],
        ]
      : [
          [1, 'Curta'],
          [2, 'Média'],
          [3, 'Longa'],
        ]
  return (
    <section aria-label="Editar som" className="kz-carta son-cartao son-detalhe">
      <div className="kz-linha">
        <b className="kz-nome">
          {comSeta(canal, casa % 8)} · {pequena ? 'Casa' : 'Passo'} {(casa >> 3) + 1}
        </b>
        <BotaoDeDesenho icone={Volume2} rotulo="Ouvir este som" onClick={ouvir} />
      </div>
      {nota && (
        <div className="son-duracao">
          {pequena ? (
            opcoes.map(([valor, nome], i) => (
              <button
                type="button"
                className="son-ficha"
                key={nome}
                aria-pressed={d === valor && duracao(b, canal, casa) !== undefined}
                onClick={() => ajustarNota(valor)}
              >
                <i style={{ width: (i + 1) * 14 }} />
                {nome}
              </button>
            ))
          ) : (
            <>
              <BotaoDeDesenho
                icone={Minus}
                rotulo="Encurtar nota"
                disabled={d <= 1}
                onClick={() => ajustarNota(d - 1)}
              />
              <b>
                {d} {d === 1 ? 'passo' : 'passos'}
              </b>
              <BotaoDeDesenho
                icone={Plus}
                rotulo="Alongar nota"
                disabled={d >= duracaoMaxima(b, canal, casa)}
                onClick={() => ajustarNota(d + 1)}
              />
            </>
          )}
        </div>
      )}
      <Botao papel="outro" icone={Trash2} onClick={() => ajustarNota()}>
        Tirar
      </Botao>
    </section>
  )
}
/** Uma régua de arrastar, com 44 pontos de altura para o dedo. */
export function Regua({ rotulo, valor, min = 0, max = 100, passo = 1, diz, onMudar }) {
  const texto = diz ?? String(valor)
  return (
    <div className="son-regua">
      <span>
        {rotulo}
        <b>{texto}</b>
      </span>
      <Trilho
        rotulo={rotulo}
        valor={valor}
        min={min}
        max={max}
        passo={passo}
        diz={texto}
        onMudar={onMudar}
      />
    </div>
  )
}
export function Trilho({ rotulo, valor, min = 0, max = 100, passo = 1, diz, onMudar }) {
  return (
    <input
      type="range"
      className="son-trilho"
      style={{ '--son-cheio': `${((valor - min) / (max - min)) * 100}%` }}
      min={min}
      max={max}
      step={passo}
      value={valor}
      aria-label={rotulo}
      aria-valuetext={diz}
      onChange={(e) => onMudar(+e.target.value)}
    />
  )
}

const lado = (pan) => (pan ? `${pan < 0 ? 'Esquerda' : 'Direita'} ${Math.abs(pan)}%` : 'Centro')

/** Na horizontal, cada parte mantém seus próprios passos. */
const NotasDaParte = memo(function NotasDaParte({ b, i }) {
  return b[tipos[i]].map((x) => (
    <rect
      key={x}
      x={10 * (x >> 3)}
      y={42 - 6 * (x % 8)}
      width={10 * (duracao(b, i, x) ?? 1) - 1}
      height="5"
      rx="2"
    />
  ))
})
function ParteDaPista({ b, i, j, ir, agora }) {
  return (
    <button
      className="son-ficha son-trecho"
      type="button"
      data-agora={agora >= 0 || undefined}
      aria-label={`Editar ${canais[i]}, parte ${'ABCDEFGH'[j]}`}
      onClick={() => ir(i, j)}
    >
      {'ABCDEFGH'[j]}
      <svg aria-hidden="true" viewBox="0 0 160 48" preserveAspectRatio="none">
        <NotasDaParte b={b} i={i} />
        {agora >= 0 && <rect x={agora * 10} width="10" height="48" opacity=".35" />}
      </svg>
    </button>
  )
}
export function Mixagem({ p, editar, ir, parte, solo, setSolo, play }) {
  const { baixo, mixagem } = SONORA[p.band]
  return (
    <div className="son-mixagem">
      <div className="son-mixagem__pistas">
        {canais.slice(0, baixo ? 4 : 3).map((nome, i) => {
          const Icone = ICONES[i]
          return (
            <section key={nome} aria-label={nome} style={{ '--cor': TONS_DAS_PISTAS[i] }}>
              <button type="button" className="son-mixagem__nome" onClick={() => ir(i, parte)}>
                <Icone aria-hidden="true" />
                <span className="kz-nome">{nome}</span>
                <ChevronRight aria-hidden="true" />
              </button>
              <div className="son-trechos">
                {p.partes.map((b, j) => (
                  <ParteDaPista
                    key={'ABCDEFGH'[j]}
                    {...{ b, i, j, ir }}
                    agora={Math.floor(play.pos / 16) === j ? play.pos % 16 : -1}
                  />
                ))}
              </div>
              {!mixagem ? (
                <BotaoDeDesenho
                  icone={Headphones}
                  rotulo={`Ouvir só ${nome}`}
                  aria-pressed={solo === i}
                  onClick={() => setSolo(solo === i ? -1 : i)}
                />
              ) : (
                <div className="son-mesa-mix">
                  <Regua
                    rotulo="Volume"
                    valor={p.vol[i]}
                    diz={`${p.vol[i]}%`}
                    onMudar={(v) => editar((q) => (q.vol[i] = v))}
                  />
                  <Regua
                    rotulo="Pan"
                    min={-100}
                    valor={p.pan[i]}
                    diz={lado(p.pan[i])}
                    onMudar={(v) => editar((q) => (q.pan[i] = v))}
                  />
                  <div className="son-mixagem__modos">
                    <button
                      type="button"
                      className="son-ficha"
                      aria-pressed={p.mudo[i]}
                      onClick={() => editar((q) => (q.mudo[i] = !q.mudo[i]))}
                    >
                      Mudo
                    </button>
                    <button
                      type="button"
                      className="son-ficha"
                      aria-pressed={p.solo === i}
                      onClick={() =>
                        editar((q) => {
                          q.solo = q.solo === i ? -1 : i
                          q.mudo[i] = false
                        })
                      }
                    >
                      Solo
                    </button>
                  </div>
                </div>
              )}
            </section>
          )
        })}
      </div>
      {mixagem && (
        <div className="son-balanco">
          <b>Balanço</b>
          <Trilho
            rotulo="Balanço"
            max={42}
            valor={p.swing}
            diz={`${p.swing}%`}
            onMudar={(v) => editar((q) => (q.swing = v))}
          />
          <b>{p.swing}%</b>
        </div>
      )}
    </div>
  )
}
