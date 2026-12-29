'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { Botao, desde, Janela, Selo } from '@sistemazero/member-shell/components/kids'
import { useLearningEntry } from '@sistemazero/member-shell/components/learning-entry'
import {
  Check,
  GraduationCap,
  LibraryBig,
  Lock,
  type LucideIcon,
  Map as Mapa,
  Play,
  RotateCcw,
  Route,
  Shapes,
  Trophy,
} from 'lucide-react'
import Link from 'next/link'
import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { itemStatus } from '@/lib/band-tracks'
import { type JanelaDaEtapa, janelaDaEtapa } from '@/lib/etapa'
import { lerMapa } from '../bibliotecas/adiantado'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useFaixa } from '../moldura/faixa'
import { PedagogicalDifficultyBadges } from '../pedagogical-difficulty-badges'
import { SeloDaEtapa } from './selo-da-etapa'

const ICONE: Record<JanelaDaEtapa['tipo'], LucideIcon> = {
  curso: GraduationCap,
  biblioteca: LibraryBig,
  atividade: Shapes,
  desafio: Trophy,
  feita: Check,
  fechada: Lock,
}

function iconeDaAcao(tipo: JanelaDaEtapa['tipo'], item: LearnerTrackItemView): LucideIcon {
  if (tipo === 'desafio') return Trophy
  if (item.kind === 'library' && item.library?.total !== 1) return Mapa
  return item.done ? RotateCcw : Play
}

/** Clique com o botão do meio, Ctrl ou Shift: o navegador abre a etapa direto, em outra aba. */
const abreEmOutroLugar = (evento: MouseEvent) =>
  evento.defaultPrevented ||
  evento.button !== 0 ||
  evento.ctrlKey ||
  evento.metaKey ||
  evento.altKey ||
  evento.shiftKey

/**
 * Tudo o que leva a uma etapa (o selo no caminho, o botão da lista, o cartão do desafio) abre a mesma
 * janela, que diz o que é antes de entrar. Sem `href`, a conta ainda não abre a etapa: a janela conta
 * isso em vez de não responder.
 */
export function EtapaQueAbre({
  item,
  href,
  agora = false,
  sugestao = false,
  desafioDa = null,
  nivelPara = null,
  botao,
  className,
  children,
}: {
  item: LearnerTrackItemView
  /** O destino que a trilha calculou, com a origem para a volta. */
  href: string | null
  agora?: boolean
  /** O atalho lateral repete a etapa atual, que já está marcada no caminho. */
  sugestao?: boolean
  /** O nome da faixa de onde o desafio vem. */
  desafioDa?: string | null
  /** A faixa da criança, para o nível de cada assunto (Visionário e Realizador). */
  nivelPara?: AgeBand | null
  /** Na lista e no cartão, a etapa abre por um botão. No caminho, pelo selo inteiro. */
  botao?: { papel: 'seguir' | 'outro'; icone: LucideIcon; cheio?: boolean }
  className?: string
  children: ReactNode
}) {
  const [aberta, setAberta] = useState(false)
  const tocar = (evento: MouseEvent) => {
    if (abreEmOutroLugar(evento)) return
    evento.preventDefault()
    setAberta(true)
  }
  const comum = {
    'aria-haspopup': 'dialog' as const,
    'aria-current': agora && !sugestao ? ('step' as const) : undefined,
    // A palavra do botão abre o nome que o leitor de tela diz.
    'aria-label': `${botao && typeof children === 'string' ? children : href ? itemStatus(item).action : 'Ainda fechada'}: ${item.title}`,
    className,
  }
  return (
    <>
      {href ? (
        botao ? (
          <Botao {...comum} {...botao} como={Link} href={href} prefetch={false} onClick={tocar}>
            {children}
          </Botao>
        ) : (
          <Link {...comum} href={href} prefetch={false} onClick={tocar}>
            {children}
          </Link>
        )
      ) : botao ? (
        <Botao {...comum} {...botao} onClick={() => setAberta(true)}>
          {children}
        </Botao>
      ) : (
        <button {...comum} type="button" onClick={() => setAberta(true)}>
          {children}
        </button>
      )}
      {aberta ? (
        <AbrirEtapa
          item={item}
          href={href}
          agora={agora}
          desafioDa={desafioDa}
          nivelPara={nivelPara}
          onFechar={() => setAberta(false)}
        />
      ) : null}
    </>
  )
}

