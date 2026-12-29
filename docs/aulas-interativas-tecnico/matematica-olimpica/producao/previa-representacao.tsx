import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MathRepresentationBoard } from '../../../../packages/member-shell/src/components/activity-library/math-representation-board'

function Preview() {
  const [answer, setAnswer] = useState('')
  return (
    <main>
      <header>
        <img src="../assets/zappy.webp" alt="Zappy" />
        <div>
          <p>Matemática · representar e comparar</p>
          <h1>Uma ideia com peças</h1>
        </div>
      </header>
      <p>
        Crie uma representação, mude as posições e compare. Você pode tocar, usar as setas ou
        arrastar.
      </p>
      <MathRepresentationBoard
        draftKey="previa-local-matematica"
        disabled={false}
        onRecord={(text) => setAnswer((old) => old + text)}
      />
      <label htmlFor="answer">Minha explicação</label>
      <textarea id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} />
      <p>
        Esta prévia usa o mesmo componente das atividades da plataforma. O rascunho fica neste
        aparelho.
      </p>
    </main>
  )
}
const root = document.getElementById('root')
if (root) createRoot(root).render(<Preview />)
