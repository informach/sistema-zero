import { createFaiscaGameState } from '../../../../../packages/core/src/activity-games'
import { createRoot } from '../../../../../packages/member-shell/node_modules/react-dom/client'
import { FaiscaGameFields } from '../../../../../packages/member-shell/src/components/activity-library/games/faisca-game-fields'

const root = createRoot(document.getElementById('game'))
window.show = ({ config, prompt }) => {
  let state = createFaiscaGameState(config)
  function render() {
    window.state = state
    root.render(
      <>
        <h3 data-mission={config.id} style={{ fontSize: 19, fontWeight: 800 }}>
          {prompt}
        </h3>
        <FaiscaGameFields
          key={config.id}
          id="aula"
          config={config}
          state={state}
          disabled={false}
          marks={new Set()}
          onChange={(v) => {
            state = v
            render()
          }}
          onSay={() => {}}
          onDecide={() => {}}
        />
      </>,
    )
  }
  render()
}
