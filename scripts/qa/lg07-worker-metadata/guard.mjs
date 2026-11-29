import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,stable(v)])):x
const hash=x=>createHash('sha256').update(JSON.stringify(stable(x))).digest('hex')
export function assertWorkerSettingsAfterSecretUpdate(baseline,current,annotations){
 assert.equal(annotations.beforeVersion,baseline.version);assert.equal(annotations.afterVersion,current.version)
 assert.equal(hash(annotations.oldAnnotations),baseline.settingsFieldHashes.annotations);assert.equal(hash(annotations.newAnnotations),current.settingsFieldHashes.annotations);assert.equal(annotations.settingsAnnotationHash,current.settingsFieldHashes.annotations)
 assert.deepEqual(annotations.currentAnnotations,annotations.newAnnotations)
 const allowed=['workers/message','workers/tag','workers/triggered_by'];for(const map of [annotations.oldAnnotations,annotations.newAnnotations]){assert.ok(map&&typeof map==='object'&&!Array.isArray(map));for(const [k,v]of Object.entries(map)){assert.ok(allowed.includes(k));assert.equal(typeof v,'string')}}
 assert.deepEqual(annotations.newAnnotations,{'workers/triggered_by':'secret'})
 const fields=Object.keys(baseline.settingsFieldHashes).sort();assert.deepEqual(Object.keys(current.settingsFieldHashes).sort(),fields)
 for(const field of fields)if(field!=='annotations')assert.equal(current.settingsFieldHashes[field],baseline.settingsFieldHashes[field],field)
 return{onlyVersionAnnotationsChanged:true,oldTrigger:annotations.oldAnnotations['workers/triggered_by'],newTrigger:'secret'}
}
