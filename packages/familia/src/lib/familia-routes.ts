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
  // Oficinas ao vivo e Seu percurso dentro de Aprender (Mesa da família, lote 4, 16/12/2026). A sala
  // de cada encontro continua em `/oficinas/aulas/<id>` (câmera e microfone pelos cabeçalhos dela).
  oficinas: '/aprender/oficinas',
  bibliotecas: '/aprender/bibliotecas',
  experimentar: '/aprender/bibliotecas/experimentar',
  comunidade: '/comunidade',
  // Trilhas por faixa (U2): Criar é a página das ferramentas e das criações; o Mural mora na
  // Comunidade; a Jornada adulta saiu (as trilhas Realizador estão em Aprender).
  criar: '/criar',
  mural: '/comunidade/mural',
  // Mesa da família, lote 5 (16/12/2026): o Tema do mês é uma aba da Comunidade (o antigo
  // `/desafios` responde 308) e o ranking fica onde está, num link discreto das abas.
  temaDoMes: '/comunidade/tema-do-mes',
  ranking: '/ranking',
  minhaFamilia: '/minha-familia',
  // Oficinas, duplas e sugestões de biblioteca numa tela só (Mesa da família, lote 3, 16/12/2026).
  fazerJunto: '/minha-familia/fazer-junto',
  novaCrianca: '/minha-familia/criancas/nova',
  // "Confirme que é você" como página reserva do diálogo (Mesa da família, lote 7, 17/12/2026).
  confirmar: '/minha-familia/confirmar',
  conta: '/conta',
  compras: '/conta/compras',
  // Assinar o pacote, fora da moldura (Mesa da família, lote 6: grupo de rotas `(checkout)`).
  assinar: '/conta/assinar',
  bibliotecaAvulsa: '/conta/biblioteca',
  ingressoDeOficina: '/conta/oficina',
  conviteDeOficina: '/convite/oficina',
  ajuda: '/ajuda',
  recados: '/recados',
  // Seu percurso (o progresso do adulto; em Aprender desde o lote 4) e os responsáveis de cada
  // criança (Mesa da família, lote 2).
  percurso: '/aprender/percurso',
  responsaveis: '/minha-familia/responsaveis',
  // A aba Mais do celular (redesenho do Realizador, 12/12/2026).
  mais: '/mais',
  // O Estúdio do adulto e o pacote da família (Início sem criança e só pela escola, lote 2).
  estudio: '/estudio',
  pacote: '/pacote',
} as const

/**
 * As boas-vindas (fora da moldura do app): a pergunta "o que você quer fazer por aqui?", que
 * organiza o Início ("Mudar o que aparece primeiro").
 */
export const BOAS_VINDAS_HREF = '/boas-vindas'

/** "Minha lista" em Aprender. */
export const MINHA_LISTA_HREF = `${FAMILIA_ROUTES.aprender}?${new URLSearchParams({ aba: 'minha-lista' })}`

const segment = (value: string) => encodeURIComponent(value)

/** Uma trilha por dentro (trilhas por faixa, U2: a Realizador ou uma livre), pelo id dela. */
export const trilhaHref = (trackId: string) =>
  `${FAMILIA_ROUTES.aprender}/trilhas/${segment(trackId)}`

/** O curso e, com `lessonId`, a aula (endereço de conteúdo, inalterado). */
export const cursoHref = (slug: string, lessonId?: string | null) =>
  `/cursos/${segment(slug)}${lessonId ? `/aulas/${segment(lessonId)}` : ''}`

/** Uma criação do Estúdio aberta de novo (`?projeto=<itemId>`). */
export const estudioProjetoHref = (itemId: string) =>
  `${FAMILIA_ROUTES.estudio}?${new URLSearchParams({ projeto: itemId })}`

/** Uma conversa de Recados. */
export const recadoHref = (threadId: string) => `${FAMILIA_ROUTES.recados}/${segment(threadId)}`

/** A conversa de uma criança com a equipe, só para ler (Mesa da família, lote 6, 16/12/2026). */
export const recadoDaCriancaHref = (childId: string, conversaId: string) =>
  `${FAMILIA_ROUTES.recados}/crianca/${segment(childId)}/${segment(conversaId)}`

/** A Comunidade já aberta num canal (`?canal=<slug>`). */
export const comunidadeCanalHref = (channelSlug: string) =>
  `${FAMILIA_ROUTES.comunidade}?${new URLSearchParams({ canal: channelSlug })}`

/**
 * Uma conversa da Comunidade na página própria (Mesa da família, lote 5, 16/12/2026), pelo id do
 * tópico do Hub. A lista de conversas abre cada uma por aqui.
 */
export const conversaHref = (threadId: string) =>
  `${FAMILIA_ROUTES.comunidade}/conversas/${segment(threadId)}`

/** As bibliotecas de atividades com a criança escolhida (`?crianca=`), para sugerir uma atividade. */
export const bibliotecasDaCriancaHref = (profileId: string) =>
  `${FAMILIA_ROUTES.bibliotecas}?${new URLSearchParams({ crianca: profileId })}`

/** Quem acompanha a criança, já nela (`?perfil=`). */
export const responsaveisHref = (profileId: string) =>
  `${FAMILIA_ROUTES.responsaveis}?${new URLSearchParams({ perfil: profileId })}`

