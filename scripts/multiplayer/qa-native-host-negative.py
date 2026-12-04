from pathlib import Path
import subprocess

root='packages/studio/src/official-extensions/game-2d/'
Path('.cache').mkdir(exist_ok=True)
def negative(revision, names, pattern, expected_fail, alias=False):
 paths=[root+name for name in names]
 saved={p:Path(p).read_bytes() for p in paths}
 try:
  for p in paths:
   if alias and p.endswith('/multiplayerRuntime.ts'):
    Path(p).write_text("export { gameTwoDRuntime as gameTwoDMultiplayerRuntime } from './runtime'\n",encoding='utf-8')
   else: Path(p).write_bytes(subprocess.check_output(['git','show',revision+':'+p]))
  args=['bun','--no-env-file','test','./src/official-extensions/game-2d/__tests__/multiplayerHost.test.ts']
  if pattern: args+=['--test-name-pattern',pattern]
  red=subprocess.run(args,cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
  out=red.stdout.decode();print(out)
  assert red.returncode!=0 and f'{expected_fail} fail' in out,('Negative control failed',revision,pattern)
  if alias:
   assert '1 pass' in out
   return default_digest()
 finally:
  for p,b in saved.items():Path(p).write_bytes(b)
  for p,b in saved.items():assert Path(p).read_bytes()==b

def default_digest():
 source="import { createHash } from 'node:crypto'; import { gameTwoDRuntime } from './src/official-extensions/game-2d/runtime'; process.stdout.write(createHash('sha256').update(gameTwoDRuntime).digest('hex'))"
 return subprocess.check_output(['bun','--no-env-file','-e',source],cwd='packages/studio').decode().strip()

negative('bded2a00706eeb1c60a89eb2d322a34d57c64533',['runtime.ts','runtime/inspection.ts','runtime/multiplayerHost.ts'],'native observation',1)
negative('392a48ac28dc6b98f37fe97b02e4643d328dba4f',['runtime/multiplayerHost.ts'],'native descriptors',1)
historical=negative('HEAD^',['runtime.ts','runtime/sprites.ts','multiplayerRuntime.ts'],None,14,alias=True)
current=default_digest()
assert historical==current,('Individual engine bytes changed',historical,current)
print('Default game-2d SHA256 unchanged:',current)
