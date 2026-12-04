from pathlib import Path
import copy, hashlib, json, re, subprocess, sys
sys.stdout.reconfigure(encoding='utf-8')
ROOT=Path.cwd().resolve()
REMOTE='f005b6a8b1c8cd1d9b5fc2653615f7a8ca2bcbe5'
OWNER=sys.argv[1]
if OWNER not in ['members']: raise RuntimeError('Unreviewed history owner')
if '--ci' not in sys.argv: raise RuntimeError('Generation is offloaded to an owned CI checkout while local RAM is scarce')
FOLDER=f'packages/{OWNER}/src/infrastructure/persistence/drizzle/migrations'
JOURNAL=FOLDER+'/meta/_journal.json'
MANIFEST='docs/qa/multiplayer/migration-sources-familia-20261203/manifest.json'
STAGE=ROOT/f'.cache/mp-remotef005-{OWNER}-20261204-v1'
CONFIG=ROOT/f'.cache/mp-remotef005-{OWNER}.drizzle.config.ts'
def git(ref,path): return subprocess.check_output(['git','show',ref+':'+path])
def load(ref,path): return json.loads(git(ref,path))
def same(a,b): return a==b
sha=lambda b: hashlib.sha256(b).hexdigest()
def save(path,data):
 path.parent.mkdir(parents=True,exist_ok=True)
 path.write_bytes(data if isinstance(data,bytes) else data.encode('utf-8'))
merge=subprocess.check_output(['git','rev-parse','HEAD^2'],text=True).strip()
if merge!=REMOTE: raise RuntimeError('Wrong frozen merge')
old=load('HEAD^1',JOURNAL); published=load(REMOTE,JOURNAL)
manifest=json.loads((ROOT/MANIFEST).read_text(encoding='utf-8'))
evidence=manifest['packages'][OWNER]
old_count=len(evidence['preservedRemoteJournal']['entries'])
expected=(257,241,239,21)
if (len(old['entries']),len(published['entries']),old_count)!=expected[:3]: raise RuntimeError('Unexpected history lengths')
if old['entries'][:old_count]!=published['entries'][:old_count]: raise RuntimeError('Published prefix changed')
if old['entries'][:old_count]!=evidence['preservedRemoteJournal']['entries']: raise RuntimeError('The accepted local prefix changed')
if STAGE.exists(): raise RuntimeError('Do not implicitly resume a generated staging history')
STAGE.mkdir(parents=True); (STAGE/'meta').mkdir()
for entry in published['entries']:
 if not re.fullmatch(r'\d{4}_[a-z0-9_-]+',entry['tag']): raise RuntimeError('Unsafe published path')
 save(STAGE/(entry['tag']+'.sql'),git(REMOTE,FOLDER+'/'+entry['tag']+'.sql'))
listing=subprocess.check_output(['git','ls-tree','-r','--name-only',REMOTE,'--',FOLDER+'/meta'],text=True).splitlines()
for path in listing:
 if path.endswith('_snapshot.json'): save(STAGE/'meta'/Path(path).name,git(REMOTE,path))
save(STAGE/'meta/_journal.json',git(REMOTE,JOURNAL))
old_base=load('HEAD^1',f'{FOLDER}/meta/{old_count-1:04d}_snapshot.json')
old_latest=load('HEAD^1',f'{FOLDER}/meta/{len(old["entries"])-1:04d}_snapshot.json')
remote_latest=load(REMOTE,f'{FOLDER}/meta/{len(published["entries"])-1:04d}_snapshot.json')
expected_schema={}
for section in ['tables','enums','schemas','sequences','views','roles','policies']:
 a=old_base.get(section,{}); b=old_latest.get(section,{}); c=remote_latest.get(section,{})
 target=copy.deepcopy(c)
 for name in set(a)|set(b):
  if name not in b: raise RuntimeError('Unpublished schema removes an existing object')
  if a.get(name)!=b[name]:
   if name in a and c.get(name)!=a[name]: raise RuntimeError('Both sides changed schema object: '+name)
   if name not in a and name in c: raise RuntimeError('Both sides added schema object: '+name)
   target[name]=b[name]
 expected_schema[section]=target
new_tables=set(old_latest['tables'])-set(old_base['tables'])
if len(new_tables)!=expected[3]: raise RuntimeError('Changed additive table inventory')
old_delta=evidence['generatedDelta']; delta_bytes=git('HEAD^1',old_delta)
archive=f'docs/qa/multiplayer/migration-sources-familia-20261204/{OWNER}/{Path(old_delta).name}'
save(ROOT/archive,delta_bytes)
archives=evidence.setdefault('priorIntegrationDeltas',[])
archives.append(dict(previousPath=old_delta,archive=archive,sha256=sha(delta_bytes)))
customs=[]
for source in evidence['sources']:
 if source.get('reissuedAs'):
  body=(ROOT/source['archive']).read_bytes()
  if sha(body)!=source['sha256'] or body!=git('HEAD^1',source['reissuedAs']): raise RuntimeError('Custom source differs')
  customs.append((source,'reissuedAs',body,Path(source['reissuedAs']).stem[5:]))
