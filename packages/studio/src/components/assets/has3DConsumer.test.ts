import { expect, test } from 'bun:test'
import { RAYLIB_2D_EXTENSION } from '../../runtime/python/raylib/contract'
import {
  creation3DNoteKey,
  full3DOffer,
  projectHas3DConsumer,
  projectHas3DMaterials,
} from './has3DConsumer'

const python = (extensions: { id: string; version: string }[], kinds: string[]) =>
  ({
    programmingLanguage: 'python',
    installedExtensions: extensions.map((item) => ({ ...item, installedAt: 1 })),
    assets: kinds.map((kind, index) => ({ id: `a${index}`, name: `a${index}`, kind })),
  }) as never

test('Python sem Raylib: a aba 3D some, a não ser que sobre um modelo para apagar', () => {
  expect(projectHas3DMaterials(python([], []), true)).toBe(false)
  expect(projectHas3DMaterials(python([], ['image']), true)).toBe(false)
  // Tirar a Raylib 3D deixa o .glb no projeto: a aba fica para a criança poder apagá-lo.
  expect(projectHas3DMaterials(python([], ['model3d']), false)).toBe(true)
})

test('Raylib: o Molda abre a aba mesmo sem modelo (a textura entra no 2D também)', () => {
  expect(projectHas3DMaterials(python([RAYLIB_2D_EXTENSION], []), true)).toBe(true)
  expect(projectHas3DMaterials(python([RAYLIB_2D_EXTENSION], []), false)).toBe(false)
})

// Lote 3 da missão (21/11/2026): a régua do Canvas 3D anda o estado dos blocos com pilha explícita,
// para no primeiro bloco `sz_t3d_` e só olha o TIPO (o texto de um campo não é um bloco de 3D).
const classic = (blocksState: unknown) =>
  ({ installedExtensions: [], files: { 'script.js': '' }, blocksState }) as never

function chain(length: number, lastType: string, fields: Record<string, string> = {}) {
  let next: Record<string, unknown> = { type: lastType, id: 'fim', fields }
  for (let index = length - 1; index > 0; index--)
    next = { type: 'sz_raw_js', id: `b${index}`, fields: {}, next: { block: next } }
  return { blocks: { languageVersion: 0, blocks: [next] } }
}

test('um bloco de Canvas 3D no fim de uma sequência de 20 mil blocos conta, sem estourar a pilha', () => {
  expect(projectHas3DConsumer(classic(chain(20_000, 'sz_t3d_scene')))).toBe(true)
})

test('sem bloco de Canvas 3D não conta, nem com "sz_t3d_" escrito num campo de texto', () => {
  expect(projectHas3DConsumer(classic(chain(20_000, 'sz_raw_js')))).toBe(false)
  expect(projectHas3DConsumer(classic(chain(3, 'sz_raw_js', { CODE: '// sz_t3d_scene' })))).toBe(
    false,
  )
})

// 16/12/2026: na mesa 3D da Cena Viva, as peças do Molda são personagens. Antes a janela
// "Trazer do Molda" desligava o modelo ("Instale o Jogo 3D…") justo nesse projeto.
const cena = (palco: '2d' | '3d' | undefined, installed = true) =>
  ({
    installedExtensions: installed ? [{ id: 'cena-viva', version: '0.2.0', installedAt: 1 }] : [],
    files: { 'script.js': '' },
    blocksState: palco ? { szCenaViva: { palco } } : {},
  }) as never

test('a Cena Viva na mesa 3D consome modelos; no palco 2D, não', () => {
  expect(projectHas3DConsumer(cena('3d'))).toBe(true)
  expect(projectHas3DConsumer(cena('2d'))).toBe(false)
  expect(projectHas3DConsumer(cena(undefined))).toBe(false)
  // A chave sozinha, sem a extensão instalada, não abre a porta.
  expect(projectHas3DConsumer(cena('3d', false))).toBe(false)
})

test('não orienta a instalar extensões ocultas na faixa ou na aula', () => {
  expect(full3DOffer({})).toBe(true)
  expect(full3DOffer({ allowExtensions: ['game-2d'] })).toBe(false)
  expect(
    full3DOffer({
      extensionPresentation: {
        offeredIds: ['game-2d'],
        initialIds: ['game-2d'],
        detail: 'initial',
      },
    }),
  ).toBe(false)
  expect(creation3DNoteKey({ raylib: false, full3DOffer: false })).toBe('moldaImport.imagesOnly')
  expect(creation3DNoteKey({ raylib: true, full3DOffer: false })).toBe('moldaImport.needs3dRaylib')
})
