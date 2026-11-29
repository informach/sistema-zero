import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import {qualifyOriginalReceipts} from './receipt-guard.mjs'
assert.equal(process.env.GITHUB_ACTIONS,'true')
const api=async suffix=>{
 const r=await fetch('https://api.github.com/repos/informach/sistema-zero/actions/'+suffix,{headers:{authorization:'Bearer '+process.env.GH_TOKEN,accept:'application/vnd.github+json'},signal:AbortSignal.timeout(20000)})
 assert.equal(r.status,200);return r.json()
}
const [run,jobs]=await Promise.all([api('runs/46306510922'),api('runs/46306510922/jobs?per_page=100')])
const read=async p=>JSON.parse(await fs.readFile('.cache/lg09/original/'+p,'utf8'))
const receipt=qualifyOriginalReceipts({run,jobs:jobs.jobs,python:await read('python/python3d-report.json'),distribution:await read('python/python-distribution.json'),inventory:await read('contracts/inventory.json'),world:await read('world/.cache/lg09/world2km-qualified.json')})
receipt.at=new Date().toISOString()
receipt.readbackRun=Number(process.env.GITHUB_RUN_ID)
receipt.readbackSource=process.env.GITHUB_SHA
await fs.writeFile('.cache/lg09/receipt-readback-qualified.json',JSON.stringify(receipt,null,2)+'\n')
console.log(JSON.stringify(receipt))
