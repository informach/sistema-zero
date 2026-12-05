import { StudioBlockView } from '@sistemazero/member-shell/components/studio/studio-block'
import { useState } from 'react'
import source from '../../../../docs/aulas-interativas/faisca/o-jardim-secreto/jardim-3d.szproject.json'
import { disk, edit, read, saving } from '../../../studio/e2e/helpers/jardimExit'

declare global {
  interface Window {
    jardimExit?: { edit: typeof edit; read: typeof read; disk: typeof disk; saving: typeof saving }
  }
}
export function JardimExitFixture() {
  const [open, setOpen] = useState(true)
  window.jardimExit = { edit, read, disk, saving }
  return (
    <>
      <button type="button" onClick={() => setOpen(false)}>
        Sair da aula
      </button>
      <button type="button" onClick={() => setOpen(true)}>
        Voltar à aula
      </button>
      {open && (
        <div data-jardim-exit-editor>
          <StudioBlockView
            blockId="jardim-exit"
            content={{
              kind: 'studio',
              purpose: 'experiment',
              initialProject: source,
              level: 'intermediario',
            }}
            studioState={null}
          />
        </div>
      )}
    </>
  )
}
