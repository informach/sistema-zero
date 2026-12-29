/**
 * C3b (Sistema Zero Escola): a aula EM CASA do perfil que a família assumiu da escola, a mesma na
 * página da prova (`school-origin-lesson-browser.tsx`), na releitura que o player do Kids faz ao
 * montar para recuperar o progresso (o BFF falso de `tests/escola-casa-browser.mjs` responde
 * `GET /api/members/courses/:curso/lessons/:aula` com ela) e na montagem em happy-dom
 * (`tests/school-origin-lesson-player.test.tsx`). JavaScript puro: a prova roda no `node`.
 *
 * A leitura diz `lessonDraftSource: 'canonical'` (o servidor decide). O curso é o da página
 * (`course` de `member-shell/tests/browser/lesson-parity-data.ts`, slug `ensaio`); a página confere.
 */
export const AULA = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'
export const BLOCO_PINTA = 'c4c4c4c4-c4c4-4c4c-8c4c-c4c4c4c4c4c4'
/** D3: a galeria da aula, que escolhe entre os trabalhos desta aula (o desenho do bloco do Pinta). */
export const BLOCO_GALERIA = 'c8c8c8c8-c8c8-4c8c-8c8c-c8c8c8c8c8c8'
export const PERFIL = '22222222-cccc-4222-8222-222222222222'
/** O slug do `course` que a página monta (o mesmo da releitura e do endereço da prova). */
export const COURSE_SLUG = 'ensaio'
/** A releitura da aula que o player faz ao montar. */
export const HOME_LESSON_PATH = `/api/members/courses/${COURSE_SLUG}/lessons/${AULA}`

/**
 * O desenho inicial do bloco do Pinta numa forma PUBLICÁVEL (a régua do core,
 * `isLearningManifest`): fora da galeria, `initialAsset` é o modelo completo da professora ou o
 * desenho legado (id, nome e tipo). `null` só vale na entrega pela galeria; com `null` o player
 * descarta o bloco e a aula fica sem o editor (o CI 47626703953 viu isso). Um sprite 16x16 vazio,
 * com ids fixos, na forma de fio do Pinta (`pintaAssetToWire(createLessonAsset('pixel-sprite', 16))`).
 */
export const PINTA_INITIAL_ASSET = {
  id: 'c5c5c5c5-c5c5-4c5c-8c5c-c5c5c5c5c5c5',
  kind: 'pixel-sprite',
  name: 'farol',
  createdAt: 1796547219283,
  updatedAt: 1796547219283,
  frameWidth: 16,
  frameHeight: 16,
  paletteId: 'arcade',
  layers: [{ id: 'c6c6c6c6-c6c6-4c6c-8c6c-c6c6c6c6c6c6', name: 'Camada 1', visible: true }],
  animations: [
    {
      id: 'c7c7c7c7-c7c7-4c7c-8c7c-c7c7c7c7c7c7',
      name: 'parado',
      fps: 8,
      loop: true,
      frames: [[{ width: 16, height: 16, data: new Array(256).fill(0) }]],
    },
  ],
}

/** @type {import('../../src/lib/types').LessonDetailView} */
export const HOME_LESSON = {
  id: AULA,
  slug: AULA,
  title: 'O farol em casa',
  courseSlug: COURSE_SLUG,
  moduleId: 'modulo',
  estimatedMinutes: 20,
  completed: false,
  positionSeconds: null,
  attachments: [],
  lessonDraftSource: 'canonical',
  blocks: [
    {
      id: 'texto',
      kind: 'rich_text',
      sortOrder: 0,
      content: { kind: 'rich_text', markdown: 'Desenhe a luz do farol do seu jeito.' },
    },
    {
      id: BLOCO_PINTA,
      kind: 'pinta',
      sortOrder: 1,
      blockRevision: 'p'.repeat(32),
      content: { kind: 'pinta', initialAsset: PINTA_INITIAL_ASSET, purpose: 'submission' },
    },
    {
      id: BLOCO_GALERIA,
      kind: 'pinta',
      sortOrder: 2,
      blockRevision: 'g'.repeat(32),
      content: { kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 1 } },
    },
  ],
}

/**
 * Galeria da aula em casa (09/12/2026): a mesma aula com a fonte global das criações em
 * `canonical`. O Members diz `creationSource: 'canonical_subject'` ao perfil da escola em casa, e o
 * player mostra a galeria de sempre (as criações livres do canônico, `/api/criacoes/livres/pinta`)
 * no lugar da galeria da aula do D3. Os rascunhos e o envio do desenho seguem pelo C3b.
 * @type {import('../../src/lib/types').LessonDetailView}
 */
export const HOME_LESSON_CANONICAL = { ...HOME_LESSON, creationSource: 'canonical_subject' }
