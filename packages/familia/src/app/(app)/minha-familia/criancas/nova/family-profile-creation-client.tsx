'use client'

import type { GrantSource } from '@sistemazero/core/access-rights'
import { ageBandForBirthDate } from '@sistemazero/core/age-bands'
import {
  type FamilyAdmissionChangeCommand,
  FamilyAdmissionChangeCommandSchema,
  type FamilyAdmissionView,
  type FamilyProfileSources,
  type PrepareFamilyProfileCommand,
  PrepareFamilyProfileCommandSchema,
  type ProfileCreationTerms,
  ProfileCreationTermsSchema,
} from '@sistemazero/core/profile-admission'
import type { FamilyProfileCreationFamily } from '@sistemazero/core/profile-admission/families'
import { ArrowRight, Check, Loader2, TabletSmartphone } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react'
import { FamilySubscribeSetup } from '@/components/familia/account/subscribe/family-setup'
import { useBandNames } from '@/components/familia/band-names-provider'
import { useConfirmarQueEVoce } from '@/components/familia/confirmar/confirmar-dialogo'
import { EscolhasIniciais } from '@/components/familia/crianca/escolhas-iniciais'
import { usePilotoDaFamilia } from '@/components/familia/crianca/piloto-da-familia'
import { SucessoCalmo } from '@/components/familia/estados'
import { SemanaEmFamilia } from '@/components/familia/home/semana-em-familia'
import { useTrialSource } from '@/components/familia/home/trial-source'
import { CabecalhoDaFamilia } from '@/components/familia/minha-familia/cabecalho'
import { apiGet } from '@/lib/api'
import { confirmarHref } from '@/lib/confirmar'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { PRECO_DA_CRIANCA_EXTRA } from '@/lib/minha-familia'
import { assinaturaDaFamilia, pacoteLotado, resumirVagas } from '@/lib/vagas-do-pacote'
import { PRIMARY_ACTION, SECONDARY_ACTION } from '../../_components/parent-actions'
import { childHref, FAMILY_PLANS_HREF, PARENT_SUPPORT_HREF } from '../../parent-routes'
import { GuardianFeedback, guardianErrorCode } from '../../responsaveis/guardian-ui'
import { familyAdmissionGuidance } from './family-admission-guidance'
import { admissionNeedsFollowUp, pollFamilyAdmission } from './family-admission-poll'
import { collectCreationFamilies, type RecoveredProfile } from './family-profile-recovery'
import { collectFamilyProfileSources } from './family-profile-sources'

export type ProfileCommand =
  | { kind: 'create'; command: PrepareFamilyProfileCommand }
  | { kind: 'change'; command: FamilyAdmissionChangeCommand }
type Source = FamilyProfileSources['sources'][number]

const SOURCE_LABELS: Record<GrantSource['kind'], string> = {
  purchase: 'Compra da família',
  scholarship: 'Bolsa do Sistema Zero',
  manual: 'Liberação da equipe',
  legacy: 'Acesso anterior',
  work_continuity: 'Continuidade',
  institution_contract: 'Contrato da instituição',
  institution_link: 'Vínculo da instituição',
}
const STATE_TEXT: Record<FamilyAdmissionView['state'], string> = {
  pending: 'Estamos preparando o acesso. Isso costuma levar poucos segundos.',
  waiting_predecessor: 'Estamos trocando a fonte de acesso. Aguarde um instante.',
  cancelling: 'Estamos liberando a vaga escolhida antes de seguir.',
  needs_action: 'A preparação do acesso precisa da sua atenção.',
  cancelled: 'A criação foi cancelada. O perfil não foi admitido.',
  admitted: 'Pronto! O perfil está admitido e pode entrar.',
}
const sourceKey = (source: GrantSource) => `${source.kind}:${source.id}:${source.version}`
const newId = () => crypto.randomUUID()

