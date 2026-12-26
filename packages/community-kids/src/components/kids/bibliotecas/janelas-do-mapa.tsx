'use client'

import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  Botao,
  desde,
  Festa,
  Figura,
  type Ganho,
  Ganhos,
  Janela,
  Linha,
  Lista,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import {
  ArrowLeft,
  Flag,
  Lightbulb,
  Map as Mapa,
  NotebookPen,
  Play,
  Search,
  Star,
  Target,
} from 'lucide-react'
import Link from 'next/link'
import { KidsConfetti } from '../kids-confetti'
import { Familia } from '../moldura/familia'

const COMO_USAR = [
  {
    icone: Search,
    cor: 'azul',
    nome: 'Comece por onde quiser',
    frase: 'Escolha um assunto ou procure uma aplicação, como “desconto”, “estoque” ou “piso”.',
  },
  {
    icone: Play,
    cor: 'verde',
    nome: 'Pare e volte quando quiser',
    frase: 'As estrelas mostram as rodadas prontas. “Continuar” leva para a próxima.',
  },
  {
    icone: Lightbulb,
    cor: 'laranja',
    nome: 'Use os apoios',
    frase: 'As dicas e um exemplo resolvido ficam à mão em cada etapa.',
  },
  {
    icone: NotebookPen,
    cor: 'roxo',
    nome: 'Guarde dois testes',
    frase:
      'Compare as estratégias no seu registro. A explicação pode ser escrita ou falada, e a voz não é gravada.',
  },
  {
    icone: Target,
    cor: 'teal',
    nome: 'Feche com o desafio final',
    frase: 'Escolha uma conclusão e o argumento que a sustenta.',
  },
] as const

/** Só no Realizador, que escolhe a ordem e usa os apoios por conta própria. */
export function ComoUsarOMapa({ onFechar }: { onFechar: () => void }) {
  return (
    <Janela
      titulo="Como usar o mapa"
      largura="larga"
      ouvir={['Como usar o mapa.', ...COMO_USAR.flatMap(({ nome, frase }) => [`${nome}.`, frase])]}
      onFechar={onFechar}
      acoes={(fechar) => (
        <Botao papel="seguir" icone={Mapa} onClick={fechar}>
          Voltar ao mapa
        </Botao>
      )}
    >
      <Lista juntas>
        {COMO_USAR.map((item) => (
          <Linha key={item.nome} {...item} />
        ))}
      </Lista>
    </Janela>
  )
}

/** Aparece quando a última estrela do mapa chega. */
export function FimDoMapa({
  faixa,
  onde,
  paradas,
  finais,
  voltar,
  onFechar,
}: {
  faixa: AgeBand
  /** "Matemática, Básico" */
  onde: string
  paradas: number
  finais: boolean
  voltar: { href: string; label: string }
  onFechar: () => void
}) {
  const faisca = faixa === 'faisca'
  const jovem = desde(faixa, 'arquiteto')
  const frase = jovem ? `${onde}.` : 'Você passou por todos os lugares.'
  const estrelas = paradas * 3
  const numeros: Ganho[] = [
    ...(jovem
      ? [{ icone: Mapa, cor: 'azul', texto: String(paradas), detalhe: 'paradas' } as const]
      : []),
    { icone: Star, cor: 'amarelo', texto: `${estrelas} de ${estrelas}`, detalhe: 'estrelas' },
    ...(finais
      ? [
          {
            icone: Flag,
            cor: 'laranja',
            texto: `${paradas} de ${paradas}`,
            detalhe: 'desafios finais',
          } as const,
        ]
      : []),
  ]
  return (
    <Festa
      cor="azul"
      titulo="Você terminou o mapa inteiro!"
      className="kz-festa-do-mapa"
      foraFecha
      figura={
        faisca ? (
          <span className="kz-festa-quadro">
            <Familia arte="familia" faixa={faixa} />
            <Figura>
              <Zappy pose="celebrating" />
            </Figura>
          </span>
        ) : undefined
      }
      ouvir={faisca ? ['Você terminou o mapa inteiro!'] : ['Você terminou o mapa inteiro!', frase]}
      efeito={<KidsConfetti />}
      resumo={faisca ? undefined : <Ganhos itens={numeros} emQuadros />}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao como={Link} papel="seguir" icone={ArrowLeft} href={voltar.href}>
            {voltar.label}
          </Botao>
          <Botao papel="outro" icone={Mapa} onClick={fechar}>
            Ver o mapa
          </Botao>
        </>
      )}
    >
      {faisca ? null : frase}
    </Festa>
  )
}
