import type { JSX } from 'react'
import { useT } from '../../../studio/i18n'
import { type ItemTrazer, type NoProjeto, TIPO_EMOJI, type TrazerFonte } from './trazerModel'

/** A figura do cartão: a miniatura da galeria ou o emoji do tipo. */
export function Miniatura({
  item,
  grande = false,
}: {
  item: ItemTrazer
  grande?: boolean
}): JSX.Element {
  if (item.thumb)
    return (
      <img
        src={item.thumb}
        alt=""
        loading="lazy"
        className={grande ? 'sz-trazer__figura sz-trazer__figura--grande' : 'sz-trazer__figura'}
        style={item.pixel ? { imageRendering: 'pixelated' } : undefined}
      />
    )
  return (
    <span
      aria-hidden="true"
      className={
        grande
          ? 'sz-trazer__figura sz-trazer__figura--grande sz-trazer__figura--emoji'
          : 'sz-trazer__figura sz-trazer__figura--emoji'
      }
    >
      {TIPO_EMOJI[item.tipo]}
    </span>
  )
}

/** "Novo no Pinta" (amarelo) ou "No projeto · mudou no Pinta" (verde). Nada nos outros casos. */
export function SeloDoItem({
  fonte,
  estado,
  novo,
}: {
  fonte: TrazerFonte
  estado: NoProjeto
  novo: boolean
}): JSX.Element | null {
  const t = useT()
  const de = fonte === 'molda' ? 'molda' : 'pinta'
  if (estado === 'mudou')
    return (
      <span className="sz-trazer__selo sz-trazer__selo--mudou">{t(`trazer.selo.mudou.${de}`)}</span>
    )
  if (estado === 'no-projeto')
    return <span className="sz-trazer__selo sz-trazer__selo--no">{t('trazer.selo.noProjeto')}</span>
  if (novo && fonte !== 'equipe')
    return (
      <span className="sz-trazer__selo sz-trazer__selo--novo">{t(`trazer.selo.novo.${de}`)}</span>
    )
  return null
}

/** A linha "Tipo · detalhe" do cartão. */
export function tipoComDetalhe(t: (key: string) => string, item: ItemTrazer): string {
  const tipo = t(`trazer.tipo.${item.tipo}`)
  return item.detalhe ? `${tipo} · ${item.detalhe}` : tipo
}
