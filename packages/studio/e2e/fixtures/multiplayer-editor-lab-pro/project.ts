/**
 * MP-50: o projeto da família (Jogo 2D + Multiplayer) do laboratório convertido para o Pro pela
 * conversão REAL (`convertClassicToProTree`), como a criança o faria. `bun project.ts [variante]`:
 * `ok` (as cópias do Estúdio), `alterada` (um byte a mais na cópia do motor) ou `mundo` (o Mundo 3D
 * da família do laboratório, com o personagem a pé ligado à vaga: MP-44, 29/12/2026).
 */
import { createBlankProjectSnapshot } from '../../../src/core/blankProject'
import { convertClassicToProTree } from '../../../src/state/convertToPro'
// MP-58: a coleta que abre a sala online (em 3D, com 4 faíscas: a de 8 passa do teto de saída).
import { onlineFamilyProject as familyProject } from '../../../tests/multiplayer/fixtures'
import { labProject } from '../multiplayer-editor-lab/labProject'

const variant = process.argv[2] ?? 'ok'
if (!['ok', 'alterada', 'mundo'].includes(variant)) throw new Error(`Variante: ${variant}`)

/** O Mundo 3D do laboratório (`multiplayer-editor-lab-world-3d`), antes da conversão. */
function worldProject() {
  const project = familyProject('cooperative', 'world-3d')
  project.files['index.html'] = createBlankProjectSnapshot(project.id, project.name).files[
    'index.html'
  ]
  project.files['script.js'] += `
window.eu = SZWorld3D.person('#f97316', 'bone');
mp.bindPlayer(window.eu, mp.myPlayer());
mp.usePlayerControls(window.eu);
mp.followPlayer(window.eu);
document.body.dataset.vinculo = 'ok';
SZWorld3D.start();
mp.whenStarted(function () { document.body.dataset.partida = 'pronta'; });
`
  return { ...project, ir: null, blocksState: null }
}

const classic = variant === 'mundo' ? worldProject() : labProject('cooperative')
const tree = await convertClassicToProTree({ ...classic, extraFiles: [] } as never)
if (variant === 'alterada') {
  const copy = tree['public/sz-ext/game-2d.js']
  if (copy?.kind !== 'file') throw new Error('A conversão não escreveu a cópia do motor.')
  tree['public/sz-ext/game-2d.js'] = { kind: 'file', content: `${copy.content}\n// mexi` }
}
process.stdout.write(
  JSON.stringify({
    ...classic,
    id: `${classic.id}-pro-${variant}`,
    kind: 'pro',
    mode: 'code',
    tree,
    proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
    extraFiles: [],
  }),
)