/**
 * Assinar o pacote lembrando de onde a pessoa veio (`?de=`, só caminho interno; "Voltar sem
 * assinar" volta para lá, Mesa da família, lote 6).
 */
export const assinarHref = (de?: string | null) =>
  de ? `${FAMILIA_ROUTES.assinar}?${new URLSearchParams({ de })}` : FAMILIA_ROUTES.assinar

/** A compra de uma biblioteca avulsa, na condição escolhida na vitrine. */
export const bibliotecaAvulsaHref = (item: { libraryId: string; slug: string }, plano: string) =>
  `${FAMILIA_ROUTES.bibliotecaAvulsa}?${new URLSearchParams({ biblioteca: item.libraryId, slug: item.slug, plano })}`

/** O ingresso de uma turma à venda (a vaga é reservada na cotação, não aqui). */
export const ingressoDeOficinaHref = (cohortId: string, faixa?: string | null) =>
  `${FAMILIA_ROUTES.ingressoDeOficina}?${new URLSearchParams({ turma: cohortId, ...(faixa ? { faixa } : {}) })}`

/** A turma inteira (exclusiva), para convidar outras famílias. */
export const turmaInteiraHref = (cohortId: string) =>
  `${FAMILIA_ROUTES.ingressoDeOficina}?${new URLSearchParams({ turma: cohortId, inteira: '1' })}`

/** O convite de um lugar na turma exclusiva: o segredo vai no fragmento, nunca ao servidor. */
export const conviteDeOficinaHref = (token: string) =>
  `${FAMILIA_ROUTES.conviteDeOficina}#${encodeURIComponent(token)}`

/**
 * Os endereços antigos e para onde foram. Só páginas (GET): nenhuma rota `/api` mudou. O 308 do
 * Next mantém o método e a consulta (`?thread=` do Mural, `?q=` do catálogo).
 * ⚠️ `/cursos` é só a raiz: `/cursos/<curso>` e as aulas continuam onde estão.
 * Trilhas por faixa (U2): a Jornada adulta (etapas e Maestrias) leva para Aprender, onde ficam as
 * trilhas Realizador; as Ferramentas viraram a própria página Criar; o Mural foi para a Comunidade.
 */
export const FAMILIA_REDIRECTS: readonly { source: string; destination: string }[] = [
  { source: '/cursos', destination: FAMILIA_ROUTES.aprender },
  { source: '/cursos/trilha/:track', destination: `${FAMILIA_ROUTES.aprender}/trilhas/:track` },
  { source: '/cursos/etapa/:level', destination: FAMILIA_ROUTES.aprender },
  { source: '/maestrias', destination: FAMILIA_ROUTES.aprender },
  { source: '/maestrias/:area', destination: FAMILIA_ROUTES.aprender },
  { source: '/criar/jornada', destination: FAMILIA_ROUTES.aprender },
  { source: '/criar/jornada/etapa/:level', destination: FAMILIA_ROUTES.aprender },
  { source: '/criar/jornada/maestrias', destination: FAMILIA_ROUTES.aprender },
  { source: '/criar/jornada/maestrias/:area', destination: FAMILIA_ROUTES.aprender },
  { source: '/criar/ferramentas', destination: FAMILIA_ROUTES.criar },
  { source: '/criar/mural', destination: FAMILIA_ROUTES.mural },
  { source: '/certificados', destination: FAMILIA_ROUTES.certificados },
  { source: '/mural-dos-criadores-adulto', destination: FAMILIA_ROUTES.mural },
  { source: '/compras', destination: FAMILIA_ROUTES.compras },
  { source: '/perfil', destination: FAMILIA_ROUTES.conta },
  // Mesa da família, lote 3 (16/12/2026): um cadastro só (o canônico) e as oficinas e as duplas
  // dentro de "Fazer junto".
  { source: '/minha-familia/nova-crianca', destination: FAMILIA_ROUTES.novaCrianca },
  { source: '/minha-familia/duplas', destination: FAMILIA_ROUTES.fazerJunto },
  { source: '/minha-familia/oficinas', destination: FAMILIA_ROUTES.fazerJunto },
  // Mesa da família, lote 4 (16/12/2026): as cinco abas de Aprender. Só a raiz de `/oficinas` muda:
  // `/oficinas/aulas/<id>` (a sala) fica onde está.
  { source: '/oficinas', destination: FAMILIA_ROUTES.oficinas },
  { source: '/progresso', destination: FAMILIA_ROUTES.percurso },
  // Mesa da família, lote 5 (16/12/2026): o Tema do mês mora nas abas da Comunidade.
  { source: '/desafios', destination: FAMILIA_ROUTES.temaDoMes },
  // Mesa da família, lote 6 (16/12/2026): os recados das crianças entram nos Recados.
  { source: '/minha-familia/recados', destination: FAMILIA_ROUTES.recados },
]

/** O 308 de cada endereço antigo, na forma do `redirects()` do Next. */
export function familiaRedirects() {
  return FAMILIA_REDIRECTS.map(({ source, destination }) => ({
    source,
    destination,
    permanent: true,
  }))
}
