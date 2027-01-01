import {buildWorkspaceStateFromIR} from './src/blockly/workspaceState'
import { writeFileSync } from 'node:fs'
import { createEmptyProject } from './src/core/project'
import { generateProjectFiles } from './src/generators/project'
import { trainingGameManifest } from './src/official-extensions/training-game/manifest'
function guardar(nome,ir){
const projectName = 'Treino '+nome+' '+process.env.GITHUB_RUN_ID.slice(-6)+'-'+process.env.GITHUB_RUN_ATTEMPT
const project = {...createEmptyProject('jogo-teste-'+crypto.randomUUID(),projectName),ir,blocksState:buildWorkspaceStateFromIR(ir),files:generateProjectFiles({ir,projectName}),installedExtensions:[{id:trainingGameManifest.id,version:trainingGameManifest.version,installedAt:0}]}
writeFileSync(process.env.RUNNER_TEMP+'/'+nome+'.json',JSON.stringify(project))
}
import { trainingGameExamples } from './src/official-extensions/training-game/examples'
guardar('Antigo',trainingGameExamples.find(x=>x.name==='Grupos iguais').ir)
