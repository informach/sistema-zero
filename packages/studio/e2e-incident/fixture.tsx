import { createRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import * as Blockly from 'blockly/core'
import { StudioLesson } from '../src/studio/StudioLesson'
import { createEmptyProject } from '../src/core/project'
import { buildWorkspaceStateFromIR } from '../src/blockly/workspaceState'
import { generateProjectFiles } from '../src/generators'
import type { StudioHandle } from '../src/studio/types'
import { LessonSections } from '../../member-shell/src/components/lesson-sections'
import { StudioBlockView } from '../../member-shell/src/components/studio/studio-block'
import official from '../../../docs/aulas-interativas/faisca/a-ilha-do-farol/ilha-do-farol.szproject.json'

const ir = { version: 2 as const, html: [], css: [], behavior: { start: [{ type: 'var' as const, name: 'pontos', value: { type: 'num' as const, value: 17 } }], events: [], loops: [] }, extensions: [] }
const seed = new URLSearchParams(location.search).has('course') ? { ...official, id:'incident-course-reference' } : { ...createEmptyProject('incident-synthetic', 'Projeto preservado'), ir, blocksState: buildWorkspaceStateFromIR(ir), files: generateProjectFiles({ ir, projectName: 'Projeto preservado' }) }
const handle = createRef<StudioHandle>()
const events: unknown[] = []
const disposed = new WeakSet<Blockly.Workspace>()
const dispose = Blockly.WorkspaceSvg.prototype.dispose
Blockly.WorkspaceSvg.prototype.dispose = function () { disposed.add(this); events.push({ kind: 'dispose', time: performance.now() }); return dispose.call(this) }
const save = Blockly.serialization.workspaces.save
Blockly.serialization.workspaces.save = function (workspace) { events.push({ kind: 'workspace-save', disposed: disposed.has(workspace), blocks: workspace.getAllBlocks(false).length, time: performance.now() }); return save(workspace) }
const load = Blockly.serialization.workspaces.load
const raceKind = new URLSearchParams(location.search).get('race')
let switchOnLoad = raceKind === '1' || raceKind === 'layout'
Blockly.serialization.workspaces.load = function (state, workspace, options) {
  const result = load(state, workspace, options)
  if (switchOnLoad && handle.current) { switchOnLoad = false; events.push({ kind: 'switch-during-load', raceKind }); flushSync(() => raceKind === 'layout' ? (window as any).incident.setWidth(600) : handle.current!.setMode('bridge')) }
  return result
}
function App() {
  const [width, setWidth] = useState(1200)
  const [hidden, setHidden] = useState(false)
  ;(window as any).incident = { events, seed, handle, setWidth, hide: (value:boolean)=>flushSync(()=>setHidden(value)), project: () => handle.current?.getProject(), save: () => handle.current?.save(), mode: (mode: 'blocks' | 'bridge') => flushSync(() => handle.current?.setMode(mode)) }
  return <div style={{ width, height: 700, display:hidden?'none':undefined }}><StudioLesson ref={handle} initialProject={seed} persistence="none" autoRun={false} allowedModes={['blocks', 'bridge']} features={{ preview: false }} onChange={(project, reason) => events.push({ kind: 'change', reason, ir: project.ir, blocksState: project.blocksState, time: performance.now() })} /></div>
}
const studio = { kind: 'studio' as const, initialProject: seed, level: 'intermediario' as const, allowedModes: ['blocks', 'bridge'] as const }
const lesson = { id:'incident-lesson',slug:'incident-lesson',courseSlug:'incident-course',moduleId:'incident-module',title:'Navegação com projeto preservado',completed:false,positionSeconds:null,estimatedMinutes:null,attachments:[],structureRevision:'incident-r1',blocks:[{id:'studio',kind:'studio' as const,sortOrder:0,content:studio},{id:'closing',kind:'rich_text' as const,sortOrder:1,content:{kind:'rich_text' as const,markdown:'O que você descobriu'}},{id:'share',kind:'rich_text' as const,sortOrder:2,content:{kind:'rich_text' as const,markdown:'Sua ilha está pronta'}}],sections:[{id:'creation',title:'Faça seu jogo',blockIds:['studio'],workspaceBlockId:'studio',externalTool:null},{id:'review',title:'O que você descobriu no 3D',blockIds:['closing'],workspaceBlockId:null,externalTool:null},{id:'share',title:'Sua ilha está pronta',blockIds:['share'],workspaceBlockId:'studio',externalTool:null}] }
function NavigationApp() {
  ;(window as any).navigationProbe = { events, saved: async () => (await import('../src/index')).loadProjectSnapshotForCloud('sz-lesson-studio-studio',{namespace:''}), edit: () => { const ws = Blockly.common.getAllWorkspaces().find(w=>!w.isFlyout&&w.getAllBlocks(false).some(b=>b.type==='sz_val_number'));if(!ws)throw Error('Workspace ausente');ws.getAllBlocks(false).find(b=>b.type==='sz_val_number')!.setFieldValue(18,'NUM') } }
  return <main className="kids-aula" style={{width:1200,height:850}}><LessonSections lesson={lesson} kids renderBlocks={blocks=>blocks.map(block=>block.kind==='studio'?<StudioBlockView key={block.id} blockId={block.id} content={studio} studioState={null} />:<p key={block.id}>{block.content.markdown}</p>)} /></main>
}
createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).has('navigation')?<NavigationApp/>:<App />)



