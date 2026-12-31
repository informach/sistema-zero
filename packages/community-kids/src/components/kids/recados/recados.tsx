'use client'

import {
  AvisoDeFalha,
  Botao,
  BotaoComFigura,
  BotaoDeAbertura,
  Cartao,
  Grade,
  Linha,
  Lista,
  Numero,
  Recado,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { CircleHelp, Mail, Shield, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useState } from 'react'
import { apiGet } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { TeacherThreadSummaryView } from '@/lib/types'
import { FimDaLista } from '../convivio/fim-da-lista'
import { semMarcas } from '../convivio/mensagem'
import { OuvirTexto } from '../convivio/quem-fez'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { NaoAbriu } from '../moldura/nao-abriu'
import { Parte } from '../moldura/parte'
import { RECADOS, SEM_TITULO, SOBRE } from './assuntos'
import { RostoDaEquipe } from './equipe'
import { PedidosEsperando, usePedidosGuardados } from './esperando'
import { JanelaMeIncomodou } from './incomodou'
import { useRascunhoDoPedido } from './pedido'
import { JanelaPedirAjuda } from './pedir-ajuda'

const ACOES = [
  {
    id: 'ajuda',
    icone: CircleHelp,
    cor: 'amarelo',
    nome: 'Preciso de ajuda',
    frase: 'A resposta chega aqui em Recados.',
  },
  {
    id: 'incomodou',
    icone: Shield,
    cor: 'noite',
    nome: 'Algo me incomodou',
    frase: 'Só a equipe de proteção lê.',
  },
] as const

const FRASE = 'Suas dúvidas e conversas com a equipe ficam guardadas aqui.'

/**
 * Os Recados, nas sete faixas: pedir ajuda, contar algo que incomodou, o pedido que ainda não foi e
 * as conversas com a equipe, a mais nova primeiro.
 */
export function Recados({
  recados,
  proxima,
  viewerId,
  voz,
  numeros,
}: {
  /** `null` = os recados não vieram agora (o resto da página funciona). */
  recados: readonly TeacherThreadSummaryView[] | null
  proxima: string | null
  viewerId: string
  voz: boolean
  /** Dias, moedas e XP, no alto. */
  numeros?: ReactNode
}) {
  const router = useRouter()
  const faixa = useFaixa()
  const crianca = useCrianca()
  const [aberta, setAberta] = useState<'ajuda' | 'incomodou' | null>(null)
  const pedido = useRascunhoDoPedido()
  const guardados = usePedidosGuardados()
  const lista = useLista(recados, proxima)
  const fechar = () => setAberta(null)
  return (
    <>
      <AltoDaPagina
        titulo="Recados"
        frase={FRASE}
        fala={
          crianca
            ? ['Recados.', 'Aqui a equipe fala com você.', 'Você também pode pedir ajuda.']
            : ['Recados.', FRASE]
        }
        numeros={numeros}
      />
      <Grade colunas={2} className="kz-recados-acoes">
        {ACOES.map(({ id, icone, cor, nome, frase }) =>
          faixa === 'faisca' ? (
            <li key={id}>
              <BotaoComFigura
                grande
                icone={icone}
                cor={cor}
                como={BotaoDeAbertura}
                onAbrir={() => setAberta(id)}
              >
                {nome}
              </BotaoComFigura>
            </li>
          ) : (
            <Linha
              key={id}
              como={BotaoDeAbertura}
              icone={icone}
              cor={cor}
              nome={nome}
              frase={crianca ? undefined : frase}
              onAbrir={() => setAberta(id)}
            />
          ),
        )}
      </Grade>
      {/* Sem os recados e sem os pedidos, uma falha só basta. */}
      {lista.itens === null && guardados.naoVieram ? null : <PedidosEsperando {...guardados} />}
      <Conversas {...lista} faisca={faixa === 'faisca'} />
      {!crianca && lista.itens?.length ? <ComoFunciona /> : null}
      {aberta === 'ajuda' ? (
        <JanelaPedirAjuda
          pedido={pedido}
          viewerId={viewerId}
          voz={voz}
          onFechar={fechar}
          onChegou={() => {
            void guardados.ler()
            router.refresh()
          }}
        />
      ) : null}
      {aberta === 'incomodou' ? <JanelaMeIncomodou onFechar={fechar} /> : null}
    </>
  )
}

/** As conversas que o servidor mandou e as que o "Ver mais" busca. */
function useLista(recados: readonly TeacherThreadSummaryView[] | null, proxima: string | null) {
  const [itens, setItens] = useState(recados)
  const [cursor, setCursor] = useState(proxima)
  const [buscando, setBuscando] = useState(false)
  const [falhou, setFalhou] = useState(false)
  useEffect(() => {
    setItens(recados)
    setCursor(proxima)
  }, [recados, proxima])

  async function verMais() {
    if (cursor === null || buscando) return
    setBuscando(true)
    setFalhou(false)
    try {
      const pagina = await apiGet<{
        threads: TeacherThreadSummaryView[]
        nextCursor: string | null
      }>(`/api/members/teacher-threads?before=${encodeURIComponent(cursor)}`)
      setItens((atual) => [
        ...(atual ?? []),
        ...pagina.threads.filter((novo) => !atual?.some((item) => item.id === novo.id)),
      ])
      setCursor(pagina.nextCursor)
    } catch {
      setFalhou(true)
    } finally {
      setBuscando(false)
    }
  }
  return { itens, haMais: cursor !== null, buscando, falhou, verMais }
}

function Conversas({
  itens,
  haMais,
  buscando,
  falhou,
  verMais,
  faisca,
}: ReturnType<typeof useLista> & { faisca: boolean }) {
  const crianca = useCrianca()
  if (itens === null)
    return (
      <NaoAbriu
        titulo="Os recados não vieram agora"
        frase="Eles continuam guardados. O resto da página funciona."
      />
    )
  if (itens.length === 0) return <SemRecados faisca={faisca} />
  // Só o primeiro recado novo tem o botão amarelo: um próximo passo por tela.
  const primeiroNovo = itens.find((item) => item.unread)?.id
  const conteudo = (
    <>
      <Lista>
        {itens.map((item) => (
          <CartaoDoRecado
            key={item.id}
            recado={item}
            principal={item.id === primeiroNovo}
            semAssunto={faisca}
          />
        ))}
      </Lista>
      {falhou ? <AvisoDeFalha>Os outros recados não vieram agora.</AvisoDeFalha> : null}
      <FimDaLista ha={haMais} buscando={buscando} onMais={() => void verMais()} />
    </>
  )
  if (faisca)
    return (
      <section
        aria-label="Da equipe para você"
        className="flex flex-col gap-[calc(var(--fx-vao)*0.6)]"
      >
        {conteudo}
      </section>
    )
  const titulo = crianca ? 'Da equipe para você' : 'Suas conversas'
  return (
    <Parte id="recados-conversas" titulo={titulo} ouvir={crianca ? [`${titulo}.`] : null}>
      {conteudo}
    </Parte>
  )
}

/**
 * O cartão inteiro abre a conversa. Até o Explorador, o Ouvir da mensagem fica nele em qualquer
 * tela; do tablet em diante aparece também o botão "Abrir".
 */
function CartaoDoRecado({
  recado,
  principal,
  semAssunto,
}: {
  recado: TeacherThreadSummaryView
  principal: boolean
  /** A Faísca: tudo maior, só o nome e uma frase, sem dizer do que é. */
  semAssunto: boolean
}) {
  const crianca = useCrianca()
  const previa = recado.lastMessagePreview ? semMarcas(recado.lastMessagePreview) : null
  const nome = recado.title ?? SEM_TITULO
  const novo = recado.unread ? <Selo tipo="novo">Novo</Selo> : null
  return (
    <Cartao
      como="li"
      data-novo={recado.unread || undefined}
      className="relative flex items-center gap-[calc(var(--fx-vao)*.6)]"
    >
      {/* No celular o rosto deixa lugar para a frase. */}
      <RostoDaEquipe
        grande={semAssunto}
        className={semAssunto ? 'max-sm:size-[calc(var(--fx-ladrilho)*1.3)]' : undefined}
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        {semAssunto ? null : (
          <span className="kz-apoio flex flex-wrap items-center gap-2">
            {SOBRE[recado.contextType].nome}
            {novo}
          </span>
        )}
        <h3
          className={cn(
            'kz-nome m-0 flex flex-wrap items-center gap-2',
            semAssunto && 'sm:text-(length:--fx-letra-g)',
          )}
        >
          <Link
            href={`${RECADOS}/${recado.id}`}
            prefetch={false}
            className="line-clamp-2 outline-none [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-(--fx-raio-carta) focus-visible:after:outline-4 focus-visible:after:outline-(--sz-ink) focus-visible:after:outline-offset-4"
          >
            {nome}
          </Link>
          {semAssunto ? novo : null}
        </h3>
        {previa ? (
          <span
            className={cn(
              'kz-apoio line-clamp-2 [overflow-wrap:anywhere]',
              semAssunto && 'text-(length:--fx-letra)',
            )}
          >
            {recado.lastMessageRole === 'student' ? 'Você: ' : ''}
            {previa}
          </span>
        ) : null}
      </div>
      <span className={cn('flex flex-none items-center gap-3', !crianca && 'max-sm:hidden')}>
        {crianca ? (
          <span className="relative z-10">
            <OuvirTexto texto={`${nome}. ${previa ?? ''}`} rotulo="Ouvir o recado" />
          </span>
        ) : null}
        <Botao
          como="span"
          papel={principal ? 'seguir' : 'outro'}
          icone={Mail}
          grande={semAssunto}
          className="max-sm:hidden"
          aria-hidden
        >
          Abrir
        </Botao>
      </span>
    </Cartao>
  )
}

function SemRecados({ faisca }: { faisca: boolean }) {
  const titulo = faisca ? 'Nenhum recado agora' : 'Tudo tranquilo por aqui'
  const frase = faisca
    ? 'Quando chegar um, eu aviso você.'
    : 'Quando a equipe responder, aparece aqui.'
  return (
    <Recado
      titulo={titulo}
      className="kz-recados-vazio"
      figura={<Familia arte="recado" faixa={useFaixa()} />}
      ouvir={[`${titulo}.`, frase]}
      acoes={
        faisca ? null : (
          <Botao como={Link} papel="seguir" icone={Sparkles} href="/criar" prefetch={false}>
            Continuar criando
          </Botao>
        )
      }
    >
      {frase}
    </Recado>
  )
}

const PASSOS = [
  {
    nome: 'Você manda um projeto ou uma dúvida',
    frase: 'Pode ser um jogo, uma pergunta na aula ou o Preciso de ajuda.',
  },
  {
    nome: 'A equipe olha com calma',
    frase: 'Ela joga o que você fez, lê o que você escreveu e responde aqui.',
  },
  {
    nome: 'A conversa continua',
    frase: 'Responda quantas vezes quiser. Cada recado guarda tudo.',
  },
]

/** Os três passos de um recado, do Construtor em diante. */
function ComoFunciona() {
  return (
    <Parte id="recados-como-funciona" titulo="Como funciona um recado">
      <ol className="m-0 grid list-none gap-(--fx-vao) p-0 md:grid-cols-3">
        {PASSOS.map(({ nome, frase }, i) => (
          <li key={nome} className="flex items-start gap-3">
            <Numero numero={i + 1} />
            <span className="flex min-w-0 flex-col gap-0.5">
              <b className="kz-nome">{nome}</b>
              <span className="kz-apoio">{frase}</span>
            </span>
          </li>
        ))}
      </ol>
    </Parte>
  )
}
