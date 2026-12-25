'use client'

import { Blocks, MessagesSquare, RotateCw } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { KidsBand } from '@/components/kids/kids-band'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { ExploradorRecado, ExploradorTopo, tom } from './pagina'

/**
 * O Mural e o Clube fechados, desligados pela família ou sem resposta, no Explorador (24/12/2026).
 * Sem compra e sem plano: a criança lê o que acontece com os jogos dela e para onde pode ir.
 */

const MURAL = '/mural-dos-criadores'
const NO_MURAL = { href: MURAL, rotulo: 'Voltar para o Mural' }

function Pagina({ children }: { children: ReactNode }) {
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      {children}
    </KidsBand>
  )
}

function VerMeusJogos({ principal = false }: { principal?: boolean }) {
  return (
    <Link
      href="/estudio"
      prefetch={false}
      className={
        principal
          ? 'fx-botao fx-botao--ex text-(--sz-ink)'
          : 'fx-botao fx-botao--ex fx-botao--branco'
      }
      style={principal ? tom('ajuda') : undefined}
    >
      <Blocks className="size-6" strokeWidth={2.4} aria-hidden />
      Ver meus jogos
    </Link>
  )
}

function IrParaOMural() {
  return (
    <Link
      href={MURAL}
      prefetch={false}
      className="fx-botao fx-botao--ex text-(--sz-ink)"
      style={tom('ajuda')}
    >
      <MessagesSquare className="size-6" strokeWidth={2.4} aria-hidden />
      Ir para o Mural
    </Link>
  )
}

export function MuralFechado() {
  return (
    <Pagina>
      <ExploradorTopo titulo="Mural" fala={['Mural.', 'O Mural ainda não abre para você.']} />
      <ExploradorRecado
        id="mural-fechado"
        pose="speaking"
        titulo="O Mural ainda não abre para você."
        texto="Seus jogos continuam guardados, e você pode mostrar para a sua família."
      >
        <VerMeusJogos principal />
        <ChamarAdulto rotulo="Mostrar para um adulto" />
      </ExploradorRecado>
    </Pagina>
  )
}

export function ClubeFechado() {
  return (
    <Pagina>
      <ExploradorTopo
        titulo="Clube dos Criadores"
        fala={['Clube dos Criadores.', 'O Clube ainda não abre para você.']}
        voltar={NO_MURAL}
      />
      <ExploradorRecado
        id="clube-fechado"
        pose="speaking"
        titulo="O Clube ainda não abre para você."
        texto="Seus jogos continuam guardados, e você pode mostrar para a sua família."
      >
        <VerMeusJogos principal />
        <ChamarAdulto rotulo="Mostrar para um adulto" />
      </ExploradorRecado>
    </Pagina>
  )
}

export function ClubeDesligado() {
  return (
    <Pagina>
      <ExploradorTopo
        titulo="Clube dos Criadores"
        fala={['Clube dos Criadores.', 'O Clube está desligado para você agora.']}
        voltar={NO_MURAL}
      />
      <ExploradorRecado
        id="clube-desligado"
        pose="sleeping"
        titulo="O Clube está desligado para você agora."
        texto="É um combinado da sua família. O Mural e os seus jogos continuam abertos."
      >
        <IrParaOMural />
        <VerMeusJogos />
      </ExploradorRecado>
    </Pagina>
  )
}

/** A página inteira não respondeu (nem dá para saber se está aberta). */
export function EspacoNaoVeio({
  lugar,
  onTentar,
}: {
  lugar: 'mural' | 'clube'
  onTentar: () => void
}) {
  const nome = lugar === 'mural' ? 'Mural' : 'Clube dos Criadores'
  const titulo = lugar === 'mural' ? 'O Mural não veio agora.' : 'O Clube não veio agora.'
  return (
    <Pagina>
      <ExploradorTopo
        titulo={nome}
        fala={[`${nome}.`, titulo]}
        voltar={lugar === 'clube' ? NO_MURAL : undefined}
      />
      <ExploradorRecado
        id="espaco-nao-veio"
        pose="thinking"
        titulo={titulo}
        texto="Seus jogos continuam guardados."
      >
        <button
          type="button"
          onClick={onTentar}
          className="fx-botao fx-botao--ex"
          style={tom('rosa')}
        >
          <RotateCw className="size-6" strokeWidth={2.6} aria-hidden />
          Tentar de novo
        </button>
        <VerMeusJogos />
      </ExploradorRecado>
    </Pagina>
  )
}
