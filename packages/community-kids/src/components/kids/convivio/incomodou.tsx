'use client'

import {
  AvisoDeFalha,
  Botao,
  type CorDeFuncao,
  Escolhas,
  Janela,
} from '@sistemazero/member-shell/components/kids'
import {
  ArrowLeft,
  Eye,
  Frown,
  type LucideIcon,
  MessageCircle,
  Send,
  Smile,
  User,
} from 'lucide-react'
import { useState } from 'react'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { CampoComFala } from './campo-com-fala'

/**
 * "Algo me incomodou", num jogo do Mural ou numa mensagem. A Faísca toca numa figura; o Explorador
 * escolhe o motivo e, se quiser, conta do jeito dele. Só a equipe de proteção lê.
 */
interface Motivo {
  id: string
  texto: string
  icone: LucideIcon
  cor: CorDeFuncao
}

const DO_EXPLORADOR: readonly Motivo[] = [
  { id: 'ruim', texto: 'Falou de um jeito ruim', icone: Frown, cor: 'laranja' },
  { id: 'dados', texto: 'Mostra dados de alguém', icone: User, cor: 'azul' },
  { id: 'medo', texto: 'Me deu medo', icone: Eye, cor: 'roxo' },
  { id: 'outra', texto: 'É outra coisa', icone: MessageCircle, cor: 'verde' },
]
const DA_FAISCA: readonly Motivo[] = [
  { id: 'adulto', texto: 'Uma pessoa adulta', icone: User, cor: 'azul' },
  { id: 'crianca', texto: 'Outra criança', icone: Smile, cor: 'laranja' },
  { id: 'aqui', texto: 'Algo que vi aqui', icone: Eye, cor: 'roxo' },
  { id: 'outra', texto: 'Outra coisa', icone: MessageCircle, cor: 'verde' },
]
const QUEM = 'Quem ou o que incomodou?'

/** O que a equipe lê: a figura tocada e, se houver, o que a criança contou. */
export function motivoDoAviso(escolha: string, conto = ''): string {
  const texto = conto.trim()
  return (texto ? `${escolha}. ${texto}` : escolha).slice(0, 1000)
}

export function JanelaIncomodou({
  lugar,
  foi,
  ocupado,
  travado,
  falhou,
  viewerId,
  voz,
  onEnviar,
  onFechar,
}: {
  lugar: 'jogo' | 'conversa'
  /** O aviso já chegou: a tela de obrigado. */
  foi: boolean
  ocupado: boolean
  /** Depois da primeira tentativa o motivo não muda mais: a nova tentativa é o mesmo aviso. */
  travado: boolean
  falhou: boolean
  viewerId: string
  voz: boolean
  onEnviar: (motivo: string) => void
  onFechar: () => void
}) {
  const faisca = useFaixa() === 'faisca'
  const [motivo, setMotivo] = useState<string | null>(null)
  const [conto, setConto] = useState('')
  const [falando, setFalando] = useState(false)
  if (foi) return <Contou lugar={lugar} faisca={faisca} onFechar={onFechar} />

  const motivos = faisca ? DA_FAISCA : DO_EXPLORADOR
  const escolhido = motivos.find(({ id }) => id === motivo)
  const titulo = faisca ? 'Que bom que você veio contar' : 'O que incomodou você?'
  const frase = faisca
    ? 'Só a equipe de proteção lê.'
    : lugar === 'jogo'
      ? 'Só a equipe de proteção lê. Quem fez o jogo não fica sabendo que foi você.'
      : 'Só a equipe de proteção lê. Quem escreveu não fica sabendo que foi você.'
  return (
    <Janela
      key="contar"
      className={faisca ? 'kz-ajuda' : undefined}
      aEsquerda
      titulo={titulo}
      simbolo={
        faisca ? <Familia arte="rosto-helena" faixa={null} className="kz-ajuda__rosto" /> : null
      }
      frase={faisca ? undefined : frase}
      ouvir={
        faisca
          ? [`${titulo}.`, QUEM, ...motivos.map(({ texto }) => texto), frase]
          : [titulo, frase, ...motivos.map(({ texto }) => texto)]
      }
      onFechar={onFechar}
      presa={ocupado}
      acoes={
        <>
          <Botao
            papel={falhou ? 'denovo' : 'terminar'}
            icone={falhou ? undefined : Send}
            disabled={!escolhido || falando}
            ocupado={ocupado && 'Avisando'}
            onClick={() => {
              if (!escolhido) return
              onEnviar(
                faisca
                  ? motivoDoAviso(`${QUEM} ${escolhido.texto}`)
                  : motivoDoAviso(escolhido.texto, conto),
              )
            }}
          >
            {falhou ? 'Tentar de novo' : faisca ? 'Enviar' : 'Avisar a equipe'}
          </Botao>
          <ChamarAdulto />
        </>
      }
    >
      {falhou ? (
        <AvisoDeFalha>Não deu para enviar agora. O que você contou continua aqui.</AvisoDeFalha>
      ) : null}
      {faisca ? <b className="kz-nome w-full text-center">{QUEM}</b> : null}
      <Escolhas
        rotulo={faisca ? QUEM : titulo}
        opcoes={motivos.map(({ id, texto, icone, cor }) => ({ id, texto, figura: { icone, cor } }))}
        escolhidas={motivo ? [motivo] : []}
        onEscolher={setMotivo}
        desligada={travado}
        emLinha={!faisca}
        className={faisca ? 'w-full grid-cols-2 sm:grid-cols-4' : 'w-full'}
      />
      {faisca ? (
        <p className="kz-janela__frase w-full text-center">{frase}</p>
      ) : (
        <CampoComFala
          rotulo="Conte do seu jeito, se quiser"
          linhas={2}
          valor={conto}
          onMudar={setConto}
          onOcupado={setFalando}
          viewerId={viewerId}
          voz={voz}
          desligado={travado}
        />
      )}
    </Janela>
  )
}

function Contou({
  lugar,
  faisca,
  onFechar,
}: {
  lugar: 'jogo' | 'conversa'
  faisca: boolean
  onFechar: () => void
}) {
  const titulo = faisca ? 'Você fez bem em contar' : 'Obrigado por avisar'
  const frase = faisca
    ? 'A equipe vai cuidar disso. Conte também para um adulto da sua casa.'
    : 'Um adulto da equipe vai olhar. Se você ficou triste ou com medo, conte para alguém da sua família também.'
  const voltar = (fechar: () => void) => (
    <Botao papel={faisca ? 'outro' : 'seguir'} icone={ArrowLeft} onClick={fechar}>
      {faisca ? 'Voltar' : lugar === 'jogo' ? 'Voltar para o Mural' : 'Voltar para o Clube'}
    </Botao>
  )
  return (
    <Janela
      key="foi"
      figura={<Familia arte="adulto" faixa={faisca ? 'faisca' : 'explorador'} />}
      titulo={titulo}
      frase={<span role="status">{frase}</span>}
      ouvir={[titulo, frase]}
      onFechar={onFechar}
      acoes={(fechar) =>
        faisca ? (
          <>
            <ChamarAdulto />
            {voltar(fechar)}
          </>
        ) : (
          <>
            {voltar(fechar)}
            <ChamarAdulto />
          </>
        )
      }
    />
  )
}
