import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { type JSX, useMemo } from 'react'
import type { DesenhoPronto } from './desenhos-prontos'
import { FotoDoDesenho } from './miniatura'
import type { Papel } from './o-que-desenhar'

/** Os desenhos do Pinta que a plataforma guarda na pasta pública dela. */
export const arteDoPinta = (nome: string) => `/ilustra/explorador/${nome}.svg`

export const ArteDoPinta = ({ nome }: { nome: string }): JSX.Element => (
  <img src={arteDoPinta(nome)} alt="" />
)

/** O desenho pronto como ele é, montado na hora. */
export function FiguraDoPronto({ pronto }: { pronto: DesenhoPronto }): JSX.Element | null {
  const { assets, primaryIndex } = useMemo(() => pronto.montar(), [pronto])
  const desenho = assets[primaryIndex]
  return desenho ? (
    <FotoDoDesenho
      asset={desenho}
      findAsset={(id) => assets.find((asset) => asset.id === id) ?? null}
    />
  ) : null
}

const ARTE_DO_PAPEL: Readonly<Record<Papel, string>> = {
  personagem: 'd-gato',
  lugar: 'd-ceu',
  pecas: 'd-fase',
  fase: 'd-fase',
}

/** A folha em quadradinhos com o desenho por cima, na proporção de cada tamanho. */
export function Folha({
  papel,
  largura,
  altura,
  maior,
}: {
  papel: Papel
  largura: number
  altura: number
  /** O maior lado da lista: a folha de cada um cresce com ele. Sem ele, enche a foto. */
  maior?: number
}): JSX.Element {
  // Fora das faixas (a Família, a Escola) não há a pasta de desenhos: a folha fica em branco.
  const temDesenhos = useCreatorPresentation() !== null
  return (
    <span
      className="pin-folha"
      data-fina={Math.max(largura, altura) > 32 ? '' : undefined}
      style={{
        aspectRatio: `${largura} / ${altura}`,
        [largura >= altura ? 'width' : 'height']: maior
          ? `${Math.max(24, (Math.max(largura, altura) / maior) * 100)}%`
          : '100%',
        backgroundSize: `${100 / largura}% ${100 / altura}%`,
      }}
    >
      {temDesenhos ? <ArteDoPinta nome={ARTE_DO_PAPEL[papel]} /> : null}
    </span>
  )
}
