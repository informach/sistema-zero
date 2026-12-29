import { canonicalJson, sha256Hex } from './content-fingerprint'

/** O transporte do modelo mantém estes campos fora da impressão do conteúdo. */
const MOLDA_IDENTITY_FIELDS: readonly string[] = ['id', 'name', 'createdAt', 'updatedAt', 'thumb']

/**
 * Também fora: as versões (Construtor), o trabalho do Inventor (plano, registro, créditos e
 * conferências; `./inventor-work`), o do Arquiteto (`arquiteto`; `./arquiteto-work`) e o do
 * Visionário (`visionario`; `./visionario-work`). Nenhum deles é o modelo que se vê.
 */
const MOLDA_NOT_CONTENT_FIELDS: readonly string[] = [
  'versions',
  'plan',
  'testLog',
  'credits',
  'checks',
  'arquiteto',
  'visionario',
]

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Os pixels de cada camada são TEXTO (base64 do `sceneToJson`). O documento em memória traz
 * `Uint8Array`, que o `canonicalJson` viraria um objeto de índices: impressão diferente da do
 * mesmo modelo serializado. Quem passa o documento por engano recebe `null` (review de 29/11/2026).
 */
function pixelsAreText(images: unknown): boolean {
  if (images === undefined) return true
  if (!Array.isArray(images)) return false
  return images.every(
    (image) =>
      record(image) &&
      (image.layers === undefined ||
        (Array.isArray(image.layers) &&
          image.layers.every((layer) => record(layer) && typeof layer.pixels === 'string'))),
  )
}

/**
 * Impressão v1 do modelo 3D (sceneToJson, formato 2 ou 3). Renomear, reabrir ou trocar a miniatura
 * preserva a impressão; mudar peça, pintura ou movimento exige novo envio. `null` fora dos
 * formatos 2 a 6 ou com pixels que não são texto (o documento em memória no lugar do `sceneToJson`).
 * Módulo próprio: não acrescentar esta implementação ao barrel de criações consumido pelo Python.
 *
 * Formato 4 (Inventor, 17/12/2026) = o 3 com `plan`, `testLog`, `credits` e `checks` no topo (fora
 * da impressão, como `versions`) e a marca `noContact` nas peças, que FICA (muda o jogo). Conta como
 * 2, então um modelo sem a marca tem a mesma impressão nos três formatos.
 *
 * Formato 5 (Arquiteto, 17/12/2026) = o 4 com o campo `arquiteto` no topo (fora da impressão).
 * Conta como 2 também: o mesmo modelo tem a mesma impressão do 2 ao 5.
 *
 * Formato 6 (Visionário, 18/12/2026) = o 5 com o campo `visionario` no topo (Proposta, testes,
 * escala, cotas; fora da impressão). Conta como 2: o mesmo modelo tem a mesma impressão do 2 ao 6.
 *
 * Formato 3 (Construtor, 17/12/2026) = o 2 com `versions` (versões nomeadas guardadas dentro do
 * modelo). Decisão: as versões NÃO entram na impressão. Guardar ou apagar uma versão não muda o
 * modelo que se vê; a impressão do 3 é a do mesmo modelo em 2 (o `formatVersion` conta como 2 e
 * `versions` sai), e as impressões já guardadas continuam valendo. Voltar a uma versão muda as
 * peças e, por isso, a impressão.
 */
export async function moldaContentFingerprint(sceneJson: unknown): Promise<string | null> {
  if (
    !record(sceneJson) ||
    (sceneJson.formatVersion !== 2 &&
      sceneJson.formatVersion !== 3 &&
      sceneJson.formatVersion !== 4 &&
      sceneJson.formatVersion !== 5 &&
      sceneJson.formatVersion !== 6) ||
    !pixelsAreText(sceneJson.images) ||
    typeof crypto === 'undefined' ||
    typeof crypto.subtle?.digest !== 'function' ||
    typeof TextEncoder === 'undefined'
  )
    return null
  const content: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(sceneJson)) {
    if (MOLDA_IDENTITY_FIELDS.includes(key) || MOLDA_NOT_CONTENT_FIELDS.includes(key)) continue
    content[key] = key === 'formatVersion' ? 2 : value
  }
  return `v1:${await sha256Hex(canonicalJson({ v: 1, molda: content }))}`
}
