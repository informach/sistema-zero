'use client'

import {
  type HelpCollectionView,
  type HelpTutorialEntry,
  normalizeHelpText,
  searchHelpTutorials,
} from '@sistemazero/core/help'
import {
  Balao,
  Botao,
  Cartao,
  Grade,
  Linha,
  Lista,
  Porta,
  Procurar,
  Recado,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import {
  Calculator,
  CircleHelp,
  Layers,
  type LucideIcon,
  Mail,
  Route,
  Sparkles,
  Wallet,
} from 'lucide-react'
import Link from 'next/link'
import { type Ref, useEffect, useMemo, useRef, useState } from 'react'
import { type AssuntoDaAjuda, assuntosDaAjuda, tutoriaisDoInicio } from '@/lib/ajuda'
import { type DicaDeUso, dicasDaFaixa } from '@/lib/dicas-de-uso'
import { corDoAssunto, HELP_COLLECTION_ICON } from '@/lib/help-collections'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { Parte } from '../moldura/parte'
import { enderecoDaDica, enderecoDaExplicacao, enderecoDoAssunto } from './enderecos'
import { Explicacoes } from './explicacoes'
import { FalarComAEquipe, NaoAchou } from './falar-com-a-equipe'

const ICONE_DA_DICA: Record<DicaDeUso['icone'], LucideIcon> = {
  aprender: Route,
  criar: Sparkles,
  dinheiro: Wallet,
  conta: Calculator,
}
const FALA_DA_AJUDA = ['Precisa de alguém?', 'Chame um adulto. Ele faz junto com você.']
const ESCOLHA_UMA_FIGURA = 'Ou escolha uma figura que eu mostro como faz.'

/**
 * A primeira página da ajuda, nas sete faixas. Até o Explorador as pessoas vêm antes, porque ler e
 * digitar ainda custam; do Construtor em diante, a busca. A Faísca não tem busca.
 */
export function Ajuda({
  titulo,
  frase,
  collections,
  tutorials,
}: {
  titulo: string
  frase: string
  collections: HelpCollectionView[]
  tutorials: HelpTutorialEntry[]
}) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const [busca, setBusca] = useState('')
  const caixa = useRef<HTMLInputElement>(null)
  useEffect(() => {
    // A criança pode ter começado a escrever enquanto a ajuda carregava.
    if (caixa.current?.value) setBusca(caixa.current.value)
  }, [])
  const resultados = useRef<HTMLDivElement>(null)
  const [telaAmpla, setTelaAmpla] = useState(false)
  useEffect(() => {
    if (!window.matchMedia) return
    const ampla = window.matchMedia('(min-width: 40rem)')
    const atualizar = () => setTelaAmpla(ampla.matches)
    atualizar()
    ampla.addEventListener('change', atualizar)
    return () => ampla.removeEventListener('change', atualizar)
  }, [])
  // No celular do Explorador o botão do alto lê também a primeira pergunta.
  const lerAjudaNoAlto = faixa === 'explorador' && !telaAmpla
  const procurando = busca.trim().length >= 2
  const assuntos = assuntosDaAjuda(collections, crianca)
  const dicas = dicasDaFaixa(faixa)
  const exemplos = faixa === 'explorador' ? tutoriaisDoInicio(tutorials, collections) : []

  // A chave conserva a caixa, e o foco de quem escreve, quando ela sobe do fim para o alto.
  const procurar =
    faixa !== 'faisca' && (tutorials.length || dicas.length) ? (
      <Procurar
        key="procurar"
        caixa={caixa}
        className="kz-ajuda__busca"
        rotulo="O que você quer fazer?"
        dica={
          !crianca && telaAmpla
            ? 'O que você quer fazer? Escreva uma palavra, como jogo ou camada'
            : undefined
        }
        valor={busca}
        onMudar={setBusca}
        onDescer={() => resultados.current?.querySelector('a')?.focus()}
      />
    ) : null

  return (
    <>
      <AltoDaPagina
        titulo={titulo}
        frase={frase}
        fala={lerAjudaNoAlto ? [titulo, frase, ...FALA_DA_AJUDA] : [titulo, frase]}
      />
      {procurando || !crianca ? procurar : null}
      {procurando ? (
        <Encontrados
          key="encontrados"
          ref={resultados}
          busca={busca}
          dicas={dicas}
          collections={collections}
          tutorials={tutorials}
          onLimpar={() => setBusca('')}
        />
      ) : (
        <div key="assuntos" className="flex flex-col gap-(--fx-vao)">
          {crianca ? <Gente lerNoAlto={lerAjudaNoAlto} /> : null}
          {faixa === 'faisca' ? (
            <Balao pose="happy" ouvir={[ESCOLHA_UMA_FIGURA]}>
              {ESCOLHA_UMA_FIGURA}
            </Balao>
          ) : dicas.length ? (
            <Parte id="ajuda-dicas" titulo="Dicas para o que você está fazendo">
              <Lista juntas>
                {dicas.map((dica) => (
                  <LinhaDaDica key={dica.id} dica={dica} />
                ))}
              </Lista>
            </Parte>
          ) : null}
          <Assuntos assuntos={assuntos} dicas={faixa === 'faisca' ? dicas : []} />
          {exemplos.length ? (
            <Parte
              id="ajuda-exemplos"
              titulo="Veja como se faz"
              ouvir={['Veja como se faz.', 'Toque em um exemplo.']}
            >
              <Explicacoes itens={exemplos} />
            </Parte>
          ) : null}
        </div>
      )}
      {crianca && !procurando ? procurar : null}
      {crianca ? null : <NaoAchou key="nao-achou" />}
    </>
  )
}

