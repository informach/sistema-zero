import assert from 'node:assert/strict'
export const SOURCE='23d6700010a51a499483605761226b01404dea6d'
export const PRODUCT='f45209fca800525e6e819ce1102ead68dc14278d'
export function qualifyPythonReport(report){
  assert.deepEqual(report.config.projects.map(p=>p.name).sort(),['chrome','chromium','edge'])
  assert.deepEqual(Object.fromEntries(['expected','unexpected','skipped','flaky'].map(k=>[k,report.stats[k]])),{expected:6,unexpected:0,skipped:0,flaky:0})
  assert.equal(report.errors?.length??0,0)
  const specs=report.suites.flatMap(s=>s.specs)
  assert.deepEqual(specs.map(s=>s.title).sort(),[
    'Raylib 3D: o cenário com regiões carrega e solta pela rota, dez voltas',
    'Raylib 3D: o relevo de mundo grande anda 2 km, quatro voltas'
  ].sort())
  for(const spec of specs){
    assert.deepEqual(spec.tests.map(t=>t.projectName).sort(),['chrome','chromium','edge'])
    for(const test of spec.tests){
      assert.equal(test.status,'expected')
      assert.equal(test.results.length,1)
      assert.equal(test.results[0].status,'passed')
    }
  }
  return {executions:6,uniqueCases:2,projects:['chrome','edge','chromium']}
}
export function qualifyOriginalReceipts({run,jobs,python,distribution,world,inventory}){
  assert.equal(run.id,46306510922);assert.equal(run.head_sha,SOURCE);assert.equal(run.run_attempt,1)
  assert.equal(run.path,'.github/workflows/lg09-readiness.yml')
  assert.equal(run.status,'completed');assert.equal(run.conclusion,'failure')
  assert.deepEqual(jobs.map(j=>j.name).sort(),['contracts','python3d','world2km'])
  for(const name of ['contracts','world2km'])assert.equal(jobs.find(j=>j.name===name).conclusion,'success')
  const py=jobs.find(j=>j.name==='python3d')
  assert.equal(py.conclusion,'failure')
  assert.deepEqual(py.steps.filter(s=>s.conclusion==='failure').map(s=>s.name),['Recusar casos ausentes ou pulados'])
  for(const name of ['Preparar distribuição imutável apenas no cache do runner','Conferir a distribuição exata ativa em produção','Regiões Raylib e percurso do relevo pelos testes existentes'])
    assert.equal(py.steps.find(s=>s.name===name)?.conclusion,'success',name)
  const coverage=qualifyPythonReport(python)
  assert.equal(inventory.productSource,PRODUCT);assert.equal(inventory.operatorSource,SOURCE);assert.equal(inventory.productsUnchanged,true)
  assert.equal(distribution.distributionSha256,'6c99885a25325e5abf19af70d46fbee7d91bc8fbc5904791376c987a846a9d31')
  assert.equal(distribution.promoted,false)
  assert.equal(world.status,'REMOTE_COLLECTION_PASSED');assert.equal(world.tests,2);assert.equal(world.profiles.length,2)
  for(const p of world.profiles){assert.ok(p.quadros>0);assert.match(p.gpu,/swiftshader|llvmpipe|software|basic render/i)}
  assert.equal(world.physicalAcceptance,false)
  return {status:'LG09_REMOTE_RECEIPTS_QUALIFIED',productSource:PRODUCT,originalRun:run.id,originalConclusion:'failure',operatorCountFailurePreserved:true,python:coverage,worldProfiles:2,physicalAcceptance:false,providerMutations:false}
}
