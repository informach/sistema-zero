import { FaiscaFinArt, type FaiscaFinArtName } from '../activity-library/games/faisca-fin-art'
import { desenhoDoComputador } from './desenhos'

/** Um desenho do catálogo do computador. As frutas, o pão e a moeda são os mesmos das Finanças. */
export function Figura({ nome, rotulo }: { nome: string; rotulo?: string }) {
  const desenho = desenhoDoComputador(nome)
  const dito = rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true }
  return (
    <span className="kz-figura-do-pc" {...dito}>
      {desenho ? (
        <svg
          viewBox="0 0 120 120"
          aria-hidden="true"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: desenho fixo de `desenhos.ts`.
          dangerouslySetInnerHTML={{ __html: desenho }}
        />
      ) : (
        <FaiscaFinArt name={nome as FaiscaFinArtName} className="size-full" />
      )}
    </span>
  )
}

/** Um punhado do mesmo desenho: o preço em moedas, a pilha de votos. */
export const Figuras = ({ nome, quantas }: { nome: string; quantas: number }) => (
  <span className="kz-figuras-do-pc" aria-hidden>
    {Array.from({ length: quantas }, (_, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: desenhos iguais.
      <Figura key={i} nome={nome} />
    ))}
  </span>
)
