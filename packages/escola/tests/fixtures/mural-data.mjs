/**
 * C4 (Sistema Zero Escola, S03): o mural da turma como o serviço das escolas responde à equipe
 * (`GET …/school/wall?classId=` e `…/wall/attention`) e como o BFF do Escola responde a jogar. O
 * mesmo dado serve aos testes de componente (`tests/mural-telas.test.tsx`), às páginas
 * (`tests/professor-paginas.test.ts`) e à prova de navegador (`tests/mural-turma-browser.mjs`).
 * JavaScript puro: a prova roda no `node`. Dado de mentira: não qualifica o serviço nem o hub.
 */
export const T5B = '44444444-4444-4444-8444-000000000003'
export const POST_FAROL = 'a7a7a7a7-a7a7-4a7a-8a7a-a7a7a7a7a7a7'
export const POST_PIZZA = 'a8a8a8a8-a8a8-4a8a-8a8a-a8a8a8a8a8a8'
export const POST_MUDOU = 'a9a9a9a9-a9a9-4a9a-8a9a-a9a9a9a9a9a9'
export const POST_NO_MURAL = 'aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
/** D2: o jogo de Python e o do Estúdio Pro, os dois no mural. */
export const POST_TARTARUGA = 'aaaaaaa4-aaaa-4aaa-8aaa-aaaaaaaaaaa4'
export const POST_CORRIDA = 'aaaaaaa5-aaaa-4aaa-8aaa-aaaaaaaaaaa5'
/** D2: a pessoa da equipe que joga (o `viewerId` que o BFF devolve com o jogo). */
export const VIEWER = '22222222-2222-4222-8222-222222222222'
export const LESSON = 'b3b3b3b3-b3b3-4b3b-8b3b-b3b3b3b3b3b3'
export const FP_FAROL = `v2:${'a'.repeat(64)}`

/**
 * @param {string} id
 * @param {string} title
 * @param {string} studentName
 * @param {string} authorNickname
 * @param {Partial<import('@sistemazero/core/institutions').SchoolWallReviewItemView>} [patch]
 * @returns {import('@sistemazero/core/institutions').SchoolWallReviewItemView}
 */
const item = (id, title, studentName, authorNickname, patch = {}) => ({
  id,
  title,
  studentName,
  authorNickname,
  className: '5º B',
  classId: T5B,
  lessonId: LESSON,
  blockId: id.replace(/^a/, 'e'),
  revision: 3,
  contentFingerprint: FP_FAROL,
  state: 'esperando',
  createdAt: '2027-03-09T14:00:00.000Z',
  decidedAt: null,
  reason: null,
  ...patch,
})

export const FAROL = item(POST_FAROL, 'O farol que pisca', 'Bruno Tavares', 'Bruno T.')
export const PIZZA = item(POST_PIZZA, 'Pizzaria das frações', 'Duda Prado', 'Duda P.', {
  revision: 1,
  contentFingerprint: `v2:${'b'.repeat(64)}`,
})
export const MUDOU = item(POST_MUDOU, 'A nave que desvia', 'Caio Nunes', 'Caio N.', {
  state: 'mudou',
})
export const NO_MURAL = item(POST_NO_MURAL, 'A chave do farol', 'Ana Clara Ferreira', 'Ana C.', {
  state: 'no_mural',
  decidedAt: '2027-03-08T15:00:00.000Z',
})

export const TARTARUGA = item(
  POST_TARTARUGA,
  'A tartaruga que desenha',
  'Vitor Campos',
  'Vento C.',
  { state: 'no_mural', decidedAt: '2027-03-08T15:00:00.000Z' },
)
export const CORRIDA = item(POST_CORRIDA, 'A corrida no Pro', 'Paula Lima', 'Pedra L.', {
  state: 'no_mural',
  decidedAt: '2027-03-08T15:00:00.000Z',
})

/**
 * A revisão do 5º B: dois esperando, um que mudou depois do envio e um no mural. Revisão do C4: o
 * número da aba é a conta exata do hub de todos os envios esperando, com o que mudou (a equipe pode
 * não aprovar): 3.
 */
/** @type {import('@sistemazero/core/institutions').SchoolWallReviewView} */
export const review = {
  pending: [FAROL, PIZZA, MUDOU],
  // D2: no mural também o jogo de Python e o do Pro.
  onWall: [NO_MURAL, TARTARUGA, CORRIDA],
  pendingCount: 3,
}

