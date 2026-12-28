import { createFaiscaGameState } from '../../../../../packages/core/src/activity-games'
import { createRoot } from '../../../../../packages/member-shell/node_modules/react-dom/client'
import { FaiscaGameStage } from '../../../../../packages/member-shell/src/components/activity-library/games/faisca-game-stage'

const root = createRoot(document.getElementById('game'))
window.show = ({ config, prompt, resume }) => {
  let state = resume ?? createFaiscaGameState(config)
  function render() {
    window.state = state
    root.render(
      <>
        <h3 data-mission={config.id} style={{ fontSize: 19, fontWeight: 800 }}>
          {prompt}
        </h3>
        <FaiscaGameStage
          key={config.id}
          stepId="aula"
          naAula
          prompt={prompt}
          hints={[config.help]}
          hintCount={0}
          onHint={() => {}}
          canCheck
          readOnly={false}
          delayed={false}
          onCheck={() => {}}
          onReset={() => {
            state = createFaiscaGameState(config)
            render()
          }}
          config={config}
          state={state}
          disabled={false}
          onChange={(v) => {
            state = v
            render()
          }}
          onDecide={() => {}}
        />
      </>,
    )
  }
  render()
}
