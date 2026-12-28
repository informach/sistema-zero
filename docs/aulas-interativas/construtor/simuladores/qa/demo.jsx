import { simLogica } from '../../../../../packages/core/src/activity-games/explorador/simulador'
import { useState } from '../../../../../packages/member-shell/node_modules/react'
import { createRoot } from '../../../../../packages/member-shell/node_modules/react-dom/client'
import Mesa from '../../../../../packages/member-shell/src/components/simulador'

const list = JSON.parse(document.getElementById('data').textContent)
function Experiment({ config, solution }) {
  const [play, set] = useState(() => simLogica.initialPlay(config))
  const [feedback, show] = useState(null)
  const [attempt, restart] = useState(0)
  const update = (p) => {
    show(null)
    set(p)
  }
  return (
    <>
      <Mesa key={attempt} config={config} play={play} onPlay={update} disabled={false} />
      <div className="checks">
        <button
          type="button"
          onClick={() =>
            show(simLogica.evaluate(config, solution, play, { kind: 'faisca_game', play }))
          }
        >
          Conferir
        </button>
        <button
          type="button"
          onClick={() => {
            restart((a) => a + 1)
            update(simLogica.initialPlay(config))
          }}
        >
          Recomeçar
        </button>
        <span
          role="status"
          style={{ color: feedback?.result === 'passed' ? '#006c49' : '#16376e' }}
        >
          {feedback?.result === 'passed' ? '✓ Muito bem! ' : ''}
          {feedback?.feedback}
        </span>
      </div>
    </>
  )
}
function Demo() {
  const [group, choose] = useState('Computação')
  const choices = list.filter((x) => x.group === group)
  const [id, select] = useState('ct-0-8-1')
  const item = choices.find((x) => x.config.id === id) ?? choices[0]
  return (
    <>
      <header className="pick">
        <label>
          Construtor · Prévia revisada
          <select
            value={group}
            onChange={(e) => {
              choose(e.target.value)
              select('')
            }}
          >
            {[...new Set(list.map((x) => x.group))].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Missão
          <select value={item.config.id} onChange={(e) => select(e.target.value)}>
            {choices.map((x) => (
              <option value={x.config.id} key={x.config.id}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
      </header>
      <Experiment key={item.config.id} {...item} />
      <footer>
        Uso interno · Contém respostas. A troca de missão reinicia a tentativa. O progresso dos
        alunos não é alterado.
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')).render(<Demo />)
