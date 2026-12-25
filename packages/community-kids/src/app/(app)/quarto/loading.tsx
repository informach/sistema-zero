import { PaginaChegando } from '@/components/kids/moldura/pagina-chegando'
import { QUARTO_FAIXA } from './quarto-header'

/** Meu quarto chegando, na mesma área da página: ela não salta quando o quarto aparece. */
export default function Chegando() {
  return <PaginaChegando area={QUARTO_FAIXA} />
}
