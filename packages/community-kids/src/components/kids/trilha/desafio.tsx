'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerChallengeItemView } from '@sistemazero/core/band-tracks'
import {
  Balao,
  Botao,
  Cartao,
  Cartaz,
  type CorDeFuncao,
  Destaque,
  desde,
  Figura,
  Foto,
  Grade,
  Ladrilho,
  Linha,
  Lista,
  Selo,
  TituloDaParte,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  CircleHelp,
  CloudCheck,
  Hand,
  Lock,
  type LucideIcon,
  Play,
  RotateCcw,
  Trophy,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { areaDaTrilha } from '@/lib/aprender'
import { itemHref, itemStatus } from '@/lib/band-tracks'
import { FROM_CHALLENGES } from '@/lib/course-return'
import { desafioDoDestaque } from '@/lib/trilha'
import { cenaComposta } from '../faisca/cena-art'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { Parte } from '../moldura/parte'
import { voltarPara } from '../nav'
import { PedagogicalDifficultyBadges } from '../pedagogical-difficulty-badges'
import { EtapaQueAbre } from './etapa'
import { SeloDaEtapa } from './selo-da-etapa'

export interface GrupoDeDesafios {
  readonly id: string
  /** "Matemática". */
  readonly nome: string
  readonly areaSlug: string | null
  readonly itens: readonly LearnerChallengeItemView[]
}

export interface DadosDoDesafio {
  readonly faixa: AgeBand
  /** A faixa de onde os desafios vêm: "Construtor". */
  readonly daFaixa: string
  readonly nivelPara: AgeBand | null
  /** O grupo escolhido vem primeiro. */
  readonly grupos: readonly GrupoDeDesafios[]
  /** Só no Arquiteto: as "Situações e mudanças" escritas no curso do desafio em destaque. */
  readonly situacoes?: readonly string[]
}

const NAO_SE_PERDE =
  'O que você fizer aqui não se perde: na próxima faixa estes desafios já aparecem prontos na sua trilha.'

function falaDoZappy(faixa: AgeBand, daFaixa: string): string {
  if (faixa === 'faisca') return 'São desafios de criança maior. Se quiser parar, tudo bem!'
  if (faixa === 'explorador')
    return `Estes são da faixa ${daFaixa}. Pode parar quando quiser e voltar depois!`
  return NAO_SE_PERDE
}

const chave = (item: LearnerChallengeItemView) => `${item.kind}:${item.id}`
const contaDos = (itens: readonly unknown[]) =>
  itens.length === 1 ? '1 desafio' : `${itens.length} desafios`

/** Onde os desafios da faixa seguinte moram. O Realizador é a última faixa e não tem. */
export function Desafio({ faixa, daFaixa, nivelPara, grupos, situacoes = [] }: DadosDoDesafio) {
  const [atual, ...outros] = grupos
  if (!atual) return null
  const crianca = !desde(faixa, 'construtor')
  const frase = `Desafio de ${atual.nome}. Escolhidos da faixa ${daFaixa}, valem XP em dobro.`
  const fala = falaDoZappy(faixa, daFaixa)
  const alto = (
    <>
      <AltoDaPagina
        titulo="Quer ir além?"
        frase={frase}
        fala={crianca ? ['Quer ir além?'] : ['Quer ir além?', frase]}
        voltar={voltarPara('/trilhas')}
      />
      <Balao pose="happy" ouvir={[fala]}>
        {fala}
      </Balao>
    </>
  )
  const todos = grupos.flatMap((grupo) => grupo.itens)
  if (faixa === 'faisca')
    return (
      <>
        {alto}
        <Grade colunas={3} noTablet={2}>
          {todos.map((item) => (
            <DesafioInteiro key={chave(item)} item={item} />
          ))}
        </Grade>
        <FicaGuardado itens={todos} />
      </>
    )
  if (faixa === 'arquiteto')
    return (
      <>
        {alto}
        <DesafioEmDestaque itens={todos} atual={atual} situacoes={situacoes} grupos={grupos} />
      </>
    )
  // O amarelo fica num só: o primeiro desafio que já começou.
  const comecado = todos.find((item) => !item.done && itemStatus(item).action === 'Continuar')
  const cartoes = (itens: readonly LearnerChallengeItemView[]) => (
    <Grade colunas={3} noTablet={2}>
      {itens.map((item) => (
        <DesafioCartao
          key={chave(item)}
          item={item}
          faixa={faixa}
          daFaixa={daFaixa}
          nivelPara={nivelPara}
          seguir={item === comecado}
        />
      ))}
    </Grade>
  )
  return (
    <>
      {alto}
      {crianca ? (
        grupos.map((grupo) => (
          <Parte
            key={grupo.id}
            id={`desafios-${grupo.id}`}
            titulo={grupo.nome}
            ouvir={[grupo.nome]}
          >
            {cartoes(grupo.itens)}
          </Parte>
        ))
      ) : (
        <Parte id="desafios" titulo="Os desafios">
          {cartoes(atual.itens)}
        </Parte>
      )}
      <ComoFunciona faixa={faixa} />
      {crianca || outros.length === 0 ? null : (
        <Parte id="desafio-outros" titulo="Outros desafios">
          <Lista>
            {outros.map((grupo) => (
              <Linha
                key={grupo.id}
                como={Link}
                href={`/trilhas/desafio?trilha=${grupo.id}`}
                prefetch={false}
                {...areaDaTrilha(grupo.areaSlug)}
                nome={grupo.nome}
                frase={contaDos(grupo.itens)}
              />
            ))}
          </Lista>
        </Parte>
      )}
    </>
  )
}

const noite = () =>
  cenaComposta({ fundo: 'noite', pecas: [{ id: 'estrela', x: 590, y: 320, escala: 2.4 }] })

/** A capa: a arte do curso ou, na biblioteca, o selo dela sobre o roxo claro. */
function Capa({ item, crianca }: { item: LearnerChallengeItemView; crianca: boolean }) {
  if (item.kind === 'library')
    return (
      <Foto
        src={null}
        figura={<SeloDaEtapa item={{ ...item, done: false }} />}
        className="bg-(--kz-roxo)/16"
      />
    )
  return <Foto src={item.coverImageUrl ?? (crianca ? noite() : null)} icone={Trophy} />
}

/** Na Faísca o cartão inteiro abre o desafio. */
function DesafioInteiro({ item }: { item: LearnerChallengeItemView }) {
  const href = itemHref(item, FROM_CHALLENGES)
  const cartaz = {
    foto: <Capa item={item} crianca />,
    selo: item.done ? (
      <Selo tipo="feito">Feito</Selo>
    ) : (
      <Selo className="bg-(--kz-noite) text-white">Desafio</Selo>
    ),
    nivel: 'h2' as const,
    nome: item.title,
    lado: <ZappyOuvirButton textos={[item.title]} rotulo={`Ouvir ${item.title}`} compacto />,
  }
  return (
    <li>
      {href ? (
        <Cartaz {...cartaz} como={Link} href={href} prefetch={false} />
      ) : (
        <Cartaz {...cartaz} />
      )}
    </li>
  )
}

/** Na Faísca, o único botão da página leva ao primeiro desafio que falta. */
function FicaGuardado({ itens }: { itens: readonly LearnerChallengeItemView[] }) {
  const item = itens.find((um) => !um.done && itemHref(um, FROM_CHALLENGES))
  const frase = 'O que você faz aqui fica guardado'
  return (
    <Cartao
      como="section"
      aria-label={frase}
      className="flex flex-wrap items-center gap-(--fx-vao)"
    >
      <Figura className="shrink-0">
        <Zappy pose="celebrating" />
      </Figura>
      <p className="kz-nome min-w-0 flex-[1_1_12rem]">{frase}</p>
      <ZappyOuvirButton textos={[`${frase}.`]} compacto />
      {item ? (
        <Botao
          papel="seguir"
          grande
          como={Link}
          href={itemHref(item, FROM_CHALLENGES) ?? '/trilhas'}
          prefetch={false}
          aria-label={`${itemStatus(item).action}: ${item.title}`}
        >
          {itemStatus(item).action}
        </Botao>
      ) : null}
    </Cartao>
  )
}

function DesafioCartao({
  item,
  faixa,
  daFaixa,
  nivelPara,
  seguir,
}: {
  item: LearnerChallengeItemView
  faixa: AgeBand
  daFaixa: string
  nivelPara: AgeBand | null
  seguir: boolean
}) {
  const explorador = faixa === 'explorador'
  const visionario = desde(faixa, 'visionario')
  const { line, action } = itemStatus(item)
  const href = itemHref(item, FROM_CHALLENGES)
  const continua = action === 'Continuar'
  const palavra = !explorador || continua ? action : item.done ? 'Fazer de novo' : 'Tentar'
  const icone = item.done ? RotateCcw : explorador && !continua ? Trophy : Play
  const papel = seguir ? 'seguir' : 'outro'
  return (
    <li>
      <Cartaz
        foto={<Capa item={item} crianca={explorador} />}
        selo={item.done ? <Selo tipo="feito">Feito</Selo> : null}
        nome={item.title}
        frase={explorador ? item.subtitle : line}
        lado={
          explorador ? (
            <ZappyOuvirButton
              textos={[item.title, item.subtitle ?? '']}
              rotulo={`Ouvir ${item.title}`}
              compacto
            />
          ) : null
        }
        acao={
          href && !explorador ? (
            <Botao
              papel={papel}
              icone={icone}
              cheio
              como={Link}
              href={href}
              prefetch={false}
              aria-label={`${palavra}: ${item.title}`}
            >
              {palavra}
            </Botao>
          ) : (
            // No Explorador, a janela conta de qual faixa ele vem antes de abrir.
            <EtapaQueAbre
              item={item}
              href={href}
              desafioDa={daFaixa}
              botao={{ papel, icone: href ? icone : Lock, cheio: true }}
            >
              {href ? palavra : 'Ainda fechado'}
            </EtapaQueAbre>
          )
        }
      >
        {visionario && item.subtitle ? <p className="kz-apoio">{item.subtitle}</p> : null}
        {visionario ? (
          <PedagogicalDifficultyBadges
            classifications={item.pedagogicalClassifications}
            ageBand={nivelPara}
          />
        ) : null}
      </Cartaz>
    </li>
  )
}

const FUNCIONA: readonly [LucideIcon, CorDeFuncao, string][] = [
  [Hand, 'azul', 'Você escolhe se quer fazer. Ninguém cobra.'],
  [CircleHelp, 'amarelo', 'Ficou difícil? Peça ajuda em Como fazer ou para quem está com você.'],
  [CloudCheck, 'verde', 'Pode parar no meio. Sua criação fica guardada.'],
]
const FUNCIONA_NO_EXPLORADOR: typeof FUNCIONA = [
  [Zap, 'azul', 'Vale XP em dobro.'],
  [RotateCcw, 'roxo', 'Errou? Tente de outro jeito.'],
  [CircleHelp, 'amarelo', 'Travou? Toque em Me ajuda.'],
]
const PASSOS_DO_ARQUITETO = [
  'Leia o desafio e escreva o critério de pronto antes de começar.',
  'Planeje no Pensa: as partes, os eventos e o que muda entre eles.',
  'Monte no Estúdio e teste os casos normais, os limites e os inesperados.',
  'Entregue com o que decidiu e o que ainda não funciona.',
]

function ComoFunciona({ faixa }: { faixa: AgeBand }) {
  const itens = faixa === 'explorador' ? FUNCIONA_NO_EXPLORADOR : FUNCIONA
  const passos = faixa === 'arquiteto'
  return (
    <Cartao
      como="section"
      aria-labelledby="desafio-como"
      className="flex flex-col gap-[calc(var(--fx-vao)*0.6)]"
    >
      <TituloDaParte
        id="desafio-como"
        ouvir={
          faixa === 'explorador' ? ['Como funciona.', ...itens.map(([, , texto]) => texto)] : null
        }
      >
        Como funciona
      </TituloDaParte>
      {passos ? (
        <>
          <ol className="m-0 grid list-none gap-[calc(var(--fx-vao)*0.7)] p-0 sm:grid-cols-2 xl:grid-cols-4">
            {PASSOS_DO_ARQUITETO.map((texto, i) => (
              <li key={texto} className="flex items-start gap-3">
                <b
                  aria-hidden
                  className="grid size-(--fx-ladrilho) shrink-0 place-items-center rounded-full bg-(--kz-acao-suave) text-(--sz-action)"
                >
                  {i + 1}
                </b>
                <span className="self-center">{texto}</span>
              </li>
            ))}
          </ol>
          <p className="kz-apoio m-0">Você escolhe se quer fazer e pode parar no meio.</p>
        </>
      ) : (
        <ul className="m-0 grid list-none gap-[calc(var(--fx-vao)*0.7)] p-0 md:grid-cols-3">
          {itens.map(([icone, cor, texto]) => (
            <li key={texto} className="flex items-center gap-3">
              <Ladrilho icone={icone} cor={cor} />
              <span className="min-w-0">{texto}</span>
            </li>
          ))}
        </ul>
      )}
    </Cartao>
  )
}

const temas = (item: LearnerChallengeItemView) =>
  (item.pedagogicalClassifications ?? []).map(({ topic }) => topic)

/** No Arquiteto: um desafio em destaque, com os temas, as situações do curso e os quatro passos. */
function DesafioEmDestaque({
  itens,
  atual,
  situacoes,
  grupos,
}: {
  itens: readonly LearnerChallengeItemView[]
  atual: GrupoDeDesafios
  situacoes: readonly string[]
  grupos: readonly GrupoDeDesafios[]
}) {
  const item = desafioDoDestaque(atual.itens)
  if (!item) return null
  const { action } = itemStatus(item)
  const href = itemHref(item, FROM_CHALLENGES)
  const outros = itens.filter((outro) => outro !== item)
  const areaDo = (outro: LearnerChallengeItemView) =>
    grupos.find((grupo) => grupo.itens.includes(outro))?.nome
  return (
    <>
      <Destaque
        id="desafio-destaque"
        cor="verde"
        ouvir={null}
        titulo={item.title}
        arte={item.kind === 'library' ? <Capa item={item} crianca={false} /> : item.coverImageUrl}
        acoes={
          href ? (
            <Botao papel="seguir" grande como={Link} href={href} prefetch={false}>
              {action === 'Começar' ? 'Aceitar o desafio' : action}
            </Botao>
          ) : (
            <Selo>Ainda fechado</Selo>
          )
        }
      >
        {item.subtitle ? <p>{item.subtitle}</p> : null}
        <div className="flex flex-wrap gap-1.5">
          {temas(item)
            .slice(0, 2)
            .map((tema) => (
              <Selo key={tema}>{tema}</Selo>
            ))}
          <Selo tipo="premio" icone={Zap}>
            XP em dobro
          </Selo>
          <Selo>Opcional</Selo>
        </div>
      </Destaque>
      {situacoes.length ? (
        <Parte id="desafio-situacoes" titulo="Situações e mudanças">
          <Lista>
            {situacoes.map((linha) => (
              <Linha key={linha} nome={linha} />
            ))}
          </Lista>
        </Parte>
      ) : null}
      <ComoFunciona faixa="arquiteto" />
      {outros.length ? (
        <Parte id="desafio-outros" titulo="Outros desafios">
          <Lista className="kz-outros-desafios">
            {outros.map((outro) => {
              const link = itemHref(outro, FROM_CHALLENGES)
              const area = areaDo(outro)
              const linha = {
                figura: <SeloDaEtapa item={{ ...outro, done: false }} lugar="meta" />,
                nome: outro.title,
                frase: outro.subtitle ?? undefined,
                lado: area ? <Selo>{area}</Selo> : null,
              }
              return link ? (
                <Linha key={chave(outro)} {...linha} como={Link} href={link} prefetch={false} />
              ) : (
                <Linha key={chave(outro)} {...linha} />
              )
            })}
          </Lista>
        </Parte>
      ) : null}
    </>
  )
}
