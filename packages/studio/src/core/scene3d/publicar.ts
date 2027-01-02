import { sha256Hex } from '@sistemazero/core/creations'
import type { PacoteCompilado } from '@sistemazero/molda-cenarios-core/compilar'
import { prepareEditableStudioProject } from '../../state/editableProjectValidation'
import { uniqueAssetName } from '../assetNames'
import { isPythonProject } from '../editableProject'
import type { ProjectAsset } from '../projectAssets'
import { prepararImportacaoDeCena3D } from './importar'
import { lerAssetDeCena3D } from './referencias'
import { assertScene3DAssets } from './validacao'

const prefixo = 'molda-h-'
const resumo = (a: ProjectAsset) => {
  const c = lerAssetDeCena3D(a).cena
  return {
    id: a.id,
    revisao: c.fonte.revisao,
    objetos: c.nos.length,
    marcadores: c.marcadores.length,
  }
}
export async function compararJogo(
  raw: unknown,
  id: string,
  pacote: PacoteCompilado,
  sinal: AbortSignal,
) {
  const jogo = await prepareEditableStudioProject(raw)
  if (!jogo || jogo.id !== id || isPythonProject(jogo) || !raw || typeof raw !== 'object')
    throw Error('Escolha um jogo JavaScript compatível do Estúdio.')
  const assets = jogo.assets ?? []
  const cenas = assets.filter(
    (a) =>
      a.kind === 'scene3d' && lerAssetDeCena3D(a).cena.fonte.cenario === pacote.cena.fonte.cenario,
  )
  const [ativa, ...outras] = cenas.filter((a) => !a.id.startsWith(prefixo))
  if (outras.length)
    throw Error('Há várias cópias desta cena. Escolha qual manter no Estúdio antes de publicar.')
  const anteriores = cenas.filter((a) => a.id.startsWith(prefixo) && a.dataUrl !== ativa?.dataUrl)
  const base = assets.filter((a) => a !== ativa)
  if (ativa && !base.some((a) => a.dataUrl === ativa.dataUrl)) {
    const reserva = prefixo + (await sha256Hex(ativa.dataUrl)).slice(0, 48)
    if (base.some((a) => a.id === reserva)) throw Error('Identificador de reserva ocupado.')
    base.push({
      ...ativa,
      id: reserva,
      name: uniqueAssetName(
        'historico-' + resumo(ativa).revisao,
        new Set(assets.map((a) => a.name)),
      ),
    })
  }
  const plano = await prepararImportacaoDeCena3D({ ...jogo, assets: base }, pacote, { sinal })
  const nova = plano.assets.find((a) => a.id === plano.assetId)!
  return {
    atual: ativa ? resumo(ativa) : null,
    nova: resumo(nova),
    anteriores: anteriores.map(resumo),
    igual: ativa?.dataUrl === nova.dataUrl,
    async montar(voltar?: string) {
      const alvo = voltar ? anteriores.find((a) => a.id === voltar) : nova
      if (!alvo || alvo.dataUrl === ativa?.dataUrl) throw Error('Escolha outra revisão.')
      const lista = voltar ? [...base, alvo] : plano.assets
      if (lista.at(-1) !== alvo) throw Error('Conflito de identidade do cenário.')
      const final = lista.slice()
      if (ativa) {
        final.pop()
        final.splice(assets.indexOf(ativa), 0, { ...alvo, id: ativa.id, name: ativa.name })
      }
      await assertScene3DAssets(final, sinal)
      const atualizado = { ...raw, assets: final, updatedAt: Date.now() }
      const valido = await prepareEditableStudioProject(atualizado)
      if (!valido || valido.assets?.length !== final.length)
        throw Error('O jogo não comporta esta revisão.')
      return { ...atualizado, id: jogo.id, name: jogo.name, formatVersion: jogo.formatVersion }
    },
  }
}
