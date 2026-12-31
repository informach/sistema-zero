'use client'

import {
  type EditLearnerProfileDetailsCommand,
  type LearnerProfileDetails,
  LearnerProfileDetailsReceiptSchema,
  LearnerProfileDetailsSchema,
} from '@sistemazero/core/family-identity'
import {
  AvisoDeFalha,
  Botao,
  BotaoDeAbertura,
  Campo,
  EsperaCurta,
  Janela,
} from '@sistemazero/member-shell/components/kids'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { Pencil } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { apiGet, apiSend } from '@/lib/api'
import { KidsAvatar } from '../kids-avatar'
import { useCrianca, useFaixa, useJovem } from '../moldura/faixa'

const ROTA = '/api/study/profile'
const LIMITE = 40
const PERGUNTA = 'Como a gente chama você?'
const SO_O_APELIDO = 'Use só o apelido, sem o sobrenome.'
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
 * O motivo de um apelido não servir. O limite (2 a 40 letras) é o do servidor; quatro palavras ou
 * mais são nome e sobrenome, não apelido.
 */
export function problemaDoApelido(valor: string): string | null {
  const apelido = juntar(valor)
  if (apelido.length < 2) return 'Escreva pelo menos 2 letras.'
  return apelido.length > LIMITE || apelido.split(' ').length > 3 ? SO_O_APELIDO : null
}

/** O que a pessoa mudou de verdade. O telefone vazio é apagado. */
function mudancas(atual: LearnerProfileDetails, apelido: string, telefone: string | null) {
  const novo = juntar(apelido)
  const numero = telefone?.trim() || null
  return {
    ...(novo === juntar(atual.publicNickname ?? '') ? {} : { publicNickname: novo }),
    ...(telefone === null || numero === (atual.whatsapp ?? null) ? {} : { whatsapp: numero }),
  }
}

interface Props {
  profileId: string
  foto: string | null
  /** A fala ligada pela família: só na Faísca e no Explorador. */
  voz: boolean
}

/** "Mudar meu nome": o apelido e, do Construtor em diante, o telefone, que é opcional. */
export function MudarNome({ rotulo = 'Mudar meu nome', ...props }: Props & { rotulo?: string }) {
  const [aberta, setAberta] = useState(false)
  return (
    <>
      <Botao papel="outro" icone={Pencil} como={BotaoDeAbertura} onAbrir={() => setAberta(true)}>
        {rotulo}
      </Botao>
      {aberta ? (
        <JanelaDoNome key={props.profileId} {...props} onFechar={() => setAberta(false)} />
      ) : null}
    </>
  )
}