/** "Pede sua atenção" (P1): os dois jogos esperando, os dois no 5º B. */
/** @type {import('@sistemazero/core/institutions').SchoolWallAttentionView} */
export const attention = { pending: 2, classes: [{ classId: T5B, pending: 2 }] }

/** O jogo do Bruno como o BFF devolve depois de conferir os bytes (um projeto em branco). */
export const GAME = {
  formatVersion: 2,
  projectTools: [],
  id: FAROL.blockId,
  name: 'O farol que pisca',
  createdAt: 1796540529076,
  updatedAt: 1796540529076,
  mode: 'blocks',
  files: {
    'index.html':
      '<!doctype html>\n<html lang="pt-BR">\n  <head>\n    <meta charset="UTF-8" />\n    <title>O farol que pisca</title>\n    <link rel="stylesheet" href="style.css" />\n  </head>\n  <body>\n    <script src="script.js"></script>\n  </body>\n</html>\n',
    'style.css': '',
    'script.js': '',
  },
  extraFiles: [],
  assets: [],
  ir: {
    version: 2,
    html: [],
    css: [],
    behavior: { start: [], events: [], loops: [] },
    extensions: [],
  },
  blocksState: { blocks: { languageVersion: 0, blocks: [] } },
  installedExtensions: [],
}

/**
 * D2: o jogo de Python (o documento da versão 3) e o do Estúdio Pro, como o BFF do Escola devolve
 * depois de ler e conferir os bytes. O ambiente do Python depende dos bytes do catálogo, que a
 * prova não tem: o BFF falso responde 503 ao `/ambiente` e a prova confere o pedido. O Pro
 * devolve um artefato servido pela própria prova.
 */
export const PYTHON_GAME = {
  formatVersion: 3,
  runtime: {
    profileId: 'python-test',
    releaseId: 'test-1',
    manifestSha256: '36b90fa07da53401185263ce543df78321a41532f2020cb1d53233f3d9688e73',
  },
  id: 'eaaaaaa4-aaaa-4aaa-8aaa-aaaaaaaaaaa4',
  name: 'A tartaruga que desenha',
  createdAt: 1796559589937,
  updatedAt: 1796559589937,
  projectTools: [],
  installedExtensions: [],
  assets: [],
  programmingLanguage: 'python',
  kind: 'classic',
  mode: 'blocks',
  files: {
    'main.py': '',
    'requirements.txt': '',
  },
  python: {
    entrypoint: 'main.py',
    dependencyLock: {
      lockVersion: 1,
      target: 'browser',
      pythonVersion: '3.14.2',
      runtimeManifestSha256: '36b90fa07da53401185263ce543df78321a41532f2020cb1d53233f3d9688e73',
      requirementsSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      packages: [],
    },
  },
  ir: null,
  blocksState: null,
}

export const PRO_GAME = {
  formatVersion: 3,
  runtime: {
    profileId: 'javascript-test',
    releaseId: 'test-1',
    manifestSha256: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  },
  id: 'eaaaaaa5-aaaa-4aaa-8aaa-aaaaaaaaaaa5',
  name: 'A corrida no Pro',
  createdAt: 10,
  updatedAt: 20,
  projectTools: [],
  installedExtensions: [],
  assets: [],
  programmingLanguage: 'javascript',
  kind: 'pro',
  mode: 'code',
  files: {
    'index.html': '<canvas></canvas>',
    'style.css': 'body{}',
    'script.js': 'let n = 1',
  },
  extraFiles: [
    {
      name: 'helpers.ts',
      language: 'typescript',
      content: 'export const n = 2',
    },
  ],
  tree: {
    src: {
      kind: 'dir',
    },
    'src/main.ts': {
      kind: 'file',
      content: 'console.log(42)',
    },
  },
  proMeta: {
    templateId: 'vanilla-js',
    devScript: 'dev',
  },
  ir: null,
  blocksState: null,
}

export const PRO_ARTIFACT_ID = 'd'.repeat(64)
/** @param {string} origin */
export function proArtifact(origin) {
  return {
    id: PRO_ARTIFACT_ID,
    url: `${origin}/v1/artifacts/${PRO_ARTIFACT_ID}/index.html`,
    sha256: 'e'.repeat(64),
    expiresAt: 4_102_444_800_000,
  }
}
