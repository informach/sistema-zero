import { type JSX, useEffect, useState } from 'react'
import { fitDrawing } from './assetPicture'
import type { ItemDaGaveta } from './useTrazer'

/** A miniatura do desenho ou do modelo: o personagem recortado, sem a sobra do papel em volta. */
export function FiguraDaGaveta({ item }: { item: ItemDaGaveta }): JSX.Element {
  if (!item.thumb) return <span aria-hidden="true">{item.fonte === 'molda' ? '🧊' : '🎨'}</span>
  return item.role === 'sprite' ? (
    <CharacterThumb key={item.thumb} src={item.thumb} />
  ) : (
    <img src={item.thumb} alt="" draggable={false} />
  )
}

function CharacterThumb({ src }: { src: string }) {
  const [picture, setPicture] = useState(src)
  useEffect(() => {
    if (!src.startsWith('data:image/')) return
    let active = true
    void fitDrawing({ dataUrl: src }).then((frames) => {
      if (active && frames?.[0]) setPicture(frames[0])
    })
    return () => {
      active = false
    }
  }, [src])
  return <img src={picture} alt="" draggable={false} />
}
