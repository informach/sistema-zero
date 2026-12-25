'use client'

import { Keyboard } from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Botao } from '../botao'
import { ZappyDaCasa } from '../contexto'
import { Balao, Figura } from '../fala'
import { Ouvir } from '../ouvir'
import { ExploradorHostProvider, type ExploradorOuvirProps, useExploradorHost } from './host'
import { Dizer } from './partes'

/** A voz do aparelho. Some onde ele não fala. */
function OuvirAparelho({ textos, rotulo = 'Ouvir' }: ExploradorOuvirProps) {
  const texto = textos.join(' ')
  const [disponivel, setDisponivel] = useState(false)
  const [falando, setFalando] = useState(false)
  const atual = useRef<SpeechSynthesisUtterance | null>(null)
  useEffect(() => {
    setDisponivel('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window)
    return () => {
      if (atual.current) window.speechSynthesis?.cancel()
    }
  }, [])
  // A frase mudou (outro instrumento): a leitura antiga para.
  useEffect(() => {
    if (!atual.current || atual.current.text === texto) return
    atual.current = null
    window.speechSynthesis?.cancel()
    setFalando(false)
  }, [texto])
  if (!disponivel) return null
  function ouvir() {
    if (falando) {
      atual.current = null
      window.speechSynthesis.cancel()
      setFalando(false)
      return
    }
    const voz = new SpeechSynthesisUtterance(texto)
    voz.lang = 'pt-BR'
    const fim = () => {
      if (atual.current !== voz) return
      atual.current = null
      setFalando(false)
    }
    voz.onend = fim
    voz.onerror = fim
    atual.current = voz
    setFalando(true)
    window.speechSynthesis.speak(voz)
  }
  return <Ouvir redondo estado={falando ? 'falando' : 'parado'} rotulo={rotulo} onClick={ouvir} />
}

/** O `renderPlatformListen` que o bloco da aula entrega à ferramenta. */
export type VozDaAula = (props: { textos: readonly string[]; rotulo: string }) => ReactNode

/**
 * O Ouvir de dentro do Pinta, do Molda e do Pensa. Na página da ferramenta a voz é de quem a hospeda;
 * na aula ela vem pelo adaptador, e sem nenhuma das duas fala o aparelho. O que a criança escreveu
 * só toca nele.
 */
export function VozDaFerramenta({ daAula, children }: { daAula?: VozDaAula; children: ReactNode }) {
  const casa = useExploradorHost()
  const host = useMemo(
    () =>
      casa.ouvir
        ? casa
        : {
            ...casa,
            ouvir: (props: ExploradorOuvirProps) =>
              daAula && !props.textoLivre ? (
                daAula({ textos: props.textos, rotulo: props.rotulo ?? 'Ouvir' })
              ) : (
                <OuvirAparelho {...props} />
              ),
          },
    [casa, daAula],
  )
  return <ExploradorHostProvider value={host}>{children}</ExploradorHostProvider>
}

/** O Zappy no fim da coluna da direita, com a frase do instrumento ou do que acabou de acontecer. */
export function ZappyDaFerramenta({
  texto,
  daCrianca,
}: {
  texto: string
  /** A frase leva um nome que a criança escreveu: só a voz do aparelho. */
  daCrianca?: boolean
}) {
  return (
    <div aria-live="polite" className="kz-zappy-da-ferramenta">
      <Balao emCima quem={<ZappyDaCasa />} ouvir={<Dizer frases={[texto]} daCrianca={daCrianca} />}>
        {texto}
      </Balao>
    </div>
  )
}

/**
 * O rodapé do Inventor ao Visionário: o Zappy com a dica de agora e, quem usa teclado, as teclas do
 * que mais se faz.
 */
export function RodapeDaFerramenta({
  dica,
  ouvir,
  zappy = true,
  pedirDica,
  teclas = [],
  onAtalhos,
}: {
  dica: string
  /** A frase da plataforma que a voz lê: o que a criança escreveu fica só na tela. */
  ouvir: string | null
  zappy?: boolean
  /** O Visionário pode deixar o Zappy só para quando pedir. */
  pedirDica?: { aberta: boolean; onClick: () => void }
  teclas?: readonly (readonly [tecla: string, nome: string])[]
  /** Abre "Todos os atalhos". */
  onAtalhos?: () => void
}) {
  return (
    <footer className="kz-rodape-da-ferramenta">
      {zappy ? (
        <Figura zappy vezes={0.5}>
          <ZappyDaCasa />
        </Figura>
      ) : null}
      <p role="status">{dica}</p>
      {ouvir ? <Dizer frases={[ouvir]} /> : null}
      {pedirDica ? (
        <Botao
          papel="outro"
          icone={null}
          aria-pressed={pedirDica.aberta}
          onClick={pedirDica.onClick}
        >
          {pedirDica.aberta ? 'Fechar a dica' : 'Pedir uma dica'}
        </Botao>
      ) : null}
      {teclas.length ? (
        <ul className="kz-rodape-da-ferramenta__teclas">
          {teclas.map(([tecla, nome]) => (
            <li key={tecla}>
              <kbd>{tecla}</kbd> {nome}
            </li>
          ))}
        </ul>
      ) : null}
      {onAtalhos ? (
        <Botao papel="outro" icone={Keyboard} onClick={onAtalhos}>
          Todos os atalhos
        </Botao>
      ) : null}
    </footer>
  )
}
