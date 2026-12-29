import { EmbeddedAppLoading } from '@/components/kids/embedded-app-loading'

/** A mesma espera do `SonoraLivre`, enquanto o servidor confere a faixa. */
export default function SonoraLoading() {
  return <EmbeddedAppLoading label="Carregando o Sonora…" ferramenta="sonora" />
}
