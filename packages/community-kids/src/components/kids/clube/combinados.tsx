'use client'

import {
  Botao,
  type CorDeFuncao,
  Grade,
  Janela,
  Ladrilho,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  BookOpen,
  HandHeart,
  Heart,
  Image,
  LifeBuoy,
  Lock,
  type LucideIcon,
  Shield,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useCrianca } from '../moldura/faixa'
import { Parte } from '../moldura/parte'

/** Os combinados do Clube: a janela da primeira visita, o botão que a abre e o fim da página. */

interface Combinado {
  icone: LucideIcon
  cor: CorDeFuncao
  texto: string
}
const DAS_CRIANCAS: readonly Combinado[] = [
  { icone: Heart, cor: 'rosa', texto: 'Fale com carinho' },
  { icone: Shield, cor: 'azul', texto: 'Não conte seu nome completo, escola ou endereço' },
  { icone: HandHeart, cor: 'verde', texto: 'Não combine encontros. Fale só por aqui' },
  { icone: LifeBuoy, cor: 'amarelo', texto: 'Algo incomodou? Avise a equipe' },
]
export const COMBINADOS_DO_CLUBE: readonly Combinado[] = [
  {
    icone: Heart,
    cor: 'rosa',
    texto: 'Seja gentil: trate a turma como você gostaria de ser tratado.',
  },
  { icone: Image, cor: 'laranja', texto: 'Mostre as suas criações e comemore as dos colegas.' },
  {
    icone: Lock,
    cor: 'azul',
    texto: 'Não combine encontros nem passe telefone, senha ou endereço.',
  },
  { icone: Shield, cor: 'noite', texto: 'Se algo incomodar você, toque em Algo me incomodou.' },
]

/** Por perfil: cada pessoa vê a janela sozinha uma vez só. */
export const combinadosDoClubeKey = (viewerId: string) => `sz:kids:clube:onboarded:${viewerId}`

export function Combinados({ viewerId }: { viewerId: string }) {
  const crianca = useCrianca()
  const [aberto, setAberto] = useState(false)
  useEffect(() => {
    try {
      if (viewerId && !localStorage.getItem(combinadosDoClubeKey(viewerId))) setAberto(true)
    } catch {
      // Sem armazenamento, a janela só não abre sozinha.
    }
  }, [viewerId])
  function fechar() {
    setAberto(false)
    try {
      localStorage.setItem(combinadosDoClubeKey(viewerId), '1')
    } catch {
      // Sem armazenamento, abre de novo na próxima visita.
    }
  }
  const combinados = crianca ? DAS_CRIANCAS : COMBINADOS_DO_CLUBE
  const titulo = crianca ? 'Nossos combinados' : 'Os combinados do Clube'
  return (
    <>
      <Botao papel="outro" icone={BookOpen} onClick={() => setAberto(true)}>
        Combinados
      </Botao>
      {aberto ? (
        <Janela
          pose="happy"
          titulo={titulo}
          ouvir={[`${titulo}.`, ...combinados.map(({ texto }) => texto)]}
          onFechar={fechar}
          acoes={(sair) => (
            <Botao papel="seguir" grande={!crianca} onClick={sair}>
              Vamos lá!
            </Botao>
          )}
        >
          <ul className="m-0 flex w-full list-none flex-col gap-[calc(var(--fx-vao)*.6)] p-0 text-start">
            {combinados.map(({ icone, cor, texto }) => (
              <li key={texto} className="flex items-center gap-[calc(var(--fx-vao)*.6)]">
                <Ladrilho
                  icone={icone}
                  cor={cor}
                  className="[--kz-lado:calc(var(--fx-ladrilho)*1.2)]"
                />
                <span className="min-w-0 flex-1">{texto}</span>
                {crianca ? (
                  <ZappyOuvirButton textos={[texto]} rotulo={`Ouvir: ${texto}`} compacto />
                ) : null}
              </li>
            ))}
          </ul>
        </Janela>
      ) : null}
    </>
  )
}

/** Do Construtor em diante, os combinados também ficam à vista no fim da página. */
export function CombinadosNoFim() {
  return (
    <Parte id="clube-combinados" titulo="Os combinados do Clube">
      <Grade colunas={2}>
        {COMBINADOS_DO_CLUBE.map(({ icone, cor, texto }) => (
          <li key={texto} className="flex items-center gap-[calc(var(--fx-vao)*.5)]">
            <Ladrilho icone={icone} cor={cor} />
            <span className="min-w-0 flex-1">{texto}</span>
          </li>
        ))}
      </Grade>
    </Parte>
  )
}
