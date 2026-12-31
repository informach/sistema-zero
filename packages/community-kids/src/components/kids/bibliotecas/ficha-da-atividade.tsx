'use client'

import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { etapasDaAtividade } from '@sistemazero/member-shell/components/activity-library/atividade/tela'
import { Balao, Botao, desde, Escolhas, Selo } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Pergunta } from '@sistemazero/ui/kids'
import { FichaDaAtividade as Ficha, OQueVaiFazer, Palco } from '@sistemazero/ui/kids/jogo'
import { ArrowLeft, Clock3, Laptop, ListChecks, Play } from 'lucide-react'
import Link from 'next/link'
import { KidsBand } from '../kids-band'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useFaixa } from '../moldura/faixa'
import { FamiliaNaFaixa } from '../moldura/familia-na-faixa'
import { PedirAjuda } from '../moldura/pedir-ajuda'
import { PedagogicalDifficultyBadges } from '../pedagogical-difficulty-badges'

const APARELHO: Record<string, string> = {
  desktop: 'computador',
  tablet: 'tablet',
  phone: 'celular',
}
/** "Computador ou tablet". */
function aparelhos(devices: readonly string[]): string {
  const nomes = devices.map((device) => APARELHO[device] ?? device)
  const frase = [nomes.slice(0, -1).join(', '), nomes.at(-1)].filter(Boolean).join(' ou ')
  return frase.charAt(0).toUpperCase() + frase.slice(1)
}

/** Por que não dá para começar. Quem já começou continua. */
const NAO_ABRE = {
  mudou: 'Esta atividade ganhou uma versão nova. Abra de novo pela biblioteca.',
  fechada: 'Esta atividade não abre agora.',
} as const

export type AcaoDaFicha =
  | { tipo: 'comecar'; ocupado: boolean; onClick: () => void }
  | { tipo: 'continuar'; onClick: () => void }
  | { tipo: keyof typeof NAO_ABRE }

/** A atividade antes de começar: do que é, quanto tempo leva, as etapas e um botão só. */
export function FichaDaAtividade({
  content,
  formas,
  acao,
  recado,
  voltar,
}: {
  content: LearnerActivityContent
  /** As formas de fazer, quando há mais de uma. */
  formas?: {
    opcoes: readonly { id: string; title: string }[]
    escolhida: string
    desligadas: boolean
    onEscolher: (id: string) => void
  }
  acao: AcaoDaFicha
  /** Não deu para começar: o que o serviço disse. */
  recado: string | null
  voltar: { href: string; label: string }
}) {
  const faixa = useFaixa()
  const titulo = activityLearnerTitle(content.title)
  const fala = content.startingInstructions
  const objetivos = content.objectives.map(({ id, observableResult }) => ({
    id,
    texto: observableResult,
  }))
  // Muitas perguntas do mesmo jeito: basta dizer quantas.
  const partes = content.steps.length > 4 ? content.steps.length : 0
  const semAcao = acao.tipo === 'mudou' || acao.tipo === 'fechada' ? NAO_ABRE[acao.tipo] : null
  const dita = recado ?? semAcao
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina titulo={titulo} fala={[titulo]} voltar={voltar} />
      <Ficha
        figura={
          <Palco lugar="atelie" noChao>
            <FamiliaNaFaixa cena="turma" />
          </Palco>
        }
        fala={
          <Balao
            pose="happy"
            ouvir={[...(dita ? [dita] : []), fala]}
            resposta={dita ? { tipo: 'quase', texto: dita } : null}
          >
            {fala}
          </Balao>
        }
        selos={
          <>
            <Selo icone={Clock3}>Uns {content.estimatedMinutes} minutos</Selo>
            <Selo icone={Laptop}>{aparelhos(content.devices)}</Selo>
            {partes ? <Selo icone={ListChecks}>{partes} partes</Selo> : null}
            <PedagogicalDifficultyBadges
              classifications={content.pedagogicalClassifications}
              ageBand={content.ageBand}
            />
          </>
        }
        etapas={partes ? undefined : etapasDaAtividade(content.steps, faixa)}
        acao={
          acao.tipo === 'continuar' ? (
            <Botao papel="seguir" cheio icone={Play} onClick={acao.onClick}>
              Continuar de onde parei
            </Botao>
          ) : acao.tipo === 'comecar' ? (
            <Botao
              papel="seguir"
              cheio
              icone={Play}
              ocupado={acao.ocupado && 'Abrindo'}
              onClick={acao.onClick}
            >
              Começar
            </Botao>
          ) : (
            <>
              <Botao como={Link} papel="seguir" cheio icone={ArrowLeft} href={voltar.href}>
                {voltar.label}
              </Botao>
              {acao.tipo === 'fechada' ? <PedirAjuda topic="activity" /> : null}
            </>
          )
        }
      >
        {formas ? (
          <Pergunta titulo="Como você quer fazer?">
            <Escolhas
              rotulo="Como você quer fazer?"
              opcoes={formas.opcoes.map(({ id, title }) => ({
                id,
                texto: title,
                desligada: formas.desligadas,
              }))}
              escolhidas={[formas.escolhida]}
              onEscolher={formas.onEscolher}
            />
          </Pergunta>
        ) : null}
      </Ficha>
      {objetivos.length ? (
        <OQueVaiFazer
          itens={objetivos}
          ouvir={
            faixa && desde(faixa, 'construtor') ? null : (
              <ZappyOuvirButton
                compacto
                textos={['O que você vai fazer', ...objetivos.map(({ texto }) => texto)]}
              />
            )
          }
        />
      ) : null}
    </KidsBand>
  )
}
