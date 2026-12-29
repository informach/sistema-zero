'use client'

import { useEffect, useRef, useState } from 'react'

// O carregamento nativo antecipava as 48 peças mesmo dentro da bandeja com
// rolagem. Observe o recorte visível, mantendo o espaço e o nome de cada peça.
export function RoomShopThumbnail({ src, className }: { src: string; className?: string }) {
  const ref = useRef<HTMLImageElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const image = ref.current
    if (!image || visible) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      setVisible(true)
    })
    observer.observe(image)
    return () => observer.disconnect()
  }, [visible])

  return (
    <img
      ref={ref}
      src={visible ? src : undefined}
      alt=""
      loading="lazy"
      decoding="async"
      className={className}
    />
  )
}
