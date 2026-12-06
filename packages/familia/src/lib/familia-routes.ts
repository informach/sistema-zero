/**
 * Os endereços do Sistema Zero Família (proposta de 03/12/2026, "Cinco destinos no sistema Família,
 * no computador e no celular. Conta e Ajuda ficam sempre à mão."). É a fonte ÚNICA dos caminhos que
 * mudaram de lugar: o menu, as páginas e os redirecionamentos do `next.config.ts` leem daqui.
 * O curso e a aula continuam em `/cursos/<curso>` (endereço de conteúdo, inalterado).
 */
export const FAMILIA_ROUTES = {
  inicio: '/',
  aprender: '/aprender',
  certificados: '/aprender/certificados',
  bibliotecas: '/aprender/bibliotecas',
  experimentar: '/aprender/bibliotecas/experimentar',
  comunidade: '/comunidade',
  criar: '/criar',
  jornada: '/criar/jornada',
  maestrias: '/criar/jornada/maestrias',
  ferramentas: '/criar/ferramentas',
  mural: '/criar/mural',
  minhaFamilia: '/minha-familia',
  oficinasDaFamilia: '/minha-familia/oficinas',
  conta: '/conta',
  compras: '/conta/compras',
  bibliotecaAvulsa: '/conta/biblioteca',
  ingressoDeOficina: '/conta/oficina',
  conviteDeOficina: '/convite/oficina',
  ajuda: '/ajuda',
} as const

const segment = (value: string) => encodeURIComponent(value)

/** A trilha de cursos (2D ou 3D, a régua de `lib/course-levels`). */
export const trilhaHref = (track: string) => `${FAMILIA_ROUTES.aprender}/trilhas/${segment(track)}`

/** A página de uma etapa da Jornada do Criador (o `level` estável do posto). */
export const etapaHref = (level: string) => `${FAMILIA_ROUTES.jornada}/etapa/${segment(level)}`

/** A compra de uma biblioteca avulsa, na condição escolhida na vitrine. */
export const bibliotecaAvulsaHref = (item: { libraryId: string; slug: string }, plano: string) =>
  `${FAMILIA_ROUTES.bibliotecaAvulsa}?${new URLSearchParams({ biblioteca: item.libraryId, slug: item.slug, plano })}`

/** O ingresso de uma turma à venda (a vaga é reservada na cotação, não aqui). */
export const ingressoDeOficinaHref = (cohortId: string) =>
  `${FAMILIA_ROUTES.ingressoDeOficina}?${new URLSearchParams({ turma: cohortId })}`

/** A turma inteira (exclusiva), para convidar outras famílias. */
export const turmaInteiraHref = (cohortId: string) =>
  `${FAMILIA_ROUTES.ingressoDeOficina}?${new URLSearchParams({ turma: cohortId, inteira: '1' })}`

/** O convite de um lugar na turma exclusiva: o segredo vai no fragmento, nunca ao servidor. */
export const conviteDeOficinaHref = (token: string) =>
  `${FAMILIA_ROUTES.conviteDeOficina}#${encodeURIComponent(token)}`

/** Uma área de Maestria. */
export const maestriaHref = (areaId: string) => `${FAMILIA_ROUTES.maestrias}/${segment(areaId)}`

/**
 * Os endereços antigos e para onde foram. Só páginas (GET): nenhuma rota `/api` mudou. O 308 do
 * Next mantém o método e a consulta (`?thread=` do Mural, `?q=` do catálogo).
 * ⚠️ `/cursos` é só a raiz: `/cursos/<curso>` e as aulas continuam onde estão.
 * `/criar` não entra aqui: é uma página de verdade (abre a Jornada), e um 308 ficaria guardado no
 * navegador se a área Criar ganhar uma página própria.
 */
export const FAMILIA_REDIRECTS: readonly { source: string; destination: string }[] = [
  { source: '/cursos', destination: FAMILIA_ROUTES.aprender },
  { source: '/cursos/trilha/:track', destination: `${FAMILIA_ROUTES.aprender}/trilhas/:track` },
  { source: '/cursos/etapa/:level', destination: `${FAMILIA_ROUTES.jornada}/etapa/:level` },
  { source: '/maestrias', destination: FAMILIA_ROUTES.maestrias },
  { source: '/maestrias/:area', destination: `${FAMILIA_ROUTES.maestrias}/:area` },
  { source: '/certificados', destination: FAMILIA_ROUTES.certificados },
  { source: '/mural-dos-criadores-adulto', destination: FAMILIA_ROUTES.mural },
  { source: '/compras', destination: FAMILIA_ROUTES.compras },
  { source: '/perfil', destination: FAMILIA_ROUTES.conta },
]

/** O 308 de cada endereço antigo, na forma do `redirects()` do Next. */
export function familiaRedirects() {
  return FAMILIA_REDIRECTS.map(({ source, destination }) => ({
    source,
    destination,
    permanent: true,
  }))
}
