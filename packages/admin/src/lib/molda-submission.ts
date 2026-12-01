import { readSceneDocument, sceneTriangleCount } from '@sistemazero/molda/scene-document'

/**
 * A entrega do bloco de Molda (29/11/2026) mora na MESMA tabela do Estúdio e do Pinta
 * (`studio_submissions`), com o JSON canônico do modelo 3D (`sceneToJson`, `formatVersion: 2`)
 * como projeto. O admin não abre a oficina 3D (WebGL e banco por perfil moram no app da criança):
 * mostra um resumo e oferece o arquivo. A régua de leitura é a do PACOTE (`readSceneDocument`,
 * subpath puro), a mesma que o members usa para aceitar a entrega.
 */

const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * O payload é um modelo do Molda? Discrimina pelo envelope (`kind: 'model'` + um `formatVersion`
 * numérico), sem validar tudo: um desenho do Pinta tem `kind` num dos tipos dele, e um projeto do
 * Estúdio tem `kind` `blocks`/`pro`. QUALQUER versão conta: um modelo de uma versão futura do Molda
 * abre o cartão com "outra versão do Molda" (`readMoldaSubmission`), e não como projeto do Estúdio.
 */
export function isMoldaSceneLike(value: unknown): boolean {
  return record(value) && value.kind === 'model' && typeof value.formatVersion === 'number'
}

export interface MoldaSubmissionSummary {
  name: string
  /** Peças do modelo (os nós de malha), sem os grupos e os pontos de referência. */
  pieces: number
  /** Triângulos que o modelo desenha, espelhos incluídos (a régua do `maxTriangles` do bloco). */
  triangles: number
  mirrors: number
  /** A miniatura que o Molda guardou (data URL de imagem), quando há. */
  thumb: string | null
}

export type MoldaSubmissionRead =
  | { status: 'valid'; summary: MoldaSubmissionSummary }
  | { status: 'invalid'; message: string }

/** O resumo do modelo entregue, ou o motivo de não dar para ler. Nunca lança. */
export function readMoldaSubmission(raw: unknown): MoldaSubmissionRead {
  const read = readSceneDocument(raw)
  if (read.status === 'unsupported')
    return {
      status: 'invalid',
      message: `Este modelo é de outra versão do Molda (${read.version}) e não dá para resumir aqui.`,
    }
  if (read.status === 'invalid')
    return { status: 'invalid', message: 'Não consegui ler este modelo 3D.' }
  const document = read.document
  let triangles = 0
  try {
    triangles = sceneTriangleCount(document)
  } catch {
    return { status: 'invalid', message: 'Não consegui contar os triângulos deste modelo 3D.' }
  }
  const thumb =
    typeof document.thumb === 'string' && /^data:image\/(png|jpeg|webp);/.test(document.thumb)
      ? document.thumb
      : null
  return {
    status: 'valid',
    summary: {
      name: document.name,
      pieces: document.nodes.filter((node) => node.kind === 'mesh').length,
      triangles,
      mirrors: document.mirrors.length,
      thumb,
    },
  }
}

export interface PreparedMoldaDownload {
  filename: string
  content: string
}

/**
 * O arquivo do modelo entregue (`<nome>.molda.json`): o mesmo JSON que o members guardou (já
 * canônico), formatado. Payload que não é modelo do Molda → `null` (nada de arquivo corrompido).
 */
export function prepareMoldaDownload(raw: unknown): PreparedMoldaDownload | null {
  if (!isMoldaSceneLike(raw)) return null
  const name = record(raw) && typeof raw.name === 'string' ? raw.name : ''
  const safe = name.replace(/[^\w.-]+/g, '-').slice(0, 60) || 'modelo'
  return { filename: `${safe}.molda.json`, content: JSON.stringify(raw, null, 2) }
}
