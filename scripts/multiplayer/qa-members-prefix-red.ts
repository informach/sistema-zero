import { mkdir, unlink } from 'node:fs/promises'
import { resolve } from 'node:path'
const root=process.cwd()
const ref='ab72f9ddfdbc8b33b8cf559dbe3318dc1bb788ce'
const folder='packages/members/src/infrastructure/persistence/drizzle/migrations'
const owned='.cache/members-published-upgrade-old-control'
const control='packages/multiplayer/tests/integration/members-old-prefix.control.test.ts'
async function git(path:string) {
 const child=Bun.spawn(['git','show',`${ref}:${path}`],{stdout:'pipe',stderr:'inherit'})
 const bytes=new Uint8Array(await new Response(child.stdout).arrayBuffer())
 if(await child.exited!==0) throw new Error('Cannot read original Members history')
 return bytes
}
const journalBytes=await git(`${folder}/meta/_journal.json`)
const journal=JSON.parse(new TextDecoder().decode(journalBytes))
if(journal.entries.length!==253) throw new Error('Unexpected original history')
await mkdir(resolve(root,'.cache'),{recursive:true})
await mkdir(resolve(root,owned),{recursive:false})
await mkdir(resolve(root,owned,'meta'))
await Bun.write(resolve(root,owned,'meta/_journal.json'),journalBytes)
for(const entry of journal.entries) await Bun.write(resolve(root,owned,`${entry.tag}.sql`),await git(`${folder}/${entry.tag}.sql`))
const path=resolve(root,control)
if(await Bun.file(path).exists()) throw new Error('A control fixture already exists')
const source=await Bun.file('packages/multiplayer/tests/integration/members-remote-upgrade.test.ts').text()
const prefix=`const oldHistory = resolve(import.meta.dir, '../../../../${owned}')\n`
const changed=source.replace("const folder =",prefix+"const folder =")
 .replaceAll('migrationsFolder: folder','migrationsFolder: oldHistory')
 .replace("join(folder, 'meta/_journal.json')","join(oldHistory, 'meta/_journal.json')")
if(changed===source || !changed.includes('migrationsFolder: oldHistory') || !changed.includes('const oldHistory =')) throw new Error('Control did not use the historical delta')
try {
 await Bun.write(path,changed)
 const child=Bun.spawn([process.execPath,'--no-env-file','scripts/multiplayer/qa-sql-clock.ts',control],{stdout:'pipe',stderr:'pipe'})
 const [code,out,err]=await Promise.all([child.exited,new Response(child.stdout).text(),new Response(child.stderr).text()])
 await Bun.write('.cache/members-prefix-negative-control.log',`${out}\n${err}`)
 const text=`${out}\n${err}`.replace(/\x1b\[[0-9;]*m/g,'')
 if(code!==1||!text.includes('Expected length: 253')||!text.includes('Received length: 238')) throw new Error(`Wrong negative-control failure: ${text}`)
 console.info('Original Members delta skipped in real owner migration: 238 rows instead of 253, as expected. Controlled database retired.')
} finally { await unlink(path) }
