'use client'

import { Botao, Janela } from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, CircleHelp } from 'lucide-react'
import { useState } from 'react'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { Familia } from '../moldura/familia'

const aviso = 'Este pedido não abre agora'

/** Na Faísca a criança pode pedir ajuda sem sair da lista nem tentar abrir uma aula da escola. */
export function AjudaDoPedido({ titulo }: { titulo: string }) {
  const [aberta, abrir] = useState(false)
  return (
    <>
      <Botao
        papel="outro"
        icone={CircleHelp}
        aria-haspopup="dialog"
        aria-label={`Me ajuda: ${titulo}`}
        onClick={() => abrir(true)}
      >
        Me ajuda
      </Botao>
      {aberta ? (
        <Janela
          titulo={aviso}
          ouvir={[aviso, 'Faça na escola.']}
          figura={<Familia arte="adulto" faixa="faisca" />}
          onFechar={() => abrir(false)}
          acoes={(fechar) => (
            <>
              <ChamarAdulto grande />
              <Botao papel="outro" grande icone={ArrowLeft} onClick={fechar}>
                Voltar
              </Botao>
            </>
          )}
        />
      ) : null}
    </>
  )
}