function LinhaDaDica({ dica }: { dica: DicaDeUso }) {
  return (
    <Linha
      como={Link}
      href={enderecoDaDica(dica.id)}
      icone={ICONE_DA_DICA[dica.icone]}
      cor={dica.cor}
      nome={dica.titulo}
      frase={dica.frase}
    />
  )
}

/** Até o Explorador: quem pode ajudar agora, antes de qualquer explicação. */
function Gente({ lerNoAlto }: { lerNoAlto: boolean }) {
  const faixa = useFaixa()
  return (
    <Cartao
      como="section"
      aria-labelledby="ajuda-gente"
      className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*.8)]"
    >
      <Familia arte="adulto" faixa={faixa} className="h-30 w-auto lg:h-38" />
      <div className="min-w-40 flex-1">
        <TituloDaParte id="ajuda-gente" ouvir={lerNoAlto ? null : FALA_DA_AJUDA}>
          Precisa de alguém?
        </TituloDaParte>
      </div>
      <div className="flex flex-col gap-[calc(var(--fx-vao)*.45)] max-sm:w-full">
        <ChamarAdulto grande />
        {faixa === 'explorador' ? <FalarComAEquipe cheio /> : null}
      </div>
    </Cartao>
  )
}

/** Um bloco por assunto, na cor do lugar de que ele fala. */
function Assuntos({
  assuntos,
  dicas,
}: {
  assuntos: readonly AssuntoDaAjuda[]
  /** Na Faísca, as explicações da plataforma entram no meio das figuras. */
  dicas: readonly DicaDeUso[]
}) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const comMao = faixa === 'faisca'
  if (!assuntos.length && !dicas.length) return crianca ? null : <SemAssuntos />
  const blocos = (
    <Grade>
      {assuntos.map((assunto) => (
        <li key={assunto.id}>
          <Porta
            cheia
            comMao={comMao}
            como={Link}
            href={enderecoDoAssunto(assunto.slug)}
            prefetch={false}
            className={crianca ? undefined : 'p-[calc(var(--fx-vao)*.7)]'}
            nome={assunto.titulo}
            frase={crianca ? undefined : tutoriais(assunto.quantos)}
            icone={HELP_COLLECTION_ICON[assunto.icone] ?? HELP_COLLECTION_ICON.book}
            cor={corDoAssunto(assunto.tom, assunto.icone)}
          />
        </li>
      ))}
      {dicas.map((dica) => (
        <li key={dica.id}>
          <Porta
            cheia
            comMao={comMao}
            como={Link}
            href={enderecoDaDica(dica.id)}
            prefetch={false}
            nome={dica.curto ?? dica.titulo}
            icone={ICONE_DA_DICA[dica.icone]}
            cor={dica.cor}
          />
        </li>
      ))}
    </Grade>
  )
  if (comMao) return blocos
  return (
    <Parte
      id="ajuda-assuntos"
      titulo={crianca ? 'Sobre o que é?' : 'Ou escolha por assunto'}
      ouvir={crianca ? ['Sobre o que é?', 'Toque em um assunto.'] : null}
    >
      {blocos}
    </Parte>
  )
}
const tutoriais = (quantos: number) => (quantos === 1 ? '1 tutorial' : `${quantos} tutoriais`)

