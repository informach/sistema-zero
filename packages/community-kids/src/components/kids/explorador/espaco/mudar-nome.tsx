'use client'

import {
  type EditLearnerProfileDetailsCommand,
  type LearnerProfileDetails,
  LearnerProfileDetailsReceiptSchema,
  LearnerProfileDetailsSchema,
} from '@sistemazero/core/family-identity'
import {
  BotaoDoExplorador,
  JanelaDoExplorador,
} from '@sistemazero/member-shell/components/cosmetics/explorador/pecas'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { Check, Lightbulb, Pencil, RefreshCw, ShieldCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { apiGet, apiSend } from '@/lib/api'
import { KidsAvatar } from '../../kids-avatar'

const ROTA = '/api/study/profile'
const LIMITE = 40
const NAO_GUARDOU = 'Não guardou agora. Tente de novo.'
/** O que mudou por fora (a versão do perfil ou a sessão): só abrindo de novo com o dado atual. */
const MUDOU = new Set([
  'PROFILE_DETAILS_VERSION_CONFLICT',
  'GUARDIAN_VERSION_CONFLICT',
  'PROFILE_DETAILS_REQUEST_CONFLICT',
  'SESSION_CHANGED',
  'UNAUTHORIZED',
  'STUDY_ACCESS_REQUIRED',
])

const juntar = (valor: string) => valor.trim().replace(/\s+/g, ' ')

/**
 * O motivo de um apelido não servir, na frase da prancha ApelidoErro. O limite (2 a 40 letras) é o
 * do servidor; quatro palavras ou mais são nome e sobrenome, não apelido.
 */
export function problemaDoApelido(valor: string): string | null {
  const apelido = juntar(valor)
  if (apelido.length < 2) return 'Escreva pelo menos 2 letras.'
  if (apelido.length > LIMITE || apelido.split(' ').length > 3)
    return 'Use só o apelido, sem o sobrenome.'
  return null
}

/**
 * "Mudar meu nome" do Explorador (pranchas MudarNome e ApelidoErro): só o apelido, numa pergunta. O
 * telefone e o nome completo ficam com a família. Grava pela mesma rota do perfil (com a versão do
 * que foi lido e o recibo conferido).
 */
export function MudarNomeBotao({
  profileId,
  fotoDoAvatar,
  voz,
}: {
  profileId: string
  fotoDoAvatar: string | null
  voz: boolean
}) {
  const [aberta, setAberta] = useState(false)
  return (
    <>
      <BotaoDoExplorador icone={Pencil} className="max-sm:w-full" onClick={() => setAberta(true)}>
        Mudar meu nome
      </BotaoDoExplorador>
      {aberta ? (
        <MudarNome
          key={profileId}
          profileId={profileId}
          fotoDoAvatar={fotoDoAvatar}
          voz={voz}
          onFechar={() => setAberta(false)}
        />
      ) : null}
    </>
  )
}

function MudarNome({
  profileId,
  fotoDoAvatar,
  voz,
  onFechar,
}: {
  profileId: string
  fotoDoAvatar: string | null
  voz: boolean
  onFechar: () => void
}) {
  const router = useRouter()
  const [atual, setAtual] = useState<LearnerProfileDetails | null>(null)
  const [leitura, setLeitura] = useState<'lendo' | 'pronta' | 'falhou'>('lendo')
  const [vez, setVez] = useState(0)
  const [apelido, setApelido] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [reabrir, setReabrir] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [falando, setFalando] = useState(false)
  const vida = useRef<AbortController | null>(null)
  const tentativa = useRef<{ chave: string; comando: EditLearnerProfileDetailsCommand } | null>(
    null,
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: `vez` é o "abrir de novo".
  useEffect(() => {
    const controle = new AbortController()
    vida.current = controle
    tentativa.current = null
    setLeitura('lendo')
    setErro(null)
    setReabrir(false)
    apiGet<unknown>(ROTA, undefined, { signal: controle.signal })
      .then((corpo) => {
        if (controle.signal.aborted) return
        const lido = LearnerProfileDetailsSchema.safeParse(corpo)
        if (!lido.success || lido.data.profileId !== profileId) {
          setLeitura('falhou')
          return
        }
        setAtual(lido.data)
        setApelido(lido.data.publicNickname ?? '')
        setLeitura('pronta')
      })
      .catch(() => {
        if (!controle.signal.aborted) setLeitura('falhou')
      })
    return () => controle.abort()
  }, [profileId, vez])

  async function guardar(evento: React.FormEvent) {
    evento.preventDefault()
    if (guardando || falando || !atual) return
    if (reabrir) {
      setVez((valor) => valor + 1)
      return
    }
    const novo = juntar(apelido)
    const problema = problemaDoApelido(novo)
    if (problema) {
      setErro(problema)
      return
    }
    if (novo === juntar(atual.publicNickname ?? '')) {
      onFechar()
      return
    }
    const chave = `${atual.detailsVersion}:${atual.authorizationVersion}:${novo}`
    if (tentativa.current?.chave !== chave)
      tentativa.current = {
        chave,
        comando: {
          requestId: crypto.randomUUID(),
          expectedDetailsVersion: atual.detailsVersion,
          expectedAuthorizationVersion: atual.authorizationVersion,
          changes: { publicNickname: novo },
        },
      }
    const comando = tentativa.current.comando
    const controle = vida.current
    if (!controle || controle.signal.aborted) return
    setGuardando(true)
    setErro(null)
    try {
      const corpo = await apiSend<unknown>(ROTA, 'PATCH', comando, undefined, {
        signal: controle.signal,
      })
      if (controle.signal.aborted) return
      const recibo = LearnerProfileDetailsReceiptSchema.safeParse(corpo)
      if (
        !recibo.success ||
        recibo.data.profileId !== profileId ||
        recibo.data.requestId !== comando.requestId ||
        recibo.data.detailsVersion !== comando.expectedDetailsVersion + 1
      )
        throw new Error('Recibo não confirmado')
      toast.success('Seu nome mudou!')
      router.refresh()
      onFechar()
    } catch (causa) {
      if (controle.signal.aborted) return
      const codigo =
        causa && typeof causa === 'object' && 'code' in causa ? String(causa.code) : null
      setReabrir(codigo !== null && MUDOU.has(codigo))
      setErro(NAO_GUARDOU)
    } finally {
      if (!controle.signal.aborted) setGuardando(false)
    }
  }

  const naoServe = erro !== null && erro !== NAO_GUARDOU
  return (
    <JanelaDoExplorador
      aberta
      onFechar={onFechar}
      largura="max-w-[42.5rem]"
      pose="thinking"
      figura={
        naoServe ? undefined : (
          <KidsAvatar
            photoUrl={fotoDoAvatar}
            size="xl"
            label="Meu personagem"
            className="size-23"
          />
        )
      }
      titulo={naoServe ? 'Escolha outro apelido.' : 'Como você quer ser chamado?'}
      frases={
        naoServe
          ? ['Escolha outro apelido.', erro ?? '']
          : ['Como você quer ser chamado?', 'Use só o apelido, sem o sobrenome.']
      }
    >
      {leitura === 'lendo' ? (
        <EsperaDaFaixa ferramenta="personagem" lugar="linha" frase="Buscando o seu nome" />
      ) : leitura === 'falhou' ? (
        <div className="flex flex-col items-start gap-4">
          <p role="alert" className="m-0 font-extrabold text-xl">
            O seu nome não veio agora.
          </p>
          <BotaoDoExplorador
            cor="verde"
            icone={RefreshCw}
            onClick={() => setVez((valor) => valor + 1)}
          >
            Tentar de novo
          </BotaoDoExplorador>
        </div>
      ) : (
        <form onSubmit={guardar} noValidate className="flex flex-col gap-5">
          <div className="flex flex-col gap-2.5">
            <label htmlFor="meu-apelido" className="font-black text-xl">
              Meu apelido
            </label>
            <div className="flex flex-wrap items-start gap-3">
              <input
                id="meu-apelido"
                value={apelido}
                maxLength={LIMITE}
                autoComplete="off"
                disabled={guardando}
                aria-invalid={naoServe}
                aria-describedby={erro ? 'meu-apelido-erro' : 'meu-apelido-dica'}
                onChange={(evento) => {
                  setApelido(evento.target.value)
                  setErro(null)
                }}
                className="min-h-18 min-w-0 flex-1 basis-60 rounded-[1.25rem] bg-white px-5 font-extrabold text-2xl shadow-[inset_0_0_0_3px_var(--sz-action)] outline-none focus-visible:shadow-[inset_0_0_0_5px_var(--sz-action)] aria-invalid:bg-[#fffaf0] aria-invalid:shadow-[inset_0_0_0_4px_#b55a00] md:text-3xl"
              />
              {voz ? (
                <VoiceInputButton
                  viewerId={profileId}
                  context="O apelido da criança"
                  value={apelido}
                  maxLength={LIMITE}
                  disabled={guardando}
                  onChange={(valor) => {
                    setApelido(valor)
                    setErro(null)
                  }}
                  onSpoken={() => {}}
                  onBusyChange={setFalando}
                  className="[&_button]:min-h-16 [&_button]:px-5 [&_button]:text-lg"
                />
              ) : null}
            </div>
          </div>
          {erro ? (
            <p
              id="meu-apelido-erro"
              role="alert"
              className="m-0 flex items-center gap-3 rounded-[1.125rem] bg-[#fff3c4] px-4.5 py-3.5 font-black text-[#5b3a00] text-xl"
            >
              <Lightbulb className="size-7 shrink-0" strokeWidth={2.6} aria-hidden />
              {erro}
            </p>
          ) : (
            <p
              id="meu-apelido-dica"
              className="m-0 flex items-center gap-3 font-extrabold text-[1.1875rem]"
            >
              <ShieldCheck
                className="size-6.5 shrink-0 text-(--sz-green)"
                strokeWidth={2.6}
                aria-hidden
              />
              Use só o apelido, sem o sobrenome.
            </p>
          )}
          <BotaoDoExplorador
            type="submit"
            cor="verde"
            icone={reabrir ? RefreshCw : Check}
            disabled={guardando || falando}
            className="fx-botao--g w-full"
          >
            {reabrir ? 'Tentar de novo' : 'Guardar'}
          </BotaoDoExplorador>
        </form>
      )}
    </JanelaDoExplorador>
  )
}
