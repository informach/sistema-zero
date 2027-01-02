'use client'

import {
  type ParentConsentOverview,
  type ParentConsentOverviewItem,
  type ParentConsentReview,
  ParentConsentReviewSchema,
  type RecordConsentCommand,
} from '@sistemazero/core/consents'
import type { ParentControlsPatch } from '@sistemazero/core/parent-controls'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { AudioLines, Headphones, MessageCircle, Mic, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Chaves } from '@/app/(app)/minha-familia/_components/child-limits'
import {
  errorMessage,
  readResponse,
  registrarPermissao,
} from '@/app/(app)/minha-familia/_components/consent-card'
import { BotaoDeAbertura } from '@/components/familia/botao-de-abertura'
import { ChildAvatar, useChildTone } from '@/components/familia/child-tone'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { schoolTurnsZappyOff, schoolZappyUnconfirmed } from '@/lib/child-school'
import type { ControlesDaCrianca, CriancaPagina } from '@/lib/crianca-data'
import type { Read } from '@/lib/home-data'
import { profileAgeOn } from '@/lib/profile-age'
import { usePilotoDaFamilia } from './piloto-da-familia'

type Props = {
  pagina: CriancaPagina
  chaves: Chaves
  visao: Read<ParentConsentOverview>
  reler: () => Promise<void>
  decidir: (item: ParentConsentOverviewItem) => void
}

