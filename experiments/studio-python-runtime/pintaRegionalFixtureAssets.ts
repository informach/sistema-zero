import { readPintaRegionImageWorld } from '../../packages/core/src/studio/pinta-region-image-world'
import { decodeProjectAsset } from '../../packages/studio/src/core/assetBinary'
import { admitPintaRegionalMaterial } from '../../packages/studio/src/core/pintaRegionalMaterial'
import type { ProjectAsset } from '../../packages/studio/src/core/projectAssets'

/** A qualification capture obeys the same PNG/marker binding as an imported material.
 * These fixtures contain regional PNGs only, including their platform samples. */
export async function bindRegionalFixtureAssets(assets: readonly ProjectAsset[]) {
  return Promise.all(
    assets.map(async (asset) => {
      const { bytes } = decodeProjectAsset(asset.dataUrl)
      const sourceId = readPintaRegionImageWorld(bytes).rootId
      const capture = await admitPintaRegionalMaterial({
        sourceId,
        dataUrl: asset.dataUrl,
        width: asset.width!,
        height: asset.height!,
      })
      return {
        ...asset,
        dataUrl: capture.dataUrl,
        regional: capture.regional,
        ...(asset.libOrigin === 'pinta' ? { libId: 'personal:' + sourceId } : {}),
      }
    }),
  )
}
