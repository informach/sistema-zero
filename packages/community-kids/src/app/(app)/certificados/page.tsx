import { OwnCertificates } from '@sistemazero/member-shell/components/own-certificates'
import Link from 'next/link'
import { ConstrutorTopo } from '@/components/kids/explorador/explorador-parts'
import { FaiscaCabecalho } from '@/components/kids/faisca/faisca-parts'
import { KidsBand } from '@/components/kids/kids-band'
import { bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { getKidsPlatformContext } from '@/server/platform-context'

export const dynamic = 'force-dynamic'
export default async function CertificatesPage() {
  const { presentationBand: band } = await getKidsPlatformContext()
  const young = band === 'faisca' || band === 'explorador'
  const visual = bandVisual(band)
  const frase = young
    ? 'Veja os certificados do que você já fez. Você pode pedir ajuda para abrir ou guardar.'
    : 'Consulte os certificados disponíveis. Cada um registra a conclusão indicada; seus projetos e testes continuam no acervo.'
  if (visual)
    // Os certificados no jeito da faixa (redesenho por faixa, 11/12/2026): a volta ao Meu espaço,
    // o topo da faixa e a lista dentro do cartão.
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        <Link
          href="/perfil"
          prefetch={false}
          className="fx-botao fx-botao--branco w-fit min-h-12 px-5 text-lg"
        >
          ‹ Meu espaço
        </Link>
        {jeitoDeProjeto(visual) ? (
          <ConstrutorTopo titulo="Certificados" frase={frase} />
        ) : (
          <FaiscaCabecalho titulo="Certificados" fala={['Meus certificados', frase]} />
        )}
        <section className="fx-carta p-5 md:p-6">
          <OwnCertificates skin="kids" />
        </section>
      </KidsBand>
    )
  return (
    <KidsBand tone="creme">
      <header className="py-6">
        <h1 className="sz-display text-3xl">Meus certificados</h1>
        <p className="mt-3 text-lg text-muted-foreground">{frase}</p>
      </header>
      <OwnCertificates skin="kids" copyLink={band === 'arquiteto'} />
    </KidsBand>
  )
}