function readAvailableSources(familyId: string, signal: AbortSignal) {
  return collectFamilyProfileSources(
    familyId,
    (cursor) =>
      apiGet<FamilyProfileSources>(
        `/api/familia/familias/${familyId}/fontes${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
        undefined,
        { signal },
      ),
    signal,
  )
}

/** Vagas livres e prazo, sem prometer o que a reserva ainda vai conferir. */
function sourceSummary(item: Source) {
  const free = Math.max(0, item.profileCapacity - item.allocated)
  const ends = item.endsAt
    ? ` · até ${new Date(item.endsAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`
    : ''
  return (
    (free === 1 ? 'Há espaço para mais uma criança' : `Há espaço para mais ${free} crianças`) + ends
  )
}

/** Hoje no fuso da família (a faixa pela idade muda no aniversário, no dia civil de São Paulo). */
function hojeEmSaoPaulo() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
}

function nascimentoPorExtenso(dia: string) {
  return new Date(`${dia}T12:00:00Z`).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/**
 * A moldura de "Adicionar uma criança" (prancha NovaCrianca, Mesa da família, lote 3): o caminho
 * "Minha família / Adicionar uma criança", o título e a frase de apoio. A tela que confere um
 * pedido anterior usa a mesma.
 */
export function MolduraDaNovaCrianca({
  lead = 'Crie um perfil para a criança, confira como ela vai entrar no Kids e confirme sua responsabilidade.',
  children,
}: {
  lead?: string
  children: ReactNode
}) {
  return (
    <div className="sz-page sz-parte-familia flex flex-col gap-6 pt-6 pb-16 md:pt-8">
      <CabecalhoDaFamilia
        atual="Adicionar uma criança"
        titulo="Adicionar uma criança"
        lead={lead}
      />
      {children}
    </div>
  )
}

/** Um cartão da tela (`sz-card` com o título `sz-h3`). */
export function CartaoDaNovaCrianca({
  titulo,
  sobretitulo,
  children,
  acao,
  resumo = false,
}: {
  titulo: string
  sobretitulo?: string
  children: ReactNode
  acao?: ReactNode
  /** O passo já feito, chapado no chão (prancha NovaCrianca). */
  resumo?: boolean
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className={
        resumo
          ? 'flex flex-col gap-3 rounded-[20px] bg-(--chao-2) p-5 md:p-6'
          : 'sz-card flex flex-col gap-4 p-5 md:p-6'
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          {sobretitulo ? (
            <span
              className={`font-extrabold text-[0.85rem] uppercase tracking-wide ${
                resumo ? 'text-muted-foreground' : 'text-(--parte)'
              }`}
            >
              {sobretitulo}
            </span>
          ) : null}
          <h2 id={id} className="sz-h3">
            {titulo}
          </h2>
        </div>
        {acao}
      </div>
      {children}
    </section>
  )
}

type Passo = 1 | 2 | 3
const NOMES_DOS_PASSOS: Record<Passo, string> = {
  1: 'A criança',
  2: 'O acesso',
  3: 'Responsabilidade',
}

/** Os três passos no alto do formulário: feito (✓), atual e a seguir. */
function TrilhoDosPassos({
  atual,
  feito,
}: {
  atual: Passo
  feito: Partial<Record<Passo, string>>
}) {
  return (
    <ol aria-label="Passos" className="grid gap-2 sm:grid-cols-3">
      {([1, 2, 3] as const).map((passo) => {
        const pronto = passo < atual
        return (
          <li
            key={passo}
            aria-current={passo === atual ? 'step' : undefined}
            className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-2 ${
              pronto
                ? 'border-transparent bg-(--ok-suave)'
                : passo === atual
                  ? 'border-(--primary) bg-card'
                  : 'border-transparent bg-card'
            }`}
          >
            <span
              aria-hidden
              className={`grid size-8 shrink-0 place-items-center rounded-full font-extrabold ${
                pronto
                  ? 'bg-(--ok) text-white'
                  : passo === atual
                    ? 'bg-(--primary) text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
              }`}
            >
              {pronto ? <Check className="size-4" /> : passo}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className={`font-extrabold ${pronto ? 'text-(--ok)' : ''}`}>
                {NOMES_DOS_PASSOS[passo]}
                {pronto ? <span className="sr-only"> (feito)</span> : null}
              </span>
              {pronto && feito[passo] ? (
                <span className="truncate font-semibold text-(--ok) text-[0.85rem]">
                  {feito[passo]}
                </span>
              ) : null}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** "Depois disso" e "Por que pedimos estes dados", ao lado do formulário (prancha NovaCrianca). */
function DepoisDisso({ apelido }: { apelido: string }) {
  const de = apelido ? `de ${apelido}` : 'da criança'
  const itens = [
    {
      icone: TabletSmartphone,
      titulo: 'Em outro aparelho',
      texto: `Na página da criança, abra Permissões e escolha Tempo e aparelhos. Gere um código e digite no tablet ou computador ${de}.`,
    },
    {
      icone: ArrowRight,
      titulo: 'Neste aparelho',
      texto:
        'Se for a primeira vez, gere o código em Tempo e aparelhos e anote. Depois, escolha “Abrir o Kids”. Ao confirmar a troca, você sai do Família neste aparelho.',
    },
  ]
  return (
    <aside className="flex flex-col gap-4">
      <section
        aria-labelledby="depois-disso"
        className="sz-card sz-parte-familia flex flex-col gap-3 p-5"
      >
        <h2 id="depois-disso" className="sz-h3">
          Como entrar no Kids depois do cadastro
        </h2>
        <ol className="flex flex-col gap-3">
          {itens.map((item) => (
            <li key={item.titulo} className="flex gap-3">
              <span aria-hidden className="sz-ico">
                <item.icone className="size-5" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-bold">{item.titulo}</span>
                <span className="text-[0.9rem] text-muted-foreground">{item.texto}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="tudo-desligado" className="sz-linha-ok flex flex-col gap-2 p-5">
        <h2 id="tudo-desligado" className="font-extrabold">
          Privacidade desde o início
        </h2>
        <p className="text-[0.9rem] text-foreground">
          O perfil público e a fala na comunidade começam desativados. Você pode rever essas
          escolhas em Permissões.
        </p>
      </section>
      <section aria-labelledby="por-que-dados" className="sz-flat flex flex-col gap-2 p-5">
        <h2 id="por-que-dados" className="font-extrabold">
          Por que pedimos estes dados
        </h2>
        <p className="text-[0.9rem] text-muted-foreground">
          O nome completo vai no certificado. O apelido é o único nome que outras crianças veem. A
          data de nascimento define a faixa de idade e adapta as atividades do Kids.
        </p>
      </section>
    </aside>
  )
}

export function FamilyProfileWorkspace({
  parentId,
  recovered,
  onCommand,
  onOpen,
  onFinish,
}: {
  parentId: string
  recovered: RecoveredProfile | null
  onCommand: (command: ProfileCommand) => void
  onOpen: (profile: RecoveredProfile, destination?: string) => void
  onFinish: (profile: RecoveredProfile) => void
}) {
  const [families, setFamilies] = useState<FamilyProfileCreationFamily[]>([]),
    [family, setFamily] = useState<FamilyProfileCreationFamily | null>(null),
    [terms, setTerms] = useState<ProfileCreationTerms | null>(null),
    [sources, setSources] = useState<Source[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState<string | null>(null),
    [name, setName] = useState(''),
    [nickname, setNickname] = useState(''),
    [birthDate, setBirthDate] = useState(''),
    [source, setSource] = useState<string>(''),
    [acceptResponsibility, setAcceptResponsibility] = useState(false),
    [declareAge, setDeclareAge] = useState(false),
    [admission, setAdmission] = useState<FamilyAdmissionView | null>(null),
    [pollRetry, setPollRetry] = useState(0),
    [loadedFamilyId, setLoadedFamilyId] = useState<string | null>(null),
    [sourcesLoading, setSourcesLoading] = useState(false),
    [sourcesError, setSourcesError] = useState<string | null>(null),
    [passo, setPasso] = useState<Passo>(1),
    bandNames = useBandNames(),
    tituloDoPasso = useRef<HTMLHeadingElement | null>(null),
    sourceRequest = useRef<AbortController | null>(null),
    ids = {
      name: useId(),
      nickname: useId(),
      birth: useId(),
      text: useId(),
      band: useId(),
      passo1: useId(),
      passo2: useId(),
      passo3: useId(),
    },
    // Mesa da família, lote 7: o "Confirme que é você" abre por cima; o link é a reserva sem JS.
    loginHref = confirmarHref(FAMILIA_ROUTES.novaCrianca, 'cadastrar-crianca'),
    confirmar = useConfirmarQueEVoce()

  const piloto = usePilotoDaFamilia()
  const prepared = recovered
  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true)
    setError(null)
    setSources([])
    try {
      const [available, rawTerms] = await Promise.all([
        collectCreationFamilies(
          (cursor) =>
            apiGet<unknown>(
              `/api/familia/familias/criacao${cursor ? `?cursor=${cursor}` : ''}`,
              undefined,
              { signal },
            ),
          signal,
        ),
        apiGet<unknown>('/api/familia/familias/termos', undefined, { signal }),
      ])
      if (signal.aborted) return
      setFamilies(available)
      setFamily(available.length === 1 ? (available[0] ?? null) : null)
      setTerms(ProfileCreationTermsSchema.parse(rawTerms))
    } catch (cause) {
      if (!signal.aborted) setError(guardianErrorCode(cause))
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [])
  useEffect(() => {
    if (prepared) {
      setLoading(false)
      return
    }
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load, prepared])

  // Acompanha a admissão até um estado em que a família decide ou já pode entrar.
  useEffect(() => {
    if (!prepared || !admissionNeedsFollowUp(admission?.state)) return
    const controller = new AbortController()
    if (pollRetry > 0) setError(null)
    void pollFamilyAdmission({
      profileId: prepared.profileId,
      signal: controller.signal,
      read: (signal) =>
        apiGet<unknown>(`/api/familia/children/${prepared.profileId}/admissao`, undefined, {
          signal,
        }),
      onAdmission: (view) => {
        setAdmission(view)
        setError(null)
      },
      onUnavailable: (cause) => setError(guardianErrorCode(cause)),
    })
    return () => controller.abort()
  }, [prepared, admission?.state, pollRetry])

  const refreshSources = useCallback(async (familyId: string) => {
    sourceRequest.current?.abort()
    const controller = new AbortController()
    sourceRequest.current = controller
    setLoadedFamilyId(null)
    setSourcesLoading(true)
    setSourcesError(null)
    setSources([])
    setSource('')
    try {
      const available = await readAvailableSources(familyId, controller.signal)
      if (!controller.signal.aborted) {
        setSources(available)
        const open = available.filter(
          (s) =>
            s.allocated < s.profileCapacity && (!s.endsAt || Date.parse(s.endsAt) > Date.now()),
        )
        if (open.length === 1 && open[0]) setSource(sourceKey(open[0].source))
        setLoadedFamilyId(familyId)
      }
    } catch (cause) {
      if (!controller.signal.aborted) setSourcesError(guardianErrorCode(cause))
    } finally {
      if (!controller.signal.aborted) setSourcesLoading(false)
    }
  }, [])
  const guidance = familyAdmissionGuidance(admission?.failureCode ?? null)
  // Confirmado, relê o que falhou (só leituras; o cadastro em si a pessoa pede de novo).
  const confirmarLeitura = () =>
    confirmar.pedir({ tipo: 'cadastrar-crianca' }, () => {
      if (prepared) setPollRetry((value) => value + 1)
      else void load(new AbortController().signal)
    })
  const confirmarVagas = () =>
    confirmar.pedir({ tipo: 'cadastrar-crianca' }, () => {
      const familyId = prepared?.familyId ?? family?.familyId
      if (familyId) void refreshSources(familyId)
    })
  useEffect(() => {
    setSource('')
    if (!family || prepared) return
    void refreshSources(family.familyId)
    return () => sourceRequest.current?.abort()
  }, [family, prepared, refreshSources])
  useEffect(() => {
    if (!prepared || admission?.state !== 'needs_action' || !guidance.canChooseSource) return
    void refreshSources(prepared.familyId)
    return () => sourceRequest.current?.abort()
  }, [prepared, admission?.state, guidance.canChooseSource, refreshSources])

  async function submit() {
    if (!family || !terms?.guardianship || !terms.ageDeclaration) return
    const chosen = sources.find((item) => sourceKey(item.source) === source)
    if (!chosen) return
    setError(null)
    try {
      onCommand({
        kind: 'create',
        command: PrepareFamilyProfileCommandSchema.parse({
          requestId: newId(),
          familyId: family.familyId,
          expectedFamilyVersion: family.version,
          source: chosen.source,
          child: { name: name.trim(), publicNickname: nickname.trim(), birthDate },
          declaration: {
            policyId: terms.guardianship.id,
            policyVersion: terms.guardianship.policyVersion,
            textVersion: terms.guardianship.textVersion,
            reviewedBodySha256: terms.guardianship.bodySha256,
            confirmation: 'i_accept_responsibility_for_this_child',
          },
          ageDeclaration: {
            policyId: terms.ageDeclaration.policyId,
            policyVersion: terms.ageDeclaration.policyVersion,
            methodRef: terms.ageDeclaration.methodRef,
            reviewedBodySha256: terms.ageDeclaration.bodySha256,
            confirmation: 'i_declare_birth_date_for_this_child',
          },
        }),
      })
    } catch (cause) {
      setError(guardianErrorCode(cause))
    }
  }

  async function replaceSource(next: Source) {
    if (!prepared || !admission) return
    setError(null)
    try {
      onCommand({
        kind: 'change',
        command: FamilyAdmissionChangeCommandSchema.parse({
          requestId: newId(),
          profileId: prepared.profileId,
          expectedAttemptId: admission.attemptId,
          expectedVersion: admission.version,
          action: 'replace_source',
          source: next.source,
        }),
      })
    } catch (cause) {
      setError(guardianErrorCode(cause))
    }
  }

  const criancaPronta =
    Boolean(family) && name.trim().length >= 3 && nickname.trim().length >= 2 && Boolean(birthDate)
  const escolhida = sources.find(
    (item) => sourceKey(item.source) === source && item.allocated < item.profileCapacity,
  )
  const saldo = family && loadedFamilyId === family.familyId ? resumirVagas(sources) : null
  const trialId = useTrialSource()
  const semVagaNoPacote = saldo?.kind === 'pacote' && pacoteLotado(saldo)
  const vagaPronta = Boolean(escolhida) && !sourcesLoading && !sourcesError
  const ready =
    Boolean(family && terms?.guardianship && terms.ageDeclaration) &&
    criancaPronta &&
    vagaPronta &&
    acceptResponsibility &&
    declareAge
  const faixa = birthDate ? ageBandForBirthDate(birthDate, hojeEmSaoPaulo()) : null
  const apelido = nickname.trim()
  // A prancha chama a criança pelo primeiro nome ("a vaga de Lia"); o apelido é o nome público.
  const chamado = name.trim().split(/\s+/)[0] || apelido
  const deQuem = chamado ? `de ${chamado}` : 'da criança'
  const irPara = (proximo: Passo) => {
    setPasso(proximo)
    // O foco vai ao título do passo novo, para o leitor de tela seguir junto.
    requestAnimationFrame(() => tituloDoPasso.current?.focus())
  }
  const resumoDaCrianca = criancaPronta
    ? `${chamado}${faixa ? ` · faixa ${bandNames.label(faixa)}` : ''}`
    : undefined
  const resumoDaVaga = escolhida
    ? escolhida.source.kind === 'manual' && escolhida.source.id === trialId
      ? '7 dias gratuitos'
      : assinaturaDaFamilia(escolhida)
        ? 'Assinatura da família'
        : SOURCE_LABELS[escolhida.source.kind]
    : undefined

  return (
    <MolduraDaNovaCrianca>
      <GuardianFeedback code={error} loginHref={loginHref} onConfirmar={confirmarLeitura} />
      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Abrindo…
        </p>
      ) : prepared ? (
        <div className="max-w-3xl">
          <CartaoDaNovaCrianca titulo={`Perfil de ${prepared.label}`}>
            {admission?.state === 'admitted' ? (
              piloto ? (
                <EscolhasIniciais
                  key={prepared.profileId}
                  perfil={prepared.profileId}
                  nome={prepared.label}
                  concluir={() => onOpen(prepared)}
                  permissoes={() => onOpen(prepared, childHref(prepared.profileId, 'limites'))}
                />
              ) : (
                // Mesa da família, lote 7: o perfil pronto é o "sucesso calmo" (o foco vai ao título).
                <SucessoCalmo
                  cartao={false}
                  titulo="Perfil criado"
                  texto={`${prepared.label} já pode entrar no Kids. Você pode ajustar a voz e o Zappy agora ou depois, em Permissões.`}
                  acoes={
                    <div className="flex flex-wrap gap-3">
                      <Link
                        href={`${childHref(prepared.profileId, 'limites')}#voz-e-zappy`}
                        prefetch={false}
                        className={PRIMARY_ACTION}
                        onClick={(event) => {
                          event.preventDefault()
                          onOpen(prepared, event.currentTarget.href)
                        }}
                      >
                        Escolher voz e Zappy
                      </Link>
                      <Link
                        href={childHref(prepared.profileId)}
                        prefetch={false}
                        className="sz-btn-outline"
                        onClick={(event) => {
                          event.preventDefault()
                          onOpen(prepared)
                        }}
                      >
                        Abrir a página da criança
                      </Link>
                    </div>
                  }
                />
              )
            ) : (
              <p role="status" aria-live="polite" className="text-[1.0625rem]">
                {admission?.state === 'needs_action'
                  ? guidance.message
                  : admission
                    ? STATE_TEXT[admission.state]
                    : STATE_TEXT.pending}
              </p>
            )}
            {error && admissionNeedsFollowUp(admission?.state) ? (
              <button
                type="button"
                className={`${SECONDARY_ACTION} self-start`}
                onClick={() => setPollRetry((value) => value + 1)}
              >
                Consultar o acesso novamente
              </button>
            ) : null}
            {admission?.state === 'needs_action' && guidance.canChooseSource ? (
              <>
                <button
                  type="button"
                  className={`${SECONDARY_ACTION} self-start`}
                  disabled={sourcesLoading}
                  onClick={() => void refreshSources(prepared.familyId)}
                >
                  {sourcesLoading ? 'Atualizando os acessos…' : 'Atualizar acessos disponíveis'}
                </button>
                <GuardianFeedback
                  code={sourcesError}
                  loginHref={loginHref}
                  onConfirmar={confirmarVagas}
                />
                <ul className="flex flex-col gap-2">
                  {sources.map((item) => (
                    <li key={sourceKey(item.source)}>
                      {/* O rótulo da fonte é longo: quebra a linha no celular (390 px). */}
                      <button
                        type="button"
                        className={`${SECONDARY_ACTION} h-auto whitespace-normal py-2 text-left`}
                        disabled={sourcesLoading}
                        onClick={() => void replaceSource(item)}
                      >
                        {item.source.kind === admission.source.kind &&
                        item.source.id === admission.source.id
                          ? 'Tentar novamente com '
                          : 'Usar '}
                        {item.source.kind === 'manual' && item.source.id === trialId
                          ? '7 dias gratuitos'
                          : assinaturaDaFamilia(item)
                            ? 'Assinatura da família'
                            : SOURCE_LABELS[item.source.kind]}{' '}
                        ({sourceSummary(item)})
                      </button>
                    </li>
                  ))}
                </ul>
                {!sourcesLoading && !sourcesError && sources.length === 0 ? (
                  <p>
                    Nenhum acesso disponível foi encontrado. Você pode atualizar novamente ou pedir
                    ajuda.
                  </p>
                ) : null}
              </>
            ) : null}
            {admission?.state === 'needs_action' ? (
              <Link
                href={PARENT_SUPPORT_HREF}
                prefetch={false}
                className={`${SECONDARY_ACTION} self-start`}
              >
                Pedir ajuda à equipe
              </Link>
            ) : null}
            {admission?.state === 'cancelled' ? (
              <>
                <p>
                  O perfil já foi registrado. Confira a Família antes de decidir como regularizar
                  seu acesso; não é necessário cadastrar a mesma criança novamente.
                </p>
                <button
                  type="button"
                  className={`${SECONDARY_ACTION} h-auto self-start whitespace-normal py-2`}
                  onClick={() => onFinish(prepared)}
                >
                  Conferi o cancelamento; voltar para a Família
                </button>
              </>
            ) : null}
          </CartaoDaNovaCrianca>
        </div>
      ) : error && !terms ? (
        <div className="max-w-3xl">
          <CartaoDaNovaCrianca titulo="Não foi possível consultar as famílias">
            <button
              type="button"
              className={`${SECONDARY_ACTION} self-start`}
              onClick={() => window.location.reload()}
            >
              Consultar novamente
            </button>
          </CartaoDaNovaCrianca>
        </div>
      ) : families.length === 1 &&
        family &&
        loadedFamilyId === family.familyId &&
        !sourcesLoading &&
        !sourcesError &&
        !sources.length &&
        passo === 1 &&
        !name &&
        !nickname &&
        !birthDate &&
        !semVagaNoPacote ? (
        <div className="max-w-3xl flex flex-col gap-4">
          <SemanaEmFamilia viewerId={parentId} local="kids" />
          <CartaoDaNovaCrianca titulo="Outras formas de acesso">
            <p>
              Para cadastrar uma criança, sua família precisa ter um acesso disponível no Kids. Se
              recebeu um código da escola, use o bilhete.
            </p>
            <Link className="sz-link" href="/bilhete">
              Usar bilhete
            </Link>
            <Link className="sz-link" href="/conta/compras">
              Conferir vagas e compras
            </Link>
          </CartaoDaNovaCrianca>
        </div>
      ) : families.length === 0 ? (
        <div className="max-w-3xl">
          <SemanaEmFamilia
            viewerId={parentId}
            local="kids"
            fallback={
              <FamilySubscribeSetup viewerId={parentId} trial>
                <CartaoDaNovaCrianca titulo="Confira o acesso da sua família">
                  <p>
                    Para adicionar uma criança, você precisa de uma vaga no Kids e da permissão de
                    administrar a família. Se recebeu um convite, use o link enviado pelo
                    responsável.
                  </p>
                  <Link className="sz-btn self-start" href="/minha-familia" prefetch={false}>
                    Ver Minha família
                  </Link>
                  <Link href={PARENT_SUPPORT_HREF} prefetch={false}>
                    Pedir ajuda à equipe
                  </Link>
                </CartaoDaNovaCrianca>
              </FamilySubscribeSetup>
            }
          />
        </div>
      ) : !terms?.guardianship || !terms.ageDeclaration ? (
        <div className="max-w-3xl">
          <CartaoDaNovaCrianca titulo="Ainda não disponível">
            <p className="text-muted-foreground">
              Ainda não foi possível abrir o cadastro. Volte mais tarde ou procure a equipe em
              Ajuda.
            </p>
          </CartaoDaNovaCrianca>
        </div>
      ) : family &&
        families.length === 1 &&
        passo === 1 &&
        !name &&
        !nickname &&
        !birthDate &&
        !sourcesError &&
        loadedFamilyId !== family.familyId ? (
        <p role="status">Conferindo as vagas da sua família…</p>
      ) : family && families.length === 1 && passo === 1 && semVagaNoPacote ? (
        <div className="max-w-3xl">
          <CartaoDaNovaCrianca titulo="Todas as vagas do pacote estão em uso">
            <p>
              Antes de preencher os dados da criança, confira as vagas. Quem paga o pacote pode
              consultar as opções para incluir uma criança extra em Compras.
            </p>
            <Link href={FAMILIA_ROUTES.compras} prefetch={false} className="sz-btn self-start">
              Ver vagas e compras
            </Link>
            <p>
              Se a escola enviou um bilhete, use o código para aproveitar a vaga da escola sem
              alterar o pacote da família.
            </p>
            <Link href="/bilhete" prefetch={false} className="sz-btn-outline self-start">
              Usar o código da escola
            </Link>
            <button
              type="button"
              className="sz-btn-quiet self-start"
              onClick={() => void refreshSources(family.familyId)}
            >
              Atualizar acessos disponíveis
            </button>
            <Link href="/minha-familia" prefetch={false} className="sz-link self-start">
              Voltar para Minha família
            </Link>
          </CartaoDaNovaCrianca>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <form
            className="flex min-w-0 flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              if (passo === 1 && criancaPronta) irPara(2)
              else if (passo === 2 && vagaPronta) irPara(3)
              else if (passo === 3) void submit()
            }}
          >
            <TrilhoDosPassos atual={passo} feito={{ 1: resumoDaCrianca, 2: resumoDaVaga }} />
            {passo === 1 ? (
              <section
                aria-labelledby={ids.passo1}
                className="sz-card flex flex-col gap-5 p-5 md:p-6"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-extrabold text-(--parte) text-[0.85rem] uppercase tracking-wide">
                    Passo 1
                  </span>
                  <h2
                    id={ids.passo1}
                    ref={tituloDoPasso}
                    tabIndex={-1}
                    className="sz-h3 outline-none"
                  >
                    A criança
                  </h2>
                </div>
                {families.length > 1 ? (
                  <fieldset className="flex flex-col gap-3">
                    <legend className="mb-2 font-bold">
                      Qual família vai administrar o perfil?
                    </legend>
                    {families.map((item) => (
                      <label
                        key={item.familyId}
                        className="flex min-h-11 items-start gap-3 rounded-2xl border bg-card p-4"
                      >
                        <input
                          type="radio"
                          name="familia"
                          className="mt-1 size-5"
                          checked={family?.familyId === item.familyId}
                          onChange={() => setFamily(item)}
                        />
                        <span>
                          <span className="block font-bold">{item.label}</span>
                          <span className="text-[0.9rem] text-muted-foreground">
                            Criada em{' '}
                            {new Date(item.createdAt).toLocaleString('pt-BR', {
                              timeZone: 'America/Sao_Paulo',
                            })}
                          </span>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                ) : null}
                <div className="grid gap-4 md:grid-cols-2">
                  <label
                    htmlFor={ids.name}
                    className="flex flex-col gap-1.5 font-bold md:col-span-2"
                  >
                    Nome completo (só a família e o certificado veem)
                    <input
                      id={ids.name}
                      className="h-12 rounded-xl border bg-background px-3 text-base font-normal"
                      value={name}
                      maxLength={60}
                      autoComplete="off"
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </label>
                  <label htmlFor={ids.nickname} className="flex flex-col gap-1.5 font-bold">
                    Apelido (o que aparece para os colegas)
                    <input
                      id={ids.nickname}
                      className="h-12 rounded-xl border bg-background px-3 text-base font-normal"
                      value={nickname}
                      maxLength={40}
                      autoComplete="off"
                      onChange={(event) => setNickname(event.target.value)}
                      required
                    />
                  </label>
                  <label htmlFor={ids.birth} className="flex flex-col gap-1.5 font-bold">
                    Data de nascimento
                    <input
                      id={ids.birth}
                      type="date"
                      className="h-12 rounded-xl border bg-background px-3 text-base font-normal"
                      value={birthDate}
                      aria-describedby={ids.band}
                      onChange={(event) => setBirthDate(event.target.value)}
                      required
                    />
                  </label>
                </div>
                <p id={ids.band} aria-live="polite" className="sz-flat px-4 py-3 text-[0.9rem]">
                  {faixa ? (
                    <>
                      <span className="font-extrabold">
                        Faixa {bandNames.label(faixa)} ({bandNames.ageLabel(faixa)})
                      </span>
                      <br />
                    </>
                  ) : null}
                  A faixa aparece assim que você digita a data. Ela define como o Kids explica e o
                  tamanho das coisas na tela.
                </p>
                <div className="flex flex-wrap justify-end gap-3">
                  <Link
                    href="/minha-familia/criancas"
                    prefetch={false}
                    className={SECONDARY_ACTION}
                  >
                    Voltar para a Família
                  </Link>
                  <button type="submit" className={PRIMARY_ACTION} disabled={!criancaPronta}>
                    Continuar para o passo 2
                  </button>
                </div>
              </section>
            ) : (
              <CartaoDaNovaCrianca
                resumo
                sobretitulo="Passo 1 · A criança"
                titulo={`${name.trim()} · apelido “${apelido}”`}
                acao={
                  <button
                    type="button"
                    className="sz-btn-quiet min-h-11 px-4 text-[0.85rem]"
                    onClick={() => irPara(1)}
                  >
                    Mudar<span className="sr-only"> os dados da criança</span>
                  </button>
                }
              >
                <p className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[0.95rem] text-muted-foreground">
                  <span>Nasceu em {nascimentoPorExtenso(birthDate)}</span>
                  {faixa ? (
                    <span className="font-bold text-(--link)">
                      Faixa {bandNames.label(faixa)} ({bandNames.ageLabel(faixa)})
                    </span>
                  ) : null}
                </p>
              </CartaoDaNovaCrianca>
            )}
            {passo === 2 ? (
              <section
                aria-labelledby={ids.passo2}
                className="sz-card flex flex-col gap-4 p-5 md:p-6"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-extrabold text-(--parte) text-[0.85rem] uppercase tracking-wide">
                    Passo 2
                  </span>
                  <h2
                    id={ids.passo2}
                    ref={tituloDoPasso}
                    tabIndex={-1}
                    className="sz-h3 outline-none"
                  >
                    O acesso {deQuem} ao Kids
                  </h2>
                  <p className="text-muted-foreground">
                    O perfil guarda as atividades e criações. O acesso define o que a criança pode
                    usar e por quanto tempo.
                  </p>
                </div>
                <GuardianFeedback
                  code={sourcesError}
                  loginHref={loginHref}
                  onConfirmar={confirmarVagas}
                />
                {sources.length ? (
                  <fieldset className="flex flex-col gap-2">
                    <legend className="sr-only">Fonte de acesso</legend>
                    {sources.map((item) => {
                      const key = sourceKey(item.source),
                        full = item.allocated >= item.profileCapacity
                      return (
                        <label
                          key={key}
                          className={`flex min-h-11 items-start gap-3 rounded-2xl border p-4 ${
                            source === key
                              ? 'border-(--primary) bg-(--acao-tint) ring-1 ring-(--primary)'
                              : 'bg-card'
                          }`}
                        >
                          <input
                            type="radio"
                            name="fonte"
                            value={key}
                            checked={source === key}
                            disabled={full}
                            onChange={() => setSource(key)}
                            className="mt-1 size-5"
                          />
                          <span>
                            <span className="block font-bold">
                              {item.source.kind === 'manual' && item.source.id === trialId
                                ? '7 dias gratuitos'
                                : assinaturaDaFamilia(item)
                                  ? 'Assinatura da família'
                                  : SOURCE_LABELS[item.source.kind]}
                            </span>
                            <span className="text-[0.9rem] text-muted-foreground">
                              {full ? 'Todos os lugares estão em uso' : sourceSummary(item)}
                            </span>
                          </span>
                        </label>
                      )
                    })}
                  </fieldset>
                ) : family &&
                  loadedFamilyId === family.familyId &&
                  !sourcesLoading &&
                  !sourcesError ? (
                  <p className="sz-flat px-4 py-3">
                    Não encontramos uma vaga disponível. Se você acabou de receber um acesso,
                    atualize as opções abaixo antes de tentar de novo.
                  </p>
                ) : null}
                <button
                  type="button"
                  className={`${SECONDARY_ACTION} self-start`}
                  disabled={sourcesLoading || !family}
                  onClick={() => family && void refreshSources(family.familyId)}
                >
                  {sourcesLoading ? 'Atualizando os acessos…' : 'Atualizar acessos disponíveis'}
                </button>
                <ul className="flex flex-col gap-2">
                  {!sourcesLoading &&
                  !sourcesError &&
                  !sources.some((s) => s.allocated < s.profileCapacity) ? (
                    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed p-4">
                      <span className="flex min-w-0 flex-1 basis-64 flex-col">
                        <span className="font-bold">Criança extra no pacote da família</span>
                        <span className="text-[0.9rem] text-muted-foreground">
                          {PRECO_DA_CRIANCA_EXTRA} Depois da compra, a vaga aparece na lista acima.
                        </span>
                      </span>
                      <Link
                        href={semVagaNoPacote ? FAMILIA_ROUTES.compras : FAMILY_PLANS_HREF}
                        prefetch={false}
                        className="sz-btn-outline min-h-11 px-4 text-[0.85rem]"
                      >
                        {semVagaNoPacote ? 'Ver vagas e compras' : 'Ver o pacote'}
                      </Link>
                    </li>
                  ) : null}
                  <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed p-4">
                    <span className="flex min-w-0 flex-1 basis-64 flex-col">
                      <span className="font-bold">Pela escola</span>
                      <span className="text-[0.9rem] text-muted-foreground">
                        Se a escola mandou um bilhete com código. A vaga é da escola e não muda a
                        sua mensalidade.
                      </span>
                    </span>
                    <Link
                      href="/bilhete"
                      prefetch={false}
                      className="sz-btn-outline min-h-11 px-4 text-[0.85rem]"
                    >
                      Usar o código
                    </Link>
                  </li>
                </ul>
                <div className="flex flex-wrap justify-between gap-3">
                  <button
                    type="button"
                    className="sz-btn-quiet min-h-11 px-4"
                    onClick={() => irPara(1)}
                  >
                    Voltar
                  </button>
                  <button type="submit" className={PRIMARY_ACTION} disabled={!vagaPronta}>
                    Continuar para o passo 3
                  </button>
                </div>
              </section>
            ) : passo === 3 ? (
              <CartaoDaNovaCrianca
                resumo
                sobretitulo="Passo 2 · O acesso"
                titulo={resumoDaVaga ?? 'O acesso'}
                acao={
                  <button
                    type="button"
                    className="sz-btn-quiet min-h-11 px-4 text-[0.85rem]"
                    onClick={() => irPara(2)}
                  >
                    Mudar<span className="sr-only"> o acesso</span>
                  </button>
                }
              >
                {escolhida ? (
                  <p className="text-[0.95rem] text-muted-foreground">{sourceSummary(escolhida)}</p>
                ) : null}
              </CartaoDaNovaCrianca>
            ) : null}
            {passo === 3 ? (
              <section
                aria-labelledby={ids.passo3}
                className="sz-card flex flex-col gap-4 p-5 md:p-6"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-extrabold text-(--parte) text-[0.85rem] uppercase tracking-wide">
                    Passo 3
                  </span>
                  <h2
                    id={ids.passo3}
                    ref={tituloDoPasso}
                    tabIndex={-1}
                    className="sz-h3 outline-none"
                  >
                    Responsabilidade
                  </h2>
                </div>
                <div
                  id={ids.text}
                  className="max-h-60 overflow-y-auto whitespace-pre-line rounded-2xl border bg-(--chao) p-4 text-[0.95rem]"
                >
                  {terms.guardianship.textBody}
                </div>
                <label className="flex min-h-11 items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 size-5"
                    checked={acceptResponsibility}
                    aria-describedby={ids.text}
                    onChange={(event) => setAcceptResponsibility(event.target.checked)}
                  />
                  Li o texto acima e assumo a responsabilidade pelo perfil {deQuem}.
                </label>
                <label className="flex min-h-11 items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 size-5"
                    checked={declareAge}
                    onChange={(event) => setDeclareAge(event.target.checked)}
                  />
                  Declaro que a data de nascimento {deQuem} está correta.
                </label>
                <div className="flex flex-wrap justify-between gap-3">
                  <button
                    type="button"
                    className="sz-btn-quiet min-h-11 px-4"
                    onClick={() => irPara(2)}
                  >
                    Voltar
                  </button>
                  <button type="submit" className={PRIMARY_ACTION} disabled={!ready}>
                    Criar o perfil
                  </button>
                </div>
              </section>
            ) : (
              <section
                className="sz-card flex flex-col gap-1 p-5 opacity-80 md:p-6"
                aria-label="Passo 3, a seguir"
              >
                <span className="font-extrabold text-muted-foreground text-[0.85rem] uppercase tracking-wide">
                  Passo 3 · a seguir
                </span>
                <span className="sz-h3 text-muted-foreground">Responsabilidade</span>
              </section>
            )}
          </form>
          <DepoisDisso apelido={chamado} />
        </div>
      )}
      {confirmar.dialogo}
    </MolduraDaNovaCrianca>
  )
}
