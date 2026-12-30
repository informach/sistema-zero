import type { AgeBand } from '@sistemazero/core/age-bands'
import type { ParentConsentOverview, ParentConsentReview } from '@sistemazero/core/consents'
import type {
  GuardedProfileSummary,
  ProfileGuardianPermission,
} from '@sistemazero/core/family-identity'
import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { ParentGames } from '@sistemazero/core/family-identity/parent-games'
import type { ParentChildSchoolView, SchoolFamilyChildView } from '@sistemazero/core/institutions'
import type { ParentLessonInvestigations } from '@sistemazero/core/learning/lesson-learner-investigations'
import type {
  ParentLessonDrawings,
  ParentLessonNotes,
} from '@sistemazero/core/learning/lesson-learner-notes'
import type { PedidosMuralDoResponsavel } from '@sistemazero/core/mural/pedidos'
import type { ParentControls, PintaPaperSize } from '@sistemazero/core/parent-controls'
import type {
  GuardianCreationDrops,
  GuardianCreations,
} from '@sistemazero/core/parent-controls/guardian-creations'
import type { GuardianStudioGames } from '@sistemazero/core/parent-controls/guardian-studio-games'
import type { ChildUsageView } from '@sistemazero/core/usage-time'
import type { PermissoesDaFamilia } from '@sistemazero/member-shell/lib/arquipelago-contracts'
import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import type { ChildPlace, ChildTab } from '@/app/(app)/minha-familia/parent-routes'
import type { Read } from '@/lib/home-data'
import type { ParentReportPrefsView, ProfileView } from '@/lib/types'

/**
 * A página da criança (Mesa da família, lote 3, 16/12/2026), lida no servidor por
 * `server/crianca.ts` e consumida pelos componentes de `components/familia/crianca/`. Só tipos e
 * regras puras: o Client Component importa daqui sem levar `server/*`.
 *
 * Cada leitura é em melhor esforço (`Read<T>`): a que falha vira `falhou` e a tela diz "Não deu
 * para ler agora", nunca zero. `null` no lugar de um `Read` quer dizer que a leitura não se aplica
 * (a aba não está aberta, ou a permissão de quem vê não alcança).
 */

/** O que quem abre a página pode fazer com esta criança. */
export interface CriancaPermissoes {
  /** Acompanhar a aprendizagem (`read_progress`): a Semana. */
  semana: boolean
  /** Organizar atividades, cadastro e aparelhos (`organize_activities`). */
  organiza: boolean
  /** Gerenciar autorizações e limites (`manage_consents`). */
  decide: boolean
  /** Responsável principal (o dono do perfil de antes também é). */
  principal: boolean
  /** As permissões como o Auth deu (só a guarda nova; o perfil de antes tem todas). */
  lista: readonly ProfileGuardianPermission[]
}

export const TODAS_AS_PERMISSOES: CriancaPermissoes = Object.freeze({
  semana: true,
  organiza: true,
  decide: true,
  principal: true,
  lista: ['read_progress', 'communicate', 'organize_activities', 'manage_consents'] as const,
})

export function permissoesDaGuarda(profile: GuardedProfileSummary): CriancaPermissoes {
  const lista = profile.guardian.permissions
  return {
    semana: lista.includes('read_progress'),
    organiza: lista.includes('organize_activities'),
    decide: lista.includes('manage_consents'),
    principal: profile.guardian.role === 'principal',
    lista,
  }
}

/** As abas que quem vê alcança, na ordem da prancha. O Perfil existe sempre. */
export function abasPermitidas(
  permissoes: Pick<CriancaPermissoes, 'semana' | 'organiza' | 'decide'>,
  temEscola: boolean,
): ChildTab[] {
  return [
    ...(permissoes.semana || temEscola ? ['semana' as const] : []),
    // As criações (Pinta e Molda) com quem acompanha (`read_progress`), 16/12/2026.
    ...(permissoes.semana ? ['criacoes' as const] : []),
    ...(permissoes.organiza || permissoes.decide ? ['limites' as const] : []),
    ...(permissoes.decide ? ['autorizacoes' as const] : []),
    'perfil',
  ]
}

/** A aba pedida, ou a primeira que quem vê alcança. */
export function abaPermitida(pedida: ChildTab, permitidas: readonly ChildTab[]): ChildTab {
  return permitidas.includes(pedida) ? pedida : (permitidas[0] ?? 'perfil')
}

