import * as Blockly from 'blockly/core'
import { buildWorkspaceStateFromIR } from '../../src/blockly/workspaceState'
import type { EditableStudioProject } from '../../src/core/editableProject'
import { javaScriptProject } from '../../src/core/editableProject'
import { createEmptyProject } from '../../src/core/project'
import { generateProjectFiles } from '../../src/generators'
import { normalizeSZIR } from '../../src/ir'

export function workspaceLifetimeProject() {
  const ir = normalizeSZIR({
    version: 2,
    html: [],
    css: [],
    behavior: {
      start: [{ type: 'var', name: 'pontos', value: { type: 'num', value: 17 } }],
      events: [],
      loops: [],
    },
    extensions: [],
  })
  return {
    ...createEmptyProject('workspace-lifetime', 'Projeto preservado'),
    ir,
    blocksState: buildWorkspaceStateFromIR(ir),
    files: generateProjectFiles({ ir, projectName: 'Projeto preservado' }),
  }
}

/** Observe the real canvas; only the timing of a host transition is controlled. */
export function observeWorkspaceLifetime(afterLoad: () => boolean) {
  const disposed = new WeakSet<Blockly.Workspace>()
  let disposals = 0
  let savesAfterDisposal = 0
  let transitioned = false
  const originalDispose = Blockly.WorkspaceSvg.prototype.dispose
  const originalSave = Blockly.serialization.workspaces.save
  const originalLoad = Blockly.serialization.workspaces.load
  Blockly.WorkspaceSvg.prototype.dispose = function () {
    disposed.add(this)
    disposals++
    return originalDispose.call(this)
  }
  Blockly.serialization.workspaces.save = (workspace) => {
    if (disposed.has(workspace)) savesAfterDisposal++
    return originalSave(workspace)
  }
  Blockly.serialization.workspaces.load = (...args) => {
    const result = originalLoad(...args)
    const workspace = args[1]
    if (
      !transitioned &&
      !workspace.isFlyout &&
      workspace.getTopBlocks(false).some((block) => block.type === 'sz_frame_start')
    )
      transitioned = afterLoad()
    return result
  }
  return {
    status: () => ({ disposals, savesAfterDisposal, transitioned }),
  }
}

export function workspaceLifetimeSnapshot(raw: EditableStudioProject | null) {
  const project = javaScriptProject(raw)
  if (!project) return null
  return {
    script: project.files['script.js'],
    startCount: project.ir ? normalizeSZIR(project.ir).behavior.start.length : 0,
    hasBlocks: project.blocksState !== null,
  }
}
