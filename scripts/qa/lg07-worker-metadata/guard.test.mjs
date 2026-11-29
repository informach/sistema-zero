import {test}from'node:test'
import assert from'node:assert/strict'
import{assertWorkerSettingsAfterSecretUpdate as check}from'./guard.mjs'
const before='73a68208-68c2-4062-9721-5d95fa688b34',after='b2905d22-9cf7-481b-93b7-d04a0b9e7cb4'
const oldHash='8a32c9391e9dd6c21b35135e946c357ddf5304b03ff328e44216d964f7492b30',newHash='83f734a801bb2c6f97915ecb2cf714cf818919371497183b25f2df90338b0638'
const b={version:before,settingsFieldHashes:{annotations:oldHash,compatibility_date:'a'.repeat(64),observability:'b'.repeat(64)}}
const c={version:after,settingsFieldHashes:{...b.settingsFieldHashes,annotations:newHash}}
const a={beforeVersion:before,afterVersion:after,oldAnnotations:{'workers/message':'LG06 Python qualificado; Molda e campanhas preservados','workers/triggered_by':'upload'},newAnnotations:{'workers/triggered_by':'secret'},currentAnnotations:{'workers/triggered_by':'secret'},settingsAnnotationHash:newHash}
test('accepts the exact server-produced secret-update annotations while all operational fields match',()=>assert.doesNotThrow(()=>check(b,c,a)))
test('rejects a different compatibility date',()=>assert.throws(()=>check(b,{...c,settingsFieldHashes:{...c.settingsFieldHashes,compatibility_date:'c'.repeat(64)}},a)))
test('rejects any changed operational field',()=>assert.throws(()=>check(b,{...c,settingsFieldHashes:{...c.settingsFieldHashes,observability:'c'.repeat(64)}},a)))
test('rejects added or removed settings fields',()=>{assert.throws(()=>check(b,{...c,settingsFieldHashes:{...c.settingsFieldHashes,extra:'c'.repeat(64)}},a));const fields={...c.settingsFieldHashes};delete fields.observability;assert.throws(()=>check(b,{...c,settingsFieldHashes:fields},a))})
test('rejects missing provenance or another Worker version',()=>{assert.throws(()=>check(b,c,{...a,beforeVersion:'wrong'}));assert.throws(()=>check(b,c,{...a,afterVersion:'wrong'}))})
test('rejects annotations that do not hash to the captured before/after snapshots',()=>{assert.throws(()=>check(b,c,{...a,oldAnnotations:{...a.oldAnnotations,'workers/message':'different'}}));assert.throws(()=>check(b,c,{...a,settingsAnnotationHash:'wrong'}))})
test('rejects any annotation other than the observed server secret trigger',()=>{assert.throws(()=>check(b,c,{...a,newAnnotations:{'workers/triggered_by':'upload'}}));assert.throws(()=>check(b,c,{...a,newAnnotations:{...a.newAnnotations,'workers/tag':'unreviewed'}}))})
test('rejects current settings inconsistent with the version annotations',()=>assert.throws(()=>check(b,c,{...a,currentAnnotations:{'workers/triggered_by':'upload'}})))
