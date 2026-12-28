/**
 * MP-50: o projeto da família (Jogo 2D + Multiplayer) do laboratório convertido para o Pro pela
 * conversão REAL (`convertClassicToProTree`), como a criança o faria. `bun project.ts [variante]`:
 * `ok` (as cópias do Estúdio), `alterada` (um byte a mais na cópia do motor) ou `mundo` (o Mundo 3D
 * da família, que o Pro ainda não abre).
 */
import { convertClassicToProTree } from '../../../src/state/convertToPro'
import { familyProjectFormat2 } from '../../../tests/multiplayer/fixtures'
import { labProject } from '../multiplayer-editor-lab/labProject'

const variant = process.argv[2] ?? 'ok'
if (!['ok', 'alterada', 'mundo'].includes(variant)) throw new Error(`Variante: ${variant}`)
const classic =
  variant === 'mundo'
    ? { ...familyProjectFormat2('cooperative', 'world-3d'), ir: null, blocksState: null }
    : labProject('cooperative')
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