/** O cabeçalho: quem é a criança. */
export interface CriancaInfo {
  id: string
  name: string
  photoUrl: string | null
  /** A faixa (a cor da criança); `null` sem faixa conhecida ou sem a leitura. */
  band: AgeBand | null
  /** `YYYY-MM-DD`; `null` sem a data (ou na guarda nova, que não a mostra no resumo). */
  birthDate: string | null
  /** A entrada da criança ainda está em preparação. */
  pendente: boolean
}

/** De onde vem o perfil: o de antes (a conta é dona) ou a guarda nova (com permissões). */
export type CriancaOrigem =
  | { kind: 'legado'; profile: ProfileView }
  | { kind: 'guarda'; profile: GuardedProfileSummary }

type Note = ParentLessonNotes['notes'][number]
type Drawing = ParentLessonDrawings['drawings'][number]
/** Uma linha de "O que contou nas aulas": o texto, o desenho ou os dois. */
export type NotaDaAula = Omit<Note, 'text'> & { text: string | null; drawing: Drawing | null }

/**
 * Junta os textos e os desenhos: o desenho da reflexão entra na linha do "O que mudou" da mesma
 * aula; sem o texto, vira uma linha só dele. Os mais recentes primeiro.
 */
export function juntarTextosEDesenhos(
  notes: readonly Note[],
  drawings: readonly Drawing[],
): NotaDaAula[] {
  const items: NotaDaAula[] = notes.map((note) => ({ ...note, drawing: null }))
  for (const drawing of drawings) {
    const reflexao = items.find(
      (item) => item.kind === drawing.kind && item.lessonId === drawing.lessonId && !item.drawing,
    )
    if (reflexao) reflexao.drawing = drawing
    else
      items.push({
        lessonId: drawing.lessonId,
        lessonTitle: drawing.lessonTitle,
        courseTitle: drawing.courseTitle,
        sectionTitle: null,
        kind: drawing.kind,
        text: null,
        spoken: false,
        updatedAt: drawing.updatedAt,
        drawing,
      })
  }
  return items.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
}

/** Os jogos publicados (sem o estado "indisponível", que vira `falhou`). */
export type JogosDaCrianca = Exclude<ParentGames, { state: 'unavailable' }>

/** O resumo da criança: lido, em preparação (o primeiro acesso) ou falhou. */
export type PainelDaCrianca = Read<ParentDashboard> | { state: 'pendente' }

/** A aba Semana. */
export interface SemanaDaCrianca {
  painel: PainelDaCrianca
  notas: Read<NotaDaAula[]>
  jogos: Read<JogosDaCrianca>
  testes: Read<ParentLessonInvestigations['investigations']>
  uso: Read<ChildUsageView>
  /** O limite por dia (`null` = sem limite); `null` no lugar do `Read` sem a permissão. */
  limite: Read<number | null> | null
  /** O resumo por e-mail da conta; `null` sem a permissão de acompanhar. */
  resumo: Read<ParentReportPrefsView> | null
  /** Os pedidos do Mural que esperam; `null` para quem não decide pela criança. */
  pedidos: Read<PedidosMuralDoResponsavel> | null
}

/** As chaves da criança como a rota `controls` devolve. */
export interface ControlesDaCrianca {
  controls: ParentControls
  rankingDefault: boolean
  zappyInTools: boolean | null
  school: ParentChildSchoolView | null
}

/** "No Arquipélago": o tempo livre da família e as permissões que valem para ESTA criança. */
export interface ArquipelagoDaCrianca {
  /** O tempo livre por dia da família (vale para todas as crianças). */
  limiteDiarioMinutos: number
  /** A regra que vale para a criança: a dela, ou a da família quando ela não tem uma. */
  permissoes: PermissoesDaFamilia
  /** O serviço já grava por criança (`porCrianca` veio na leitura). Sem isso, a regra é da família. */
  porCrianca: boolean
}

