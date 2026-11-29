import { readFile } from 'node:fs/promises'

/** Consumes the actual browser compiler/importer output; no scene bytes are authored here. */
export async function moldaFullFixture(name: string) {
  if (process.env.GITHUB_ACTIONS !== 'true' || !process.env.LG06_FULL_SCENE_PROJECTS)
    throw Error('GitHub full scene artifact required')
  const kind =
    name === 'lg06-molda-full-classic' ? 'classic' : name === 'lg06-molda-full-pro' ? 'pro' : null
  if (!kind) throw Error('Unknown full scene fixture')
  const proof = JSON.parse(await readFile(process.env.LG06_FULL_SCENE_PROJECTS, 'utf8'))
  const imported = proof.python.find((x: { kind: string }) => x.kind === kind)
  if (!imported) throw Error('Missing actual imported project')
  const project = structuredClone(imported.project)
  project.id = name
  const program = `from ${imported.module} import carregar
from helper import n
from pyray import *
from _szraylib import _rt
assert n == 42, 'author module lost'
init_window(320, 240, 'Cena completa')
baseline = _rt._texture_count
lugar = carregar()
dados = lugar.dados
assert sorted(e['id'] for e in dados['entidades']) == ${JSON.stringify(proof.expected.entities)}
assert [a['id'] for a in dados['aguas']] == ['lago']
assert sorted(c['id'] for c in dados['caminhos']) == ['muro', 'trilha']
assert next(e for e in dados['entidades'] if e['id'] == 'pedra-caixa')['propriedades'] == {'tipo': 'pedra', 'peso': 3, 'solida': True}
assert next(m for m in dados['marcadores'] if m['id'] == 'bau')['propriedades'] == {'item': 'chave', 'moedas': 5}
assert abs(lugar.altura(-32, -32) - ${proof.expected.height}) < 0.001
camera = Camera3D(Vector3(50, 70, 90), Vector3(0, 0, 0), Vector3(0, 1, 0), 60, CAMERA_PERSPECTIVE)
for step, (x, expected) in enumerate(((-32, 'Oeste'), (0, 'Centro'), (32, 'Leste'), (-32, 'Oeste'))):
    lugar.atualizar(x, 0, agora=step * 4)
    assert lugar.regiao(x, 0) == expected
    assert len(lugar.estado_das_regioes()['falhas']) == 0
    for _ in range(3):
        begin_drawing()
        clear_background(SKYBLUE)
        begin_mode_3d(camera)
        lugar.desenhar()
        end_mode_3d()
        end_drawing()
assert _rt._texture_count > baseline, 'textures never loaded'
print('FULL_SCENE_READY ${kind}')
while not is_key_pressed(KEY_N) and not window_should_close():
    begin_drawing()
    clear_background(SKYBLUE)
    begin_mode_3d(camera)
    lugar.desenhar()
    end_mode_3d()
    end_drawing()
lugar.descartar()
lugar.descartar()
assert _rt._texture_count == baseline, ('texture leak', _rt._texture_count, baseline)
close_window()
print('FULL_SCENE_OK ${kind}')
`
  if (kind === 'pro') project.tree[project.python.entrypoint] = { kind: 'file', content: program }
  else project.files[project.python.entrypoint] = program
  return project
}
