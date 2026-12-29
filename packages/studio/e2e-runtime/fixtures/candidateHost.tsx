import type { StudioProBuilderAdapter } from '@sistemazero/core/studio/pro-builder'
import type { StudioPythonPreviewReference } from '@sistemazero/core/studio/python-preview'
import { createRoot } from 'react-dom/client'
import { PythonProPreview } from '../../src/components/preview/PythonCandidatePreview'
import { refinePythonProjectDocument } from '../../src/state/pythonProjectValidation'
import { StudioStoresContext } from '../../src/state/storesContext'
import { createStudioStores } from '../../src/state/studioStores'
import { StudioExecutionProvider } from '../../src/studio/observation'
import {
  StudioProCandidatePreviewProvider,
  useProCandidatePreview,
} from '../../src/studio/pro-candidate-preview'
import { StudioTutorProvider } from '../../src/studio/tutor'

/**
 * The Pro candidate preview ("Proposta Python") through the product component: the Pro project in
 * the store, the tutor's builder authorizing the stored preview, and `PythonProPreview` mounting
 * the studio-runtime launcher in its credentialless, sandboxed iframe.
 */
const created = (await (await fetch('/candidate-preview', { method: 'POST' })).json()) as {
  project: unknown
  reference: StudioPythonPreviewReference
}
const project = await refinePythonProjectDocument(created.project)
const stores = createStudioStores({ persistence: 'none' })
stores.project.setState({ project, editingAccess: 'author' })
const builder: StudioProBuilderAdapter = {
  create: async () => {
    throw new Error('A prova não cria propostas.')
  },
  latest: async () => null,
  cancel: async () => null,
  authorizePythonPreview: async () => structuredClone(created.reference),
}
let show: (() => boolean) | undefined
function Probe() {
  const api = useProCandidatePreview()
  show = () =>
    api.show({
      kind: 'python',
      jobId: crypto.randomUUID(),
      projectId: project.id,
      version: 1,
      revisionHash: 'd'.repeat(64),
      reference: created.reference,
    })
  return api.candidate ? <PythonProPreview /> : null
}
// The app's stylesheet sizes the preview; this probe has none. A visible frame keeps animating.
const style = document.createElement('style')
style.textContent = '#candidate{width:960px;height:720px}#candidate iframe{width:100%;height:640px}'
document.head.append(style)
const root = document.createElement('div')
root.id = 'candidate'
document.body.append(root)
createRoot(root).render(
  <StudioExecutionProvider
    value={{ editingAccess: 'author', autoRun: false, requireIsolatedPreview: false, muted: false }}
  >
    <StudioStoresContext.Provider value={stores}>
      <StudioTutorProvider
        value={{
          adapter: {
            builder,
            loadHistory: async () => ({ messages: [], nextCursor: null }),
            deleteHistory: async () => {},
            ask: async () => {
              throw new Error('A prova não conversa com o tutor.')
            },
            feedback: async () => {},
          },
        }}
      >
        <StudioProCandidatePreviewProvider>
          <Probe />
        </StudioProCandidatePreviewProvider>
      </StudioTutorProvider>
    </StudioStoresContext.Provider>
  </StudioExecutionProvider>,
)
const api = {
  /** Opens the candidate as the tutor's "Experimentar proposta" does. */
  show() {
    if (!show) throw new Error('A prévia ainda não montou.')
    return show()
  },
}
declare global {
  var candidateProbe: typeof api
}
globalThis.candidateProbe = api
