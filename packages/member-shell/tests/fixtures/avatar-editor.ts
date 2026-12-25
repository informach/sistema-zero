import { AVATAR_CATALOG as C, equipPart, withEars } from '@sistemazero/core/avatar'
import type { AvatarEditor } from '../../src/components/cosmetics/avatar3d/use-avatar-editor'
import {
  avatarKinds,
  avatarShopItems,
  avatarTab,
  isAvatarItemWorn,
} from '../../src/lib/avatar-pack'

const nada = () => {}
export const BASE = withEars(C, {
  corpo: C.rules.default.corpo ?? '',
  rosto: C.rules.default.rosto ?? '',
})
export const CABELO = C.rules.groups.cabelo?.parts.find((id) => C.parts[id]?.tier === 'free') ?? ''
export const CHAPEU_PAGO =
  C.rules.groups.chapeu?.parts.find((id) => C.parts[id]?.tier === 'coins') ?? ''

/** O `use-avatar-editor` parado num chapéu que custa moedas, só experimentado. */
export function editorDeMentira(por: Partial<AvatarEditor> = {}): AvatarEditor {
  const slots = por.slots ?? equipPart(C, BASE, CHAPEU_PAGO)
  const tab = por.tab ?? avatarTab('chapeu')
  const kinds = avatarKinds(C, tab)
  const kind = kinds[0]
  const items = kind ? avatarShopItems(C, tab, kind, 'boy', new Set(), slots) : []
  return {
    catalog: C,
    state: {
      style: 'cute-v1',
      equipped: BASE,
      filter: 'boy',
      customized: true,
      owned: [],
      photoUrl: null,
      balance: 120,
    },
    loadState: 'ready',
    slots,
    filter: 'boy',
    owned: new Set(),
    balance: 120,
    coinsUnlimited: false,
    mode: 'customize',
    setMode: nada,
    pose: 'parado_relaxado',
    poseTake: 0,
    setPose: nada,
    tab,
    chooseTab: nada,
    kinds,
    kind,
    chooseKind: nada,
    items,
    allItems: kinds.flatMap((k) => avatarShopItems(C, tab, k, 'boy', new Set(), slots)),
    isWorn: (item) => isAvatarItemWorn(C, item, tab, slots),
    busy: null,
    status: 'preview',
    pending: items.find((i) => i.id === CHAPEU_PAGO) ?? null,
    notice: {
      chosen: C.parts[CHAPEU_PAGO]?.label ?? '',
      removed: [C.parts[CABELO]?.label ?? ''],
      undo: BASE,
    },
    photoBusy: false,
    onReady: nada,
    retry: () => undefined,
    retrySave: nada,
    choose: nada,
    chooseById: nada,
    cancelBuy: nada,
    undoNotice: nada,
    desfazer: nada,
    podeDesfazer: true,
    dismissNotice: nada,
    randomize: nada,
    chooseFilter: nada,
    photoFraming: 'body',
    choosePhotoFraming: nada,
    takePhoto: async () => {},
    finishBeforeExit: async () => ({ ok: true, saved: false }),
    ...por,
  }
}
