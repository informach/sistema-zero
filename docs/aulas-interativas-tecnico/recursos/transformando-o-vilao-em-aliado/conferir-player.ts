/** Executar depois de testar_praticas.py, com o mesmo nome de navegador. */
import { resolve } from 'node:path'
import {
  evaluateLearning,
  isInteractiveBlock,
  isLearningFrameMessage,
  isLearningManifest,
} from '../../../../packages/core/src/learning'

const root = resolve(import.meta.dir, '../../../..')
const slug = 'transformando-o-vilao-em-aliado'
const browser = process.argv[2] ?? 'chrome'
if (!['chrome', 'webkit', 'firefox'].includes(browser)) throw new Error('Navegador desconhecido')
const records: unknown[] = await Bun.file(
  resolve(root, 'tmp/vilao-qa', browser, 'participacao.json'),
).json()
if (records.length !== 10) throw new Error('Mensagens faltantes')
for (const [i, message] of records.entries()) {
  const lesson = i + 1
  const manifest = await Bun.file(
    resolve(root, 'docs/aulas-interativas/pais', slug, `${slug}-aula-${lesson}.manifesto.json`),
  ).json()
  if (!isLearningManifest(manifest)) throw new Error(`Aula ${lesson} fora do contrato de manifesto`)
  const planner = manifest.blocks.find((b) => b.key === `plano-a${lesson}`)
  if (
    !planner ||
    !('content' in planner) ||
    !isInteractiveBlock(planner.content) ||
    planner.content.required ||
    planner.content.activity.type !== 'html' ||
    !planner.content.activity.html.includes(`data-plano-telas="1" data-etapa="${lesson}"`)
  )
    throw new Error(`Plano ausente ou fora do contrato na aula ${lesson}`)
  const snapshot = {
    telas: 1,
    seq: 3,
    ativo: 0,
    f0: { idade: 2, a: 6, usos: 1, foco: 2 },
    h0: ['20201:0:1:1:1:6'],
  }
  if (
    !isLearningFrameMessage({ ...(message as object), event: 'state', state: snapshot }, 'curso') ||
    !evaluateLearning(planner.content, { ...snapshot, participated: true }).passed
  )
    throw new Error('A ficha do plano não passou pelo player')
  const block = manifest.blocks.find((b) => b.key === `pratica-a${lesson}`)
  if (
    !block ||
    !('content' in block) ||
    !isInteractiveBlock(block.content) ||
    block.content.required
  )
    throw new Error('Atividade inválida')
  if (
    !isLearningFrameMessage(message, 'curso') ||
    message.event !== 'participated' ||
    !message.state
  )
    throw new Error('Mensagem inválida')
  const { checkpoint: _, ...state } = message.state
  if (evaluateLearning(block.content, state).passed) throw new Error('Registrou sem participação')
  const result = evaluateLearning(block.content, { ...state, participated: true })
  if (!result.passed || !result.participated) throw new Error(`Aula ${lesson}: ${result.feedback}`)
}
console.log(browser, '· 10 manifestos, mensagens de participação e avaliação do player conferidos')
