'use client'

import type { BandNames } from '@sistemazero/core/band-authoring'
import { parseParentChildSchool } from '@sistemazero/core/institutions'
import type { ParentControls, ParentControlsPatch } from '@sistemazero/core/parent-controls'
import { type ChildUsageView, formatUsageDuration } from '@sistemazero/core/usage-time'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { MessageCircle, RotateCcw, ShieldCheck, Sparkles, Video } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useBandNames } from '@/components/familia/band-names-provider'
import { BotaoDeAbertura } from '@/components/familia/botao-de-abertura'
import { LinhaDaChave, NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { usePilotoDaFamilia } from '@/components/familia/crianca/piloto-da-familia'
import {
  Carregando,
  FalhaParcial,
  SalvoComDesfazer,
  useSalvoComDesfazer,
} from '@/components/familia/estados'
import { AmigosDeJogo } from '@/components/familia/multiplayer/amigos-de-jogo'
import { SalasDeJogo } from '@/components/familia/multiplayer/salas-de-jogo'
import { SchoolZappyState } from '@/components/familia/school/school-agreements'
import { schoolTurnsZappyOff, schoolZappyUnconfirmed } from '@/lib/child-school'
import { cn } from '@/lib/cn'
import type { ControlesDaCrianca } from '@/lib/crianca-data'
import {
  botaoDoLimite,
  LIMITE_BOTOES,
  LIMITE_OUTROS,
  limiteRotulo,
  mediaDosDiasDeUso,
} from '@/lib/crianca-tempo'
import { FALHOU, lido, type Read } from '@/lib/home-data'
import { useInterativo } from '@/lib/use-interativo'

/** A leitura das chaves: `ausente` quando o perfil ainda não tem chaves (tentar de novo não resolve). */
export type LeituraDasChaves = Read<ControlesDaCrianca> | { state: 'ausente' }

/**
 * A aba Limites e aparelhos da página da criança (Mesa da família, lote 3, 16/12/2026; prancha
 * CriancaLimites). À esquerda, o tempo por dia (os botões, "Outro", o aviso antes e o "Limite
 * salvo" com "Desfazer"), os aparelhos e o Arquipélago (`aparelhos`/`arquipelago`, montados pela
 * página); à direita, as chaves em três cartões e "X sabe que você acompanha". As chaves valem só
 * para esta criança e gravam ao tocar; se não gravar, voltam ao que eram.
 *
 * Com `inicial`, a leitura veio do servidor; sem ele (as provas de componente), a tela lê sozinha.
 */
export function ChildLimits({
  profileId,
  name,
  readUsage = true,
  multiplayerControls = false,
  inicial,
  inicio,
  aparelhos,
  arquipelago,
  irmaos,
}: {
  profileId: string
  name: string
  /** Quem vê pode acompanhar o tempo de uso (`read_progress`). */
  readUsage?: boolean
  /** Multiplayer aberto para as famílias (Etapa 5.2): mostra as chaves de jogar com outras pessoas. */
  multiplayerControls?: boolean
  inicio?: (chaves: Chaves) => ReactNode
  inicial?: { controles: LeituraDasChaves; uso: Read<ChildUsageView> | null }
  /** O cartão dos aparelhos (coluna da esquerda, depois do tempo). */
  aparelhos?: ReactNode
  /** O cartão "No Arquipélago" (coluna da esquerda, no fim). */
  arquipelago?: ReactNode
  /** Os irmãos com o perfil, para as salas de alguém da família dizerem o nome (MP-47). */
  irmaos?: readonly { id: string; name: string }[]
}) {
  const chaves = useChaves(profileId, name, readUsage, inicial)
  const { leitura } = chaves
  return (
    <div className="flex flex-col gap-5">
      {inicio?.(chaves)}
      <p id="tempo-e-aparelhos" className="scroll-mt-24 flex items-start gap-2.5">
        <RotateCcw className="mt-1 size-5 shrink-0 text-(--ok)" aria-hidden />
        <span>
          <b>Tudo aqui volta atrás com um toque.</b>{' '}
          <span className="text-muted-foreground">Cada mudança vale na hora.</span>
        </span>
      </p>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          {leitura.state === 'ok' ? (
            <TempoPorDia chaves={chaves} name={name} />
          ) : (
            <section
              aria-labelledby="limites-tempo"
              className="sz-card flex min-w-0 flex-col gap-3 p-5 max-md:p-4"
            >
              <h2 id="limites-tempo" className="sz-h2">
                Tempo e chaves
              </h2>
              {leitura.state === 'lendo' ? (
                <Carregando forma="linhas" linhas={3} rotulo="Abrindo os limites…" />
              ) : leitura.state === 'ausente' ? (
                <p className="text-muted-foreground text-[0.85rem]">
                  Os limites deste perfil ainda não estão disponíveis. Se precisar, fale com o
                  Atendimento em Ajuda.
                </p>
              ) : (
                <NaoDeuParaLer
                  parte="os limites"
                  onRetry={chaves.lerDeNovo}
                  retrying={chaves.relendo}
                >
                  Os limites salvos continuam valendo.
                </NaoDeuParaLer>
              )}
            </section>
          )}
          {aparelhos}
          {arquipelago}
        </div>
        {leitura.state === 'ok' ? (
          <div className="flex min-w-0 flex-col gap-5">
            <ChavesDaCrianca chaves={chaves} name={name} multiplayer={multiplayerControls} />
            {/* MP-47 (prancha Família-Salas): as salas logo depois de "Criar e jogar". */}
            {multiplayerControls ? (
              <SalasDeJogo profileId={profileId} name={name} irmaos={irmaos} />
            ) : null}
            {multiplayerControls ? <AmigosDeJogo profileId={profileId} name={name} /> : null}
            <div className="flex items-start gap-3.5 rounded-[20px] bg-(--ok-suave) p-5 max-md:p-4">
              <ShieldCheck className="size-7 shrink-0 text-(--ok)" aria-hidden />
              <p className="text-[0.85rem]">
                <b>{name} sabe que você acompanha.</b> No Início do Kids aparece um aviso de que
                você vê o que {name} faz e quanto tempo usa.
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export type Chaves = ReturnType<typeof useChaves>

/** A leitura das chaves e do tempo de uso, a gravação de uma chave por vez e o "Desfazer". */
export function useChaves(
  profileId: string,
  name: string,
  readUsage: boolean,
  inicial: { controles: LeituraDasChaves; uso: Read<ChildUsageView> | null } | undefined,
) {
  const [leitura, setLeitura] = useState<LeituraDasChaves | { state: 'lendo' }>(
    inicial?.controles ?? { state: 'lendo' },
  )
  const [uso, setUso] = useState<Read<ChildUsageView> | { state: 'lendo' } | null>(
    inicial ? inicial.uso : readUsage ? { state: 'lendo' } : null,
  )
  const [relendo, setRelendo] = useState(false)
  const [saving, setSaving] = useState<keyof ParentControls | null>(null)
  /**
   * O "Salvo, com Desfazer" (prancha Estados): "Limite de Theo salvo: 1 h 30 por dia." e cada
   * chave que mudou, com 8 s para desfazer pela mesma rota.
   */
  const aviso = useSalvoComDesfazer()
  const base = `/api/familia/children/${encodeURIComponent(profileId)}`

  async function lerChaves(): Promise<LeituraDasChaves> {
    try {
      const res = await fetch(`${base}/controls`)
      if (res.status === 404) return { state: 'ausente' }
      if (!res.ok) return FALHOU
      const body = (await res.json()) as {
        controls: ParentControls
        rankingDefault?: boolean
        zappyInTools?: boolean | null
        school?: unknown
      }
      return lido({
        controls: body.controls,
        rankingDefault: body.rankingDefault === true,
        zappyInTools: typeof body.zappyInTools === 'boolean' ? body.zappyInTools : null,
        school: parseParentChildSchool(body.school),
      })
    } catch {
      return FALHOU
    }
  }
  async function lerUso(): Promise<Read<ChildUsageView>> {
    try {
      const res = await fetch(`${base}/usage`)
      if (!res.ok) return FALHOU
      const body = (await res.json()) as { usage?: ChildUsageView }
      return body.usage ? lido(body.usage) : FALHOU
    } catch {
      return FALHOU
    }
  }

  // Sem a leitura do servidor, a tela lê sozinha ao abrir. O tempo é uma leitura à parte: se
  // falhar, só a frase do tempo some.
  const lerAoAbrir = useRef(!inicial)
  // biome-ignore lint/correctness/useExhaustiveDependencies: lê uma vez ao abrir, sem a leitura do servidor.
  useEffect(() => {
    if (!lerAoAbrir.current) return
    let alive = true
    void lerChaves().then((lida) => {
      if (alive) setLeitura(lida)
    })
    if (readUsage)
      void lerUso().then((lida) => {
        if (alive) setUso(lida)
      })
    return () => {
      alive = false
    }
  }, [])

  async function lerDeNovo() {
    setRelendo(true)
    const [chaves, tempo] = await Promise.all([
      lerChaves(),
      uso?.state === 'falhou' ? lerUso() : Promise.resolve(null),
    ])
    setLeitura(chaves)
    if (tempo) setUso(tempo)
    setRelendo(false)
  }

  // Uma gravação por vez: enquanto uma chave grava, as outras esperam. Com duas no ar, a que
  // falhasse voltaria a foto de antes por cima da outra, e a tela mostraria o que não foi salvo.
  async function salvar(patch: ParentControlsPatch, key: keyof ParentControls) {
    if (leitura.state !== 'ok' || saving) return false
    const antes = leitura.value
    setLeitura(lido({ ...antes, controls: { ...antes.controls, ...patch } }))
    setSaving(key)
    try {
      const res = await fetch(`${base}/controls`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(patch),
      })
      if (!res.ok) throw new Error('save failed')
      const body = (await res.json()) as { controls: ParentControls; rankingDefault?: boolean }
      setLeitura(
        lido({ ...antes, controls: body.controls, rankingDefault: body.rankingDefault === true }),
      )
      return true
    } catch {
      setLeitura(lido(antes))
      toast.error('Não foi possível salvar. Tente de novo.')
      return false
    } finally {
      setSaving(null)
    }
  }

  // O "Desfazer" chega depois de outras gravações: chama sempre a gravação de agora (a leitura e a
  // trava de uma gravação por vez atuais), não a do momento em que o aviso apareceu.
  const salvarAgora = useRef(salvar)
  salvarAgora.current = salvar

  async function salvarLimite(minutos: number | null) {
    if (leitura.state !== 'ok') return
    const antes = leitura.value.controls.dailyLimitMinutes
    if (antes === minutos) return
    if (await salvar({ dailyLimitMinutes: minutos }, 'dailyLimitMinutes'))
      aviso.mostrar({
        onde: 'tempo',
        mensagem: `Limite de ${name} salvo: ${minutos === null ? 'sem limite por dia' : `${limiteRotulo(minutos)} por dia`}.`,
        desfazer: () => salvarAgora.current({ dailyLimitMinutes: antes }, 'dailyLimitMinutes'),
      })
  }

  /** Uma chave que grava ao tocar, com o aviso no cartão dela (`onde`) e o Desfazer. */
  async function mudarChave(
    key: Exclude<keyof ParentControls, 'dailyLimitMinutes'>,
    on: boolean,
    mensagem: string,
    onde: string,
  ) {
    if (await salvar({ [key]: on }, key))
      aviso.mostrar({
        onde,
        mensagem,
        desfazer: () => salvarAgora.current({ [key]: !on }, key),
      })
  }

  return { leitura, uso, relendo, saving, aviso, salvar, salvarLimite, mudarChave, lerDeNovo }
}

/** "Tempo por dia" (prancha CriancaLimites): os botões do limite, "Outro", o aviso e o "salvo". */
function TempoPorDia({ chaves, name }: { chaves: Chaves; name: string }) {
  const { leitura, uso, saving } = chaves
  const pronto = useInterativo()
  const outroId = useId()
  const [outroAberto, setOutroAberto] = useState(false)
  if (leitura.state !== 'ok') return null
  const { controls } = leitura.value
  const atual = botaoDoLimite(controls.dailyLimitMinutes)
  const mostraOutro = outroAberto || atual === 'outro'
  const ocupado = saving !== null
  const media = uso?.state === 'ok' ? mediaDosDiasDeUso(uso.value) : null
  return (
    <section
      aria-labelledby="limites-tempo"
      className="sz-card flex min-w-0 flex-col gap-3.5 p-5 max-md:p-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="limites-tempo" className="sz-h2">
          Tempo por dia
        </h2>
        {uso?.state === 'ok' ? (
          <span className="text-[0.85rem] text-muted-foreground">
            {`Hoje ${formatUsageDuration(uso.value.todaySeconds)}`}
            {media ? ` · ${media}` : ''}
          </span>
        ) : null}
      </div>
      {uso?.state === 'falhou' ? (
        // Falha não é "sem limite" (prancha Estados): o limite salvo continua valendo.
        <FalhaParcial
          parte="o tempo de hoje"
          onTentar={() => void chaves.lerDeNovo()}
          tentando={chaves.relendo}
        >
          O limite continua valendo.
        </FalhaParcial>
      ) : null}
      <div role="group" aria-label="Limite por dia" className="flex flex-wrap gap-2">
        {LIMITE_BOTOES.map((minutos) => {
          const on = atual === minutos && !outroAberto
          return (
            <button
              key={minutos ?? 'sem'}
              type="button"
              aria-pressed={on}
              disabled={!pronto || ocupado}
              onClick={() => {
                setOutroAberto(false)
                void chaves.salvarLimite(minutos)
              }}
              className={cn(BOTAO_DO_LIMITE, on && BOTAO_LIGADO)}
            >
              {limiteRotulo(minutos)}
            </button>
          )
        })}
        <BotaoDeAbertura
          aviso="Abrindo as opções de tempo…"
          aria-pressed={mostraOutro}
          aria-expanded={mostraOutro}
          aria-controls={outroId}
          disabled={ocupado}
          onAbrir={() => setOutroAberto(true)}
          className={cn(BOTAO_DO_LIMITE, mostraOutro && BOTAO_LIGADO)}
        >
          Outro
        </BotaoDeAbertura>
      </div>
      {mostraOutro ? (
        <label id={outroId} className="flex flex-wrap items-center gap-3 text-[0.9rem]">
          <span className="font-bold">Outro limite por dia</span>
          <select
            value={atual === 'outro' ? (controls.dailyLimitMinutes ?? '') : ''}
            disabled={!pronto || ocupado}
            onChange={(event) => {
              if (event.target.value === '') return
              void chaves.salvarLimite(Number(event.target.value)).then(() => setOutroAberto(false))
            }}
            className="h-11 rounded-[12px] border-[1.5px] border-(--linha-forte) bg-card px-3 font-bold disabled:opacity-60"
          >
            <option value="">Escolha</option>
            {LIMITE_OUTROS.map((minutos) => (
              <option key={minutos} value={minutos}>
                {limiteRotulo(minutos)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <LinhaDaChave
        titulo={`Avisar ${name} 5 minutos antes`}
        label={`Avisar ${name} 5 minutos antes de o tempo acabar`}
        frase={
          controls.limitWarning
            ? `Ligado: aparece um aviso para ${name} salvar o que está fazendo.`
            : `Desligado: ${name} não recebe aviso antes de o tempo acabar.`
        }
        on={controls.limitWarning}
        disabled={ocupado}
        onChange={(on) =>
          void chaves.mudarChave(
            'limitWarning',
            on,
            on
              ? `${name} recebe o aviso 5 minutos antes.`
              : `${name} não recebe mais o aviso antes de o tempo acabar.`,
            'tempo',
          )
        }
      />
      <p className="text-[0.85rem] text-muted-foreground">
        Quando o tempo acaba, o Kids salva o trabalho e fecha até o dia seguinte.
      </p>
      <SalvoComDesfazer controle={chaves.aviso} onde="tempo" />
    </section>
  )
}

const BOTAO_DO_LIMITE =
  'inline-flex min-h-11 items-center rounded-[12px] border-[1.5px] border-(--linha-forte) bg-card px-4 font-extrabold text-[0.9rem] disabled:cursor-wait disabled:opacity-60'
const BOTAO_LIGADO = 'border-(--parte) bg-(--parte) text-(--pen-cartao)'

/** As chaves em três cartões: Conversas e participação, Oficinas ao vivo e Criar e jogar. */
function ChavesDaCrianca({
  chaves,
  name,
  multiplayer,
}: {
  chaves: Chaves
  name: string
  multiplayer: boolean
}) {
  const names = useBandNames()
  const piloto = usePilotoDaFamilia()
  if (chaves.leitura.state !== 'ok') return null
  const { controls, rankingDefault, zappyInTools, school } = chaves.leitura.value
  const ocupado = chaves.saving !== null
  const zappyNote = zappyArrives(zappyInTools, names)
  const ranking = controls.ranking ?? rankingDefault
  const chave = (
    key: Exclude<keyof ParentControls, 'dailyLimitMinutes' | 'ranking'>,
    titulo: string,
    label: string,
    ligado: string,
    desligado: string,
    first = false,
  ) => (
    <LinhaDaChave
      first={first}
      titulo={titulo}
      label={label}
      frase={controls[key] ? ligado : desligado}
      on={controls[key] === true}
      disabled={ocupado}
      onChange={(on) =>
        void chaves.mudarChave(
          key,
          on,
          `${titulo}: ${on ? 'ligado' : 'desligado'}.`,
          CARTAO_DA_CHAVE[key] ?? 'limites-conversas',
        )
      }
    />
  )
  return (
    <>
      <CartaoDasChaves
        id="limites-conversas"
        aviso={chaves.aviso}
        titulo="Conversas e participação"
        parte="comunidade"
      >
        {chave(
          'aiChat',
          'Conversar com o Zappy',
          `Deixar ${name} conversar com o Zappy`,
          piloto
            ? 'A conversa também precisa da autorização em Conversa com o Zappy e da liberação da faixa.'
            : `Ligado: ${name} pode pedir ajuda ao Zappy no Estúdio e no Pensa.`,
          `Desligado: ${name} não conversa com o Zappy no Estúdio nem no Pensa.`,
          true,
        )}
        <div className="-mt-1.5 flex flex-col gap-2 pb-3 text-[0.85rem] text-muted-foreground">
          <p>As falas do Zappy dentro das aulas não dependem desta chave.</p>
          {zappyNote ? <p>{zappyNote}</p> : null}
          {/* Lote F: a regra da escola. A escola só desliga; a chave da família continua valendo
              para desligar também, nunca para ligar o que a escola desligou. */}
          {school ? (
            <div className="flex flex-col gap-2 rounded-[14px] bg-(--chao-2) p-3 text-foreground">
              <SchoolZappyState school={school} name={name} />
              {schoolTurnsZappyOff(school) && !schoolZappyUnconfirmed(school) ? (
                <p className="text-muted-foreground">
                  Você pode desligar mais coisas, nunca ligar o que a escola desligou.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
        {chave(
          'streak',
          'Ver a sequência de dias',
          `Deixar ${name} ver a sequência de dias`,
          `Ligado: ${name} vê quantos dias seguidos estudou. Falhar um dia não tira nada.`,
          `Desligado: ${name} não vê quantos dias seguidos estudou.`,
        )}
        <LinhaDaChave
          titulo="Aparecer no ranking"
          label={`Deixar ${name} aparecer no ranking`}
          frase={`${
            ranking
              ? `Ligado: o apelido de ${name} aparece no ranking do mês e na liga da semana da faixa.`
              : `Desligado: ${name} sai da lista das outras crianças, e o XP continua contando.`
          }${
            controls.ranking === null
              ? ' Enquanto você não escolher, vale o padrão pela idade: desligada até os 6 anos e ligada a partir dos 7.'
              : ''
          }`}
          on={ranking}
          disabled={ocupado}
          onChange={(on) =>
            void chaves.mudarChave(
              'ranking',
              on,
              on ? `${name} aparece no ranking.` : `${name} não aparece mais no ranking.`,
              'limites-conversas',
            )
          }
        />
        {chave(
          'clube',
          'Clube dos Criadores',
          `Deixar ${name} participar do Clube dos Criadores`,
          `Ligado: ${name} lê e reage às criações de outras crianças.`,
          `Desligado: ${name} não vê o Clube nem escreve nele. O que já escreveu continua lá.`,
        )}
      </CartaoDasChaves>
      <CartaoDasChaves
        id="limites-oficinas"
        aviso={chaves.aviso}
        titulo="Oficinas ao vivo"
        parte="aprender"
      >
        {chave(
          'liveVoice',
          'Falar no microfone',
          `Deixar ${name} falar no microfone nas oficinas`,
          `Ligado: a professora pode dar a vez de falar a ${name}.`,
          `Desligado: o microfone de ${name} fica trancado na sala.`,
          true,
        )}
        {chave(
          'liveChat',
          'Escrever no chat',
          `Deixar ${name} escrever no chat das oficinas`,
          `Ligado: ${name} pode escrever para a turma.`,
          `Desligado: ${name} lê o chat da turma, mas não envia mensagens.`,
        )}
      </CartaoDasChaves>
      <CartaoDasChaves id="limites-criar" aviso={chaves.aviso} titulo="Criar e jogar" parte="criar">
        {chave(
          'recordedVoices',
          'Gravar a própria voz nos projetos',
          `Deixar ${name} gravar a própria voz nos projetos`,
          `Ligado: as falas ficam só no projeto de ${name}. Para ditar mensagens à equipe, veja Voz para recados em Permissões.`,
          `Desligado: ${name} não grava falas para os personagens. Para ditar mensagens à equipe, veja Voz para recados em Permissões.`,
          true,
        )}
        {multiplayer ? (
          <>
            {chave(
              'multiplayerParticipate',
              'Entrar em salas de jogo de outras pessoas',
              `Deixar ${name} entrar em salas de jogo de outras pessoas`,
              'Ligado: só com convite. Quando quem chama é de outra família, você aprova antes, a não ser que vocês já sejam amigos de jogo. A conversa é só com reações prontas.',
              'Desligado.',
            )}
            {chave(
              'multiplayerHost',
              'Abrir salas de jogo',
              `Deixar ${name} abrir salas de jogo`,
              'Ligado: com os jogos que criou e com os jogos do Mural, até 4 pessoas por sala. Quem é de outra família só entra depois que o responsável dele aprova.',
              'Desligado. Ligado, até 4 pessoas por sala.',
            )}
          </>
        ) : null}
      </CartaoDasChaves>
    </>
  )
}

/** O cartão de cada chave: o aviso "salvo, com Desfazer" aparece no cartão que mudou. */
const CARTAO_DA_CHAVE: Partial<Record<keyof ParentControls, string>> = {
  liveVoice: 'limites-oficinas',
  liveChat: 'limites-oficinas',
  recordedVoices: 'limites-criar',
  multiplayerParticipate: 'limites-criar',
  multiplayerHost: 'limites-criar',
}

const ICONE_DA_PARTE = { comunidade: MessageCircle, aprender: Video, criar: Sparkles } as const

function CartaoDasChaves({
  id,
  titulo,
  parte,
  aviso,
  children,
}: {
  id: string
  titulo: string
  parte: keyof typeof ICONE_DA_PARTE
  aviso: Chaves['aviso']
  children: ReactNode
}) {
  const Icone = ICONE_DA_PARTE[parte]
  return (
    <section
      aria-labelledby={id}
      className="sz-card flex min-w-0 flex-col px-5 pt-5 pb-1.5 max-md:px-4"
    >
      <div className="mb-1 flex items-center gap-2.5">
        <span className={cn('sz-ico', `sz-parte-${parte}`)}>
          <Icone aria-hidden />
        </span>
        <h2 id={id} className="sz-h3">
          {titulo}
        </h2>
      </div>
      {children}
      <SalvoComDesfazer controle={aviso} onde={id} className="mb-3.5" />
    </section>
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
