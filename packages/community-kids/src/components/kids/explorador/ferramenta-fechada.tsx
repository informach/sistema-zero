'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { defaultBandName } from '@sistemazero/member-shell/lib/learner-tools'
import { BookOpen, Box, HandHeart, RotateCw, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useState } from 'react'
import { cn } from '@/lib/cn'
import { useFaixaDasEsperas } from '../faixa/estados-da-faixa-kids'
import { KidsBand } from '../kids-band'
import { TelaDoAdulto } from './convivio-pecas'
import { ExploradorRecado, ExploradorTopo, tom } from './pagina'

/**
 * As portas das ferramentas do Explorador (proposta de 24/12/2026): fora do acesso da conta, de
 * outra faixa e sem resposta. Para a criança nunca aparece preço, plano ou assinatura: a tela diz o
 * que ela faria ali e convida a mostrar para um adulto.
 */

export type FerramentaDaPorta = 'estudio' | 'pinta' | 'molda' | 'pensa'

const PORTA: Record<
  FerramentaDaPorta,
  { nome: string; faria: string; arte: string; guardado: string }
> = {
  estudio: {
    nome: 'Estúdio',
    faria: 'Aqui você faria os seus jogos com blocos.',
    arte: 'h-robo',
    guardado: 'Seus jogos continuam guardados.',
  },
  pinta: {
    nome: 'Pinta',
    faria: 'Aqui você desenharia personagens e lugares.',
    arte: 'd-dragao',
    guardado: 'Seus desenhos continuam guardados.',
  },
  molda: {
    nome: 'Molda',
    faria: 'Aqui você montaria coisas em 3D com formas.',
    arte: 'm-castelo',
    guardado: 'Seus modelos continuam guardados.',
  },
  pensa: {
    nome: 'Pensa',
    faria: 'Aqui você planejaria um jogo com figuras.',
    arte: 'p-sapo',
    guardado: 'Suas ideias continuam guardadas.',
  },
}

/** Só o Explorador vê a porta nova; as outras faixas seguem com a tela de sempre. */
export function PortaDoExplorador({ porta, children }: { porta: ReactNode; children: ReactNode }) {
  return useFaixaDasEsperas() === 'explorador' ? porta : children
}

export function MostrarParaUmAdulto({
  rotulo = 'Mostrar para um adulto',
  amarelo = false,
  className,
}: {
  rotulo?: string
  amarelo?: boolean
  className?: string
}) {
  const [aberta, setAberta] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setAberta(true)}
        className={cn(
          'fx-botao fx-botao--ex',
          amarelo ? 'fx-botao--amarelo' : 'fx-botao--branco',
          className,
        )}
      >
        <HandHeart className="size-6" strokeWidth={2.4} aria-hidden />
        {rotulo}
      </button>
      {aberta ? <TelaDoAdulto onFechar={() => setAberta(false)} /> : null}
    </>
  )
}

function Pagina({ nome, frase, children }: { nome: string; frase: string; children: ReactNode }) {
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      <ExploradorTopo
        titulo={nome}
        fala={[nome, frase]}
        voltar={{ href: '/criar', rotulo: 'Voltar para Criar' }}
      />
      {children}
    </KidsBand>
  )
}

function VoltarParaCriar({ amarelo = false }: { amarelo?: boolean }) {
  return (
    <Link
      href="/criar"
      prefetch={false}
      className={cn('fx-botao fx-botao--ex', amarelo ? 'fx-botao--amarelo' : 'fx-botao--branco')}
    >
      <Sparkles className="size-6" strokeWidth={2.4} aria-hidden />
      Voltar para Criar
    </Link>
  )
}

const figura = (arte: string) => `/ilustra/explorador/${arte}.svg`

/** A conta não tem a ferramenta. */
export function FerramentaForaDoAcesso({
  ferramenta,
  earned = false,
}: {
  ferramenta: FerramentaDaPorta
  /** A criança já usava a ferramenta: a tela diz que o que ela fez continua guardado. */
  earned?: boolean
}) {
  const { nome, faria, arte, guardado } = PORTA[ferramenta]
  const titulo = earned
    ? `O ${nome} não abre para você agora.`
    : `O ${nome} ainda não abre para você.`
  return (
    <Pagina nome={nome} frase={titulo}>
      <ExploradorRecado
        id="ferramenta-fechada"
        arte={figura(arte)}
        titulo={titulo}
        texto={`${earned ? guardado : faria} Mostre esta tela para um adulto.`}
      >
        <MostrarParaUmAdulto amarelo />
        <VoltarParaCriar />
      </ExploradorRecado>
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
  /** O Molda abre para esta criança: vira a saída principal. */
  moldaAberto?: boolean
}) {
  const { nome, arte } = PORTA[ferramenta]
  const titulo = opensAt
    ? `O ${nome} chega na faixa ${defaultBandName(opensAt)}.`
    : `O ${nome} ainda não abre na sua faixa.`
  const molda = moldaAberto && ferramenta !== 'molda'
  return (
    <Pagina nome={nome} frase={titulo}>
      <ExploradorRecado
        id="ferramenta-de-outra-faixa"
        arte={figura(arte)}
        titulo={titulo}
        texto={
          molda
            ? 'Até lá, dá para montar em 3D no Molda e pôr no seu jogo.'
            : 'Até lá, continue criando com o que já abre para você.'
        }
      >
        {molda ? (
          <Link href="/molda" prefetch={false} className="fx-botao fx-botao--ex fx-botao--amarelo">
            <Box className="size-6" strokeWidth={2.4} aria-hidden />
            Abrir o Molda
          </Link>
        ) : null}
        <VoltarParaCriar amarelo={!molda} />
      </ExploradorRecado>
    </Pagina>
  )
}

/** Não deu para conferir agora. */
export function FerramentaNaoAbriu({ ferramenta }: { ferramenta: FerramentaDaPorta }) {
  const router = useRouter()
  const { nome, guardado } = PORTA[ferramenta]
  const titulo = `O ${nome} não abriu agora.`
  return (
    <Pagina nome={nome} frase={titulo}>
      <ExploradorRecado
        id="ferramenta-nao-abriu"
        pose="thinking"
        titulo={titulo}
        texto={`Pode ser a internet. ${guardado}`}
      >
        <button
          type="button"
          onClick={() => router.refresh()}
          className="fx-botao fx-botao--ex"
          style={tom('inicio')}
        >
          <RotateCw className="size-6" strokeWidth={2.6} aria-hidden />
          Tentar de novo
        </button>
        <MostrarParaUmAdulto rotulo="Chamar um adulto" />
      </ExploradorRecado>
    </Pagina>
  )
}

/** O Estúdio livre ainda sem nenhum bloco ganho nos cursos. */
export function EstudioSemBlocos() {
  const titulo = 'Os blocos do Estúdio chegam nos cursos.'
  return (
    <Pagina nome="Estúdio" frase={titulo}>
      <ExploradorRecado
        id="estudio-sem-blocos"
        pose="speaking"
        titulo={titulo}
        texto="Termine um curso e mostre o seu jogo para ganhar os primeiros."
      >
        <Link href="/trilhas" prefetch={false} className="fx-botao fx-botao--ex fx-botao--amarelo">
          <BookOpen className="size-6" strokeWidth={2.4} aria-hidden />
          Ver os cursos
        </Link>
        <VoltarParaCriar />
      </ExploradorRecado>
    </Pagina>
  )
}
