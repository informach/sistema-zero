import {execFileSync} from 'node:child_process'
import {prepareSsh} from './kids-journey-rollout.mjs'
async function check(){
const e=process.env
let stage='staging'
const result=[]
try{
if(e.RAILWAY_ENVIRONMENT_ID!=='f634cff6-aafb-4804-8b69-172fad4e946e'||e.RAILWAY_SERVICE_ID!=='aa282801-ffba-477c-af6d-394b2f4f9af9')throw Error()
stage='consulta'
const db=new Bun.SQL(e.DATABASE_URL)
const rows=await db.begin('READ ONLY',async tx=>{
await tx.unsafe("SET LOCAL statement_timeout='6s'")
return tx.unsafe(`with owner as (select id from auth.users where role in ('admin','superadmin') and encode(sha256(convert_to(email,'UTF8')),'hex')='d47db2887e002de19a8ef92864e856af97a5d989fc01488c894de24cf730238a')
select c.item_id,c.storage_ref,c.revision,c.synced_at,c.canonical,owner.id
from owner join (
select subject_id user_id,subject_id account_id,item_id,storage_ref,revision,synced_at,true canonical from members.learning_creations where subject_kind='adult_account' and audience='adult' and tool='studio' and kind='classic' and deleted_at is null
union all
select user_id,account_id,item_id,storage_ref,revision,synced_at,false canonical from members.creations where audience='adult' and tool='studio' and kind='classic' and deleted_at is null
) c on c.user_id=owner.id and c.account_id=owner.id where storage_ref is not null order by synced_at desc limit 15`)
})
await db.close()
stage='manifesto'
result.push({projetos:rows.length})
const client=new Bun.S3Client({endpoint:'https://'+e.R2_ACCOUNT_ID+'.r2.cloudflarestorage.com',accessKeyId:e.R2_ACCESS_KEY_ID,secretAccessKey:e.R2_SECRET_ACCESS_KEY,bucket:e.R2_UGC_BUCKET})
for(const row of rows){
const prefix='creations/adult/'+row.id+'/studio/'+row.item_id+'/'
const key=row.storage_ref
if(!key.startsWith(prefix)&&!key.startsWith('subject-creations/v1/adult_account/'+prefix)){result.push({prefix:false});continue}
const path=row.canonical&&key.startsWith(prefix)?'subject-creations/v1/adult_account/'+key:key
stage='leitura'
const blob=new Uint8Array(await client.file(path).arrayBuffer().catch(()=>null));if(!blob.length){result.push({missing:row.canonical});continue}
stage='abrir'
const str=new TextDecoder().decode(blob[0]===31?Bun.gunzipSync(blob):blob)
if(!/setStateAnim|set_state_anim|autoAnimate|auto_animate|stateAnimation/i.test(str))continue
const doc=JSON.parse(str)
const p=doc.program??doc.project??doc
const dict=new Map()
const label=v=>{if(!dict.has(v))dict.set(v,dict.size+1);return dict.get(v)}
let out=[]
function walk(o,depth=0,zone='start'){
if(!o||typeof o!=='object'||depth>90||out.length>170)return
if(Array.isArray(o)){for(const x of o)walk(x,depth,zone);return}
let t=typeof o.type==='string'?o.type:''
if(/^[a-zA-Z0-9_:.-]{1,45}$/.test(t)&&!['number','literal','num','string','boolean'].includes(t)){
let f={}
for(const [k,v] of Object.entries(o.fields??o)){
if(/^(spriteVar|sheetVar|name|target|sprite|sheet|SPRITE|NAME|SHEET|VAR|varName|variable|assetName|imageName|image|ASSET|asset|idVar)$/.test(k)&&typeof v==='string')f[k]=label(v)
if(/^(state|STATE)$/.test(k)&&/^(parado|andando|pulando|caindo|vertical|dano)$/.test(v))f[k]=v
const n=typeof v==='number'?v:v?.value
if(typeof n==='number'&&/^[a-zA-Z_]+$/.test(k))f[k]=n
}
out.push([zone,t,f]);if(!t.startsWith('sz_'))zone=t
}
for(const [k,v]of Object.entries(o))if(!['assets','files','history','undo','redo','thumbnail'].includes(k))walk(v,depth+1,/^(setup|loop|update|start|draw|frame|tick)$/.test(k)?k:zone)
}
walk(p)
result.push({revision:row.revision,canonical:row.canonical,date:row.synced_at,shape:Object.keys(p).filter(x=>/^[a-zA-Z_]{1,30}$/.test(x)),out})
if(out.some(x=>/setStateAnim|set_state_anim/.test(x[1])))break
}
stage='ok'
}catch(err){stage+='-'+String(err.errno??err.code??err.name).replace(/[^A-Z0-9_]/gi,'').slice(0,36)}
console.log('REVIEW2D '+JSON.stringify({stage,result}))
}
const ssh=prepareSsh(process.env)
try{
const {RAILWAY_TOKEN,RAILWAY_SSH_PRIVATE_KEY,RAILWAY_SSH_KNOWN_HOSTS,...env}=process.env
const r=execFileSync('railway',['ssh','-p',env.RAILWAY_PROJECT_ID,'-e',env.STAGING_ENV_ID,'-s','aa282801-ffba-477c-af6d-394b2f4f9af9','-i',ssh.identity,'--','bun','-e','('+check.toString()+')()'],{timeout:90000,encoding:'utf8',stdio:'pipe',env:{...env,RAILWAY_API_TOKEN:RAILWAY_TOKEN}})
const line=r.split(/\r?\n/).find(l=>l.startsWith('REVIEW2D '))
if(!line)throw Error()
console.log(line)
}catch(err){console.log('transporte',err.status??'formato', ['Permission denied','not authorized','not found','timed out','rate limit','SyntaxError'].filter(i=>String(err.stderr).includes(i)));process.exitCode=1}finally{ssh.dispose()}
