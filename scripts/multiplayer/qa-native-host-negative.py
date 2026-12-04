from pathlib import Path
import subprocess,hashlib
# Prove the integration defect against the actual prior native engine, not a stub.
observation_# Native property descriptors must not walk Object.prototype after authored code.
prototype_path='packages/studio/src/official-extensions/game-2d/runtime/multiplayerHost.ts'
prototype_saved=Path(prototype_path).read_bytes()
try:
 Path(prototype_path).write_bytes(subprocess.check_output(['git','show','392a48ac28dc6b98f37fe97b02e4643d328dba4f:'+prototype_path]))
 red=subprocess.run(['bun','--no-env-file','test','./src/official-extensions/game-2d/__tests__/multiplayerHost.test.ts','--test-name-pattern','native descriptors'],cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 print(red.stdout.decode());assert red.returncode!=0 and '1 fail' in red.stdout.decode(),'Descriptor prototype regression did not fail on actual prior implementation'
finally:
 Path(prototype_path).write_bytes(prototype_saved)
 assert Path(prototype_path).read_bytes()==prototype_saved

paths=['packages/studio/src/official-extensions/game-2d/runtime.ts','packages/studio/src/official-extensions/game-2d/runtime/inspection.ts','packages/studio/src/official-extensions/game-2d/runtime/multiplayerHost.ts']
observation_saved={p:Path(p).read_bytes() for p in observation_paths}
try:
 for p in observation_paths: Path(p).write_bytes(subprocess.check_output(['git','show','bded2a00706eeb1c60a89eb2d322a34d57c64533:'+p]))
 red=subprocess.run(['bun','--no-env-file','test','./src/official-extensions/game-2d/__tests__/multiplayerHost.test.ts','--test-name-pattern','native observation'],cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 print(red.stdout.decode()); assert red.returncode!=0 and '1 fail' in red.stdout.decode(),'Native observation regression did not fail on the previous native engine'
finally:
 for p,b in observation_saved.items(): Path(p).write_bytes(b)
 for p,b in observation_saved.items(): assert Path(p).read_bytes()==b

paths=['packages/studio/src/official-extensions/game-2d/runtime.ts','packages/studio/src/official-extensions/game-2d/runtime/sprites.ts']
paths.append('packages/studio/src/official-extensions/game-2d/multiplayerRuntime.ts')
saved={p:Path(p).read_bytes() for p in paths}
Path('.cache').mkdir(exist_ok=True)
def default_digest():
 source="import { createHash } from 'node:crypto'; import { gameTwoDRuntime } from './src/official-extensions/game-2d/runtime'; process.stdout.write(createHash('sha256').update(gameTwoDRuntime).digest('hex'))"
 return subprocess.check_output(['bun','--no-env-file','-e',source],cwd='packages/studio').decode().strip()
try:
 for p in paths[:2]: Path(p).write_bytes(subprocess.check_output(['git','show','HEAD^:'+p]))
 Path(paths[2]).write_text("export { gameTwoDRuntime as gameTwoDMultiplayerRuntime } from './runtime'\n",encoding='utf-8')
 historical_default=default_digest()
 result=subprocess.run(['bun','--no-env-file','test','./src/official-extensions/game-2d/__tests__/multiplayerHost.test.ts'],cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 Path('.cache/native-host-negative.log').write_bytes(result.stdout)
 out=result.stdout.decode('utf-8');print(out)
 assert result.returncode!=0 and '1 pass' in out and '14 fail' in out,'Negative control did not prove the missing native delivery'
finally:
 for p,b in saved.items():Path(p).write_bytes(b)
 for p,b in saved.items():assert Path(p).read_bytes()==b
current_default=default_digest()
assert historical_default==current_default,('Individual engine bytes changed',historical_default,current_default)
print('Default game-2d SHA256 unchanged:',current_default)
