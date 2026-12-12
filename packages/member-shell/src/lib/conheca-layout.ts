export type ConhecaBox = { x: number; y: number; w: number; h: number }

/** Reserva espaço fora do controle. Conteúdo alto rola dentro da região livre. */
export function conhecaCardLayout(
  viewport: { width: number; height: number },
  target: ConhecaBox | null,
  contentHeight: number,
) {
  const margin = 16,
    gap = 16,
    width = Math.max(1, viewport.width - margin * 2),
    height = Math.max(1, viewport.height - margin * 2),
    preferredWidth = Math.min(460, width),
    preferredHeight = Math.max(1, contentHeight),
    full = { x: margin, y: margin, w: width, h: height }
  const regions = target
    ? [
        {
          x: margin,
          y: Math.max(margin, target.y + target.h + gap),
          w: width,
          h: Math.max(0, viewport.height - margin - Math.max(margin, target.y + target.h + gap)),
          side: 'below',
        },
        {
          ...full,
          h: Math.max(0, Math.min(viewport.height - margin, target.y - gap) - margin),
          side: 'above',
        },
        {
          ...full,
          w: Math.max(0, Math.min(viewport.width - margin, target.x - gap) - margin),
          side: 'left',
        },
        {
          ...full,
          x: Math.max(margin, target.x + target.w + gap),
          w: Math.max(0, viewport.width - margin - Math.max(margin, target.x + target.w + gap)),
          side: 'right',
        },
      ].filter((region) => region.w > 0 && region.h > 0)
    : []
  const fits = regions.find((region) => region.w >= preferredWidth && region.h >= preferredHeight)
  const usable = regions.filter((region) => region.w >= Math.min(240, preferredWidth))
  const pool = usable.length ? usable : regions
  const region =
    fits ??
    pool.reduce<(typeof regions)[number] | null>(
      (best, candidate) =>
        !best ||
        Math.min(candidate.w, preferredWidth) * Math.min(candidate.h, preferredHeight) >
          Math.min(best.w, preferredWidth) * Math.min(best.h, preferredHeight)
          ? candidate
          : best,
      null,
    )
  const chosen = region ?? { ...full, side: 'bottom' }
  const w = Math.min(preferredWidth, chosen.w),
    h = Math.min(preferredHeight, chosen.h)
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))
  return {
    left:
      chosen.side === 'left'
        ? chosen.x + chosen.w - w
        : chosen.side === 'right'
          ? chosen.x
          : clamp(
              target ? target.x + target.w / 2 - w / 2 : margin,
              chosen.x,
              chosen.x + chosen.w - w,
            ),
    top:
      chosen.side === 'above' || chosen.side === 'bottom'
        ? chosen.y + chosen.h - h
        : chosen.side === 'below'
          ? chosen.y
          : clamp(
              target ? target.y + target.h / 2 - h / 2 : margin,
              chosen.y,
              chosen.y + chosen.h - h,
            ),
    width: w,
    // A altura renderizada nunca pode exceder a usada para posicionar: a fonte/largura pode
    // mudar antes de o ResizeObserver informar a nova altura natural do conteúdo.
    maxHeight: h,
  }
}
