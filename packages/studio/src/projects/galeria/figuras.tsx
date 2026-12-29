import type { ReactNode } from 'react'

/** Os desenhos do Estúdio que a plataforma guarda na pasta pública dela. */
export const arteDoEstudio = (nome: string) => `/ilustra/explorador/${nome}.svg`

export const ArteDoEstudio = ({ nome }: { nome: string }): ReactNode => (
  <img src={arteDoEstudio(nome)} alt="" />
)