export function InicioPermissoes(props: Props) {
  const {
    pagina: { crianca, hoje },
    chaves,
  } = props
  const [aberto, abrir] = useState(false)
  const [salvo, avisar] = useState(false)
  useEffect(() => {
    if (chaves.leitura.state !== 'ok' || window.location.hash !== '#voz-e-zappy') return
    window.history.replaceState(
      window.history.state,
      '',
      window.location.pathname + window.location.search,
    )
    abrir(true)
  }, [chaves.leitura.state])
  const piloto = usePilotoDaFamilia()
  const idade = profileAgeOn(crianca.birthDate, hoje)
  return (
    <section
      aria-labelledby="titulo-permissoes"
      className="sz-card flex flex-col gap-4 p-5 max-md:p-4"
    >
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-[18px] bg-(--parte-suave)">
          <Headphones aria-hidden className="size-7" />
        </span>
        <div className="min-w-0 flex-[1_1_16rem]">
          <h2 id="titulo-permissoes" className="sz-h2 [overflow-wrap:anywhere]">
            Voz e participação de {crianca.name}
          </h2>
          <p className="mt-1 text-[0.9rem]">
            Para ouvir as aulas, criar em particular e pedir ajuda por escrito, não é preciso usar o
            microfone.
          </p>
        </div>
        {chaves.leitura.state === 'ok' ? (
          <BotaoDeAbertura
            aviso="Abrindo as opções de voz e do Zappy…"
            className="sz-btn min-h-11 gap-2 max-sm:w-full"
            onAbrir={() => {
              avisar(false)
              abrir(true)
            }}
            disabled={chaves.saving !== null}
          >
            <SlidersHorizontal className="size-5" aria-hidden />
            Voz e Zappy
          </BotaoDeAbertura>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-border border-t pt-3">
        <p className="min-w-0 flex-[1_1_15rem] text-[0.9rem] text-muted-foreground">
          {piloto
            ? 'Uma autorização vale para novos jogos que passarem pela checagem. Veja os avisos na aba Semana. Você pode retirar um jogo do Mural ou pausar novas publicações aqui em Permissões.'
            : idade === null
              ? 'No Mural, até 12 anos você aprova cada versão. Dos 13 aos 17, você recebe avisos e decide quando há dúvida sobre dados pessoais.'
              : idade < 13
                ? 'No Mural, você autoriza a participação e aprova cada versão antes da publicação.'
                : idade < 18
                  ? 'Depois da sua autorização inicial, você recebe avisos na aba Semana. Se houver dúvida sobre dados pessoais, pedimos sua decisão antes de publicar.'
                  : 'O Mural continua sujeito à moderação.'}
        </p>
        <a href="#tempo-e-aparelhos" className="sz-btn-outline min-h-11 text-sm">
          Tempo e aparelhos
        </a>
      </div>
      {salvo ? (
        <p role="status" className="sz-flat bg-(--sucesso-tint) p-3">
          Escolhas salvas para {crianca.name}.
        </p>
      ) : null}
      {aberto && chaves.leitura.state === 'ok' ? (
        <Escolhas
          {...props}
          dados={chaves.leitura.value}
          fechar={(sucesso) => {
            avisar(sucesso)
            abrir(false)
          }}
        />
      ) : null}
    </section>
  )
}

function Escolhas({
  pagina: { crianca },
  chaves,
  visao,
  reler,
  decidir,
  dados,
  fechar,
}: Props & { dados: ControlesDaCrianca; fechar: (sucesso: boolean) => void }) {
  const tone = useChildTone(crianca.band)
  const piloto = usePilotoDaFamilia()
  const [ai, setAi] = useState(dados.controls.aiChat)
  const [gravar, setGravar] = useState(dados.controls.recordedVoices)
  const [ditar, setDitar] = useState(false)
  const [texto, setTexto] = useState<ParentConsentReview | null>(null)
  const [erroVoz, setErroVoz] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [vozSalva, setVozSalva] = useState(false)
  const enviando = useRef(false)
  const operacao = useRef<RecordConsentCommand | null>(null)
  const vida = useRef<AbortController | null>(null)
  const itens =
    visao.state === 'ok' ? visao.value.items.filter((item) => item.context.kind === 'platform') : []
  const voz = itens.find((item) => item.purpose === 'voice_messages')
  const zappy = itens.find((item) => item.purpose === 'conversational_ai')
  const escola = dados.school
  const escolaBloqueia = escola && (schoolTurnsZappyOff(escola) || schoolZappyUnconfirmed(escola))
  const precisaAceite = piloto && zappy?.state !== 'allowed'
  const impedimento = escolaBloqueia
    ? 'A escola restringe a conversa ou ainda não confirmou a regra.'
    : dados.zappyInTools === false
      ? 'A conversa ainda não está disponível nesta faixa.'
      : precisaAceite || zappy?.state === 'denied' || zappy?.state === 'withdrawn'
        ? 'Veja a decisão em Conversa com o Zappy.'
        : null
  const [consultando, setConsultando] = useState(false)
  const podeLer = voz?.state === 'pending' && !voz.versionChanged && !vozSalva
  useLearningRequestInstance(`permissoes:${crianca.id}`, () => {
    vida.current?.abort()
    fechar(false)
  })
  useEffect(() => {
    const ctrl = new AbortController()
    vida.current = ctrl
    return () => ctrl.abort()
  }, [])
  useEffect(() => {
    const ctrl = new AbortController()
    setTexto(null)
    setErroVoz('')
    setDitar(false)
    if (podeLer) {
      void sessionFetch(
        `/api/familia/children/${crianca.id}/consents?purpose=voice_messages&contextKind=platform`,
        { cache: 'no-store', signal: ctrl.signal },
      )
        .then(readResponse)
        .then((body) => {
          const review = ParentConsentReviewSchema.parse(body)
          if (ctrl.signal.aborted) return
          if (
            review.selection.profileId !== crianca.id ||
            review.selection.context.kind !== 'platform' ||
            review.selection.purpose !== 'voice_messages' ||
            !review.canAllow ||
            review.reauthenticationRequired ||
            review.versionChange ||
            review.ownDecision ||
            !review.policy
          )
            throw Error()
          setTexto(review)
        })
        .catch(() => {
          if (!ctrl.signal.aborted)
            setErroVoz('Abra Voz para recados em Permissões para conferir a decisão.')
        })
    }
    return () => ctrl.abort()
  }, [crianca.id, podeLer])
  const mudarIA = ai !== dados.controls.aiChat
  const mudarVoz = gravar !== dados.controls.recordedVoices
  const liberarDitado = ditar && !vozSalva && podeLer && texto?.policy
  async function salvar() {
    const signal = vida.current?.signal
    if (!signal || signal.aborted || enviando.current || chaves.saving !== null) return
    enviando.current = true
    setSalvando(true)
    setErro('')
    try {
      // Uma confirmação, registros independentes. Não repita o aceite se o segundo serviço falhar.
      if (liberarDitado && texto?.policy) {
        operacao.current ??= {
          ...texto.selection,
          requestId: crypto.randomUUID(),
          policyId: texto.policy.id,
          decision: 'allow',
          replacesDecisionId: null,
          expectedSequence: 0,
        }
        await registrarPermissao(operacao.current, signal)
        setVozSalva(true)
        void reler()
      }
      signal.throwIfAborted()
      const patch: ParentControlsPatch = {
        ...(mudarIA && !impedimento ? { aiChat: ai } : {}),
        ...(mudarVoz ? { recordedVoices: gravar } : {}),
      }
      if (
        Object.keys(patch).length &&
        !(await chaves.salvar(patch, mudarVoz ? 'recordedVoices' : 'aiChat'))
      ) {
        setErro('Não foi possível salvar os controles. Confira as escolhas e tente novamente.')
        return
      }
      if (!signal.aborted) fechar(true)
    } catch (e) {
      if (!signal.aborted) setErro(errorMessage(e))
    } finally {
      enviando.current = false
      if (!signal.aborted) setSalvando(false)
    }
  }
  const dispensar = () => {
    if (!enviando.current) fechar(false)
  }
  const opcao = (
    Icon: typeof Mic,
    titulo: string,
    descricao: string,
    on: boolean,
    marcar: (value: boolean) => void,
    bloqueado = false,
  ) => (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-(--parte-suave)">
        <Icon aria-hidden className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <b>{titulo}</b>
        <span className="text-[0.9rem] text-muted-foreground">{descricao}</span>
      </span>
      <input
        type="checkbox"
        className="mt-2 size-5 shrink-0 accent-primary"
        checked={on}
        disabled={bloqueado || salvando}
        onChange={(e) => marcar(e.target.checked)}
      />
    </label>
  )
  return (
    <MesaDialogo
      open
      wide
      tinted
      title={`Voz e Zappy de ${crianca.name}`}
      style={tone}
      icon={<ChildAvatar {...crianca} />}
      onClose={dispensar}
      closeLabel="Fechar janela"
      footer={
        <>
          <button
            type="button"
            className="sz-btn-outline min-h-11"
            onClick={dispensar}
            disabled={salvando}
          >
            Fechar
          </button>
          <button
            type="button"
            className="sz-btn min-h-11"
            disabled={salvando || consultando || (!mudarIA && !mudarVoz && !liberarDitado)}
            onClick={() => void salvar()}
          >
            {salvando ? 'Salvando…' : 'Salvar escolhas'}
          </button>
        </>
      }
    >
      <p>As falas prontas do Zappy continuam disponíveis, mesmo com todas as opções desligadas.</p>
      <div className="divide-y divide-border">
        <div>
          {opcao(
            Mic,
            'Falar em vez de escrever',
            vozSalva
              ? 'Ditado autorizado para recados.'
              : voz?.state === 'allowed'
                ? 'Ditado autorizado para recados.'
                : podeLer
                  ? erroVoz ||
                    (texto
                      ? 'Ao marcar, você aceita o uso descrito abaixo.'
                      : 'Conferindo o texto da autorização…')
                  : voz
                    ? 'Confira a decisão antes de alterar o ditado.'
                    : visao.state === 'ok'
                      ? 'O ditado para recados ainda não está disponível. Falta publicar o texto de autorização.'
                      : 'Não foi possível consultar a permissão do ditado.',
            vozSalva || voz?.state === 'allowed' || ditar,
            setDitar,
            !texto || !podeLer || vozSalva,
          )}
          {!voz && !vozSalva ? (
            <button
              type="button"
              className="sz-btn-outline mb-4 min-h-11 text-sm"
              disabled={salvando || consultando}
              onClick={async () => {
                setConsultando(true)
                try {
                  await reler()
                } finally {
                  setConsultando(false)
                }
              }}
            >
              {consultando ? 'Consultando…' : 'Consultar ditado novamente'}
            </button>
          ) : null}
          {voz && !vozSalva && (!podeLer || erroVoz) ? (
            <button
              type="button"
              className="sz-btn-outline mb-4 min-h-11 text-sm"
              disabled={salvando || mudarIA || mudarVoz}
              onClick={() => {
                fechar(false)
                decidir(voz)
              }}
            >
              Ver Voz para recados
            </button>
          ) : null}
          {texto?.policy && podeLer && !vozSalva ? (
            <p className="mb-4 rounded-[14px] bg-(--chao-2) p-4 text-[0.9rem] leading-relaxed [overflow-wrap:anywhere]">
              {texto.policy.textBody}
            </p>
          ) : null}
        </div>
        {opcao(
          MessageCircle,
          'Conversar com o Zappy',
          impedimento ?? 'Pedir dicas ao Zappy no Estúdio e no Pensa.',
          piloto ? ai && !impedimento : ai,
          setAi,
          !!impedimento,
        )}
        {precisaAceite && zappy && !escolaBloqueia && dados.zappyInTools === true ? (
          <button
            type="button"
            className="sz-btn-outline mb-4 min-h-11 text-sm"
            disabled={salvando || mudarVoz || !!liberarDitado}
            onClick={() => {
              fechar(false)
              decidir(zappy)
            }}
          >
            Ver autorização da conversa
          </button>
        ) : null}
        {opcao(
          AudioLines,
          'Gravar a voz dos personagens',
          'O áudio fica no projeto, inclusive na cópia salva na conta. É diferente de ditar recados.',
          gravar,
          setGravar,
        )}
      </div>
      {erro ? (
        <p className="sz-flat p-3" role="alert">
          {erro}
        </p>
      ) : null}
    </MesaDialogo>
  )
}
