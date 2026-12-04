from pathlib import Path
import subprocess
base='2af8e6dc9d6ec70f7f6ff5737235f3a91797d1f0'
prefix='packages/studio/src/official-extensions/game-2d/'
paths=[prefix+x for x in ['runtime.ts','runtime/sprites.ts','runtime/multiplayerHost.ts','runtimeContract.ts']]
saved={p:Path(p).read_bytes() for p in paths}
def digest():
 code="import {createHash} from 'node:crypto';import {gameTwoDRuntime} from './src/official-extensions/game-2d/runtime';process.stdout.write(createHash('sha256').update(gameTwoDRuntime).digest('hex'))"
 return subprocess.check_output(['bun','--no-env-file','-e',code],cwd='packages/studio').decode().strip()
try:
 for p in paths:Path(p).write_bytes(subprocess.check_output(['git','show',base+':'+p]))
 historical=digest()
 red=subprocess.run(['bun','--no-env-file','test','./src/official-extensions/game-2d/__tests__/multiplayerHost.test.ts'],cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 text=red.stdout.decode();print(text)
 assert red.returncode==1 and '15 pass' in text and '9 fail' in text and 'Unhandled error between tests' not in text
finally:
 for p,data in saved.items():Path(p).write_bytes(data)
 for p,data in saved.items():assert Path(p).read_bytes()==data
current=digest()
assert current==historical,('Individual engine bytes changed',historical,current)
print('Actual historical individual SHA256 preserved:',current)
# This is the reviewed candidate that passed the original lifetime gate but still
# painted retained shared sprites after restart. The new regression must detect it.
p=prefix+'runtime/multiplayerHost.ts'
saved=Path(p).read_bytes()
try:
 Path(p).write_bytes(subprocess.check_output(['git','show','252fed0e1258d5bd7436b9bb72f3a49d1a4fbfd3:'+p]))
 red=subprocess.run(['bun','--no-env-file','test','./src/official-extensions/game-2d/__tests__/multiplayerHost.test.ts','--test-name-pattern','restart retires old shared drawings'],cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 text=red.stdout.decode();print(text)
 assert red.returncode==1 and '1 fail' in text and '[3,4]' in text and 'Unhandled error between tests' not in text
finally:
 Path(p).write_bytes(saved)
 assert Path(p).read_bytes()==saved
