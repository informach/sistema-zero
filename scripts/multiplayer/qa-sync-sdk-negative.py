from pathlib import Path
import subprocess,re
path=Path('packages/studio/src/official-extensions/multiplayer/bridge/window.ts')
final=path.read_bytes()
try:
 path.write_bytes(Path('scripts/multiplayer/qa-previous-window.txt').read_bytes())
 result=subprocess.run(['node','node_modules/@playwright/test/cli.js','test','--config','e2e/multiplayer-bridge.config.ts','--project=chromium','--grep','protótipos.*quadro direto'],cwd='packages/studio',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 output=re.sub(r'\[[0-9;]*m','',result.stdout.decode('utf-8'))
 Path('.cache/mp-sdk-previous-window-negative.log').write_text(output,encoding='utf-8')
 print(output)
 assert result.returncode != 0 and '1 failed' in output and '255' in output, 'Previous window did not reproduce native red capture pixels'
finally:
 path.write_bytes(final)
assert path.read_bytes()==final
print('Negative control reproduced capture in the old window; exact final source restored.')
