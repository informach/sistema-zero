'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { Check, Download, Move, Pointer } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import {
  Botao,
  desde,
  Escolhas,
  Foto,
  Janela,
  PassoAPasso,
  type PassoDaExplicacao,
} from '../../kids'
import { JanelaDaCompra, JanelaNaoGuardou } from '../kids/mesa'
import type { MoradaRoomControls } from './morada-room-controls'
import { fraseDoQuarto } from './quarto-textos'

const PRIMEIRA_VEZ: readonly PassoDaExplicacao[] = [
  { icone: Pointer, cor: 'azul', texto: 'Escolha uma peça.' },
  { icone: Move, cor: 'roxo', texto: 'Toque no lugar dela.' },
  { icone: Check, cor: 'verde', texto: 'Toque em Pronto.' },
]
/** O motivo que a pessoa resolve sozinha, mudando a peça de lugar. */
const NAO_CABE = /não cabe/i

/** Uma janela de cada vez, nesta ordem: as duas versões, a falha, a compra e a primeira vez. */
export function JanelasDoQuarto({
  c,
  faixa,
  naoGuardou,
  onContinuar,
  onAula,
}: {
  c: MoradaRoomControls
  faixa: AgeBand
  naoGuardou: boolean
  onContinuar: () => void
  onAula?: () => void
}) {
  if (c.versoes) return <QuartoMudou versoes={c.versoes} />
  if (naoGuardou) {
    const motivo = fraseDoQuarto(c.recado)
    return (
      <JanelaNaoGuardou
        faixa={faixa}
        titulo="Ainda não guardei o quarto"
        motivo={NAO_CABE.test(motivo) ? motivo : undefined}
        onTentar={c.guardarAgora}
        onFechar={onContinuar}
      />
    )
  }
  if (c.compra)
    return (
      <JanelaDaCompra
        faixa={faixa}
        pergunta="Quer esta peça?"
        nome={c.compra.nome}
        custa={`${c.compra.nome} custa`}
        figura={<img src={c.compra.figura} alt="" className="kz-janela__peca" />}
        preco={c.compra.preco}
        saldo={c.saldo?.moedas ?? 0}
        semLimite={c.saldo?.semLimite ?? false}
        ocupado={c.compra.ocupado}
        onQuero={c.comprar}
        onAula={onAula}
        onFechar={c.desistir}
      />
    )
  if (c.passo && !desde(faixa, 'construtor'))
    return (
      <Janela
        largura="larga"
        aEsquerda={false}
        pose="happy"
        titulo="Monte o seu quarto!"
        ouvir={['Monte o seu quarto!', ...PRIMEIRA_VEZ.map(({ texto }) => texto)]}
        onFechar={c.fecharGuia}
        acoes={(fechar) => (
          <Botao papel="seguir" onClick={fechar}>
            Vamos lá!
          </Botao>
        )}
      >
        <PassoAPasso passos={PRIMEIRA_VEZ} ladoALado />
      </Janela>
    )
  return null
}

const cena = (quarto: ReactNode) => <span className="kz-janela__foto">{quarto}</span>

/** O quarto mudou em outro aparelho: a pessoa olha os dois e fica com um. */
function QuartoMudou({ versoes }: { versoes: NonNullable<MoradaRoomControls['versoes']> }) {
  const [qual, setQual] = useState<'nova' | 'daqui' | null>(null)
  return (
    <Janela
      largura="larga"
      aEsquerda={false}
      pose="thinking"
      titulo="Seu quarto mudou em outro lugar"
      frase="Com qual você quer ficar?"
      ouvir={['Seu quarto mudou em outro lugar.', 'Com qual você quer ficar?']}
      presa
      semX
      onFechar={() => {}}
      acoes={
        <Botao papel="seguir" disabled={!qual} onClick={() => versoes.escolher(qual === 'daqui')}>
          Ficar com este
        </Botao>
      }
    >
      <Escolhas
        rotulo="Os dois quartos"
        colunas={2}
        opcoes={[
          {
            id: 'nova',
            texto: 'O mais novo',
            frase: 'Mudou em outro lugar.',
            foto: cena(versoes.nova),
          },
          {
            id: 'daqui',
            texto: 'O que está aqui',
            frase: 'Fica como você deixou.',
            foto: cena(versoes.daqui),
          },
        ]}
        escolhidas={qual ? [qual] : []}
        onEscolher={setQual}
      />
    </Janela>
  )
}

/** Só no Explorador: a foto do quarto, para guardar no computador. */
export function FotoDoQuarto({ src, onFechar }: { src: string; onFechar: () => void }) {
  useEffect(() => () => URL.revokeObjectURL(src), [src])
  return (
    <Janela
      largura="larga"
      aEsquerda={false}
      pose="celebrating"
      titulo="A foto do seu quarto!"
      ouvir={['A foto do seu quarto!']}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao como="a" papel="seguir" icone={Download} href={src} download="meu-quarto.png">
            Baixar a foto
          </Botao>
          <Botao papel="outro" onClick={fechar}>
            Fechar
          </Botao>
        </>
      )}
    >
      <Foto src={src} className="kz-janela__retrato" />
    </Janela>
  )
}
