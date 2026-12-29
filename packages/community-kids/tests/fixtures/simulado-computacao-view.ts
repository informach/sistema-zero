import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { tentativaDoSimulado } from '../../../member-shell/tests/support/simulado-falso'

/**
 * As tentativas do simulado final de Computação do Explorador para a prova no navegador, em JSON na
 * saída: a que acabou de abrir e a entregue (com acertos, um erro e uma em branco).
 */
const manifesto = parseActivityManifestJson(
  readFileSync(
    resolve(
      import.meta.dir,
      '../../../../docs/aulas-interativas/explorador/computacao/avaliacoes/computacao-explorador-simulado-final.json',
    ),
    'utf8',
  ),
)
const [atividade] = manifesto.kind === 'library' ? manifesto.activities : []
if (!atividade) throw Error('O simulado de Computação está sem atividade.')
const publicacao = ActivityPublicationContentSchema.parse(
  materializeActivityManifestContent(atividade.content, () => randomUUID()),
)
const certas = (publicacao.variants[0]?.steps ?? []).map(({ workspace }) =>
  workspace.kind === 'interactive' && workspace.interaction.kind === 'choice'
    ? workspace.interaction.solution.answerId
    : null,
)
const respostas = certas.map((certa, i) =>
  i === 1 ? (certa === 'opcao-2' ? 'opcao-3' : 'opcao-2') : i === 4 ? null : certa,
)
process.stdout.write(
  JSON.stringify({
    aberta: tentativaDoSimulado(publicacao).view(),
    entregue: tentativaDoSimulado(publicacao, { respostas }).view(),
  }),
)