function AbrirEtapa({
  item,
  href,
  agora,
  desafioDa,
  nivelPara,
  onFechar,
}: {
  item: LearnerTrackItemView
  href: string | null
  agora: boolean
  desafioDa: string | null
  nivelPara: AgeBand | null
  onFechar: () => void
}) {
  const entry = useLearningEntry()
  const preparar = useRef<typeof import('../bibliotecas/preparar-mapa').prepararEtapa | null>(null)
  const comMapa = !!href && item.kind === 'library' && (item.library?.total ?? 0) > 1
  // A janela antecipa só o desenho público desta etapa. Não buscar o jogo,
  // o acesso nem o andamento até a confirmação. Respeitar a economia de dados.
  useEffect(() => {
    if (!comMapa || !item.library) return
    const { activities } = item.library
    let ativa = true
    void import('../bibliotecas/preparar-mapa')
      .then(({ prepararEtapa }) => {
        if (!ativa) return
        preparar.current = prepararEtapa
        const rede = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
        if (!rede?.saveData) prepararEtapa(activities, 'janela')
      })
      .catch(() => undefined)
    return () => {
      ativa = false
      preparar.current = null
    }
  }, [comMapa, item.library])
  const faixa = useFaixa() ?? 'construtor'
  const { tipo, plaquinha, frase, conta, acao } = janelaDaEtapa(item, faixa, {
    abre: href !== null,
    desafioDa,
  })
  return (
    <Janela
      titulo={item.title}
      frase={frase}
      figura={
        <div className="kz-etapa-figura">
          <SeloDaEtapa item={item} agora={agora} lugar="janela" />
          {plaquinha ? (
            <Selo
              icone={ICONE[tipo]}
              tipo={tipo === 'feita' ? 'feito' : 'neutro'}
              className={`kz-etapa-tipo kz-etapa-tipo--${tipo}`}
            >
              {plaquinha}
            </Selo>
          ) : null}
        </div>
      }
      ouvir={[`${item.title}.`, ...(frase ? [frase] : [])]}
      onFechar={onFechar}
      className="kz-etapa-janela"
      acoes={(fechar) =>
        href && acao ? (
          <Botao
            como={Link}
            papel="seguir"
            grande
            cheio
            icone={iconeDaAcao(tipo, item)}
            href={href}
            prefetch={false}
            onNavigate={() => {
              // Só quando a criança confirma. Uma prova única pula o mapa.
              if (comMapa && item.library) {
                const { libraryId, activities } = item.library
                if (preparar.current) preparar.current(activities)
                else
                  void import('../bibliotecas/preparar-mapa')
                    .then(({ prepararEtapa }) => prepararEtapa(activities))
                    .catch(() => undefined)
                entry?.startLibrary(libraryId, (signal) => lerMapa(libraryId, signal))
              } else if (href.startsWith('/bibliotecas/atividade/')) {
                // O mesmo adianto do mapa: só ficha e histórico, sem iniciar uma tentativa.
                entry?.navigate(href)
              }
            }}
          >
            {acao}
          </Botao>
        ) : (
          <>
            <Botao papel="seguir" grande icone={Route} onClick={fechar}>
              Ver outra etapa
            </Botao>
            <ChamarAdulto grande />
          </>
        )
      }
    >
      {conta ? <p className="kz-apoio m-0">{conta}</p> : null}
      {desde(faixa, 'visionario') ? (
        <PedagogicalDifficultyBadges
          classifications={item.pedagogicalClassifications}
          ageBand={nivelPara}
        />
      ) : null}
    </Janela>
  )
}
