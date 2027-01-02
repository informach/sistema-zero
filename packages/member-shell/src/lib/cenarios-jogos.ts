import type { CenariosHost } from '@sistemazero/molda-cenarios/oficina'
import { buildStudioCloudSnapshot, resolveStudioCloudDocument } from './studio-cloud'
import type { createStudioCloudTransport } from './studio-cloud-transport'

export function jogosDoPerfil(
  host: CenariosHost,
  cloud: ReturnType<typeof createStudioCloudTransport>,
): NonNullable<CenariosHost['jogos']> {
  return {
    async listar(signal) {
      return (await cloud.list({ signal })).filter(
        (j) => !j.deletedAt && ['classic', 'pro'].includes(j.kind),
      )
    },
    async comparar(item, id, revisao, signal) {
      const d = await cloud.download(item, { signal })
      if (
        !d ||
        d.summary.itemId !== item ||
        d.summary.deletedAt ||
        !['classic', 'pro'].includes(d.summary.kind)
      )
        throw Error('Jogo indisponível.')
      const { name, kind, thumb, revision } = d.summary
      const { prepararCenarioParaStudio } = await import(
        '@sistemazero/molda-cenarios/studio-library'
      )
      const { compararJogo } = await import('@sistemazero/studio/publicar-cenario')
      const { pacote, avisos } = await prepararCenarioParaStudio(host, id, revisao, {
        sinal: signal,
        juntar: true,
        apenasPessoal: true,
        relevo: 'campo',
      })
      const { montar, ...plano } = await compararJogo(
        await resolveStudioCloudDocument(d, []),
        item,
        pacote,
        signal,
      )
      return {
        ...plano,
        avisos,
        base: revision,
        async confirmar(voltar) {
          const jogo = await montar(voltar)
          const { json, parts } = await buildStudioCloudSnapshot(jogo)
          if ((await host.historicoDoCenario(id)).revisao !== revisao)
            throw Error('O cenário mudou. Reabra e compare novamente.')
          signal.throwIfAborted()
          return (
            await cloud.upload(
              {
                itemId: item,
                name,
                kind,
                thumb,
                updatedAt: jogo.updatedAt,
                formatVersion: jogo.formatVersion,
                baseRevision: revision,
              },
              json,
              parts,
            )
          ).revision
        },
      }
    },
  }
}
