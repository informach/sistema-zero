'use client'

import type { BandNames } from '@sistemazero/core/band-authoring'
import { type ParentChildSchoolView, parseParentChildSchool } from '@sistemazero/core/institutions'
import type { ParentControls, ParentControlsPatch } from '@sistemazero/core/parent-controls'
import { type ChildUsageView, formatUsageDuration } from '@sistemazero/core/usage-time'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import {
  BellRing,
  Clock,
  Flame,
  Gamepad2,
  HeartHandshake,
  MessageCircle,
  MessagesSquare,
  Mic,
  Trophy,
} from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useBandNames } from '@/components/familia/band-names-provider'
import { ChildConsents } from '@/components/familia/consents/consent-choices'
import { SchoolZappyState } from '@/components/familia/school/school-agreements'
import { schoolTurnsZappyOff, schoolZappyUnconfirmed } from '@/lib/child-school'

/**
 * A aba Limites da página do filho (tela B12 da proposta Famílias e Escolas). As chaves valem só
 * para esta criança e gravam ao tocar; se não gravar, voltam ao que eram. Lote 2: a conversa com o
 * Zappy. Lote 3: os dias seguidos e o recado de que a criança sabe que os pais acompanham. Lote 4:
 * o tempo de uso (os últimos 7 dias), o limite por dia e o aviso antes de o tempo acabar. Lote 12:
 * aparecer no ranking (o geral e a liga da semana). Lote 17: participar do Clube dos Criadores
 * (desligada, o hub fecha o Clube inteiro para esta criança, regra adotada 71).
 */
export function ChildLimits({
  profileId,
  name,
  readUsage = true,
  multiplayerControls = false,
}: {
  profileId: string
  name: string
  readUsage?: boolean
  /** Multiplayer aberto para as famílias (Etapa 5.2): mostra as chaves de jogar com outras pessoas. */
  multiplayerControls?: boolean
}) {
  return (
    <div className="flex flex-col gap-4">
      <ChildControlSettings
        key={`controls:${profileId}:${readUsage}`}
        profileId={profileId}
        name={name}
        readUsage={readUsage}
        multiplayerControls={multiplayerControls}
      />
    </div>
  )
}

/**
 * A aba Autorizações da página do filho (redesenho do Realizador, 12/12/2026): cada autorização
 * com o estado e a decisão, fora dos limites de tempo.
 */
export function ChildAuthorizations({ profileId, name }: { profileId: string; name: string }) {
  return <ChildConsents key={`consents:${profileId}`} profileId={profileId} name={name} />
}

