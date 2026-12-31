import { Calculator, Copy, Delete, History, Landmark, Ruler, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { calcular, exibir } from '../pessoal/contas'
import { Title } from './main'
import { B, uid, usePC } from './ui'

function useLocal(name, def) {
  const { profile } = usePC()
  const key = profile && `sz:calculadora:${profile}:${name}`

  const [v, set] = useState(() => {
    try {
      return key ? (JSON.parse(localStorage.getItem(key)) ?? def) : def
    } catch {
      return def
    }
  })
  return [
    v,
    (x) => {
      set(x)
      try {
        if (key) localStorage.setItem(key, JSON.stringify(x))
      } catch {}
    },
  ]
}
const modes = [
  'Porcentagem',
  'Descontos sucessivos',
  'Juros simples',
  'Juros compostos',
  'Parcelamento',
]
const units = {
  Comprimento: { m: 1, cm: 0.01, km: 1000, mm: 0.001 },
  Área: { 'm²': 1, 'cm²': 0.0001, 'km²': 1000000, ha: 10000 },
  Massa: { kg: 1, g: 0.001, t: 1000 },
  Volume: { L: 1, mL: 0.001, 'm³': 1000 },
}
function Compare({ unit, record }) {
  const [mode, pick] = useState(unit ? 'Comprimento' : modes[0]),
    [base, b] = useState('1000'),
    [rate, r] = useState('10'),
    [times, t] = useState('2'),
    [amt, p] = useState('550'),
    [from, setFrom] = useState('m'),
    [to, setTo] = useState('cm')
  const val = (s) => (s.trim() ? Number(s.replace(',', '.')) : NaN)
  const a = val(base),
    j = val(rate) / 100,
    n = val(times),
    m = modes.indexOf(mode),
    v = unit
      ? (a * units[mode][from]) / units[mode][to]
      : [a * j, a * (1 - j) ** n, a * (1 + j * n), a * (1 + j) ** n, n * val(amt)][m]
  const valid =
    Number.isFinite(v) &&
    Number.isFinite(a) &&
    (unit ||
      ((m === 0 || (Number.isInteger(n) && n > 0 && n <= 1000)) &&
        (m !== 1 || (j >= 0 && j <= 1)) &&
        (m !== 4 || (a >= 0 && val(amt) >= 0))))
  const text = unit
    ? `${base} ${from} em ${to}`
    : m === 4
      ? `${times} × ${amt}`
      : `${mode} · ${rate}% de ${base}${m ? ` em ${times} períodos` : ''}`
  const input = (label, k, set) => (
    <label>
      {label}
      <input value={k} inputMode="decimal" onChange={(e) => set(e.target.value)} />
    </label>
  )
  const select = (label, value, change) => (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {Object.keys(units[mode]).map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </label>
  )
  return (
    <div className="kz-suite-compare">
      <label>
        {unit ? 'Grandeza' : 'Tipo de cálculo'}
        <select
          value={mode}
          onChange={(e) => {
            const v = e.target.value
            pick(v)
            if (unit) {
              const [f, s] = Object.keys(units[v])
              setFrom(f)
              setTo(s)
            }
          }}
        >
          {(unit ? Object.keys(units) : modes).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      {input(unit ? 'Quantidade' : m === 4 ? 'Preço à vista (R$)' : 'Valor de base', base, b)}
      {unit ? (
        <div className="kz-suite-row">
          {select('De', from, setFrom)}
          {select('Para', to, setTo)}
        </div>
      ) : (
        <div className="kz-suite-row">
          {m === 4 ? input('Valor da parcela', amt, p) : input('Taxa (%)', rate, r)}
          {!!m && input(m === 4 ? 'Parcelas' : 'Períodos', times, t)}
        </div>
      )}
      <div className="kz-suite-sum">
        {valid ? (
          <>
            {text}
            <h2>
              {exibir(v)} {unit ? to : ''}
            </h2>
            {m === 4 && `Diferença para o preço à vista: R$ ${exibir(v - a)}`}
          </>
        ) : (
          'Confira os valores informados.'
        )}
      </div>
      <B
        className="kz-suite-primary"
        i={History}
        disabled={!valid}
        onClick={() => record(text, exibir(v))}
      >
        Registrar no histórico
      </B>
    </div>
  )
}
export default function Calc() {
  const { notify, active, root } = usePC(),
    [mode, set] = useLocal('calc-mode', 0),
    [expr, input] = useLocal('calc-input', ''),
    [result, out] = useLocal('calc-res', ''),
    [mem, save] = useLocal('calc-mem', 0),
    [hist, store] = useLocal('calc-hist', []),
    [error, err] = useState('')
  function record(s, v) {
    store([{ s, v, id: uid() }, ...hist].slice(0, 40))
  }
  function change(s) {
    input(s.slice(0, 140))
    out('')
    err('')
  }
  function press(k) {
    try {
      if (k === '=') {
        const percentual = expr.match(/^(-?\d+(?:[.,]\d+)?)([+-])(\d+(?:[.,]\d+)?)%$/)
        const a = exibir(
          calcular(
            percentual ? `${percentual[1]}*(1${percentual[2]}${percentual[3]}%)` : expr || '0',
          ),
        )
        out(a)
        err('')
        record(expr || '0', a)
        return
      }
      if (k === 'C') return change('')
      if (k === '⌫') return change((result || expr).slice(0, -1))
      if (k === 'MC') return save(0)
      if (k === 'M+' || k === 'M−') {
        const next = mem + (k === 'M+' ? 1 : -1) * calcular(expr || '0')
        save(next)
        notify(`Memória · ${exibir(next)}`)
        return
      }
      if (k === 'MR') return change((result ? '' : expr) + exibir(mem))
      if (k === '±') return change(`-(${result || expr || '0'})`)
      if (k === '√') {
        const x = calcular(expr || '0')
        if (x < 0) throw Error('Use um número positivo.')
        const a = exibir(Math.sqrt(x))
        record(`√(${expr})`, a)
        change(a)
        out(a)
        return
      }
      let s = result ? ('+-×÷^%'.includes(k) ? result : '') : expr
      if (k === ',' && (!s || !/[0-9]$/.test(s))) s += '0'
      change(s + k)
    } catch (e) {
      err(e.message)
    }
  }
  useEffect(() => {
    if (!active) return
    function keyboard(e) {
      if (
        mode !== 0 ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector('dialog[open]') ||
        e.target.tagName === 'INPUT' ||
        (e.target.tagName === 'BUTTON' && e.key === 'Enter' && !e.target.closest('.kz-suite-keys'))
      )
        return
      const k =
        { Enter: '=', Escape: 'C', Backspace: '⌫', '*': '×', '/': '÷', '.': ',' }[e.key] || e.key
      if (/^[\d()+,×÷^%=-]$/.test(k) || k === 'C' || k === '⌫') {
        e.preventDefault()
        press(k)
      }
    }
    function paste(e) {
      if (mode || document.querySelector('dialog[open]')) return
      const s = e.clipboardData.getData('text').replace(/\s/g, '').replaceAll('−', '-')
      if (/^[0-9.+*/^%=()×÷,-]+$/.test(s)) change(s.replace(/=$/, ''))
      else notify('Cole apenas uma expressão numérica.')
    }
    const alvo = root.current.closest('.kz-programa') ?? root.current
    alvo.addEventListener('paste', paste)
    alvo.addEventListener('keydown', keyboard)
    return () => {
      alvo.removeEventListener('keydown', keyboard)
      alvo.removeEventListener('paste', paste)
    }
  })
  return (
    <>
      <Title />
      <div className="kz-suite-calcbody">
        <div className="kz-suite-calcgrid">
          <div className="kz-suite-calcPanel">
            <div className="kz-suite-calcTabs kz-suite-row">
              {['Padrão', 'Financeira', 'Conversor'].map((name, n) => (
                <B
                  key={name}
                  i={[Calculator, Landmark, Ruler][n]}
                  active={mode === n}
                  onClick={() => set(n)}
                >
                  {name}
                </B>
              ))}
            </div>
            {mode ? (
              <Compare key={mode} unit={mode === 2} record={record} />
            ) : (
              <>
                <div className="kz-suite-display">
                  <div className="kz-suite-row">
                    {mem !== 0 && `M ${exibir(mem)}`}
                    <div className="kz-suite-flex" />
                    <B
                      t="Copiar conta"
                      i={Copy}
                      size={16}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(expr + (result ? ` = ${result}` : ''))
                          notify('Conta copiada')
                        } catch {
                          notify('O navegador bloqueou a cópia.')
                        }
                      }}
                    />
                  </div>
                  <div>{result ? `${expr} =` : error}</div>
                  <output style={{ fontSize: (result || expr).length > 15 ? 24 : 40 }}>
                    {result || expr || '0'}
                  </output>
                </div>
                <div className="kz-suite-keys">
                  {[
                    'MC',
                    'MR',
                    'M+',
                    'M−',
                    '√',
                    'C',
                    '(',
                    ')',
                    '%',
                    '⌫',
                    '7',
                    '8',
                    '9',
                    '÷',
                    '^',
                    '4',
                    '5',
                    '6',
                    '×',
                    '−',
                    '1',
                    '2',
                    '3',
                    '+',
                    '=',
                    '0',
                    ',',
                    '±',
                  ].map((k, n) => (
                    <B
                      key={k}
                      t={k === '⌫' ? 'Apagar dígito' : k}
                      className={
                        n < 5
                          ? 'kz-suite-memory'
                          : k === '='
                            ? 'kz-suite-equals'
                            : k === 'C'
                              ? 'kz-suite-clear'
                              : /[\d,]/.test(k)
                                ? 'kz-suite-digit'
                                : 'kz-suite-op'
                      }
                      onClick={() => press(k === '−' ? '-' : k)}
                    >
                      {k === '⌫' ? <Delete size={21} /> : k}
                    </B>
                  ))}
                </div>
              </>
            )}
          </div>
          <aside className="kz-suite-calcPanel kz-suite-log">
            <div className="kz-suite-row">
              <History size={21} />
              <h3>Histórico</h3>
              <div className="kz-suite-flex" />
              <B
                disabled={!hist.length}
                t="Limpar histórico"
                i={Trash2}
                onClick={() => store([])}
              />
            </div>
            {hist.length ? (
              hist.map(({ s, v, id }) => (
                <button
                  type="button"
                  className="kz-suite-entry"
                  key={id ?? s}
                  onClick={() => {
                    set(0)
                    change(v)
                    out(v)
                  }}
                >
                  {s}
                  <strong>= {v}</strong>
                </button>
              ))
            ) : (
              <div className="kz-suite-noFiles">
                <History size={40} />
                <h3>Sem cálculos ainda</h3>
                <p>Suas contas aparecem aqui. Clique em um resultado para usá-lo de novo.</p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  )
}
