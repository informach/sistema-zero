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
import { normalizeSZIR, SZIRV2Schema } from './src/ir'
import { parseJS } from './src/parsers/js'
for(const [nome,regra,pergunta] of [
['Lista','g.lembrarLista("Sol,Lua,Mar");g.esconderDepois(5);','Guarde a ordem!'],
['Busca','g.espalhar("Lua");g.parecido("Sol");g.quantosAchar(4);','Ache quatro luas.'],
['Barco','g.valeTocar("Barco");g.deixarPassar("Pedra");','Toque quando vir o barco.'],
['Salto','g.alvoDoSalto(7);g.forcaDoSalto(4);','Acerte a força do salto!'],
['Dupla','g.segredoDaDupla("Bola");g.opcoesDaDupla("Copo,Chave,Sol");','Dê uma pista.'],
['Relogio','g.mostrar("relogio",8,0);g.certa(8);','Que horas são?']
]){
const source='SZTreino.jogo({ visual: function () { SZTreino.cenario("pronta:praia"); SZTreino.personagem("pronta:robo"); }, regra: function () { SZTreino.perguntar("'+pergunta+'"); '+regra.replaceAll("g.","SZTreino.")+' }, rodadas: function () { SZTreino.responder("'+(nome==='Relogio'?'digitar':'tocar')+'",4); SZTreino.rodadas(1); } });'
guardar(nome,SZIRV2Schema.parse(normalizeSZIR({html:[],css:[],js:parseJS(source),extensions:[{extensionId:'jogo-de-treino'}]})))
}
