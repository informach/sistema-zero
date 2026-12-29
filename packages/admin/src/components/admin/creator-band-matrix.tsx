'use client'

import { AGE_BAND_DEFINITIONS, AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import {
  type CreatorCapability,
  CreatorCapabilitySetSchema,
  creatorPedagogicalPresentation,
  PEDAGOGICAL_CREATOR_TOOLS,
  type PedagogicalCreatorTool,
} from '@sistemazero/core/creator-tools'
import { studioEssentialPackage } from '@sistemazero/studio/essential-packages'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import dynamic from 'next/dynamic'
import { useState } from 'react'

const NativePreview = dynamic(() => import('./creator-native-preview'), {
  ssr: false,
  loading: () => <p role="status">Preparando a ferramenta…</p>,
})
const names = { pensa: 'Pensa', molda: 'Molda', studio: 'Estúdio', pinta: 'Pinta' }

export function CreatorBandMatrix({
  policy,
}: {
  policy: ReadonlyMap<AgeBand, readonly CreatorCapability[]>
}) {
  const [selected, setSelected] = useState<{ band: AgeBand; tool: PedagogicalCreatorTool } | null>(
    null,
  )
  return (
    <section className="space-y-4" aria-labelledby="creator-matrix-title">
      <h2 id="creator-matrix-title" className="font-display text-lg font-bold">
        Apresentação das quatro ferramentas
      </h2>
      <p className="text-sm text-muted-foreground">
        A apresentação usa a faixa do perfil automaticamente. O quadro manual do Pensa é
        independente da IA opcional. As prévias usam a configuração desta tela, inclusive alterações
        ainda não salvas. Abrir uma prévia não salva a política. Usam apenas os recursos da faixa e
        armazenamento em memória; IA e integrações com a conta ficam indisponíveis.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th scope="col" className="p-3">
                Ferramenta
              </th>
              {AGE_BANDS.map((band) => (
                <th scope="col" className="p-3" key={band}>
                  {AGE_BAND_DEFINITIONS[band].defaultName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PEDAGOGICAL_CREATOR_TOOLS.map((tool) => (
              <tr key={tool} className="border-b border-border align-top">
                <th scope="row" className="p-3 text-left">
                  {names[tool]}
                </th>
                {AGE_BANDS.map((band) => {
                  const presentation = creatorPedagogicalPresentation(tool, band)
                  const capabilities = policy.get(band) ?? []
                  const valid = CreatorCapabilitySetSchema.safeParse(capabilities).success
                  const available = tool === 'pensa' || capabilities.includes(tool)
                  return (
                    <td key={band} className="min-w-44 space-y-3 p-3">
                      <p>{presentation.help}</p>
                      <p className="text-xs text-muted-foreground">
                        {!valid
                          ? 'Corrija as dependências da política para conferir.'
                          : available
                            ? 'Disponível nesta configuração.'
                            : 'Não liberado nesta configuração.'}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!valid || !available}
                        onClick={() => setSelected({ band, tool })}
                        aria-label={`Conferir ${names[tool]} na faixa ${AGE_BAND_DEFINITIONS[band].defaultName}`}
                      >
                        Conferir apresentação
                      </Button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="rounded-xl border border-border p-4">
        <summary className="cursor-pointer font-semibold">
          Essenciais do Estúdio e instalação de extensões
        </summary>
        <p className="my-3 text-sm">
          Os blocos de Programação que pertencem ao núcleo dispensam extensão. Os demais aparecem
          quando a extensão correspondente é instalada no projeto. Só entram na lista de instalação
          extensões com algum bloco conquistado, pela faixa ou pelo curso. A compatibilidade
          continua sendo verificada pelo próprio Estúdio, incluindo a exceção do Multiplayer quando
          disponível.
        </p>
        <ul className="space-y-2 text-sm">
          {AGE_BANDS.map((band) => {
            const pack = studioEssentialPackage(band)
            return (
              <li key={band}>
                {AGE_BAND_DEFINITIONS[band].defaultName}: {pack?.blocks.length ?? 0} blocos
                essenciais · pacote {pack?.version} · extensão {pack?.extensionId}.
              </li>
            )
          })}
        </ul>
      </details>
      <Dialog
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `${names[selected.tool]} · ${AGE_BAND_DEFINITIONS[selected.band].defaultName}`
            : 'Prévia'
        }
        className="max-w-[96vw]"
      >
        {selected ? (
          <>
            <p className="mb-3 text-sm text-muted-foreground">
              Prévia editorial isolada. Ao fechar, as alterações desta prévia serão descartadas. A
              disponibilidade da IA depende também da idade e das escolhas da família; nenhuma
              chamada de IA é feita aqui.
            </p>
            <div className="h-[70vh] min-h-96 overflow-auto">
              <NativePreview
                key={`${selected.tool}:${selected.band}`}
                {...selected}
                capabilities={policy.get(selected.band) ?? []}
              />
            </div>
          </>
        ) : null}
      </Dialog>
    </section>
  )
}
