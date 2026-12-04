import { createRef, useState } from 'react'
import { createRoot, flushSync } from 'react-dom/client'
import * as Blockly from 'blockly/core'
import { StudioLesson } from '../src/studio/StudioLesson'
import { createEmptyProject } from '../src/core/project'
import { buildWorkspaceStateFromIR } from '../src/blockly/workspaceState'
import { generateProjectFiles } from '../src/generators'
import type { StudioHandle } from '../src/studio/types'

const ir = { version: 2 as const, html: [], css: [], behavior: { start: [{ type: 'var' as const, name: 'pontos', value: { type: 'num' as const, value: 17 } }], events: [], loops: [] }, extensions: [] }
const seed = { ...createEmptyProject('incident-synthetic', 'Projeto preservado'), ir, blocksState: buildWorkspaceStateFromIR(ir), files: generateProjectFiles({ ir, projectName: 'Projeto preservado' }) }
const handle = createRef<StudioHandle>()
const events: unknown[] = []
const disposed = new WeakSet<Blockly.Workspace>()
const dispose = Blockly.WorkspaceSvg.prototype.dispose
Blockly.WorkspaceSvg.prototype.dispose = function () { disposed.add(this); events.push({ kind: 'dispose', time: performance.now() }); return dispose.call(this) }
const save = Blockly.serialization.workspaces.save
Blockly.serialization.workspaces.save = function (workspace) { events.push({ kind: 'workspace-save', disposed: disposed.has(workspace), blocks: workspace.getAllBlocks(false).length, time: performance.now() }); return save(workspace) }
const load = Blockly.serialization.workspaces.load
let switchOnLoad = new URLSearchParams(location.search).get('race') === '1'
Blockly.serialization.workspaces.load = function (state, workspace, options) {
  const result = load(state, workspace, options)
  if (switchOnLoad && handle.current) { switchOnLoad = false; events.push({ kind: 'switch-during-load' }); flushSync(() => handle.current!.setMode('bridge')) }
  return result
}
function App() {
  const [width, setWidth] = useState(1200)
  ;(window as any).incident = { events, seed, handle, setWidth, project: () => handle.current?.getProject(), save: () => handle.current?.save(), mode: (mode: 'blocks' | 'bridge') => flushSync(() => handle.current?.setMode(mode)) }
  return <div style={{ width, height: 700 }}><StudioLesson ref={handle} initialProject={seed} persistence="none" autoRun={false} allowedModes={['blocks', 'bridge']} features={{ preview: false }} onChange={(project, reason) => events.push({ kind: 'change', reason, ir: project.ir, blocksState: project.blocksState, time: performance.now() })} /></div>
}
createRoot(document.getElementById('root')!).render(<App />)
