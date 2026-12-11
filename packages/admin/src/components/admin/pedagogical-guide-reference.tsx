import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  PEDAGOGICAL_GUIDE_EDITION,
  type PedagogicalGuideSection,
  pedagogicalGuideCommon,
  pedagogicalGuideForBand,
  pedagogicalGuideObservation,
  searchPedagogicalGuide,
} from '@sistemazero/core/pedagogical-guide'

/** Server-rendered reference; the complete editorial catalogue stays out of client bundles. */
export function PedagogicalGuideReference({ band, query = '' }: { band: AgeBand; query?: string }) {
  const sections = searchPedagogicalGuide(pedagogicalGuideForBand(band), query)
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Guia oficial · edição de {PEDAGOGICAL_GUIDE_EDITION.split('-').reverse().join('/')}. Idade
        orienta a oferta; observação orienta o apoio. As orientações são referências para planejar
        tarefas, não requisitos de entrada nem uma avaliação global da pessoa.
      </p>
      <GuideSections sections={pedagogicalGuideCommon()} label="Como consultar o guia" />
      {sections.length ? (
        <GuideSections
          sections={sections}
          label="Referência desta faixa"
          expanded={Boolean(query)}
        />
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          Nenhuma seção desta faixa corresponde à busca. Tente outras palavras.
        </p>
      )}
      <GuideSections
        sections={pedagogicalGuideObservation()}
        label="Como registrar a aprendizagem"
      />
    </div>
  )
}

function GuideSections({
  sections,
  label,
  expanded = false,
}: {
  sections: readonly PedagogicalGuideSection[]
  label: string
  expanded?: boolean
}) {
  return (
    <section aria-label={label} className="space-y-2">
      <h2 className="font-display text-lg font-bold">{label}</h2>
      {sections.map((section) => (
        <details key={section.id} open={expanded} className="rounded-xl border border-border p-4">
          <summary className="cursor-pointer font-semibold">{section.title}</summary>
          <div className="mt-4 space-y-3 text-sm leading-relaxed">
            {section.paragraphs.map((paragraph) =>
              paragraph.style.startsWith('Heading') ? (
                <h3 key={paragraph.id} className="pt-2 font-semibold">
                  {paragraph.text}
                </h3>
              ) : (
                <p key={paragraph.id}>{paragraph.text}</p>
              ),
            )}
          </div>
        </details>
      ))}
    </section>
  )
}
