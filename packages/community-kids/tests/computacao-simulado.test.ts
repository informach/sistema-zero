import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { tentativaDoSimulado } from '../../member-shell/tests/support/simulado-falso'
import { ehSimuladoDoArquiteto } from '../src/components/kids/arquiteto/simulado'
import { ehSimuladoDoConstrutor } from '../src/components/kids/construtor/simulado'
import { ehSimuladoDoExplorador } from '../src/components/kids/explorador/simulado'
import { ehSimuladoDoInventor } from '../src/components/kids/inventor/simulado'
import { ehSimuladoDoRealizador } from '../src/components/kids/realizador/simulado'
import { ehSimuladoDoVisionario } from '../src/components/kids/visionario/simulado'

const DETECTORES = {
  explorador: ehSimuladoDoExplorador,
  construtor: ehSimuladoDoConstrutor,
  inventor: ehSimuladoDoInventor,
  arquiteto: ehSimuladoDoArquiteto,
  visionario: ehSimuladoDoVisionario,
  realizador: ehSimuladoDoRealizador,
} as const

/** O conteúdo que a pessoa recebe do simulado final de Computação da faixa. */
function conteudoDaProva(faixa: keyof typeof DETECTORES) {
  const manifesto = parseActivityManifestJson(
    readFileSync(
      resolve(
        import.meta.dir,
        `../../../docs/aulas-interativas/${faixa}/computacao/avaliacoes/computacao-${faixa}-simulado-final.json`,
      ),
      'utf8',
    ),
  )
  if (manifesto.kind !== 'library') throw Error('Simulado sem biblioteca')
  return tentativaDoSimulado(
    ActivityPublicationContentSchema.parse(
      materializeActivityManifestContent(manifesto.activities[0]!.content, () => randomUUID()),
    ),
  ).view().content
}

const FAIXAS = Object.keys(DETECTORES) as (keyof typeof DETECTORES)[]
test.each(FAIXAS)('o simulado de Computação do %s abre só na casca da faixa', (faixa) => {
  const content = conteudoDaProva(faixa)
  const abre = (c: typeof content) => FAIXAS.filter((outra) => DETECTORES[outra](c))
  expect(abre(content)).toEqual([faixa])
  // Com a classificação pedagógica, a faixa vem escrita: o resultado é o mesmo.
  expect(abre({ ...content, ageBand: faixa })).toEqual([faixa])
  expect(abre({ ...content, interactionPolicy: { mode: 'practice' } })).toEqual([])
  // Sem saber a matéria, não há como deduzir a faixa: fica no player de atividades.
  expect(abre({ ...content, assessmentSubject: undefined })).toEqual([])
})