function ChildControlSettings({
  profileId,
  name,
  readUsage,
  multiplayerControls,
}: {
  profileId: string
  name: string
  readUsage: boolean
  multiplayerControls: boolean
}) {
  const names = useBandNames()
  const [controls, setControls] = useState<ParentControls | null>(null)
  /**
   * Trilhas por faixa (G1): o padrão do ranking pela faixa da IDADE do filho (desligado na Faísca e
   * sem data de nascimento; a turma da escola não liga, 07/12/2026), que vale enquanto a chave não tem
   * escolha dos pais (`controls.ranking` nulo). O members manda pronto.
   */
  const [rankingDefault, setRankingDefault] = useState(false)
  /**
   * Proteção do menor (07/12/2026): o Zappy está hoje nas ferramentas do filho? O members manda
   * pronto (a faixa com a régua da idade, sem dizer a faixa da idade); `null` = não veio ou não deu
   * para ler, e a tela não afirma nada.
   */
  const [zappyInTools, setZappyInTools] = useState<boolean | null>(null)
  const zappyNote = zappyArrives(zappyInTools, names)
  /**
   * Lote F: a vaga da escola do filho, na mesma leitura (`null` = sem escola; a vaga que não deu
   * para ler chega como `seatUnavailable` e diz que não deu para conferir a regra).
   */
  const [school, setSchool] = useState<ParentChildSchoolView | null>(null)
  /** `missing` = o perfil não foi achado (tentar de novo não resolve); `transient` = falha passageira. */
  const [failed, setFailed] = useState<'missing' | 'transient' | null>(null)
  const [saving, setSaving] = useState<keyof ParentControls | null>(null)
  /** O tempo de uso: `null` = lendo; `false` = não deu para ler (as chaves continuam). */
  const [usage, setUsage] = useState<ChildUsageView | null | false>(null)

  useEffect(() => {
    let alive = true
    fetch(`/api/familia/children/${encodeURIComponent(profileId)}/controls`)
      .then(async (res) => {
        if (!alive) return
        if (res.status === 404) return setFailed('missing')
        if (!res.ok) throw new Error(`limites ${res.status}`)
        const body = (await res.json()) as {
          controls: ParentControls
          rankingDefault?: boolean
          zappyInTools?: boolean | null
          school?: unknown
        }
        setSchool(parseParentChildSchool(body.school))
        setRankingDefault(body.rankingDefault === true)
        setZappyInTools(typeof body.zappyInTools === 'boolean' ? body.zappyInTools : null)
        setControls(body.controls)
      })
      .catch(() => {
        if (alive) setFailed('transient')
      })
    // O tempo de uso é uma leitura à parte: se falhar, só a frase do tempo some.
    if (readUsage)
      fetch(`/api/familia/children/${encodeURIComponent(profileId)}/usage`)
        .then(async (res) => {
          if (!res.ok) throw new Error(`tempo ${res.status}`)
          const body = (await res.json()) as { usage?: ChildUsageView }
          if (alive) setUsage(body.usage ?? false)
        })
        .catch(() => {
          if (alive) setUsage(false)
        })
    return () => {
      alive = false
    }
  }, [profileId, readUsage])

  // Uma gravação por vez: enquanto uma chave grava, as outras esperam. Com duas no ar, a que
  // falhasse voltaria a foto de antes por cima da outra, e a tela mostraria o que não foi salvo.
  async function save(patch: ParentControlsPatch, key: keyof ParentControls) {
    if (!controls || saving) return
    const before = controls
    setControls({ ...controls, ...patch })
    setSaving(key)
    try {
      const res = await fetch(`/api/familia/children/${encodeURIComponent(profileId)}/controls`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(patch),
      })
      if (!res.ok) throw new Error('save failed')
      const body = (await res.json()) as { controls: ParentControls; rankingDefault?: boolean }
      setRankingDefault(body.rankingDefault === true)
      setControls(body.controls)
    } catch {
      setControls(before)
      toast.error('Não foi possível salvar. Tente de novo.')
    } finally {
      setSaving(null)
    }
  }

  // Autorizações são um componente irmão independente, inclusive durante esta leitura.
  if (failed === 'missing')
    return (
      <div className="flex flex-col gap-4">
        <p className="sz-card p-5 text-muted-foreground text-sm">
          Os limites deste perfil ainda não estão disponíveis. Se precisar, fale com o Atendimento
          em Ajuda.
        </p>
      </div>
    )
  if (failed)
    return (
      <div className="flex flex-col gap-4">
        <p className="sz-card p-5 text-muted-foreground text-sm">
          Não foi possível abrir os limites agora. Tente de novo daqui a pouco.
        </p>
      </div>
    )
  if (controls === null)
    return (
      <p className="sz-card p-5 text-muted-foreground text-sm" aria-busy="true">
        Abrindo os limites…
      </p>
    )
  const limitOptions = LIMIT_OPTIONS.includes(controls.dailyLimitMinutes ?? 0)
    ? LIMIT_OPTIONS
    : [...LIMIT_OPTIONS, controls.dailyLimitMinutes ?? 0].filter(Boolean).sort((a, b) => a - b)
  return (
    <div className="flex flex-col gap-4">
      {/* Realizador (12/12/2026): decisões que voltam atrás, ditas antes de qualquer chave. */}
      <p className="rounded-[0.75rem] bg-(--secondary) px-4 py-3 text-sm">
        <strong>Tudo aqui volta atrás com um toque.</strong> Mudou de ideia? É só ligar ou desligar
        de novo.
      </p>
      <section aria-labelledby="limites-tempo" className="flex flex-col gap-3">
        <h2 id="limites-tempo" className="sz-display font-extrabold text-lg">
          Tempo de uso
        </h2>
        {readUsage ? <UsageSummary usage={usage} name={name} /> : null}
        <label className="sz-card flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
          <span className="flex items-center gap-2 font-extrabold">
            <Clock className="size-4" aria-hidden="true" /> Limite por dia
          </span>
          <select
            value={controls.dailyLimitMinutes ?? ''}
            disabled={saving !== null}
            onChange={(event) =>
              void save(
                {
                  dailyLimitMinutes: event.target.value === '' ? null : Number(event.target.value),
                },
                'dailyLimitMinutes',
              )
            }
            className="h-11 rounded-xl border-2 border-input bg-card px-3 font-semibold disabled:opacity-60"
          >
            <option value="">Sem limite</option>
            {limitOptions.map((minutes) => (
              <option key={minutes} value={minutes}>
                {formatUsageDuration(minutes * 60)}
              </option>
            ))}
          </select>
        </label>
        <LimitSwitch
          icon={<BellRing className="size-4" aria-hidden="true" />}
          label={`Avisar ${name} 5 minutos antes de o tempo acabar`}
          hint="Quando o tempo acaba, o trabalho é salvo e a tela fecha até o dia seguinte."
          on={controls.limitWarning}
          busy={saving !== null}
          onChange={(on) => void save({ limitWarning: on }, 'limitWarning')}
        />
      </section>

      <section aria-labelledby="limites-zappy" className="flex flex-col gap-3">
        <h2 id="limites-zappy" className="sz-display font-extrabold text-lg">
          Conversa com o Zappy
        </h2>
        <LimitSwitch
          icon={<MessageCircle className="size-4" aria-hidden="true" />}
          label={`Deixar ${name} conversar com o Zappy`}
          hint="Vale para a ajuda do Zappy no Estúdio, para o Pensa e para a descrição do jogo escrita com ajuda do Zappy. As falas do Zappy dentro das aulas não dependem desta chave."
          on={controls.aiChat}
          busy={saving !== null}
          onChange={(on) => void save({ aiChat: on }, 'aiChat')}
        />
        {zappyNote ? <p className="text-muted-foreground text-sm">{zappyNote}</p> : null}
        {/* Lote F: a regra da escola. A escola só desliga; a chave dos pais continua valendo para
            desligar também, nunca para ligar o que a escola desligou. */}
        {school ? (
          <div className="sz-card flex flex-col gap-2 p-5">
            <SchoolZappyState school={school} name={name} />
            {schoolTurnsZappyOff(school) && !schoolZappyUnconfirmed(school) ? (
              <p className="text-muted-foreground text-xs">
                Você pode desligar mais coisas, nunca ligar o que a escola desligou.
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section aria-labelledby="limites-sequencia" className="flex flex-col gap-3">
        <h2 id="limites-sequencia" className="sz-display font-extrabold text-lg">
          Dias seguidos
        </h2>
        <LimitSwitch
          icon={<Flame className="size-4" aria-hidden="true" />}
          label={`Mostrar a sequência de dias para ${name}`}
          hint="Falhar um dia não tira nada: a contagem recomeça, e XP, moedas e conquistas ficam. Não há aviso de perda. Desligada, a sequência some da tela e volta quando você ligar de novo."
          on={controls.streak}
          busy={saving !== null}
          onChange={(on) => void save({ streak: on }, 'streak')}
        />
      </section>

      <section aria-labelledby="limites-ranking" className="flex flex-col gap-3">
        <h2 id="limites-ranking" className="sz-display font-extrabold text-lg">
          Ranking
        </h2>
        <LimitSwitch
          icon={<Trophy className="size-4" aria-hidden="true" />}
          label={`Deixar ${name} aparecer no ranking`}
          hint={`Vale para o ranking do mês e para a liga da semana, os dois com as crianças da mesma faixa. Desligada, ${name} sai da lista das outras crianças e não ocupa posição, e o XP continua contando. Enquanto você não escolher, vale o padrão pela idade: desligada até os 6 anos e ligada a partir dos 7, mesmo que a turma da escola seja de outra faixa (sem a data de nascimento, fica desligada).`}
          on={controls.ranking ?? rankingDefault}
          busy={saving !== null}
          onChange={(on) => void save({ ranking: on }, 'ranking')}
        />
      </section>

      <section aria-labelledby="limites-clube" className="flex flex-col gap-3">
        <h2 id="limites-clube" className="sz-display font-extrabold text-lg">
          Clube dos Criadores
        </h2>
        <LimitSwitch
          icon={<MessagesSquare className="size-4" aria-hidden="true" />}
          label={`Deixar ${name} participar do Clube dos Criadores`}
          hint={`Desligada, ${name} não vê o Clube nem escreve nele. O que ${name} já escreveu continua lá.`}
          on={controls.clube}
          busy={saving !== null}
          onChange={(on) => void save({ clube: on }, 'clube')}
        />
      </section>

      <section aria-labelledby="limites-oficinas" className="flex flex-col gap-3">
        <h2 id="limites-oficinas" className="sz-display font-extrabold text-lg">
          Oficinas ao vivo
        </h2>
        <LimitSwitch
          icon={<Mic className="size-4" aria-hidden="true" />}
          label={`Deixar ${name} falar no microfone nas oficinas`}
          hint={`Desligada, o microfone de ${name} fica trancado na sala e a professora não consegue liberar nem dar a vez de falar. ${name} continua vendo, ouvindo e criando.`}
          on={controls.liveVoice}
          busy={saving !== null}
          onChange={(on) => void save({ liveVoice: on }, 'liveVoice')}
        />
        <LimitSwitch
          icon={<MessageCircle className="size-4" aria-hidden="true" />}
          label={`Deixar ${name} escrever no chat das oficinas`}
          hint={`Desligada, ${name} lê o chat da turma, mas não envia mensagens. Vale na hora, sem precisar sair da sala.`}
          on={controls.liveChat}
          busy={saving !== null}
          onChange={(on) => void save({ liveChat: on }, 'liveChat')}
        />
      </section>

      <section aria-labelledby="limites-falas" className="flex flex-col gap-3">
        <h2 id="limites-falas" className="sz-display font-extrabold text-lg">
          Falas gravadas
        </h2>
        <LimitSwitch
          icon={<Mic className="size-4" aria-hidden="true" />}
          label={`Deixar ${name} gravar a própria voz nos projetos`}
          hint={`Na Cena Viva, ${name} pode gravar falas para os personagens. As gravações ficam só no projeto de ${name}. Começa desligada.`}
          on={controls.recordedVoices}
          busy={saving !== null}
          onChange={(on) => void save({ recordedVoices: on }, 'recordedVoices')}
        />
      </section>

      {multiplayerControls ? (
        <section aria-labelledby="limites-multiplayer" className="flex flex-col gap-3">
          <h2 id="limites-multiplayer" className="sz-display font-extrabold text-lg">
            Jogar com outras pessoas
          </h2>
          <LimitSwitch
            icon={<Gamepad2 className="size-4" aria-hidden="true" />}
            label={`Deixar ${name} entrar nas salas de jogo de outras pessoas`}
            hint={`${name} só entra com convite e conversa só com reações prontas, sem chat, voz ou câmera. Desligar tira ${name} da partida em até 5 minutos. Começa desligada.`}
            on={controls.multiplayerParticipate}
            busy={saving !== null}
            onChange={(on) => void save({ multiplayerParticipate: on }, 'multiplayerParticipate')}
          />
          <LimitSwitch
            icon={<Gamepad2 className="size-4" aria-hidden="true" />}
            label={`Deixar ${name} abrir salas com os jogos que criou`}
            hint={`Até 4 pessoas jogam juntas o jogo de ${name}. Desligar fecha as salas abertas em até 5 minutos. Começa desligada.`}
            on={controls.multiplayerHost}
            busy={saving !== null}
            onChange={(on) => void save({ multiplayerHost: on }, 'multiplayerHost')}
          />
        </section>
      ) : null}

      <div className="sz-card flex items-start gap-3 p-5 text-sm">
        <HeartHandshake className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="min-w-0">
          <span className="block font-extrabold">{name} sabe que você acompanha</span>
          <span className="mt-1 block text-muted-foreground">
            {`No Início da área da criança aparece um aviso de que você vê o que ${name} faz aqui e quanto tempo usa.`}
          </span>
        </p>
      </div>
    </div>
  )
}

/** As escolhas do limite por dia (todas na régua do core: de 15 em 15 minutos, até 12 horas). */
const LIMIT_OPTIONS = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480, 600, 720]

/** "Nos últimos 7 dias, Gabriel usou 4 h 10 min, em 5 dias." */
function UsageSummary({ usage, name }: { usage: ChildUsageView | null | false; name: string }) {
  if (usage === null)
    return (
      <p className="text-muted-foreground text-sm" aria-busy="true">
        Lendo o tempo de uso…
      </p>
    )
  if (usage === false)
    return (
      <p className="text-muted-foreground text-sm">
        Não foi possível ler o tempo de uso agora. O limite continua valendo.
      </p>
    )
  if (usage.weekSeconds < 60)
    return (
      <p className="text-sm">{`Nos últimos 7 dias, ${name} ainda não usou a área da criança.`}</p>
    )
  return (
    <p className="text-sm">
      {`Nos últimos 7 dias, ${name} usou `}
      <strong>{formatUsageDuration(usage.weekSeconds)}</strong>
      {usage.activeDays > 0
        ? `, em ${usage.activeDays} ${usage.activeDays === 1 ? 'dia' : 'dias'}`
        : ''}
      {'. Hoje: '}
      <strong>{formatUsageDuration(usage.todaySeconds)}</strong>.
    </p>
  )
}

function LimitSwitch({
  icon,
  label,
  hint,
  on,
  busy,
  onChange,
}: {
  icon: ReactNode
  label: string
  hint: string
  on: boolean
  busy: boolean
  onChange: (on: boolean) => void
}) {
  return (
    <label className="sz-card flex cursor-pointer items-start justify-between gap-4 p-5 text-sm">
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-extrabold">
          {icon} {label}
        </span>
        <span className="mt-1 block text-muted-foreground">{hint}</span>
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          aria-checked={on}
          checked={on}
          disabled={busy}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0"
        />
        <span
          aria-hidden="true"
          className="h-7 w-12 rounded-full bg-muted transition-colors peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-primary peer-focus-visible:outline-offset-2 peer-disabled:opacity-60"
        />
        <span
          aria-hidden="true"
          className="absolute top-1 left-1 size-5 rounded-full bg-card shadow transition-transform peer-checked:translate-x-5"
        />
      </span>
    </label>
  )
}

/**
 * O recado de quando o Zappy chega (prancha GF-Limites), pelo que o members diz das ferramentas do
 * filho hoje (`zappyInTools`: a faixa com a régua da idade, decisão de 07/12/2026). A faixa da tela
 * pode ser a da turma, que não traz o Zappy sozinha; por isso o recado não fala da faixa de agora,
 * e sim da faixa de IDADE em que o Zappy chega (a primeira cuja política o libera, na autoria).
 * Com o Zappy nas ferramentas, ou sem saber, nada.
 */
export function zappyArrives(zappyInTools: boolean | null, names: BandNames): string | null {
  if (zappyInTools !== false) return null
  const from = names.firstWith('ai')
  return `O Zappy ainda não aparece nas ferramentas.${from ? ` Chega com a idade, na faixa ${names.label(from)} (${names.ageLabel(from)}).` : ''}`
}
