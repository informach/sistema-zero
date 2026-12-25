import type { CSSProperties, JSX } from 'react'

/** Os desenhos do Molda que a plataforma guarda na pasta pública dela. */
export const arteDoMolda = (nome: string) => `/ilustra/explorador/${nome}.svg`

export const ArteDoMolda = ({ nome }: { nome: string }): JSX.Element => (
  <img src={arteDoMolda(nome)} alt="" />
)

const Fundo = ({ estilo }: { estilo: CSSProperties }): JSX.Element => (
  <span aria-hidden className="block size-full" style={estilo} />
)

/** Uma pintura já feita: a parede de tijolos. */
export const Tijolos = (): JSX.Element => (
  <Fundo
    estilo={{
      backgroundColor: '#c9643f',
      backgroundImage:
        'linear-gradient(#f0c8b0 6%, transparent 6%), linear-gradient(90deg, #f0c8b0 3%, transparent 3%)',
      backgroundSize: '25% 16.6%',
    }}
  />
)

/** A folha em branco, com os quadradinhos que ela tem de lado. */
export const Folha = ({ lado }: { lado: number }): JSX.Element => (
  <Fundo
    estilo={{
      backgroundColor: '#fff',
      backgroundImage:
        'linear-gradient(#c9d4e6 1px, transparent 1px), linear-gradient(90deg, #c9d4e6 1px, transparent 1px)',
      backgroundSize: `${100 / lado}% ${(100 / lado) * (4 / 3)}%`,
    }}
  />
)

/** O céu nas cores dele, de cima para baixo: "#4da3ff, #cfeaff". */
export const CeuPintado = ({ cores }: { cores: string }): JSX.Element => (
  <Fundo estilo={{ background: `linear-gradient(${cores})` }} />
)
