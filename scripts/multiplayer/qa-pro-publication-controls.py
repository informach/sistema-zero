from pathlib import Path
import subprocess
component='packages/studio/src/components/preview/JavaScriptProjectPlayer.tsx'
baseline='1cd50f637715dca4e018477275720d6fe3f9a9e2'
paths=subprocess.check_output(['git','diff','--name-only','--diff-filter=M',baseline,'HEAD^','--','packages'],text=True).splitlines()
paths=list(dict.fromkeys(paths+[component]));saved={p:Path(p).read_bytes() for p in paths}
Path('.cache/pro-publication-controls').mkdir(parents=True,exist_ok=True)
command=['bunx','playwright','test','--config','e2e/pro-publication.config.ts','--grep','host-built Pro artifact','--retries','0']
try:
 for p in paths:Path(p).write_bytes(subprocess.check_output(['git','show',baseline+':'+p]))
 red=subprocess.run(command,cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 Path('.cache/pro-publication-controls/red.log').write_bytes(red.stdout);print(red.stdout.decode())
 assert red.returncode!=0 and 'i is not a function' in red.stdout.decode(),'Historical production failure did not reproduce'
 old=Path(component).read_text()
 assert "from '#preview'" in old
 Path(component).write_text(old.replace("from '#preview'","from '../../preview/renderProject'"),encoding='utf-8')
 blue=subprocess.run(command,cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 Path('.cache/pro-publication-controls/blue.log').write_bytes(blue.stdout);print(blue.stdout.decode())
 assert blue.returncode==0,'Direct module import did not fix the historical production build'
finally:
 for p,b in saved.items():Path(p).write_bytes(b)
 for p,b in saved.items():assert Path(p).read_bytes()==b
