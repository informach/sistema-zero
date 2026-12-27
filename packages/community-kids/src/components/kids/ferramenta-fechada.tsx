'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Botao,
  Cartao,
  type CorDeFuncao,
  Foto,
  type Icone,
  Linha,
  Lista,
  Recado,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { defaultBandName } from '@sistemazero/member-shell/lib/learner-tools'
import {
  ArrowLeft,
  Blocks,
  BookOpen,
  Box,
  Cloud,
  Gamepad2,
  Image,
  Lightbulb,
  Palette,
  Play,
  Route,
  Share2,
  Sparkles,
  Workflow,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { comLugar, comunidadeContinuarUrl } from '@/lib/links'
import { KidsBand } from './kids-band'
import { AltoDaPagina } from './moldura/alto-da-pagina'
import { ChamarAdulto } from './moldura/chamar-adulto'
import { useFaixa } from './moldura/faixa'
import { PortaDaGaleria } from './moldura/porta-da-galeria'
import { VerComAdulto } from './moldura/ver-com-adulto'
import { voltarPara } from './nav'

/**
 * As portas das ferramentas, nas sete faixas: fora do acesso da conta, de outra faixa e o Estúdio
 * ainda sem blocos. Nunca aparece preço nem plano. Até o Explorador a tela diz o que a criança faria
 * ali e convida a mostrar para um adulto; do Construtor em diante mostra o que tem dentro e como
 * entrar na Comunidade.
 */
export type FerramentaDaPorta = 'estudio' | 'pinta' | 'molda' | 'pensa'

type Porta = {
  nome: string
  faria: string
  arte: string
  guardado: string
  dentro: readonly (readonly [Icone, CorDeFuncao, string])[]
}

const PORTA: Record<FerramentaDaPorta, Porta> = {
  estudio: {
    nome: 'Estúdio',
    faria: 'Aqui você faria os seus jogos com blocos.',
    arte: 'h-robo',
    guardado: 'Seus jogos continuam guardados.',
    dentro: [
      [Blocks, 'azul', 'Monte jogos com blocos que viram código'],
      [Gamepad2, 'verde', 'Teste e jogue o que você criou'],
      [Share2, 'rosa', 'Compartilhe as suas criações'],
    ],
  },
  pinta: {
    nome: 'Pinta',
    faria: 'Aqui você desenharia personagens e lugares.',
    arte: 'd-dragao',
    guardado: 'Seus desenhos continuam guardados.',
    dentro: [
      [Image, 'roxo', 'Desenhe personagens, cenários e peças'],
      [Sparkles, 'rosa', 'Crie animações pixel a pixel'],
      [Blocks, 'azul', 'Use os seus desenhos no Estúdio'],
    ],
  },
  molda: {
    nome: 'Molda',
    faria: 'Aqui você montaria coisas em 3D com formas.',
    arte: 'm-castelo',
    guardado: 'Seus modelos continuam guardados.',
    dentro: [
      [Box, 'teal', 'Monte modelos 3D com caixas, rampas, cilindros e bolas'],
      [Palette, 'roxo', 'Pinte direto na superfície e crie texturas'],
      [Cloud, 'azul', 'Crie céus 360° que iluminam o seu jogo'],
    ],
  },
  pensa: {
    nome: 'Pensa',
    faria: 'Aqui você planejaria um jogo com figuras.',
    arte: 'p-sapo',
    guardado: 'Suas ideias continuam guardadas.',
    dentro: [
      [Lightbulb, 'laranja', 'Registre ideias com palavras, desenhos e imagens'],
      [Workflow, 'azul', 'Ligue e organize as ideias no seu quadro'],
      [Sparkles, 'roxo', 'Retome o quadro e experimente outras possibilidades'],
    ],
  },
}

function Pagina({ nome, frase, children }: { nome: string; frase: string; children: ReactNode }) {
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina titulo={nome} fala={[nome, frase]} voltar={voltarPara('/criar')} />
      {children}
    </KidsBand>
  )
}

function VoltarParaCriar({ principal = false }: { principal?: boolean }) {
  return (
    <Botao
      como={Link}
      papel={principal ? 'seguir' : 'outro'}
      icone={ArrowLeft}
      href="/criar"
      prefetch={false}
    >
      Voltar para Criar
    </Botao>
  )
}

