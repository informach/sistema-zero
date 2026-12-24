'use client'
import {
  type ParentConsentReview,
  ParentConsentReviewSchema,
  type RecordConsentCommand,
} from '@sistemazero/core/consents'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { AudioLines, Check, Gamepad2, Loader2, MessageCircle, Mic } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useChaves } from '@/app/(app)/minha-familia/_components/child-limits'
import {
  errorMessage,
  readResponse,
  registrarPermissao,
} from '@/app/(app)/minha-familia/_components/consent-card'
import { PRIMARY_ACTION, SECONDARY_ACTION } from '@/app/(app)/minha-familia/_components/parent-ui'
import { useConfirmarQueEVoce } from '@/components/familia/confirmar/confirmar-dialogo'
import { schoolTurnsZappyOff, schoolZappyUnconfirmed } from '@/lib/child-school'

const escolhas = [
  [
    'social_publication',
    Gamepad2,
    'Compartilhar jogos no Mural',
    'Após a checagem, os colegas podem jogar. Você recebe um aviso e pode retirar cada jogo.',
  ],
  [
    'voice_messages',
    Mic,
    'Falar em vez de escrever',
    'O ditado vira texto. A criança confere o recado antes de enviar.',
  ],
  [
    'conversational_ai',
    MessageCircle,
    'Conversar com o Zappy',
    'O Zappy é um assistente virtual. Ele responde automaticamente e pode errar. Oriente a criança a não contar dados pessoais.',
  ],
  [
    'recordedVoices',
    AudioLines,
    'Gravar a voz dos personagens',
    'A gravação fica no projeto salvo na conta. Não é enviada ao Mural.',
  ],
] as const
type Chave = (typeof escolhas)[number][0]
type Finalidade = Exclude<Chave, 'recordedVoices'>
type Revisoes = Partial<Record<Finalidade, ParentConsentReview | null>>
export function EscolhasIniciais({
  perfil,
  nome,
  concluir,
  permissoes,
}: {
  perfil: string
  nome: string
  concluir: () => void
  permissoes: () => void
}) {
  const chaves = useChaves(perfil, nome, false, undefined)
  const dados = chaves.leitura.state === 'ok' ? chaves.leitura.value : null
  const confirmar = useConfirmarQueEVoce()
  const [revisoes, receber] = useState<Revisoes>({})
  const [novaLeitura, reler] = useState(0)
  const [selecionadas, mudar] = useState<Partial<Record<Chave, string>>>({})
  const [gravadas, marcar] = useState<Partial<Record<Chave, boolean>>>({})
  const [erro, avisar] = useState('')
  const [ocupado, ocupar] = useState(false)
  const vida = useRef<AbortController | null>(null)
  const salvando = useRef(false)
  const operacoes = useRef<Partial<Record<Finalidade, RecordConsentCommand>>>({})
  useLearningRequestInstance(`cadastro-permissoes:${perfil}`, () => {
    vida.current?.abort()
    avisar('A sessão mudou. Abra Permissões para conferir as escolhas.')
  })
  useEffect(() => {
    if (novaLeitura) operacoes.current = {}
    const ctrl = new AbortController()
    vida.current = ctrl
    for (const [key] of escolhas) {
      if (key === 'recordedVoices') continue
      void sessionFetch(
        '/api/familia/children/' +
          encodeURIComponent(perfil) +
          '/consents?purpose=' +
          key +
          '&contextKind=platform',
        { cache: 'no-store', signal: ctrl.signal },
      )
        .then(readResponse)
        .then((body) => {
          const r = ParentConsentReviewSchema.parse(body)
          if (
            r.selection.profileId !== perfil ||
            r.selection.purpose !== key ||
            r.selection.context.kind !== 'platform'
          )
            throw Error()
          if (!ctrl.signal.aborted) receber((prev) => ({ ...prev, [key]: r }))
        })
        .catch(() => {
          if (!ctrl.signal.aborted) receber((prev) => ({ ...prev, [key]: null }))
        })
    }
    return () => ctrl.abort()
  }, [perfil, novaLeitura])
  function opcao(k: Chave) {
    const ia = k === 'conversational_ai'
    const r = k === 'recordedVoices' ? undefined : revisoes[k]
    const termo = !!r?.policy
    const ativa =
      k === 'recordedVoices'
        ? !!dados?.controls.recordedVoices
        : ia
          ? !!dados?.controls.aiChat && (!termo || r?.effective.state === 'allowed')
          : r?.effective.state === 'allowed'
    const precisaTermo =
      k !== 'recordedVoices' && (!ia || termo) && r?.effective.state !== 'allowed'
    const lendo = (k !== 'recordedVoices' && r === undefined) || chaves.leitura.state === 'lendo'
    const restrita =
      ia &&
      (dados?.zappyInTools === false ||
        (dados?.school &&
          (schoolTurnsZappyOff(dados.school) || schoolZappyUnconfirmed(dados.school))))
    const indisponivel =
      !dados ||
      restrita ||
      (k !== 'recordedVoices' &&
        (!r ||
          r.effective.state === 'denied' ||
          r.effective.state === 'temporarily_unavailable' ||
          r.ownDecision?.decision === 'withdraw' ||
          r.ownDecision?.decision === 'deny' ||
          (precisaTermo &&
            (!r.policy ||
              (!r.canAllow && !(r.reauthenticationRequired && r.custody === 'family_account')) ||
              r.versionChange ||
              r.ownDecision))))
    const motivo =
      ia && restrita
        ? dados?.zappyInTools === false
          ? 'A conversa ainda não está disponível nesta faixa. As falas prontas continuam disponíveis.'
          : 'A escola restringe a conversa ou ainda não confirmou a regra.'
        : null
    const salvo =
      !!gravadas[k] ||
      (ativa &&
        !restrita &&
        r?.effective.state !== 'denied' &&
        r?.ownDecision?.decision !== 'withdraw')
    const versao = r?.policy?.id ?? 'controle'
    const ligar = !lendo && !indisponivel && !salvo
    return {
      r,
      precisaTermo,
      lendo,
      indisponivel,
      motivo,
      salvo,
      ligar,
      versao,
      marcado: salvo || (ligar && selecionadas[k] === versao),
    }
  }
  async function salvar() {
    const signal = vida.current?.signal
    if (!signal || signal.aborted || salvando.current) return
    const habilitar = escolhas.map(([k]) => k).filter((k) => opcao(k).ligar && opcao(k).marcado)
    if (habilitar.some((k) => opcao(k).precisaTermo && opcao(k).r?.reauthenticationRequired)) {
      confirmar.pedir({ tipo: 'mudar-autorizacao', crianca: nome }, () => {
        receber({})
        avisar('Identidade confirmada. Confira as opções e salve para continuar.')
        reler((n) => n + 1)
      })
      return
    }
    salvando.current = true
    ocupar(true)
    avisar('')
    try {
      for (const k of habilitar) {
        const { r, precisaTermo } = opcao(k)
        if (k === 'recordedVoices' || !precisaTermo || !r?.policy) continue
        operacoes.current[k] ??= {
          ...r.selection,
          requestId: crypto.randomUUID(),
          policyId: r.policy.id,
          decision: 'allow',
          replacesDecisionId: null,
          expectedSequence: 0,
        }
        await registrarPermissao(operacoes.current[k], signal)
        if (k !== 'conversational_ai') marcar((prev) => ({ ...prev, [k]: true }))
      }
      signal.throwIfAborted()
      const ia = habilitar.includes('conversational_ai')
      const voz = habilitar.includes('recordedVoices')
      if (
        (ia || voz) &&
        !(await chaves.salvar(
          { ...(ia && { aiChat: true }), ...(voz && { recordedVoices: true }) },
          voz ? 'recordedVoices' : 'aiChat',
        ))
      ) {
        avisar('O perfil foi criado. Confira os controles de voz e Zappy e tente novamente.')
        return
      }
      if (!signal.aborted) concluir()
    } catch (e) {
      if (!signal.aborted) avisar(`O perfil foi criado. ${errorMessage(e)}`)
    } finally {
      salvando.current = false
      if (!signal.aborted) ocupar(false)
    }
  }
  return (
    <section className="grid gap-4">
      <p className="flex items-center gap-2 font-bold text-emerald-800">
        <Check aria-hidden size={20} />
        Perfil criado
      </p>
      <h2 className="sz-h2 break-words">Como {nome} vai participar?</h2>
      <p>
        {nome} já pode aprender, ouvir o Zappy e criar jogos em particular. Escolha o que mais quer
        liberar agora. Você pode mudar de ideia em Minha família → Permissões.
      </p>
      {escolhas.map(([key, Icon, titulo, texto]) => {
        const o = opcao(key)
        return (
          <div
            key={key}
            className="rounded-[18px] border border-border bg-card p-4 shadow-(--sombra-cartao)"
          >
            <button
              type="button"
              role="switch"
              aria-label={titulo}
              aria-checked={o.marcado}
              disabled={!o.ligar || ocupado}
              className="flex min-h-11 w-full items-center gap-3 text-left font-extrabold"
              onClick={() =>
                mudar((prev) => ({ ...prev, [key]: o.marcado ? undefined : o.versao }))
              }
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted">
                <Icon aria-hidden size={22} />
              </span>
              <span className="min-w-0 flex-1">{titulo}</span>
              <span
                aria-hidden
                className={
                  'flex h-7 w-12 shrink-0 items-center rounded-full p-1 ' +
                  (o.marcado ? 'justify-end bg-primary' : 'justify-start bg-slate-500')
                }
              >
                <span className="size-5 rounded-full bg-white shadow-sm" />
              </span>
            </button>
            <p className="mt-2 text-sm">{texto}</p>
            {o.lendo ? (
              <span className="text-sm">Conferindo…</span>
            ) : o.salvo ? (
              <p className="mt-2 text-sm font-bold">
                Já autorizado. Você pode mudar em Permissões.
              </p>
            ) : o.indisponivel ? (
              <p className="mt-2 text-sm">
                {o.motivo ?? 'Confira a disponibilidade e as decisões anteriores em Permissões.'}
              </p>
            ) : o.r?.policy && o.precisaTermo ? (
              <details className="mt-2 text-sm" open={o.marcado}>
                <summary className="cursor-pointer font-bold">O que estou autorizando</summary>
                <p className="mt-2 whitespace-pre-line">{o.r.policy.textBody}</p>
              </details>
            ) : null}
          </div>
        )
      })}
      {erro ? <p role="alert">{erro}</p> : null}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={ocupado || escolhas.some(([k]) => opcao(k).lendo)}
          className={PRIMARY_ACTION}
          onClick={() => void salvar()}
        >
          {ocupado ? <Loader2 className="animate-spin" aria-hidden /> : null}Salvar e continuar
        </button>
        <button type="button" disabled={ocupado} className={SECONDARY_ACTION} onClick={permissoes}>
          Abrir Permissões
        </button>
      </div>
      {confirmar.dialogo}
    </section>
  )
}