function SemAssuntos() {
  const titulo = 'Os primeiros tutoriais estão a caminho'
  const frase = 'Enquanto isso, o botão Preciso de ajuda, dentro da aula, fala com a equipe.'
  return (
    <Recado titulo={titulo} ouvir={[`${titulo}.`, frase]}>
      {frase}
    </Recado>
  )
}

/** O que a busca achou, enquanto a pessoa escreve. Abre a explicação, nunca o assunto dela. */
function Encontrados({
  ref,
  busca,
  dicas,
  collections,
  tutorials,
  onLimpar,
}: {
  ref: Ref<HTMLDivElement>
  busca: string
  dicas: readonly DicaDeUso[]
  collections: HelpCollectionView[]
  tutorials: HelpTutorialEntry[]
  onLimpar: () => void
}) {
  const crianca = useCrianca()
  const achados = useMemo(() => {
    const locais = dicas.map((dica) => ({
      dica,
      title: dica.titulo,
      summary: dica.frase,
      keywords: [],
      searchText: normalizeHelpText(dica.passos.join(' ')),
    }))
    return searchHelpTutorials([...tutorials, ...locais], busca, 9).map(({ entry }) => entry)
  }, [tutorials, dicas, busca])
  const colecoes = useMemo(() => new Map(collections.map((c) => [c.id, c])), [collections])
  return (
    <div ref={ref} className="flex flex-col gap-(--fx-vao)">
      <p role="status" className="sr-only">
        {achados.length === 1 ? '1 explicação' : `${achados.length} explicações`}
      </p>
      {achados.length ? (
        <Parte id="ajuda-encontrados" titulo="O que encontramos">
          {crianca ? (
            <Explicacoes
              itens={achados.filter((item): item is HelpTutorialEntry => 'collectionId' in item)}
            />
          ) : (
            <Lista juntas>
              {achados.map((item) => {
                if ('dica' in item) return <LinhaDaDica key={item.dica.id} dica={item.dica} />
                const colecao = colecoes.get(item.collectionId)
                return (
                  <Linha
                    key={item.id}
                    como={Link}
                    href={enderecoDaExplicacao(item.slug)}
                    prefetch={false}
                    icone={colecao ? HELP_COLLECTION_ICON[colecao.icon] : CircleHelp}
                    cor={colecao ? corDoAssunto(colecao.tone, colecao.icon) : 'azul'}
                    nome={item.title}
                    frase={`Em ${colecao?.title ?? item.collectionSlug}`}
                  />
                )
              })}
            </Lista>
          )}
        </Parte>
      ) : (
        <Recado
          titulo="Não achei essa resposta"
          ouvir={['Não achei essa resposta.', 'Tente outra palavra ou pergunte para a equipe.']}
          acoes={
            <>
              <Botao como={Link} papel="seguir" icone={Mail} href="/recados" prefetch={false}>
                Perguntar para a equipe
              </Botao>
              <Botao papel="outro" icone={Layers} onClick={onLimpar}>
                Ver os assuntos
              </Botao>
            </>
          }
        >
          Tente outra palavra ou pergunte para a equipe.
        </Recado>
      )}
    </div>
  )
}