function Arte({ de }: { de: string }) {
  return <Foto src={`/ilustra/explorador/${de}.svg`} />
}

/** O que a pessoa lê no cartão da Comunidade: o que ela ganha lá, sem prometer outra faixa. */
export function fraseDaComunidade(
  ferramenta: FerramentaDaPorta,
  faixa: AgeBand | null,
  opensAt: AgeBand | null = null,
  earned = false,
): string {
  const { nome, guardado } = PORTA[ferramenta]
  const veja =
    faixa === 'realizador'
      ? 'Veja como entrar na Comunidade.'
      : 'Chame o seu responsável para ver com você como entrar na Comunidade.'
  if (earned)
    return `O ${nome} já faz parte das suas ferramentas. ${guardado} Com a assinatura, ele volta a abrir para você. ${veja}`
  const chega = opensAt ? ` O ${nome} chega na faixa ${defaultBandName(opensAt)}.` : ''
  return `Na Comunidade, cada faixa traz ferramentas novas.${chega} ${veja}`
}

/** A conta não tem a ferramenta. */
export function FerramentaForaDoAcesso({
  ferramenta,
  opensAt = null,
  earned = false,
}: {
  ferramenta: FerramentaDaPorta
  /** A faixa em que ela chega (`toolOpensAtBand`), quando ainda está à frente. */
  opensAt?: AgeBand | null
  /** Já fazia parte das ferramentas: a tela diz que o que a pessoa fez continua guardado. */
  earned?: boolean
}) {
  const faixa = useFaixa()
  const { nome, faria, arte, guardado, dentro } = PORTA[ferramenta]
  if (faixa === 'faisca' || faixa === 'explorador') {
    const titulo = earned
      ? `O ${nome} não abre para você agora`
      : `O ${nome} ainda não abre para você`
    const texto = `${earned ? guardado : faria} Mostre esta tela para um adulto.`
    return (
      <Pagina nome={nome} frase={`${titulo}.`}>
        <Recado
          daPagina
          titulo={titulo}
          figura={<Arte de={arte} />}
          ouvir={[`${titulo}.`, texto]}
          acoes={
            <>
              <ChamarAdulto rotulo="Mostrar para um adulto" />
              <VoltarParaCriar />
            </>
          }
        >
          {texto}
        </Recado>
      </Pagina>
    )
  }
  const titulo = `O ${nome} faz parte da Comunidade dos Criadores`
  return (
    <Pagina nome={nome} frase={`${titulo}.`}>
      <div className="grid items-start gap-(--fx-vao) lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Cartao
          como="section"
          aria-labelledby="ferramenta-fechada"
          className="flex flex-col gap-[calc(var(--fx-vao)*0.6)]"
        >
          <Arte de={arte} />
          <h2 id="ferramenta-fechada" className="kz-secao">
            {titulo}
          </h2>
          <p className="kz-apoio">{fraseDaComunidade(ferramenta, faixa, opensAt, earned)}</p>
          <div className="kz-acoes justify-start">
            <VerComAdulto
              href={comLugar(
                comunidadeContinuarUrl(`ferramenta-${ferramenta}`),
                'crianca-produto-fechado',
              )}
            />
            <VoltarParaCriar />
          </div>
        </Cartao>
        <section
          aria-labelledby="ferramenta-dentro"
          className="flex flex-col gap-[calc(var(--fx-vao)*0.6)]"
        >
          <TituloDaParte id="ferramenta-dentro" ouvir={null}>
            O que tem dentro
          </TituloDaParte>
          <Lista>
            {dentro.map(([icone, cor, texto]) => (
              <Linha key={texto} icone={icone} cor={cor} nome={texto} />
            ))}
          </Lista>
        </section>
      </div>
    </Pagina>
  )
}

