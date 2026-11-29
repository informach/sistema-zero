import {test} from 'node:test'
import assert from 'node:assert/strict'
import {qualifyPythonReport} from './receipt-guard.mjs'
const make=()=>({
 config:{projects:['chrome','edge','chromium'].map(name=>({name}))},
 stats:{expected:6,unexpected:0,skipped:0,flaky:0},errors:[],
 suites:[{specs:['Raylib 3D: o cenário com regiões carrega e solta pela rota, dez voltas','Raylib 3D: o relevo de mundo grande anda 2 km, quatro voltas'].map(title=>({title,tests:['chrome','edge','chromium'].map(projectName=>({projectName,status:'expected',results:[{status:'passed'}]}))}))}]
})
test('aceita exatamente os dois casos nos três projetos existentes',()=>assert.equal(qualifyPythonReport(make()).executions,6))
test('recusa projeto omitido mesmo com total seis',()=>{const r=make();r.suites[0].specs[0].tests.pop();assert.throws(()=>qualifyPythonReport(r))})
test('recusa projeto duplicado que disfarça ausência de outro',()=>{const r=make();r.suites[0].specs[0].tests[2].projectName='chrome';assert.throws(()=>qualifyPythonReport(r))})
test('recusa teste pulado',()=>{const r=make();r.stats.skipped=1;assert.throws(()=>qualifyPythonReport(r))})
test('recusa tentativa adicional ou flaky',()=>{const r=make();r.suites[0].specs[0].tests[0].results.push({status:'passed'});assert.throws(()=>qualifyPythonReport(r))})
test('recusa caso diferente',()=>{const r=make();r.suites[0].specs[0].title='outro';assert.throws(()=>qualifyPythonReport(r))})
test('recusa erro global mesmo com seis passes',()=>{const r=make();r.errors.push({message:'falha'});assert.throws(()=>qualifyPythonReport(r))})