for source in evidence.get('additionalCustomMigrations',[]):
 body=git('HEAD^1',source['path'])
 if sha(body)!=source['sha256']: raise RuntimeError('Additional custom source differs')
 extra_archive=f'docs/qa/multiplayer/migration-sources-familia-20261204/{OWNER}/{Path(source["path"]).name}'
 save(ROOT/extra_archive,body)
 source['archive']=extra_archive
 customs.append((source,'path',body,Path(source['path']).stem[5:]))
old_custom_tags=[Path(source[key]).stem for source,key,body,name in customs]
if [e['tag'] for e in old['entries'][old_count+1:]]!=old_custom_tags: raise RuntimeError('Custom ordering changed')
save(CONFIG,f"import config from '../packages/{OWNER}/drizzle.config'\nexport default {{...config,out:'../../.cache/{STAGE.name}'}}\n")
def generate(*args,drift=False):
 before=json.loads((STAGE/'meta/_journal.json').read_text(encoding='utf-8'))
 run=subprocess.run(['bun','--no-env-file','run','db:generate','--','--config',str(CONFIG),*args],cwd=ROOT/'packages'/OWNER,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 output=run.stdout.decode('utf-8')
 if run.returncode or re.search(r'(^|\n)Error:',output): raise RuntimeError(output)
 after=json.loads((STAGE/'meta/_journal.json').read_text(encoding='utf-8'))
 count=len(after['entries'])-len(before['entries'])
 if drift:
  if count or 'No schema changes, nothing to migrate' not in output: raise RuntimeError('Final schema drift: '+output)
  return None
 if count!=1: raise RuntimeError('Generator did not produce exactly one migration: '+output)
 print(OWNER,after['entries'][-1]['tag'],flush=True)
 return after['entries'][-1]['tag']
delta=generate('--name','multiplayer_familia_integration')
new_delta=(STAGE/(delta+'.sql')).read_text(encoding='utf-8')
if re.search(r'^\s*(DROP TABLE|TRUNCATE|DELETE|UPDATE|INSERT)\b',new_delta,re.M|re.I): raise RuntimeError('Unexpected destructive schema delta')
old_drops=set(re.findall(r'^DROP INDEX [^;]+;',delta_bytes.decode('utf-8'),re.M))
new_drops=set(re.findall(r'^DROP INDEX [^;]+;',new_delta,re.M))
if old_drops!=new_drops: raise RuntimeError('Unexpected index removal')
snapshot=json.loads((STAGE/'meta'/f'{len(published["entries"]):04d}_snapshot.json').read_text(encoding='utf-8'))
for section,value in expected_schema.items():
 if snapshot.get(section,{})!=value: raise RuntimeError('Official snapshot differs from the reviewed schema union: '+section)
evidence['generatedDelta']=FOLDER+'/'+delta+'.sql'
for source,key,body,name in customs:
 tag=generate('--custom','--name',name)
 save(STAGE/(tag+'.sql'),body)
 source[key]=FOLDER+'/'+tag+'.sql'
generate('--name','mp_remote757_drift_check',drift=True)
final=json.loads((STAGE/'meta/_journal.json').read_text(encoding='utf-8'))
if final['entries'][:len(published['entries'])]!=published['entries']: raise RuntimeError('Published journal rewritten')
if len(final['entries'])!=len(published['entries'])+1+len(customs): raise RuntimeError('Wrong final history count')
prior=published['entries'][-1]['when']
for entry in final['entries'][len(published['entries']):]:
 if entry['when']<=prior: raise RuntimeError('A migration would be silently skipped')
 prior=entry['when']
# Root mutation starts only after the entire private chain has passed its checks.
for entry in old['entries'][old_count:]:
 for target in [ROOT/FOLDER/(entry['tag']+'.sql'),ROOT/FOLDER/'meta'/(entry['tag'][:4]+'_snapshot.json')]:
  target.resolve().relative_to((ROOT/FOLDER).resolve())
  target.unlink()
for target in STAGE.iterdir():
 if target.is_file(): save(ROOT/FOLDER/target.name,target.read_bytes())
for target in (STAGE/'meta').iterdir(): save(ROOT/FOLDER/'meta'/target.name,target.read_bytes())
evidence['preservedRemoteJournal']=published
evidence['preservedRemoteSqlSha256']={e['tag']:sha(git(REMOTE,FOLDER+'/'+e['tag']+'.sql')) for e in published['entries']}
evidence['preservedRemoteRef']=REMOTE
manifest['latestIntegrationRemote']=REMOTE
save(ROOT/MANIFEST,json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print('Completed official history regeneration:',OWNER,len(final['entries']),'entries. No database accessed.',flush=True)