/** A conta tem, mas a ferramenta chega noutra faixa. */
export function FerramentaDeOutraFaixa({
  ferramenta,
  opensAt,
  moldaAberto = false,
}: {
  ferramenta: FerramentaDaPorta
  /** `null`: nenhuma faixa à frente traz a ferramenta (a tela não promete nada). */
  opensAt: AgeBand | null
  /** O Molda abre para esta criança: até o Explorador, vira a saída principal. */
  moldaAberto?: boolean
}) {
  const faixa = useFaixa()
  const crianca = faixa === 'faisca' || faixa === 'explorador'
  const { nome, arte } = PORTA[ferramenta]
  const chega = opensAt && defaultBandName(opensAt)
  const titulo = chega
    ? `O ${nome} chega na faixa ${chega}`
    : `O ${nome} ainda não abre na sua faixa`
  const molda = crianca && moldaAberto && ferramenta !== 'molda'
  if (faixa === 'faisca' && chega && !molda) {
    const convite = 'Vamos brincar com as suas?'
    const espera = 'Esta espera você crescer!'
    return (
      <Pagina nome="Criar" frase={espera}>
        <Recado
          daPagina
          titulo={espera}
          pose="happy"
          ouvir={[espera, convite]}
          acoes={
            <Botao como={Link} papel="seguir" icone={Sparkles} href="/criar" prefetch={false}>
              Ver as minhas
            </Botao>
          }
        >
          {convite}
        </Recado>
      </Pagina>
    )
  }
  const texto = molda
    ? 'Até lá, dá para montar em 3D no Molda e pôr no seu jogo.'
    : crianca
      ? 'Até lá, continue criando com o que já abre para você.'
      : chega
        ? `Cada faixa traz ferramentas novas. Quando você chegar à faixa ${chega}, o ${nome} abre aqui. Até lá, continue criando com o que você já tem.`
        : 'Cada faixa traz ferramentas novas. Continue criando com as ferramentas que você já tem.'
  const nasAulas =
    !crianca && ferramenta === 'estudio'
      ? ' Nas aulas, você continua usando o Estúdio normalmente.'
      : ''
  return (
    <Pagina nome={nome} frase={`${titulo}.`}>
      <Recado
        daPagina
        titulo={titulo}
        figura={<Arte de={arte} />}
        ouvir={[`${titulo}.`, `${texto}${nasAulas}`]}
        acoes={
          <>
            {molda ? (
              <Botao como={Link} papel="seguir" icone={Box} href="/molda" prefetch={false}>
                Abrir o Molda
              </Botao>
            ) : crianca ? null : (
              <Botao como={Link} papel="seguir" icone={Route} href="/trilhas" prefetch={false}>
                Ver as minhas trilhas
              </Botao>
            )}
            <VoltarParaCriar principal={crianca && !molda} />
          </>
        }
      >
        {texto}
        {nasAulas}
      </Recado>
    </Pagina>
  )
}

/**
 * O Estúdio livre faz parte da faixa, mas nenhum curso concluído deu bloco ainda: a paleta dele são
 * os blocos conquistados nos cursos.
 */
export function EstudioSemBlocos() {
  const faixa = useFaixa()
  if (faixa === 'faisca') {
    const titulo = 'Faça a primeira aula e ganhe blocos!'
    return (
      <PortaDaGaleria ferramenta="estudio">
        <Recado
          daPagina
          titulo={titulo}
          ouvir={[titulo]}
          figura={<Arte de="c-sinos" />}
          acoes={
            <Botao como={Link} grande papel="seguir" icone={Play} href="/trilhas" prefetch={false}>
              Ir para a aula
            </Botao>
          }
        />
      </PortaDaGaleria>
    )
  }
  const crianca = faixa === 'explorador'
  const titulo = crianca
    ? 'Os blocos do Estúdio chegam nos cursos'
    : 'Suas ferramentas vêm dos cursos'
  const texto = crianca
    ? 'Termine um curso e mostre o seu jogo para ganhar os primeiros.'
    : 'Termine um curso e ponha o projeto no Mural para ganhar as primeiras. Nas aulas, você continua usando o Estúdio normalmente.'
  return (
    <PortaDaGaleria ferramenta="estudio">
      <Recado
        daPagina
        pose="happy"
        titulo={titulo}
        ouvir={[`${titulo}.`, texto]}
        acoes={
          <>
            <Botao
              como={Link}
              papel="seguir"
              icone={crianca ? BookOpen : Route}
              href="/trilhas"
              prefetch={false}
            >
              {crianca ? 'Ver os cursos' : 'Ir para as trilhas'}
            </Botao>
            <VoltarParaCriar />
          </>
        }
      >
        {texto}
      </Recado>
    </PortaDaGaleria>
  )
}
