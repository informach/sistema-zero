'use client'

import type { HelpTutorialEntry } from '@sistemazero/core/help'
import {
  Balao,
  Botao,
  Cartao,
  Foto,
  Grade,
  Numero,
  Recado,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, Layers, Lightbulb } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { FimDaLista } from '../convivio/fim-da-lista'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { ToolArt } from '../tool-art'
import { COMO_FAZER, enderecoDaExplicacao } from './enderecos'

const NO_EXPLORADOR = 6

/** As capas de Desenhar usam a mesma arte dos desenhos do Pinta. */
const CAPAS_DO_PINTA = new Map<string, readonly [string, string]>([
  // Faísca e Explorador, depois Construtor em diante.
  ['pintar-com-o-balde', ['d-peixe', 'd-peixe']],
  ['a-cor-vazou', ['d-ceu', 'd-estrela']],
  ['formas', ['d-flor', 'd-flor']],
  ['desenhar-formas', ['d-flor', 'd-flor']],
  ['mover', ['d-gato', 'd-gatoheroi']],
  ['mover-uma-parte', ['d-gato', 'd-gatoheroi']],
  ['desfazer', ['d-castelo', 'd-castelo']],
  ['desfazer-e-refazer', ['d-castelo', 'd-castelo']],
  ['versao', ['d-monstro', 'd-slime']],
  ['guardar-uma-versao', ['d-monstro', 'd-slime']],
  ['usar-num-jogo', ['d-estrela', 'd-fase']],
])

/** Uma explicação no meio das outras: a figura da ferramenta, o nome e, do Construtor em diante, a frase. */
function CartaoDaExplicacao({
  item,
  numero,
  nivel: Titulo,
}: {
  item: HelpTutorialEntry
  /** A ordem dentro do assunto, do Construtor em diante. */
  numero?: number
  nivel: 'h2' | 'h3'
}) {
  const crianca = useCrianca()
  const faisca = useFaixa() === 'faisca'
  const capa =
    item.toolRef === 'pinta' ? CAPAS_DO_PINTA.get(item.slug)?.[crianca ? 0 : 1] : undefined
  return (
    <Cartao
      como="li"
      solto
      className="relative flex min-w-0 flex-col gap-[0.6em] p-[calc(var(--fx-vao)*.4)]"
    >
      <Foto
        src={capa ? `/ilustra/explorador/${capa}.svg` : null}
        icone={Lightbulb}
        figura={item.toolRef ? <ToolArt tool={item.toolRef} className="h-3/5 w-auto" /> : undefined}
        className={faisca ? 'aspect-[4/3]' : 'aspect-[16/10]'}
      />
      <div className="flex flex-1 items-start gap-[0.7em] px-[0.3em] pb-[0.3em]">
        {numero ? <Numero numero={numero} suave /> : null}
        <div className="min-w-0 flex-1">
          <Titulo className="kz-nome m-0">
            <Link
              href={enderecoDaExplicacao(item.slug)}
              prefetch={false}
              className="outline-none after:absolute after:inset-0 after:rounded-(--fx-raio-carta) focus-visible:after:outline-4 focus-visible:after:outline-(--sz-ink) focus-visible:after:outline-offset-4"
            >
              {item.title}
            </Link>
          </Titulo>
          {!crianca && item.summary ? <p className="kz-apoio m-0">{item.summary}</p> : null}
        </div>
        {crianca ? (
          <span className="relative z-10 flex-none">
            <ZappyOuvirButton textos={[item.title]} rotulo={`Ouvir: ${item.title}`} compacto />
          </span>
        ) : null}
      </div>
    </Cartao>
  )
}

/** As explicações em cartões. No Explorador, seis de cada vez quando a lista é a do assunto. */
export function Explicacoes({
  itens,
  numeradas = false,
  aosPoucos = false,
  nivel = 'h3',
}: {
  itens: readonly HelpTutorialEntry[]
  numeradas?: boolean
  aosPoucos?: boolean
  nivel?: 'h2' | 'h3'
}) {
  const [quantas, setQuantas] = useState(aosPoucos ? NO_EXPLORADOR : itens.length)
  const mostradas = aosPoucos ? itens.slice(0, quantas) : itens
  return (
    <>
      <Grade>
        {mostradas.map((item, indice) => (
          <CartaoDaExplicacao
            key={item.id}
            item={item}
            numero={numeradas ? indice + 1 : undefined}
            nivel={nivel}
          />
        ))}
      </Grade>
      <FimDaLista
        ha={mostradas.length < itens.length}
        buscando={false}
        onMais={() => setQuantas((n) => n + NO_EXPLORADOR)}
      />
    </>
  )
}

/** As explicações de um assunto, na ordem que a equipe deu. */
export function ExplicacoesDoAssunto({ itens }: { itens: readonly HelpTutorialEntry[] }) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  if (!itens.length) return <AssuntoVazio />
  const convite = faixa === 'faisca' ? 'Qual você quer ver?' : 'Toque no que você quer fazer.'
  return (
    <>
      {crianca ? (
        <Balao pose="happy" ouvir={[convite]}>
          {convite}
        </Balao>
      ) : null}
      <Explicacoes
        itens={itens}
        numeradas={!crianca}
        aosPoucos={faixa === 'explorador'}
        nivel="h2"
      />
    </>
  )
}

/** Um assunto que ainda não tem explicação: na Faísca, um adulto; nas outras, os outros assuntos. */
function AssuntoVazio() {
  const faixa = useFaixa()
  const crianca = useCrianca()
  if (faixa === 'faisca')
    return (
      <Recado
        titulo="Esta ajuda ainda não chegou"
        figura={<Familia arte="adulto" faixa={faixa} />}
        ouvir={['Esta ajuda ainda não chegou.', 'Um adulto pode ver com você.']}
        acoes={
          <>
            <ChamarAdulto grande />
            <Botao como={Link} papel="outro" icone={ArrowLeft} href={COMO_FAZER} grande>
              Ver outra
            </Botao>
          </>
        }
      >
        Um adulto pode ver com você.
      </Recado>
    )
  const titulo = crianca ? 'Ainda não tem exemplo aqui' : 'Ainda não tem tutorial aqui'
  const frase = crianca
    ? 'Escolha outro assunto ou pergunte para a equipe.'
    : 'Volte ao Como fazer e procure em outro assunto.'
  return (
    <Recado
      titulo={titulo}
      figura={<Familia arte="recado" faixa={faixa} />}
      ouvir={[`${titulo}.`, frase]}
      acoes={
        <Botao como={Link} papel="seguir" icone={Layers} href={COMO_FAZER}>
          Ver os assuntos
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}
