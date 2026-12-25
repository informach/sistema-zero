'use client'

import {
  AvisoDeFalha,
  Botao,
  Campo,
  Escolhas,
  Janela,
} from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, Eye, Frown, MessageCircle, Send, User } from 'lucide-react'
import { useState } from 'react'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useCrianca, useFaixa, useJovem } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { CampoComFala } from './campo-com-fala'
import { comoOpcoes, QUEM_INCOMODOU, QUEM_PERGUNTA, type RespostaComFigura } from './respostas'
import type { EstadoDoEspaco } from './tipos'

/**
 * "Algo me incomodou", num jogo do Mural ou numa mensagem. A Faísca toca numa figura; o Explorador
 * escolhe o motivo e, se quiser, conta do jeito dele; do Construtor em diante a pessoa escreve o que
 * aconteceu. Só a equipe de proteção lê.
 */
const DO_EXPLORADOR: readonly RespostaComFigura[] = [
  { id: 'ruim', texto: 'Falou de um jeito ruim', icone: Frown, cor: 'laranja' },
  { id: 'dados', texto: 'Mostra dados de alguém', icone: User, cor: 'azul' },
  { id: 'medo', texto: 'Me deu medo', icone: Eye, cor: 'roxo' },
  { id: 'outra', texto: 'É outra coisa', icone: MessageCircle, cor: 'verde' },
]

/** O que a equipe lê: a figura tocada e, se houver, o que a criança contou. */
export function motivoDoAviso(escolha: string, conto = ''): string {
  const texto = conto.trim()
  return (texto ? `${escolha}. ${texto}` : escolha).slice(0, 1000)
}

type Lugar = 'jogo' | 'conversa'
interface DoIncomodo {
  lugar: Lugar
  report: EstadoDoEspaco['report']
}
const NAO_FOI = 'Não deu para enviar agora. O que você contou continua aqui.'

/** A janela do relato, enquanto ele está aberto: contar e, depois de enviado, o obrigado. */
export function JanelaIncomodou({
  lugar,
  report,
  viewerId,
  voz,
}: DoIncomodo & { viewerId: string; voz: boolean }) {
  const crianca = useCrianca()
  if (!report.aberto) return null
  if (report.foi) return <Contou lugar={lugar} onFechar={report.onFechar} />
  return crianca ? (
    <ContarComFigura lugar={lugar} report={report} viewerId={viewerId} voz={voz} />
  ) : (
    <Escrito report={report} />
  )
}

/** Do Construtor em diante: a pessoa escreve o que aconteceu. */
function Escrito({ report }: Pick<DoIncomodo, 'report'>) {
  const { ocupado, travado, falhou, onEnviar, onFechar } = report
  const [conto, setConto] = useState('')
  const titulo = 'O que aconteceu de errado?'
  const frase = 'O seu relato vai para a equipe de segurança e não aparece nos avisos da turma.'
  return (
    <Janela
      key="contar"
      aEsquerda
      titulo={titulo}
      frase={frase}
      ouvir={[titulo, frase]}
      onFechar={onFechar}
      presa={ocupado}
      acoes={(fechar) => (
        <>
          <Botao
            papel={falhou ? 'denovo' : 'terminar'}
            icone={falhou ? undefined : Send}
            disabled={!conto.trim()}
            ocupado={ocupado && 'Enviando'}
            onClick={() => onEnviar(conto.trim())}
          >
            {falhou ? 'Tentar de novo' : 'Enviar relato'}
          </Botao>
          <Botao papel="outro" disabled={ocupado} onClick={fechar}>
            Agora não
          </Botao>
        </>
      )}
    >
      {falhou ? <AvisoDeFalha>{NAO_FOI}</AvisoDeFalha> : null}
      <Campo
        rotulo="Conte o que aconteceu"
        placeholder="Escreva do seu jeito"
        linhas={4}
        maxLength={1000}
        // Depois da primeira tentativa, a nova é o mesmo relato: o texto não muda mais.
        readOnly={travado}
        value={conto}
        onChange={(evento) => setConto(evento.currentTarget.value)}
      />
    </Janela>
  )
}

/** Faísca e Explorador: o motivo é uma figura. */
function ContarComFigura({
  lugar,
  report,
  viewerId,
  voz,
}: DoIncomodo & { viewerId: string; voz: boolean }) {
  const { ocupado, travado, falhou, onEnviar, onFechar } = report
  const faisca = useFaixa() === 'faisca'
  const [motivo, setMotivo] = useState<string | null>(null)
  const [conto, setConto] = useState('')
  const [falando, setFalando] = useState(false)

  const motivos = faisca ? QUEM_INCOMODOU : DO_EXPLORADOR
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
          ? [`${titulo}.`, QUEM_PERGUNTA, ...motivos.map(({ texto }) => texto), frase]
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
                  ? motivoDoAviso(`${QUEM_PERGUNTA} ${escolhido.texto}`)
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
      {falhou ? <AvisoDeFalha>{NAO_FOI}</AvisoDeFalha> : null}
      {faisca ? <b className="kz-nome w-full text-center">{QUEM_PERGUNTA}</b> : null}
      <Escolhas
        rotulo={faisca ? QUEM_PERGUNTA : titulo}
        opcoes={comoOpcoes(motivos)}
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

function Contou({ lugar, onFechar }: { lugar: Lugar; onFechar: () => void }) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const jovem = useJovem()
  const faisca = faixa === 'faisca'
  const titulo = faisca ? 'Você fez bem em contar' : 'Obrigado por avisar'
  const frase = faisca
    ? 'A equipe vai cuidar disso. Conte também para um adulto da sua casa.'
    : jovem
      ? 'A equipe vai olhar. Se isso mexeu com você, converse com alguém de confiança.'
      : 'Um adulto da equipe vai olhar. Se você ficou triste ou com medo, conte para alguém da sua família também.'
  const voltar = (fechar: () => void) => (
    <Botao papel={faisca ? 'outro' : 'seguir'} icone={ArrowLeft} onClick={fechar}>
      {faisca ? 'Voltar' : lugar === 'jogo' ? 'Voltar para o Mural' : 'Voltar para o Clube'}
    </Botao>
  )
  return (
    <Janela
      key="foi"
      figura={<Familia arte={jovem ? 'recado' : 'adulto'} faixa={faixa} />}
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
            {crianca ? <ChamarAdulto /> : null}
          </>
        )
      }
    />
  )
}
