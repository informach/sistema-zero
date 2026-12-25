'use client'

import {
  AGE_BAND_DEFINITIONS,
  AGE_BANDS,
  type AgeBand,
  isAgeBand,
} from '@sistemazero/core/age-bands'
import {
  AvisoDeFalha,
  Botao,
  Campo,
  type CorDeFuncao,
  Escolhas,
  Janela,
} from '@sistemazero/member-shell/components/kids'
import {
  type UploadedAttachment,
  useAttachmentUpload,
} from '@sistemazero/member-shell/lib/use-attachment-upload'
import { CircleHelp, Gamepad2, Heart, Lightbulb, type LucideIcon, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { HubChannelView } from '@/lib/types'
import { useCrianca } from '../moldura/faixa'
import { AnexosEscolhidos, BotaoDeAnexar } from './anexos'
import { CampoComFala } from './campo-com-fala'
import { CampoRico } from './escrever'
import { JogoJunto } from './jogo-junto'
import type { ConversaNova, Enviado, EstadoDoEspaco } from './tipos'

/** Os começos de conversa: o nome curto, a frase que vira o título e a figura. */
const COMECOS: readonly { id: string; nome: string; frase: string; figura: Figura }[] = [
  {
    id: 'jogo',
    nome: 'Mostrar meu jogo',
    frase: 'Olha o jogo que eu criei!',
    figura: { icone: Gamepad2, cor: 'azul' },
  },
  {
    id: 'ajuda',
    nome: 'Pedir uma ajuda',
    frase: 'Preciso de uma ajuda com o meu projeto',
    figura: { icone: CircleHelp, cor: 'verde' },
  },
  {
    id: 'favorito',
    nome: 'Jogo favorito',
    frase: 'Qual é o seu jogo favorito?',
    figura: { icone: Heart, cor: 'rosa' },
  },
  {
    id: 'ideia',
    nome: 'Uma ideia nova',
    frase: 'Tive uma ideia e quero mostrar!',
    figura: { icone: Lightbulb, cor: 'amarelo' },
  },
]
type Figura = { icone: LucideIcon; cor: CorDeFuncao }
export const FRASE_DO_JOGO = COMECOS[0]?.frase ?? ''
const SOBRE = 'Sobre o que você quer falar?'

/**
 * Começar uma conversa: tocar num assunto põe o título, e o resto a pessoa conta. O Explorador pode
 * falar em vez de escrever, e contar o resto é opcional; do Construtor em diante entra a imagem. A
 * equipe escolhe também para qual faixa publica.
 */
export function JanelaDaConversaNova({
  estado,
  canais,
  figuraDe,
  comJogo = false,
  voz,
  onFechar,
  onComecar,
}: {
  estado: EstadoDoEspaco
  /** Onde ela pode começar; o primeiro já vem escolhido. */
  canais: readonly HubChannelView[]
  /** O desenho de cada assunto, o mesmo da lista do Clube; aparece só até o Explorador. */
  figuraDe?: (canal: HubChannelView) => Figura
  /** Abriu por "Mostrar um jogo". */
  comJogo?: boolean
  voz: boolean
  onFechar: () => void
  onComecar: (conversa: ConversaNova) => Promise<Enviado>
}) {
  const { context, composer } = estado
  const crianca = useCrianca()
  const [canalId, setCanalId] = useState(canais[0]?.id)
  const [faixa, setFaixa] = useState<AgeBand | null>(null)
  const [titulo, setTitulo] = useState(comJogo ? FRASE_DO_JOGO : '')
  const [resto, setResto] = useState('')
  const [playId, setPlayId] = useState<string | null>(null)
  const [escolhendo, setEscolhendo] = useState(comJogo)
  const [anexos, setAnexos] = useState<UploadedAttachment[]>([])
  const [falando, setFalando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const envio = useAttachmentUpload({ value: anexos, onChange: setAnexos, disabled: enviando })
  // biome-ignore lint/correctness/useExhaustiveDependencies: lê os jogos uma vez, ao abrir por aqui.
  useEffect(() => {
    if (comJogo) composer.onLoadMyGames()
  }, [])

  // No Explorador a conversa pode ser só o título.
  const texto = resto.trim() || (crianca ? titulo.trim() : '')
  const pronto = Boolean(titulo.trim() && texto && (!context.isStaff || faixa))
  const ocupado = enviando || falando || envio.busy

  async function comecar() {
    const canal = canais.find((item) => item.id === canalId)
    if (!canal || !pronto || ocupado) return
    setEnviando(true)
    setErro(null)
    const fim = await onComecar({
      canal,
      titulo: titulo.trim(),
      texto,
      playId,
      anexos: anexos.map(({ id }) => id),
      ...(faixa ? { faixa } : {}),
    })
    // Deu certo: quem abriu fecha a janela.
    if (fim.erro === null) return
    setErro(fim.erro)
    setEnviando(false)
  }

  return (
    <Janela
      aEsquerda
      titulo={SOBRE}
      ouvir={
        crianca
          ? [SOBRE, 'Toque em uma frase ou escreva o título. Contar o resto é opcional.']
          : [SOBRE]
      }
      onFechar={onFechar}
      presa={enviando}
      acoes={(fechar) => (
        <>
          <Botao
            papel={erro ? 'denovo' : 'terminar'}
            icone={erro ? undefined : Send}
            disabled={!pronto || falando || envio.busy}
            ocupado={enviando && 'Enviando'}
            onClick={() => void comecar()}
          >
            {erro ? 'Tentar de novo' : crianca ? 'Começar a conversa' : 'Começar conversa'}
          </Botao>
          <Botao papel="outro" disabled={enviando} onClick={fechar}>
            Agora não
          </Botao>
        </>
      )}
    >
      {context.isStaff ? (
        <label className="kz-campo w-full">
          <span>Faixa da publicação</span>
          <select
            className="kz-campo__caixa"
            value={faixa ?? ''}
            onChange={({ currentTarget: { value } }) => setFaixa(isAgeBand(value) ? value : null)}
          >
            <option value="">Escolha uma faixa</option>
            {AGE_BANDS.map((band) => (
              <option key={band} value={band}>
                {AGE_BAND_DEFINITIONS[band].defaultName}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {canais.length > 1 ? (
        <Escolhas
          rotulo="O assunto"
          className="w-full"
          opcoes={canais.map((canal) => ({
            id: canal.id,
            texto: canal.name,
            figura: crianca ? figuraDe?.(canal) : undefined,
          }))}
          escolhidas={canalId ? [canalId] : []}
          onEscolher={setCanalId}
        />
      ) : null}
      <Escolhas
        rotulo={SOBRE}
        emLinha
        className="w-full"
        opcoes={COMECOS.map(({ id, nome, frase, figura }) => ({
          id,
          texto: crianca ? frase : nome,
          figura,
        }))}
        escolhidas={COMECOS.filter(({ frase }) => frase === titulo).map(({ id }) => id)}
        onEscolher={(id) => setTitulo(COMECOS.find((item) => item.id === id)?.frase ?? '')}
      />
      {crianca ? (
        <>
          <CampoComFala
            rotulo="O título"
            exemplo=""
            linhas={1}
            maximo={120}
            valor={titulo}
            onMudar={(valor) => setTitulo(valor.replace(/\n+/g, ' '))}
            onOcupado={setFalando}
            viewerId={context.viewerId}
            voz={voz}
          />
          <CampoComFala
            rotulo="Conte o resto aqui, se quiser"
            linhas={2}
            maximo={2000}
            valor={resto}
            onMudar={setResto}
            onOcupado={setFalando}
            viewerId={context.viewerId}
            voz={voz}
          />
        </>
      ) : (
        <>
          <Campo
            className="w-full"
            rotulo="Título da conversa"
            maxLength={300}
            value={titulo}
            onChange={(evento) => setTitulo(evento.currentTarget.value)}
          />
          <CampoRico
            rotulo="Mensagem da conversa"
            exemplo="Conte o que você já tentou"
            valor={resto}
            onMudar={setResto}
          />
          <AnexosEscolhidos envio={envio} desligado={enviando} />
        </>
      )}
      {escolhendo ? (
        <JogoJunto jogos={composer.myGames} escolhido={playId} onEscolher={setPlayId} />
      ) : null}
      <div className="flex w-full flex-wrap gap-3">
        {crianca ? null : <BotaoDeAnexar envio={envio} desligado={enviando} />}
        {escolhendo ? null : (
          <Botao
            papel="outro"
            icone={Gamepad2}
            onClick={() => {
              composer.onLoadMyGames()
              setEscolhendo(true)
            }}
          >
            {crianca ? 'Mostrar um jogo junto' : 'Mostrar um jogo'}
          </Botao>
        )}
      </div>
      {erro ? <AvisoDeFalha>{erro}</AvisoDeFalha> : null}
    </Janela>
  )
}
