import { Botao, BotaoDeDesenho as Icone, Ladrilho } from '@sistemazero/ui/kids'
import {
  ArrowUpFromLine,
  AudioLines,
  Bomb,
  Bot,
  Bubbles,
  Coins,
  CopyPlus,
  Download,
  Ellipsis,
  Grid2x2,
  Minus,
  Music,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Square,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  efeito,
  emBranco,
  iniciais,
  limitar,
  listaDeSons,
  modelo,
  modos,
  nomeLivre,
  nomes,
  nova,
  ondas,
  renderizar,
  valor,
} from './efeitos'
import { paleta, SR } from './motor.js'
import { id, note, sound, wav } from './musica'
import { useVinculo } from './vinculo'

const icons = [ArrowUpFromLine, Coins, Zap, Bubbles, Star, Bot, Bomb, Plus]
// A mesma ordem das cores da grade do Sonora, estendida aos dois novos sons.
const coresDosSons = [5, 0, 1, 6, 3, 4, 2, 7].map((i) => paleta[i])
const paths = [
  'M1 13Q7 -6 13 13T25 13',
  'M1 21V5H13V21H25V5',
  'M1 21L12 5V21L24 5V21',
  'M1 21L7 5L19 21L25 5',
  'M1 13L4 8L7 18L10 3L13 21L16 8L19 16L22 5L25 13',
]
function Campo({ valor, min, max, set, nome }) {
  const [texto, T] = useState(null)
  function aplicar(e) {
    const n = e.target.valueAsNumber
    if (Number.isFinite(n) && n !== valor) set(limitar(Math.round(n), min, max))
    T(null)
  }
  return (
    <input
      type="number"
      aria-label={nome}
      min={min}
      max={max}
      value={texto ?? Math.round(valor)}
      onChange={(e) => T(e.target.value)}
      onBlur={aplicar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.target.blur()
      }}
    />
  )
}
function Regua({ nome, valor, set, semNumero }) {
  return (
    <div className="son-regua">
      <span>
        {nome}
        {!semNumero && <b>{valor}%</b>}
      </span>
      <input
        type="range"
        aria-label={nome}
        className="son-trilho"
        style={{ '--son-cheio': `${valor}%` }}
        value={valor}
        onChange={(e) => set(+e.target.value)}
      />
    </div>
  )
}
function Curva({ camada, volume = false, editar }) {
  const field = volume ? 'amplitude' : 'frequencia',
    tipo = volume ? 'forma' : 'modo',
    mode = camada[tipo],
    ms = camada.duracao
  const [index, I] = useState(1),
    [temp, T] = useState(null),
    ref = useRef(null)
  const points = temp || camada[field],
    i = Math.min(index, points.length - 1),
    interno = i > 0 && i < points.length - 1
  const unit = volume ? '%' : 'Hz',
    nome = volume ? 'Volume' : 'Frequência',
    min = volume ? 0 : 20,
    max = volume ? 100 : 8000
  const y = (v) => (volume ? 100 - v : 100 - (100 * Math.log(v / 20)) / Math.log(400))
  const fromY = (v) => Math.round(volume ? 100 - v : 20 * 400 ** (1 - v / 100))
  function pos(e) {
    const r = e.currentTarget.getBoundingClientRect()
    return [
      limitar((e.clientX - r.left) / r.width, 0, 1),
      fromY(limitar(((e.clientY - r.top) * 100) / r.height, 0, 100)),
    ]
  }
  function update(list) {
    editar({ [field]: list })
  }
  function insert(x, v) {
    if (points.length >= 16) return
    const j = points.findIndex(([t]) => t > x)
    if (j < 1) return
    if (Math.min(points[j][0] - x, x - points[j - 1][0]) < 0.003) {
      const nearest = x - points[j - 1][0] < points[j][0] - x ? j - 1 : j
      return { next: points.with(nearest, [points[nearest][0], v]), j: nearest }
    }
    const next = points.toSpliced(j, 0, [x, v])
    I(j)
    return { next, j }
  }
  function add() {
    let j = i === points.length - 1 ? i - 1 : i
    if (points[j + 1][0] - points[j][0] < 0.01)
      j = points
        .slice(0, -1)
        .reduce(
          (a, _, k) => (points[k + 1][0] - points[k][0] > points[a + 1][0] - points[a][0] ? k : a),
          0,
        )
    const x = (points[j][0] + points[j + 1][0]) / 2
    const result = insert(x, Math.round(valor(points, x, mode)))
    if (result) update(result.next)
  }
  function down(e) {
    if (ref.current || e.button !== 0) return
    const [x, v] = pos(e)
    const target = e.target.closest('[data-point]')
    const result = target ? { next: points, j: +target.dataset.point } : insert(x, v)
    if (!result) return
    e.currentTarget.setPointerCapture(e.pointerId)
    I(result.j)
    T(result.next)
    ref.current = { ...result, id: e.pointerId }
  }
  function move(e) {
    const drag = ref.current
    if (!drag || drag.id !== e.pointerId) return
    const { next, j } = drag,
      [x, v] = pos(e)
    const t =
      j === 0 || j === next.length - 1
        ? next[j][0]
        : limitar(x, next[j - 1][0] + 0.002, next[j + 1][0] - 0.002)
    drag.next = next.with(j, [t, v])
    T(drag.next)
  }
  function up(e) {
    const drag = ref.current
    if (!drag || drag.id !== e.pointerId) return
    if (e.type === 'pointerup' && drag.next !== camada[field]) update(drag.next)
    ref.current = null
    T(null)
  }
  function setV(v) {
    update(points.with(i, [points[i][0], v]))
  }
  function remove() {
    if (interno) {
      update(points.toSpliced(i, 1))
      I(i - 1)
    }
  }
  const path = points.slice(1).reduce(
    (d, [x, v], j) => {
      const [a] = points[j]
      if (mode === 'Degraus') return `${d} H${x * 100} V${y(v)}`
      for (let k = 1; k <= 30; k++) {
        const t = a + ((x - a) * k) / 30
        d += ` L${t * 100} ${y(valor(points, t, mode))}`
      }
      return d
    },
    `M0 ${y(points[0][1])}`,
  )
  return (
    <div className={`curve ${volume ? 'amp' : 'pitch'}`}>
      <div className="line">
        <h3>{nome}</h3>
        <div className="grow" />
        <select
          aria-label={`Curva de ${nome}`}
          value={mode}
          onChange={(e) => editar({ [tipo]: e.target.value })}
        >
          {modos.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </div>
      <fieldset
        className="plot"
        aria-label={`Editar ${nome}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {(volume ? [100, 75, 50, 25, 0] : [8000, 2000, 500, 100, 20]).map((v) => (
          <span className="axis" key={v} style={{ top: `${y(v)}%` }}>
            {v >= 1000 ? `${v / 1000}k` : v}
            {volume ? '%' : ''}
          </span>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <span className="moment" key={v} style={{ left: `${v * 100}%` }}>
            {Math.round(v * ms)}
          </span>
        ))}
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d={`${path} L100 100 H0 Z`} fill="currentColor" opacity=".08" />
          <path
            d={path}
            stroke="currentColor"
            strokeWidth="2.6"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
        </svg>
        {points.map(([x, v], j) => (
          <button
            type="button"
            // biome-ignore lint/suspicious/noArrayIndexKey: cada ponto precisa manter o foco durante o arraste dos seus dois valores.
            key={j}
            className="node"
            data-point={j}
            aria-label={`${nome} em ${Math.round(ms * x)} ms, ${v} ${unit}`}
            aria-pressed={j === i}
            style={{ left: `${100 * x}%`, top: `${y(v)}%` }}
            onFocus={() => I(j)}
            onKeyDown={(e) => {
              if (!e.key.startsWith('Arrow')) return
              e.preventDefault()
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
                setV(limitar(v + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1), min, max))
              else if (interno)
                update(
                  points.with(i, [
                    limitar(
                      x + (e.key === 'ArrowRight' ? 0.01 : -0.01),
                      points[i - 1][0] + 0.002,
                      points[i + 1][0] - 0.002,
                    ),
                    v,
                  ]),
                )
            }}
          />
        ))}
      </fieldset>
      <div className="line curveTools">
        <Botao papel="outro" icone={Plus} disabled={points.length === 16} onClick={add}>
          Ponto
        </Botao>
        <div className="grow" />
        <Campo valor={points[i][1]} min={min} max={max} set={setV} nome={`${nome} do ponto`} />
        {unit}
        <Icone
          icone={Minus}
          menor
          rotulo={`Excluir ponto de ${nome}`}
          disabled={!interno}
          onClick={remove}
        />
      </div>
    </div>
  )
}
export function Onda({ data, inicio, eco, resumida = false }) {
  const path = useMemo(() => {
    let peak = 0.55
    for (const v of data) peak = Math.max(peak, Math.abs(v))
    const gain = 48 / peak
    let d = ''
    for (let i = 0; i < 360; i++) {
      let a = 0,
        b = 0
      for (let j = Math.floor((i * data.length) / 360); j < ((i + 1) * data.length) / 360; j++) {
        a = Math.min(a, data[j])
        b = Math.max(b, data[j])
      }
      d += `M${i * 3 + 1} ${50 - gain * b}v${Math.max(0.7, gain * (b - a))}`
    }
    return d
  }, [data])
  const dur = Math.round((data.length * 1000) / SR)
  return (
    <div className="result">
      <div className="line">
        <AudioLines size={18} />
        {resumida ? 'Prévia do som' : 'Forma de onda'}
        <div className="grow" />
        {!resumida && `${dur} ms`}
        {eco ? ' com eco' : ''}
      </div>
      <div className="wave">
        <svg
          className="son-onda"
          viewBox="0 0 1080 100"
          preserveAspectRatio="none"
          role="img"
          aria-label="Forma de onda resultante"
        >
          <path d={path} />
        </svg>
        {!!inicio && <i key={inicio} style={{ animationDuration: `${dur}ms` }} />}
      </div>
    </div>
  )
}
export function Laboratorio({
  audio,
  faixa,
  p,
  part,
  fx,
  selecionar,
  alterar,
  tabs,
  grade,
  parar,
  gerenciar,
  posicao,
  jaInserido,
  aplicarParte,
}) {
  const completo = faixa === 'realizador'
  const arquiteto = faixa === 'arquiteto'
  const [detalhes, detalhar] = useState(false)
  const [curvas, mostrarCurvas] = useState(false)
  const [filtros, mostrarFiltros] = useState(false)
  const [layer, L] = useState(0),
    [inicio, A] = useState(0),
    [rename, N] = useState(false)
  const [draft, D] = useState(null)
  const personalList = useRef(null)
  useEffect(() => {
    const list = personalList.current
    const selected = list?.querySelector('[aria-pressed="true"]')
    if (fx < iniciais) return
    if (!selected) return
    const item = selected.getBoundingClientRect(),
      frame = list.getBoundingClientRect()
    if (item.bottom > frame.bottom || item.top < frame.top)
      list.scrollTop += item.top - frame.top - 6
    if (item.right > frame.right || item.left < frame.left)
      list.scrollLeft += item.left - frame.left - 6
  }, [fx])
  const bank = listaDeSons(p)
  const isModel = fx < iniciais
  const saved = bank[fx]
  const preset = useMemo(() => saved ?? modelo(fx, p.fx[fx]), [saved, fx, p.fx])
  const som = draft ?? preset
  const current = Math.min(layer, som.camadas.length - 1),
    l = som.camadas[current]
  const simples = arquiteto && som.origem !== -1
  const legacy = !saved && fx < 6 && !draft
  const data = legacy ? efeito(p, fx) : renderizar(som)
  const timer = useRef(),
    cancel = useRef(),
    replay = useRef(false)
  const vinculo = useVinculo({
    p,
    part,
    fx,
    selecionar,
    alterar,
    cancelar: () => {
      replay.current = false
      L(current)
    },
  })
  function quiet() {
    clearTimeout(timer.current)
    cancel.current?.()
    cancel.current = null
    A(0)
  }
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      cancel.current?.()
    },
    [],
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: a prévia só é reiniciada quando o projeto muda.
  useEffect(() => {
    D(null)
    quiet()
    if (replay.current) {
      replay.current = false
      ouvir()
    }
  }, [p])
  function ouvir(i = fx, custom = null, solo = false) {
    quiet()
    parar(false)
    const q = custom ? project(custom) : p
    cancel.current = sound(audio, q, note(2, i))
    if (!solo) {
      A(performance.now())
      timer.current = setTimeout(() => A(0), (efeito(q, i).length * 1000) / SR)
    }
  }
  function project(next) {
    return { ...p, laboratorio: bank.with(fx, next) }
  }
  function guardarNovo(next) {
    quiet()
    alterar({ ...p, laboratorio: [...bank, { ...next, uid: id(), dono: p.id }] })
    selecionar(bank.length)
  }
  function criar() {
    L(0)
    N(false)
    guardarNovo({ nome: nomeLivre(bank, 'Efeito'), origem: -1, camadas: [emBranco()] })
  }
  function commit(next) {
    quiet()
    if (next.legado && next.camadas !== som.camadas) delete next.legado
    if (isModel) {
      const nome = next.nome === som.nome ? nomeLivre(bank, nomes[fx]) : next.nome
      guardarNovo({ ...next, origem: fx, nome })
    } else if (next.nome !== som.nome) alterar(project({ ...next, dono: p.id }))
    else vinculo.editar({ ...next, dono: p.id })
  }
  function restaurar() {
    if (isModel) return
    const camadas =
      som.origem === -1
        ? [emBranco()]
        : modelo(som.origem, p.laboratorio?.[som.origem] ? undefined : p.fx[som.origem]).camadas
    commit({ ...som, camadas })
    L(0)
  }
  function editar(patch) {
    const next = { ...som, camadas: som.camadas.with(current, { ...l, ...patch }) }
    if (next.legado) delete next.legado
    if (sliding.current) {
      sliding.current = next
      D(next)
    } else commit(next)
  }
  const curvaInicial = useRef(null)
  function ajustarAltura(v) {
    const pontos = curvaInicial.current ?? l.frequencia
    const fator = (20 * 400 ** (v / 100)) / pontos[0][1]
    editar({ frequencia: pontos.map(([x, y]) => [x, limitar(Math.round(y * fator), 20, 8000)]) })
  }
  const sliding = useRef(null)
  function iniciar(e) {
    if (e.target.type === 'range') {
      curvaInicial.current = l.frequencia
      sliding.current = true
      e.target.setPointerCapture(e.pointerId)
    }
  }
  function terminar(e) {
    if (!sliding.current) return
    const next = sliding.current
    curvaInicial.current = null
    sliding.current = null
    if (next && next !== true && e.type !== 'pointercancel') commit(next)
    D(null)
  }
  function add(clone) {
    L(som.camadas.length)
    commit({ ...som, camadas: [...som.camadas, clone ? { ...l } : nova()] })
  }
  function variar() {
    const f = 0.55 + Math.random() * 1.4
    const next = {
      ...som,
      camadas: som.camadas.with(current, {
        ...l,
        duracao: limitar(Math.round(l.duracao * (0.65 + Math.random() * 0.85)), 30, 4000),
        frequencia: l.frequencia.map(([x, v]) => [
          x,
          limitar(Math.round(v * f * (0.65 + Math.random() * 0.7)), 20, 8000),
        ]),
        filtro: Math.round(50 + Math.random() * 50),
        eco: Math.round(Math.random() * 60),
      }),
    }
    replay.current = true
    commit(next)
  }
  function baixar() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([wav([data, data])], { type: 'audio/wav' }))
    a.download = `${som.nome}.wav`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  return (
    <main
      aria-label="Laboratório de sons"
      className="wrap lab"
      onPointerDownCapture={iniciar}
      onPointerUpCapture={terminar}
      onPointerCancelCapture={terminar}
    >
      <aside>
        <section className="kz-carta son-cartao bank">
          <h2 className="kz-nome">Efeitos sonoros</h2>
          <p className="startHint">Escolha como começar</p>
          <div className="son-escolhas">
            {nomes.map((name, i) => {
              const Icon = icons[i]
              return (
                <button
                  type="button"
                  key={name}
                  className="son-ficha"
                  aria-pressed={i === fx}
                  onClick={() => {
                    selecionar(i)
                    L(0)
                    N(false)
                    ouvir(i)
                  }}
                >
                  <span className="son-bolinha" style={{ '--cor': coresDosSons[i] }}>
                    <Icon aria-hidden="true" strokeWidth={2.8} />
                  </span>
                  <span>{p.laboratorio?.[i]?.nome ?? name}</span>
                </button>
              )
            })}
            <button
              type="button"
              className="son-ficha blank"
              title="Criar um efeito do zero"
              onClick={criar}
            >
              <span className="son-bolinha" style={{ '--cor': 'var(--sz-ink)' }}>
                <Plus aria-hidden="true" strokeWidth={3} />
              </span>
              <span>Do zero</span>
            </button>
          </div>
        </section>
        {bank.length > iniciais && (
          <section className="kz-carta son-cartao mine">
            <h2 className="kz-nome">Meus efeitos</h2>
            <div className="personalList" ref={personalList}>
              {[false, true].map((local) => {
                const rows = bank
                  .slice(iniciais)
                  .map((sound, j) => {
                    if (Boolean(sound.local) !== local) return null
                    const i = j + iniciais
                    const Icon = icons[sound.origem] ?? AudioLines
                    return (
                      <div className="line personalRow" key={sound.uid}>
                        <button
                          type="button"
                          className="son-ficha"
                          aria-pressed={fx === i}
                          onClick={() => {
                            L(0)
                            N(false)
                            selecionar(i)
                            ouvir(i)
                          }}
                          title={sound.nome}
                        >
                          <span className="son-bolinha" style={{ '--cor': coresDosSons[i % 8] }}>
                            <Icon aria-hidden="true" />
                          </span>
                          <span>{sound.nome}</span>
                        </button>
                        <Icone
                          icone={Ellipsis}
                          rotulo={`Opções de ${sound.nome}`}
                          title="Duplicar, renomear ou excluir"
                          onClick={() => gerenciar(i)}
                        />
                      </div>
                    )
                  })
                  .filter(Boolean)
                return local && rows.length ? [<b key="local">Só nesta música</b>, ...rows] : rows
              })}
            </div>
          </section>
        )}
        <section className="kz-carta son-cartao layers">
          <div className="line">
            <h2 className="kz-nome">Camadas</h2>
            <div className="grow" />
            <Icone
              icone={Plus}
              rotulo="Adicionar camada"
              disabled={som.camadas.length >= (arquiteto ? 2 : 6)}
              onClick={() => add(false)}
            />
          </div>
          {som.camadas.map((v, i) => (
            <div key={String(i + 1)} className="line layer">
              <button
                type="button"
                className="son-ficha"
                aria-pressed={i === current}
                onClick={() => {
                  L(i)
                  quiet()
                }}
              >
                {v.muda ? <VolumeX /> : <Music />}Camada {i + 1}
              </button>
              <Icone
                icone={Play}
                rotulo={`Ouvir camada ${i + 1}`}
                onClick={() =>
                  legacy ? ouvir() : ouvir(fx, { ...som, camadas: [{ ...v, muda: false }] }, true)
                }
              />
            </div>
          ))}
          <Regua nome="Volume da camada" valor={l.volume} set={(volume) => editar({ volume })} />
          <div className="line">
            <Icone
              icone={l.muda ? VolumeX : Volume2}
              aria-pressed={l.muda}
              rotulo={l.muda ? 'Ativar camada' : 'Silenciar camada'}
              onClick={() => editar({ muda: !l.muda })}
            />
            <Icone
              icone={CopyPlus}
              rotulo="Duplicar camada"
              disabled={som.camadas.length >= (arquiteto ? 2 : 6)}
              onClick={() => add(true)}
            />
            <div className="grow" />
            <Icone
              icone={Trash2}
              rotulo="Excluir camada"
              disabled={som.camadas.length === 1}
              onClick={() => {
                commit({ ...som, camadas: som.camadas.filter((_, i) => i !== current) })
                L(Math.max(0, current - 1))
              }}
            />
          </div>
        </section>
      </aside>
      <section className="kz-carta desk studio">
        {tabs}
        <div className="line labtitle">
          <Ladrilho cor="roxo" icone={icons[som.origem ?? fx] ?? AudioLines} />
          {rename ? (
            <input
              className="rename"
              aria-label="Nome do efeito"
              maxLength={24}
              defaultValue={som.nome}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.target.blur()
                if (e.key === 'Escape') {
                  e.target.value = som.nome
                  e.target.blur()
                }
              }}
              onBlur={(e) => {
                const nome = e.target.value.trim()
                if (nome && nome !== som.nome) commit({ ...som, nome })
                N(false)
              }}
            />
          ) : (
            <button
              type="button"
              className="renameBtn"
              title="Renomear efeito"
              onClick={() => N(true)}
            >
              {som.nome}
              <Pencil size={16} />
            </button>
          )}
          <div className="grow" />
          <Botao papel="outro" icone={Shuffle} onClick={variar}>
            Variar
          </Botao>
          <Icone
            icone={RotateCcw}
            title="Restaurar efeito"
            rotulo="Restaurar efeito"
            disabled={isModel}
            onClick={restaurar}
          />
          <Icone
            icone={Download}
            title="Baixar efeito WAV"
            rotulo="Baixar efeito WAV"
            onClick={baixar}
          />
          <Botao
            papel="outro"
            icone={inicio ? Square : Play}
            onClick={() => (inicio ? quiet() : ouvir())}
          >
            {inicio ? 'Parar' : 'Ouvir'}
          </Botao>
        </div>
        {vinculo.aviso}
        <p className="copyHint" role="status">
          {isModel ? (
            <>
              Ao editar, você cria uma cópia em <b>Meus efeitos</b>.
            </>
          ) : som.local ? (
            'Esta versão foi preservada nesta música. Duplique para guardar em Meus efeitos.'
          ) : som.origem === -1 ? (
            'Som criado do zero. Experimente um tipo de onda e ouça a diferença.'
          ) : (
            <>
              Criado a partir de <b>{nomes[som.origem]}</b>.
            </>
          )}
        </p>
        <Onda
          data={data}
          resumida={simples && !detalhes}
          inicio={inicio}
          eco={som.camadas.some((v) => !v.muda && v.eco > 0)}
        />
        {som.camadas.every((l) => l.muda || !l.volume) && (
          <p role="status">Ative uma camada e aumente o volume para ouvir o efeito.</p>
        )}
        {simples && !detalhes ? (
          <div className="rapido">
            {[
              [
                'Altura',
                Math.round((100 * Math.log(l.frequencia[0][1] / 20)) / Math.log(400)),
                'Grave',
                'Agudo',
                ajustarAltura,
              ],
              [
                'Duração',
                Math.round((100 * Math.log(l.duracao / 30)) / Math.log(4000 / 30)),
                'Curto',
                'Longo',
                (v) => editar({ duracao: Math.round(30 * (4000 / 30) ** (v / 100)) }),
              ],
              ['Eco', l.eco, 'Sem eco', 'Muito eco', (eco) => editar({ eco })],
            ].map(([nome, valor, min, max, set]) => (
              <div key={nome}>
                <Regua nome={nome} valor={valor} set={set} semNumero={nome !== 'Eco'} />
                <small>
                  {min}
                  <span>{max}</span>
                </small>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="source">
              <div>
                <h3>
                  Tipo de onda <small>· Camada {current + 1}</small>
                </h3>
                <div className="waveTypes">
                  {ondas.map((onda, j) => (
                    <button
                      type="button"
                      className="son-ficha"
                      key={onda}
                      aria-pressed={l.onda === onda}
                      onClick={() => {
                        replay.current = true
                        editar({ onda })
                      }}
                    >
                      <svg aria-hidden="true" viewBox="0 0 26 26">
                        <path
                          d={paths[j]}
                          stroke="currentColor"
                          fill="none"
                          strokeWidth="2.2"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                        />
                      </svg>
                      {onda}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h3>Duração</h3>
                <div className="line">
                  <Campo
                    nome="Duração da camada"
                    valor={l.duracao}
                    min={30}
                    max={4000}
                    set={(duracao) => editar({ duracao })}
                  />
                  ms
                </div>
              </div>
            </div>
            <div className="processStart">
              <div className="son-regua">
                <span>
                  Altura inicial <b>{Math.round(l.frequencia[0][1])} Hz</b>
                </span>
                <input
                  type="range"
                  aria-label="Altura inicial"
                  className="son-trilho"
                  min={20}
                  max={8000}
                  step={1}
                  value={l.frequencia[0][1]}
                  style={{ '--son-cheio': `${l.frequencia[0][1] / 80}%` }}
                  onChange={(e) =>
                    editar({ frequencia: l.frequencia.with(0, [0, +e.target.value]) })
                  }
                />
              </div>
              <Regua nome="Eco" valor={l.eco} set={(eco) => editar({ eco })} />
            </div>
          </>
        )}
        {!completo && (
          <div className="line reveal">
            {simples && (
              <button type="button" aria-expanded={detalhes} onClick={() => detalhar(!detalhes)}>
                {detalhes ? <Minus size={18} /> : <Plus size={18} />}Forma de onda e valores exatos
              </button>
            )}
            <button type="button" aria-expanded={curvas} onClick={() => mostrarCurvas(!curvas)}>
              {curvas ? <Minus size={18} /> : <Plus size={18} />}
              {arquiteto ? 'Curva de volume' : 'Curvas de frequência e volume'}
            </button>
            {!arquiteto && (
              <button
                type="button"
                aria-expanded={filtros}
                onClick={() => mostrarFiltros(!filtros)}
              >
                {filtros ? <Minus size={18} /> : <Plus size={18} />}Filtro e distorção
              </button>
            )}
          </div>
        )}
        {(completo || curvas) && (
          <div
            className={`curves ${arquiteto ? 'oneCurve' : ''}`}
            key={`${som.origem ?? fx}-${current}`}
          >
            {!arquiteto && <Curva camada={l} editar={editar} />}
            <Curva camada={l} editar={editar} volume />
          </div>
        )}
        {(completo || filtros) && !arquiteto && (
          <div className="processStart">
            <Regua nome="Filtro" valor={l.filtro} set={(filtro) => editar({ filtro })} />
            <Regua
              nome="Distorção"
              valor={l.distorcao}
              set={(distorcao) => editar({ distorcao })}
            />
          </div>
        )}
        {aplicarParte}
        <div className="line finish">
          <span className="insertHint">
            {jaInserido ? (
              <>
                <b>“{som.nome}”</b> já está na {posicao}.
              </>
            ) : (
              <>
                Ao inserir, <b>“{som.nome}”</b> toca na {posicao}.
              </>
            )}{' '}
            Para escolher outro momento, use <b>Ver grade</b>.
          </span>
          <div className="grow" />
          <Botao papel="outro" icone={Grid2x2} onClick={grade}>
            {jaInserido ? 'Mostrar na grade' : 'Inserir na música'}
          </Botao>
        </div>
      </section>
    </main>
  )
}
