'use client'

import type { SeloDeSalvarDaFaixaProps } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { Botao, Guardado, Lembrete, Selo } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Cloud, CloudOff, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ChamarAdulto } from './chamar-adulto'

/** "Guardando" só aparece se a gravação passar disto: a maioria termina antes. */
export const GUARDANDO_DEPOIS_MS = 1000

const NA_TELA: Readonly<Record<NonNullable<SeloDeSalvarDaFaixaProps['ferramenta']>, string>> = {
  pinta: 'O desenho está aqui na tela.',
  studio: 'O jogo está aqui na tela.',
  molda: 'O modelo está aqui na tela.',
  pensa: 'O plano está aqui na tela.',
}

function useDepoisDe(ligado: boolean, ms: number): boolean {
  const [passou, setPassou] = useState(false)
  useEffect(() => {
    if (!ligado) {
      setPassou(false)
      return
    }
    const relogio = window.setTimeout(() => setPassou(true), ms)
    return () => window.clearTimeout(relogio)
  }, [ligado, ms])
  return passou
}

/**
 * Se o trabalho da aula está guardado, nas sete faixas: o mesmo selo das quatro ferramentas. Os dois
 * problemas (não guardou e a página que precisa atualizar) viram um lembrete com o que fazer.
 */
export function SeloDeGuardar({
  estado,
  ferramenta,
  tentarDeNovo,
  atualizar,
}: SeloDeSalvarDaFaixaProps) {
  const [ocupado, setOcupado] = useState(false)
  const demorou = useDepoisDe(estado === 'guardando', GUARDANDO_DEPOIS_MS)
  if (estado === 'guardando') return demorou ? <Guardado estado="guardando" /> : null
  if (estado === 'aqui' && ferramenta === 'studio')
    return (
      <span role="status">
        <Selo tipo="aqui" icone={CloudOff}>
          Guardado neste aparelho
        </Selo>
      </span>
    )
  if (estado === 'guardado' || estado === 'aqui') return <Guardado estado={estado} />
  const velha = estado === 'atualizar'
  const titulo = velha ? 'Esta tela precisa atualizar.' : 'Não guardou agora.'
  const detalhe = velha
    ? 'Nada se perde.'
    : ferramenta
      ? NA_TELA[ferramenta]
      : 'O trabalho está aqui na tela.'
  const acao = velha ? atualizar : tentarDeNovo
  return (
    <Lembrete
      urgente
      icone={velha ? RefreshCw : Cloud}
      ouvir={<ZappyOuvirButton compacto textos={[titulo, detalhe]} />}
      acoes={
        acao ? (
          <Botao
            papel="denovo"
            ocupado={ocupado && (velha ? 'Atualizando' : 'Guardando')}
            onClick={async () => {
              setOcupado(true)
              try {
                await acao()
              } finally {
                setOcupado(false)
              }
            }}
          >
            {velha ? 'Atualizar' : 'Tentar de novo'}
          </Botao>
        ) : (
          <ChamarAdulto />
        )
      }
    >
      <b>{titulo}</b> {detalhe}
    </Lembrete>
  )
}
