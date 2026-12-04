from pathlib import Path
import subprocess,re
path=Path('packages/studio/src/official-extensions/multiplayer/simulator/room.worker.ts')
final=path.read_bytes()
try:
 path.write_bytes(subprocess.check_output(['git','show','5a5a3212cb1ec1a05c5e56794c4b553eb7328258:'+str(path)]))
 result=subprocess.run(['bun','--no-env-file','test','./src/official-extensions/multiplayer/simulator/confirmationWorker.test.ts'],cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 output=re.sub(r'\x1b\[[0-9;]*m','',result.stdout.decode('utf-8'))
 print(output)
 assert result.returncode != 0 and '(fail) saída e intenções antigas' in output and '3 pass' in output and '1 fail' in output,'The negative control did not reproduce the intended stale-participant failure'
finally:
 path.write_bytes(final)
assert path.read_bytes()==final
