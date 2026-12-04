from pathlib import Path
import subprocess,hashlib
paths=['packages/studio/src/official-extensions/game-2d/runtime.ts','packages/studio/src/official-extensions/game-2d/runtime/sprites.ts']
paths.append('packages/studio/src/official-extensions/game-2d/multiplayerRuntime.ts')
saved={p:Path(p).read_bytes() for p in paths}
Path('.cache').mkdir(exist_ok=True)
try:
 for p in paths[:2]: Path(p).write_bytes(subprocess.check_output(['git','show','HEAD^:'+p]))
 Path(paths[2]).write_text("export { gameTwoDRuntime as gameTwoDMultiplayerRuntime } from './runtime'\n",encoding='utf-8')
 result=subprocess.run(['bun','--no-env-file','test','./src/official-extensions/game-2d/__tests__/multiplayerHost.test.ts'],cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 Path('.cache/native-host-negative.log').write_bytes(result.stdout)
 out=result.stdout.decode('utf-8');print(out)
 assert result.returncode!=0 and '1 pass' in out and '12 fail' in out,'Negative control did not prove the missing native delivery'
finally:
 for p,b in saved.items():Path(p).write_bytes(b)
 for p,b in saved.items():assert Path(p).read_bytes()==b