/** A aba Limites e aparelhos. */
export interface LimitesDaCrianca {
  /** `ausente`: o perfil ainda não tem chaves (tentar de novo não resolve). `null` sem permissão. */
  controles: Read<ControlesDaCrianca> | { state: 'ausente' } | null
  /** O tempo de uso; `null` sem a permissão de acompanhar. */
  uso: Read<ChildUsageView> | null
  /** Os aparelhos autorizados; `null` sem a permissão de organizar. */
  aparelhos: Read<{ grants: StudyGrantView[]; pinRequired: boolean | null }> | null
  /** O jogo; `fechado` quando o Arquipélago não abriu para a família; `null` sem permissão. */
  arquipelago: Read<ArquipelagoDaCrianca> | { state: 'fechado' } | null
  /** Os nomes dos irmãos na conta ("Visitas de Sofia"). */
  irmaos: readonly string[]
  /** Os irmãos com o perfil (MP-47: "Na sala de Leo" quando a sala é de alguém da família). */
  irmaosComId?: readonly { id: string; name: string }[]
}

/** Outro responsável da criança, como "Quem vê o quê" mostra (sem e-mail). */
export interface OutroResponsavel {
  label: string
  role: 'principal' | 'companion'
  permissions: readonly ProfileGuardianPermission[]
}

/** A aba Autorizações. */
export interface AutorizacoesDaCrianca {
  visao: Read<ParentConsentOverview>
  /** A revisão da autorização que mudou (o "antes e agora"); `null` sem mudança esperando. */
  revisao: Read<ParentConsentReview> | null
  /** Os outros responsáveis; `null` quando quem vê não pode listar a guarda. */
  responsaveis: Read<OutroResponsavel[]> | null
}

/**
 * A aba Criações (16/12/2026): as criações de cada ferramenta e, para quem decide pela criança
 * (`manage_consents`), os arquivos que esperam por ela e o tamanho da folha nova do Pinta.
 */
export interface CriacoesDaCrianca {
  pinta: Read<GuardianCreations>
  molda: Read<GuardianCreations>
  /** Os jogos do Estúdio (18/12/2026): os vivos, o nome novo que espera e os tirados que voltam. */
  estudio: Read<GuardianStudioGames>
  /**
   * Os desenhos do Pinta com as marcas (19/12/2026, galeria do Pinta da Faísca): o nome novo que
   * espera e os tirados que voltam. Opcional: sem ele, a aba fica como antes.
   */
  pintaGaleria?: Read<GuardianStudioGames>
  /** Os modelos do Molda e as ideias do Pensa com as marcas (19/12/2026), como o Pinta. */
  moldaGaleria?: Read<GuardianStudioGames>
  pensaGaleria?: Read<GuardianStudioGames>
  sonoraGaleria?: Read<GuardianStudioGames>
  /** Os envios que esperam; `null` para quem não decide pela criança. */
  envios: { pinta: Read<GuardianCreationDrops>; molda: Read<GuardianCreationDrops> } | null
  /** O tamanho da folha nova; `null` para quem não decide (ou sem as chaves ainda). */
  folha: Read<PintaPaperSize> | null
}

/** A aba Perfil. */
export interface PerfilDaCrianca {
  /** O resumo, pela faixa (o porquê e a próxima); `null` sem a permissão de acompanhar. */
  painel: PainelDaCrianca | null
}

export interface CriancaPagina {
  aba: ChildTab
  onde: ChildPlace
  /** O dia de hoje em São Paulo (`YYYY-MM-DD`): o mesmo no servidor e no navegador. */
  hoje: string
  /** A conta de quem vê (o rascunho do aparelho fica guardado por conta e criança). */
  contaId: string
  crianca: CriancaInfo
  origem: CriancaOrigem
  permissoes: CriancaPermissoes
  abas: readonly ChildTab[]
  /** As matrículas ativas na escola; `null` sem escola ou sem leitura (sem o filtro). */
  escola: SchoolFamilyChildView | null
  /** O número na aba Autorizações (as que mudaram); `null` sem a leitura ou sem a permissão. */
  autorizacoesPendentes: number | null
  /** A aula do link que trouxe o responsável (`?aluno=`). */
  aluno?: string
  /** O pedido do Mural a abrir no diálogo (`?pedido=`). */
  pedido?: string
  /** A fala está ligada no servidor (o perfil oferece "Falar em vez de escrever"). */
  voiceAvailable: boolean
  /** As chaves de jogar com outras pessoas. */
  multiplayerControls: boolean
  semana: SemanaDaCrianca | null
  limites: LimitesDaCrianca | null
  autorizacoes: AutorizacoesDaCrianca | null
  criacoes: CriacoesDaCrianca | null
  perfil: PerfilDaCrianca | null
}