function JanelaDoNome({ profileId, foto, voz, onFechar }: Props & { onFechar: () => void }) {
  const router = useRouter()
  const faixa = useFaixa()
  const crianca = useCrianca()
  const jovem = useJovem()
  const formulario = useId()
  const [atual, setAtual] = useState<LearnerProfileDetails | null>(null)
  const [leitura, setLeitura] = useState<'lendo' | 'pronta' | 'falhou'>('lendo')
  const [vez, setVez] = useState(0)
  const [apelido, setApelido] = useState('')
  const [telefone, setTelefone] = useState('')
  const [problema, setProblema] = useState<string | null>(null)
  const [falha, setFalha] = useState<'tentar' | 'reabrir' | null>(null)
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
    setProblema(null)
    setFalha(null)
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
        setTelefone(lido.data.whatsapp ?? '')
        setLeitura('pronta')
      })
      .catch(() => {
        if (!controle.signal.aborted) setLeitura('falhou')
      })
    return () => controle.abort()
  }, [profileId, vez])

  const deNovo = () => setVez((valor) => valor + 1)

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    if (guardando || falando || !atual) return
    const changes = mudancas(atual, apelido, crianca ? null : telefone)
    if (changes.publicNickname !== undefined) {
      const motivo = problemaDoApelido(apelido)
      if (motivo) {
        setProblema(motivo)
        return
      }
    }
    if (!Object.keys(changes).length) {
      onFechar()
      return
    }
    const chave = JSON.stringify([atual.detailsVersion, atual.authorizationVersion, changes])
    if (tentativa.current?.chave !== chave)
      tentativa.current = {
        chave,
        comando: {
          requestId: crypto.randomUUID(),
          expectedDetailsVersion: atual.detailsVersion,
          expectedAuthorizationVersion: atual.authorizationVersion,
          changes,
        },
      }
    const { comando } = tentativa.current
    const controle = vida.current
    if (!controle || controle.signal.aborted) return
    setGuardando(true)
    setFalha(null)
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
      toast.success(changes.publicNickname === undefined ? 'Guardado!' : 'Seu nome mudou!')
      router.refresh()
      onFechar()
    } catch (causa) {
      if (controle.signal.aborted) return
      const codigo = causa && typeof causa === 'object' && 'code' in causa ? String(causa.code) : ''
      setFalha(MUDOU.has(codigo) ? 'reabrir' : 'tentar')
    } finally {
      if (!controle.signal.aborted) setGuardando(false)
    }
  }

  const titulo = !problema
    ? PERGUNTA
    : faixa === 'faisca'
      ? 'Esse nome não dá. Vamos escolher outro?'
      : 'Vamos escolher outro apelido?'
  return (
    <Janela
      titulo={titulo}
      figura={
        jovem || problema ? undefined : (
          <KidsAvatar photoUrl={foto} size="xl" label="Meu personagem" />
        )
      }
      pose={problema && !jovem ? 'thinking' : undefined}
      ouvir={[titulo, SO_O_APELIDO]}
      presa={guardando}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          {leitura === 'falhou' || falha === 'reabrir' ? (
            <Botao papel="denovo" onClick={deNovo}>
              Tentar de novo
            </Botao>
          ) : (
            <Botao
              papel="terminar"
              type="submit"
              form={formulario}
              disabled={leitura !== 'pronta' || falando}
              ocupado={guardando ? 'Guardando' : false}
            >
              Guardar
            </Botao>
          )}
          <Botao papel="outro" icone={null} onClick={fechar} disabled={guardando}>
            Agora não
          </Botao>
        </>
      )}
    >
      {leitura === 'lendo' ? (
        <EsperaCurta>Buscando o seu nome</EsperaCurta>
      ) : leitura === 'falhou' ? (
        <AvisoDeFalha>O seu nome não veio agora.</AvisoDeFalha>
      ) : (
        <form
          id={formulario}
          onSubmit={guardar}
          noValidate
          className="flex w-full flex-col gap-[calc(var(--fx-vao)*0.6)] text-left"
        >
          <Campo
            rotulo={faixa === 'faisca' ? 'Meu nome' : 'Meu apelido'}
            value={apelido}
            maxLength={LIMITE}
            autoComplete="off"
            disabled={guardando}
            erro={problema ?? undefined}
            ajuda={
              crianca
                ? SO_O_APELIDO
                : 'É assim que os colegas veem você no Mural, no Clube e no ranking. Não use seu nome completo.'
            }
            onChange={(evento) => {
              setApelido(evento.target.value)
              setProblema(null)
            }}
            lado={
              voz && crianca ? (
                <VoiceInputButton
                  viewerId={profileId}
                  context="O apelido da criança"
                  value={apelido}
                  maxLength={LIMITE}
                  disabled={guardando}
                  onChange={(valor) => {
                    setApelido(valor)
                    setProblema(null)
                  }}
                  onSpoken={() => {}}
                  onBusyChange={setFalando}
                />
              ) : undefined
            }
          />
          {crianca ? null : (
            <>
              <Campo
                rotulo="Telefone, se quiser"
                value={telefone}
                maxLength={20}
                type="tel"
                autoComplete="off"
                disabled={guardando}
                onChange={(evento) => setTelefone(evento.target.value)}
              />
              <p className="kz-apoio m-0">
                Seu nome completo e sua data de nascimento ficam com{' '}
                {faixa === 'realizador' ? 'quem cuida da conta.' : 'o adulto responsável por você.'}
              </p>
            </>
          )}
          {falha ? <AvisoDeFalha>Não guardou agora. Tente de novo.</AvisoDeFalha> : null}
        </form>
      )}
    </Janela>
  )
}
