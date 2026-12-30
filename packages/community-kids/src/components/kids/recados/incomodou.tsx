'use client'

import {
  AvisoDeFalha,
  Botao,
  Campo,
  Escolhas,
  Janela,
} from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, Send } from 'lucide-react'
import { useState } from 'react'
import { apiSend } from '@/lib/api'
import { comoOpcoes, QUEM_INCOMODOU, QUEM_PERGUNTA } from '../convivio/respostas'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useCrianca, useFaixa, useJovem } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { useOperacao } from './pedido'

type Quem = (typeof QUEM_INCOMODOU)[number]['id']

/**
 * "Algo me incomodou", nos Recados: vai direto ao canal protegido, e nada do que foi contado fica na
 * lista nem neste aparelho. Aqui não tem microfone, de propósito: a voz não é guardada num relato
 * protegido. A Faísca só toca numa figura; o Explorador conta se quiser; do Construtor em diante
 * é preciso contar o que aconteceu.
 */
export function JanelaMeIncomodou({ onFechar }: { onFechar: () => void }) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const jovem = useJovem()
  const operacao = useOperacao()
  const [quem, setQuem] = useState<Quem | null>(null)
  const [conto, setConto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const [foi, setFoi] = useState(false)

  const faisca = faixa === 'faisca'
  const adulta = faixa === 'realizador'
  const opcoes = QUEM_INCOMODOU.map((item) =>
    jovem && item.id === 'child' ? { ...item, texto: 'Outro participante' } : item,
  )
  const escolhido = opcoes.find(({ id }) => id === quem)
  const texto = conto.trim() || (crianca ? (escolhido?.texto ?? '') : '')

  async function enviar() {
    if (!quem || !texto || enviando) return
    setEnviando(true)
    setFalhou(false)
    try {
      await apiSend('/api/ajuda/relato', 'POST', {
        idempotencyKey: operacao.chave(`${quem}:${texto}`),
        body: texto,
        about: quem,
      })
      operacao.pronta()
      setFoi(true)
    } catch {
      setFalhou(true)
    }
    setEnviando(false)
  }

  if (foi) return <Contou onFechar={onFechar} />

  const titulo = faisca ? 'Que bom que você veio contar' : 'Você fez bem em vir aqui'
  const protegido = 'Só a equipe de proteção lê.'
  const frase =
    crianca || adulta
      ? `${protegido} ${QUEM_PERGUNTA}`
      : `${protegido} A sua família não vê esta mensagem aqui.`
  return (
    <Janela
      key="contar"
      aEsquerda
      className="kz-ajuda"
      simbolo={<Familia arte="rosto-helena" faixa={faixa} className="kz-ajuda__rosto" />}
      titulo={titulo}
      frase={faisca ? undefined : frase}
      ouvir={[`${titulo}.`, frase, ...opcoes.map((item) => item.texto)]}
      onFechar={onFechar}
      presa={enviando}
      acoes={(fechar) => (
        <>
          <Botao
            papel={falhou ? 'denovo' : 'terminar'}
            icone={falhou ? undefined : Send}
            disabled={!quem || !texto}
            ocupado={enviando && 'Enviando'}
            onClick={() => void enviar()}
          >
            {falhou ? 'Tentar de novo' : 'Enviar'}
          </Botao>
          {crianca ? (
            <ChamarAdulto />
          ) : (
            <Botao papel="outro" disabled={enviando} onClick={fechar}>
              Agora não
            </Botao>
          )}
        </>
      )}
    >
      {falhou ? (
        <AvisoDeFalha>Não deu para enviar agora. O que você contou continua aqui.</AvisoDeFalha>
      ) : null}
      {faisca ? <b className="kz-nome w-full text-center">{QUEM_PERGUNTA}</b> : null}
      <Escolhas
        rotulo={QUEM_PERGUNTA}
        opcoes={comoOpcoes(opcoes)}
        escolhidas={quem ? [quem] : []}
        onEscolher={setQuem}
        desligada={enviando}
        className={
          crianca
            ? 'w-full grid-cols-2 sm:grid-cols-4'
            : jovem
              ? 'w-full grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] sm:grid-cols-2'
              : 'w-full sm:grid-cols-2'
        }
      />
      {faisca ? (
        <p className="kz-janela__frase w-full text-center">{protegido}</p>
      ) : (
        <Campo
          className="w-full"
          rotulo={crianca ? 'Conte do seu jeito, se quiser' : 'O que aconteceu?'}
          placeholder={crianca ? 'Pode deixar vazio' : 'Conte com as suas palavras'}
          linhas={3}
          maxLength={4000}
          readOnly={enviando}
          value={conto}
          onChange={(evento) => setConto(evento.currentTarget.value)}
        />
      )}
    </Janela>
  )
}

function Contou({ onFechar }: { onFechar: () => void }) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const jovem = useJovem()
  const faisca = faixa === 'faisca'
  const titulo = faisca
    ? 'Você fez bem em contar'
    : jovem
      ? 'Recebemos o seu relato'
      : 'Obrigado por contar'
  const frase = faisca
    ? 'A equipe vai cuidar disso. Conte também para um adulto da sua casa.'
    : crianca
      ? 'Uma pessoa da equipe vai cuidar disso. Conte também para alguém da sua família.'
      : `A equipe vai cuidar disso. Se você estiver em perigo agora, procure ${faixa === 'realizador' ? 'alguém' : 'um adulto'} de confiança.`
  const voltar = (fechar: () => void) => (
    <Botao papel={faisca ? 'outro' : 'seguir'} icone={ArrowLeft} onClick={fechar}>
      {faisca ? 'Voltar' : 'Voltar para Recados'}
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
      acoes={(fechar) => (
        <>
          {faisca ? <ChamarAdulto /> : null}
          {voltar(fechar)}
          {crianca && !faisca ? <ChamarAdulto /> : null}
        </>
      )}
    />
  )
}
