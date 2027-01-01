import { Abas, Botao, Janela } from '@sistemazero/ui/kids'
import {
  ArrowRight,
  AudioLines,
  Check,
  Download,
  Drum,
  FileMusic,
  FolderOpen,
  Info,
  Music,
  Play,
  RefreshCw,
  Square,
  Upload,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { memoria } from './local'
import { convert, demo, encode, read } from './midi'
import { audivel, canais, timbres } from './motor'
import { transport } from './musica'

const icons = [Music, Drum, FileMusic, AudioLines],
  valid = [0, 1, 3]
function Mark({ i }) {
  const I = icons[i] || FileMusic
  return (
    <span className={`mark m${i}`}>
      <I size={21} />
    </span>
  )
}
function Toggle({ value, set, children }) {
  return (
    <label className="opt">
      <input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} />
      {children}
    </label>
  )
}
function Num({ name, v, set, min, max }) {
  return (
    <label>
      {name}
      <input
        type="number"
        min={min}
        max={max}
        value={v}
        onChange={(e) => set(e.target.value === '' ? '' : Number(e.target.value))}
      />
    </label>
  )
}
function Notice({ children }) {
  return (
    <div className="notice" role="status">
      <Info size={18} />
      <div>{children}</div>
    </div>
  )
}
export default function Midi({ prepare, audio, p, close, save, wav, initial, chave }) {
  const [tab, T] = useState(initial),
    [f, F] = useState(),
    [o, O] = useState(),
    [msg, M] = useState(''),
    [playing, P] = useState(false),
    [drag, D] = useState(false),
    [swing, S] = useState(true)
  const file = useRef(),
    run = useRef(),
    notes = p.partes.flatMap((b) => b.notes),
    active = valid.filter((i) => notes.some((n) => n.track === i)),
    [sel, L] = useState(active.filter((i) => audivel(p, i)))
  const result = useMemo(() => (f ? convert(f, o, prepare) : null), [f, o, prepare])
  function stop() {
    run.current?.()
    run.current = null
    P(false)
  }
  useEffect(() => () => run.current?.(), [])
  function preview() {
    if (playing) return stop()
    run.current = transport(audio, result.p, 0, false, () => {}, stop)
    P(true)
  }
  function edit(key, v) {
    stop()
    M('')
    O({ ...o, [key]: v })
  }
  async function load(blob) {
    if (!blob) return
    try {
      if (blob.size > 1024 * 1024) throw Error('Escolha um arquivo de até 1 MB.')
      const x = blob === true ? demo() : read(new Uint8Array(await blob.arrayBuffer()), blob.name)
      M('')
      O({
        name: `${(x.name.replace(/\.midi?$/i, '').trim() || 'Minha música').slice(0, 110)} · MIDI`,
        som: x.som,
        first: 1,
        length: Math.min(64, x.bars),
        dest: x.rows.map((r) => r.dest),
        velocity: true,
        grid: false,
        octave: true,
        bpm: Math.max(48, Math.min(200, x.bpm)),
      })
      F(x)
    } catch (e) {
      M(e.message || 'Não foi possível ler o arquivo.')
    }
  }
  function download() {
    try {
      const data = encode(p, sel, swing)
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([data], { type: 'audio/midi' }))
      a.download = `${p.nome.replace(/[^\p{L}\p{N} ._-]/gu, '-')}.mid`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      M('Arquivo preparado. Confira os downloads do navegador.')
    } catch {
      M('Não foi possível exportar as pistas selecionadas.')
    }
  }
  const imp = tab === 'in'
  return (
    <Janela
      titulo={imp && f ? 'Preparar importação' : 'Arquivos MIDI'}
      largura="larga"
      className="son-midi-janela"
      onFechar={() => {
        stop()
        close()
      }}
    >
      <section className="son-midi">
        {!(imp && f) && (
          <Abas
            rotulo="Arquivo MIDI"
            abas={[
              { id: 'in', nome: 'Importar', icone: Upload },
              { id: 'out', nome: 'Exportar', icone: Download },
            ]}
            aberta={tab}
            onAbrir={(x) => {
              stop()
              M('')
              T(x)
            }}
          />
        )}
        {imp && !f && (
          <>
            <fieldset
              aria-label="Escolher ou soltar arquivo MIDI"
              className={`drop ${drag ? 'hot' : ''}`}
              onDragOver={(e) => {
                e.preventDefault()
                D(true)
              }}
              onDragLeave={() => D(false)}
              onDrop={(e) => {
                e.preventDefault()
                D(false)
                load(e.dataTransfer.files[0])
              }}
            >
              <FileMusic size={42} />
              <h3>Traga uma composição para o Sonora</h3>
              <span>Arraste um arquivo .mid ou .midi de até 1 MB</span>
              <Botao papel="seguir" icone={FolderOpen} onClick={() => file.current.click()}>
                Escolher arquivo
              </Botao>
              <input
                hidden
                ref={file}
                type="file"
                accept=".mid,.midi,audio/midi"
                onChange={(e) => {
                  load(e.target.files[0])
                  e.target.value = ''
                }}
              />
            </fieldset>
            <button type="button" className="sample" onClick={() => load(true)}>
              <Mark i={0} />
              <div>
                Experimentar com um exemplo<small>Pergunta e resposta · 3 pistas · 116 BPM</small>
              </div>
              <ArrowRight />
            </button>
            <Notice>
              Você poderá ouvir e ajustar as pistas antes de criar uma nova música. A composição
              aberta será preservada.
            </Notice>
          </>
        )}
        {imp && f && (
          <>
            <div className="row file">
              <Mark i={0} />
              <div>
                <b>{f.name}</b>
                <small>
                  {f.bpm} BPM · 4/4 · {f.bars} {f.bars === 1 ? 'compasso' : 'compassos'}
                </small>
              </div>
              <button
                type="button"
                onClick={() => {
                  stop()
                  F(null)
                }}
              >
                <RefreshCw size={16} /> Trocar
              </button>
            </div>
            <div className="fields">
              <label className="grow">
                Nome da nova música
                <input
                  value={o.name}
                  maxLength={120}
                  onChange={(e) => edit('name', e.target.value)}
                />
              </label>
              <Num name="BPM" min={48} max={200} v={o.bpm} set={(v) => edit('bpm', v)} />
            </div>
            <div className="labels">
              <b>Pistas do arquivo</b>
              <b>Destino no Sonora</b>
            </div>
            <div className="mappings">
              {f.rows.map((r, i) => (
                <div className="row" key={r.key}>
                  <Mark i={r.dest} />
                  <div>
                    {r.name}
                    <small>
                      Canal {r.channel + 1} · {r.notes.length} notas
                    </small>
                  </div>
                  <ArrowRight size={17} />
                  <select
                    aria-label={`Destino de ${r.name}`}
                    value={o.dest[i]}
                    onChange={(e) =>
                      edit(
                        'dest',
                        o.dest.map((d, j) => (j === i ? +e.target.value : d)),
                      )
                    }
                  >
                    {valid.map((j) => (
                      <option key={j} value={j}>
                        {canais[j]}
                      </option>
                    ))}
                    <option value="-1">Não importar</option>
                  </select>
                </div>
              ))}
            </div>
            {o.dest.includes(0) && (
              <label className="timbre">
                Timbre da melodia
                <select value={o.som} onChange={(e) => edit('som', +e.target.value)}>
                  {timbres.map((x, i) => (
                    <option value={i} key={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {f.bars > 1 && (
              <div className="fields">
                <Num
                  name="Compasso inicial"
                  min={1}
                  max={f.bars}
                  v={o.first}
                  set={(v) => edit('first', v)}
                />
                <Num
                  name="Quantos compassos"
                  min={1}
                  max={64}
                  v={o.length}
                  set={(v) => edit('length', v)}
                />
              </div>
            )}
            {f.bars > 64 && (
              <Notice>Selecione um trecho de até 64 compassos. O restante ficará de fora.</Notice>
            )}
            <details>
              <summary>Ajustes das notas</summary>
              <Toggle value={o.velocity} set={(v) => edit('velocity', v)}>
                Manter a intensidade original
              </Toggle>
              <Toggle value={o.octave} set={(v) => edit('octave', v)}>
                Ajustar oitavas fora do alcance
              </Toggle>
              <Toggle value={o.grid} set={(v) => edit('grid', v)}>
                Alinhar à grade de 1/16
              </Toggle>
            </details>
            {result.alerts?.length > 0 && (
              <Notice>
                {result.alerts.map((a) => (
                  <div key={a}>{a}</div>
                ))}
              </Notice>
            )}
            {result.error ? (
              <b role="alert">{result.error}</b>
            ) : (
              <small>
                {result.count} notas · {result.p.partes.length} de 8 partes · Sua música atual será
                mantida.
              </small>
            )}
            <div className="buttons">
              <Botao papel="outro" onClick={close}>
                Cancelar
              </Botao>
              <Botao
                papel="outro"
                icone={playing ? Square : Play}
                disabled={!!result.error}
                onClick={preview}
              >
                {playing ? 'Parar' : 'Ouvir prévia'}
              </Botao>
              <Botao
                papel="seguir"
                icone={Check}
                disabled={!!result.error}
                onClick={() => {
                  stop()
                  if (!save(result.music)) {
                    M('Guarde a música aberta antes de continuar.')
                    return
                  }
                  memoria.setItem(`preferencias:${chave}:grade`, '2/16')
                  memoria.setItem(
                    `preferencias:${chave}:grade:pista`,
                    String(result.p.partes[0].notes[0]?.track || 0),
                  )
                }}
              >
                Importar música
              </Botao>
            </div>
          </>
        )}
        {!imp && (
          <>
            <div className="row file">
              <Mark i={2} />
              <div>
                {p.nome}.mid<small>{p.bpm} BPM · 4/4 · MIDI tipo 1 · 960 PPQ</small>
              </div>
            </div>
            <h3>Quais pistas você quer levar?</h3>
            {active.map((i) => (
              <label className="row" key={i}>
                <Mark i={i} />
                <div>
                  {canais[i]}
                  <small>
                    {i === 0 ? timbres[p.som] : i === 1 ? 'Percussão' : 'Baixo elétrico'} ·{' '}
                    {notes.filter((n) => n.track === i).length} notas
                    {!audivel(p, i) ? ' · silenciada' : ''}
                  </small>
                </div>
                <input
                  type="checkbox"
                  checked={sel.includes(i)}
                  onChange={(e) => {
                    M('')
                    L(e.target.checked ? [...sel, i] : sel.filter((j) => j !== i))
                  }}
                />
              </label>
            ))}
            {!active.length && <b>Adicione notas em Melodia, Ritmo ou Baixo para exportar.</b>}
            {p.swing > 0 && (
              <Toggle
                value={swing}
                set={(v) => {
                  M('')
                  S(v)
                }}
              >
                Aplicar o balanço de {p.swing}%
              </Toggle>
            )}
            <Notice>
              O MIDI guarda as notas e o andamento. Os timbres podem mudar em outro programa.
              Efeitos personalizados ficam no WAV.
              {notes.some((n) => n.track === 2) && (
                <button type="button" onClick={() => wav(2)}>
                  Baixar efeitos em WAV
                </button>
              )}
            </Notice>
            <div className="buttons">
              <Botao papel="outro" onClick={close}>
                Cancelar
              </Botao>
              <Botao papel="seguir" disabled={!sel.length} icone={Download} onClick={download}>
                Baixar MIDI
              </Botao>
            </div>
          </>
        )}
        {msg && <b role="status">{msg}</b>}
      </section>
    </Janela>
  )
}
