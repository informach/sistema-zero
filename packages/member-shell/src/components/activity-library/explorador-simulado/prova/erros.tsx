'use client'

import { Botao, desde, Placa, Voltar } from '@sistemazero/ui/kids'
import { BarraDoJogo, Palco, TelaDoJogo } from '@sistemazero/ui/kids/jogo'
import { Map as Mapa } from 'lucide-react'
import { Janela, Recado } from '../../../kids'
import type { FaixaDoSimulado } from '../estado'

/** Quando algo dá errado: a mesma moldura, com um caminho para seguir. */

/** A prova não veio ou não pôde ser lida. */
export function ProvaNaoAbriu({
  faixa,
  onTentar,
  onSair,
}: Readonly<{ faixa: FaixaDoSimulado; onTentar?: () => void; onSair: () => void }>) {
  return (
    <TelaDoJogo
      className="kz-jogo-pendente"
      barra={
        <BarraDoJogo
          rotulo="Esta prova"
          voltar={<Voltar como="button" rotulo="Voltar ao mapa" onClick={onSair} />}
          placa={<Placa nome="Simulado" cor="azul" />}
        />
      }
    >
      <Palco lugar={desde(faixa, 'inventor') ? 'lab' : 'atelie'}>
        <div className="kz-no-lugar kz-impedimento">
          <Recado
            falha
            titulo="Este simulado não abriu"
            ouvir={[
              'Este simulado não abriu.',
              'Pode ser a internet. O que você já respondeu está guardado.',
            ]}
            acoes={
              <>
                {onTentar ? (
                  <Botao papel="denovo" onClick={onTentar}>
                    Tentar de novo
                  </Botao>
                ) : null}
                <Botao papel="outro" icone={Mapa} onClick={onSair}>
                  Voltar ao mapa
                </Botao>
              </>
            }
          >
            Pode ser a internet. O que você já respondeu está guardado.
          </Recado>
        </div>
      </Palco>
    </TelaDoJogo>
  )
}

/** A prova foi entregue em outra tela enquanto esta estava aberta. */
export function SeguirDeLa({
  faixa,
  onSeguir,
}: Readonly<{ faixa: FaixaDoSimulado; onSeguir: () => void }>) {
  const titulo = desde(faixa, 'arquiteto')
    ? 'Este simulado avançou em outro aparelho'
    : 'Você respondeu em outro lugar'
  const frase = 'O que você fez lá está guardado. Vamos seguir de lá?'
  return (
    <Janela
      semX
      pose="speaking"
      titulo={titulo}
      frase={frase}
      ouvir={[`${titulo}.`, frase]}
      onFechar={onSeguir}
      acoes={
        <Botao papel="seguir" onClick={onSeguir}>
          Seguir de lá
        </Botao>
      }
    />
  )
}
