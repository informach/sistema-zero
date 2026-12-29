import {
  type CreatorPresentationResolution,
  type CreatorToolPreference,
  creatorDefaultDetail,
  creatorPresentationPresetForBand,
  creatorToolIsOriginalForBand,
  resolveStudioExtensionPresentation,
} from '@sistemazero/core/creator-tools'
import type { StudioTier } from './studio-tier'

/**
 * O servidor já cruzou capacidades e repertório pelo catálogo. Esta projeção só organiza
 * a oferta JavaScript; não participa da autorização, do remix nem da leitura de arquivos.
 * Hosts anteriores e a equipe mantêm a apresentação existente. Python tem seu próprio contrato.
 */
export function studioPresentationForTier(
  tier: Pick<StudioTier, 'presentationPolicy' | 'allowedExtensions'>,
  preference?: CreatorToolPreference | null,
  projectRequiredExtensionIds?: readonly string[],
): CreatorPresentationResolution | undefined {
  const policy = tier.presentationPolicy
  if (!policy || policy.catalog === 'all') return undefined
  // A faixa Realizador abre o Estúdio original (18/12/2026): a oferta de extensões de sempre.
  if (creatorToolIsOriginalForBand('studio', policy.band)) return undefined
  return resolveStudioExtensionPresentation({
    band: policy.band,
    authorizedExtensionIds: tier.allowedExtensions,
    earnedExtensionIds: tier.allowedExtensions,
    preference: {
      presetRef: creatorPresentationPresetForBand('studio', policy.band).ref,
      detail: creatorDefaultDetail('studio', policy.band),
      ...(preference?.supports ? { supports: preference.supports } : {}),
    },
    ...(projectRequiredExtensionIds ? { projectRequiredExtensionIds } : {}),
  })
}

/**
 * A prévia individual não tem uma sala para atender a mp.*. Na homologação da equipe,
 * um jogo Multiplayer começa pelas quatro telas. O botão de execução manual continua disponível.
 */
export function autoRunInStudio(
  teamPreview: boolean,
  project: { programmingLanguage?: string; installedExtensions?: readonly { id: string }[] },
) {
  return !(
    teamPreview &&
    project.programmingLanguage !== 'python' &&
    project.installedExtensions?.some(({ id }) => id === 'multiplayer')
  )
}
