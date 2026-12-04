from pathlib import Path
import subprocess

def run_negative(paths, command, failures):
    original = {p: Path(p).read_bytes() for p in paths}
    try:
        for p in paths:
            Path(p).write_bytes(subprocess.check_output(['git','show','0d5925e83:'+p]))
        result = subprocess.run(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60)
        text = result.stdout.decode('utf-8')
        print(text)
        assert result.returncode != 0 and failures in text
    finally:
        for p, data in original.items(): Path(p).write_bytes(data)
    assert all(Path(p).read_bytes() == data for p, data in original.items())

run_negative(['packages/multiplayer-client/src/authoring/state.ts','packages/multiplayer-client/src/authoring/session.ts'],
    ['bun','--no-env-file','test','packages/multiplayer-client/tests/authoring-presentation.test.ts','-t','apresentação confirmada precede|entrada pertence ao executor'], '2 fail')
run_negative(['packages/studio/src/official-extensions/game-2d/runtime/multiplayerHost.ts'],
    ['bun','--no-env-file','test','packages/studio/src/official-extensions/game-2d/__tests__/multiplayerHost.test.ts','-t','closing a native binding|execution reset refuses'], '2 fail')
print('Historical negative controls reproduced; exact current source restored.')
