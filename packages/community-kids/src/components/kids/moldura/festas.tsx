'use client'

import {
  AGE_BAND_DEFINITIONS,
  type AgeBand,
  type BandCelebrationView,
  type TrackRewardView,
} from '@sistemazero/core/age-bands'
import {
  Botao,
  desde,
  Festa,
  type Ganho,
  Ganhos,
  Janela,
  Ladrilho,
  Linha,
  Lista,
  Selo,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { badgeInfo } from '@sistemazero/member-shell/lib/badge-info'
import type { BadgeSlug } from '@sistemazero/member-shell/lib/types'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  BedDouble,
  Blocks,
  Check,
  Coins,
  Flag,
  Gift,
  type LucideIcon,
  Medal,
  Route,
  Star,
  Trophy,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useState } from 'react'
import { CONQUISTA_EXPLORADOR } from '@/lib/conquistas-explorador'
import { iconeDaGaveta, nomeDaGaveta, semEmoji } from '@/lib/gaveta-visual'
import {
  type ToolsGain,
  toolsGainDrawers,
  toolsGainFamily,
  toolsGainHeadline,
  toolsGainSubline,
} from '@/lib/tools-gain'
import type { DadosDaTrilha, DadosDoDesafio } from '@/lib/track-celebrations'
import { KidsConfetti } from '../kids-confetti'
import { ZappyCoin } from '../zappy-coin'
import { useFaixa, useJovem } from './faixa'
import { Familia } from './familia'
import { ganhosDoPremio } from './ganhos-do-premio'
import { MedalhaDaFaixa, temMedalha } from './medalha-da-faixa'
import { Taca } from './taca'

/**
 * As festas das sete faixas: faixa nova, trilha completa, desafio feito, ferramenta nova e curso
 * feito; e a janela da conquista. Quando cada uma aparece é com o `CelebrationWatcher` e com o fim
 * da aula. ⚠️ O Ouvir lê só frases da plataforma: o nome da pessoa fica na tela.
 */

/** Quem chegou a uma faixa: o presente do aniversário (ou a turma nova) e o que mudou. */
export function FestaDaFaixaNova({
  chegada,
  nomeDaFaixa,
  nome,
  trilha,
  mostraLiga,
  onFechar,
}: {
  chegada: BandCelebrationView
  /** O nome que a equipe deu à faixa; sem ele, o de sempre. */
  nomeDaFaixa?: string | null
  nome: string | null
  /** A trilha principal da faixa nova, para contar o que já veio pronto. */
  trilha?: { readonly nome: string; readonly feitas: number } | null
  /** A família pode esconder a Liga. */
  mostraLiga: boolean
  onFechar: () => void
}) {
  const jovem = useJovem()
  const faixa = chegada.band
  const aniversario = chegada.source === 'age'
  const [parabens, setParabens] = useState(faixa === 'explorador' && aniversario)
  const rotulo = nomeDaFaixa ?? AGE_BAND_DEFINITIONS[faixa].defaultName
  const presente = chegada.coins
  const medalha = temMedalha(faixa) ? <MedalhaDaFaixa faixa={faixa} /> : undefined

  // No Explorador o presente abre a festa da faixa. Fechar aqui não perde nada: ele já está na conta.
  if (parabens) {
    const frase = 'Você fez aniversário. Tem um presente esperando por você.'
    return (
      <Festa
        key="aniversario"
        titulo={nome ? `Parabéns, ${nome}!` : 'Parabéns!'}
        cor="rosa"
        figura={
          <span className="kz-festa-quadro">
            <Familia arte="familia" faixa={faixa} />
          </span>
        }
        ouvir={['Parabéns!', frase]}
        efeito={<KidsConfetti />}
        onFechar={() => setParabens(false)}
        acoes={(fechar) => (
          <Botao papel="seguir" grande icone={Gift} onClick={fechar}>
            Abrir o presente
          </Botao>
        )}
      >
        {frase}
      </Festa>
    )
  }

  if (faixa === 'explorador') {
    const titulo = `Agora você é ${rotulo}!`
    const frase = 'Tudo o que você fez na Faísca veio junto.'
    const novidades: Ganho[] = [
      ...(presente > 0
        ? [
            {
              icone: Coins,
              cor: 'amarelo' as const,
              figura: <ZappyCoin className="size-full" />,
              texto: `+${presente} moedas de presente`,
            },
          ]
        : []),
      ...(mostraLiga ? [{ icone: Trophy, cor: 'amarelo' as const, texto: 'Liga' }] : []),
      { icone: Blocks, cor: 'azul', texto: 'Blocos novos' },
    ]
    return (
      <Festa
        key="faixa"
        titulo={titulo}
        cor="roxo"
        figura={medalha}
        ouvir={[titulo, frase, `${novidades.map(({ texto }) => texto).join(', ')}.`]}
        // No aniversário o som já tocou nos parabéns.
        efeito={<KidsConfetti sound={!aniversario} />}
        resumo={<Ganhos itens={novidades} />}
        onFechar={onFechar}
        acoes={(fechar) => (
          <Botao como={Link} papel="seguir" grande href="/trilhas" onClick={fechar}>
            Ver o que tem de novo
          </Botao>
        )}
      >
        {frase}
      </Festa>
    )
  }

  const saudacao = aniversario ? 'Feliz aniversário' : 'Faixa nova'
  const frase = `${
    aniversario
      ? `Você chegou na faixa ${rotulo}.`
      : `Você chegou na faixa ${rotulo} com a sua turma.`
  } ${presente > 0 ? 'Tem trilha nova e um presente.' : 'Tem trilha nova para você.'}`
  // A Faísca ainda lê pouco: a saudação, uma frase e o presente.
  const contas =
    faixa === 'faisca'
      ? []
      : [
          ...(mostraLiga
            ? [
                {
                  icone: Trophy,
                  cor: 'amarelo' as const,
                  nome: 'No placar',
                  frase: `Agora você disputa no ranking da faixa ${rotulo}. Seu XP do mês vai junto, e na segunda você entra na liga da sua faixa nova.`,
                },
              ]
            : []),
          {
            icone: Route,
            cor: 'verde' as const,
            nome: 'Nas suas trilhas',
            frase:
              trilha && trilha.feitas > 0
                ? `${trilha.nome} já começa com ${trilha.feitas === 1 ? '1 aventura feita' : `${trilha.feitas} aventuras feitas`}.`
                : 'As trilhas da sua faixa nova já estão esperando por você.',
          },
        ]
  return (
    <Festa
      titulo={nome ? `${saudacao}, ${nome}!` : `${saudacao}!`}
      cor="roxo"
      figura={medalha}
      ouvir={[`${saudacao}!`, frase, ...contas.map((conta) => `${conta.nome}. ${conta.frase}`)]}
      efeito={<KidsConfetti />}
      resumo={
        <>
          {presente > 0 ? (
            <Ganhos
              itens={[
                {
                  icone: Coins,
                  cor: 'amarelo',
                  figura: <ZappyCoin className="size-full" />,
                  texto: `Presente: +${presente} moedas`,
                },
              ]}
            />
          ) : null}
          {contas.length ? (
            <Lista className="kz-festa-contas">
              {contas.map((conta) => (
                <Linha key={conta.nome} {...conta} />
              ))}
            </Lista>
          ) : null}
        </>
      }
      onFechar={onFechar}
      foraFecha={jovem}
      acoes={(fechar) => (
        <>
          <Botao como={Link} papel="seguir" grande href="/trilhas" onClick={fechar}>
            Ver minhas trilhas novas
          </Botao>
          {presente > 0 ? (
            <Botao
              como={Link}
              papel="outro"
              grande
              icone={BedDouble}
              href="/quarto"
              onClick={fechar}
            >
              Gastar no quarto
            </Botao>
          ) : (
            <Botao papel="outro" grande onClick={fechar}>
              Continuar
            </Botao>
          )}
        </>
      )}
    >
      {frase}
    </Festa>
  )
}

/** Até o Construtor, a cena com as crianças; do Inventor em diante, Dedé e Debinha na idade certa. */
function Vitoria({ faixa }: { faixa: AgeBand | null }) {
  if (!faixa || !desde(faixa, 'inventor'))
    return <img src="/ilustra/vitoria.webp" alt="" className="kz-vitoria" />
  return (
    <span className="kz-vitoria" aria-hidden>
      <Familia arte="corpo-dede" faixa={faixa} />
      <span className="kz-vitoria__taca">
        <span>
          <Zappy pose="celebrating" />
        </span>
        <Taca />
      </span>
      <Familia arte="corpo-debinha" faixa={faixa} />
    </span>
  )
}

export function FestaDaTrilha({
  premio,
  trilha,
  trofeu,
  desafios,
  onFechar,
}: DadosDaTrilha & { premio: TrackRewardView; onFechar: () => void }) {
  const faixa = useFaixa()
  const jovem = useJovem()
  const titulo = 'Você completou a trilha!'
  const comum = {
    titulo,
    cor: 'verde' as const,
    figura: <Vitoria faixa={faixa} />,
    efeito: <KidsConfetti />,
    onFechar,
    foraFecha: jovem,
  }
  const verNoQuarto = (fechar: () => void, papel: 'seguir' | 'outro') => (
    <Botao como={Link} papel={papel} grande icone={BedDouble} href="/quarto" onClick={fechar}>
      Ver no quarto
    </Botao>
  )

  if (faixa === 'faisca') {
    const frase = trofeu ? 'O troféu já está no seu quarto.' : null
    return (
      <Festa
        {...comum}
        ouvir={frase ? [titulo, frase] : [titulo]}
        acoes={(fechar) => (
          <>
            <Botao papel="seguir" grande onClick={fechar}>
              Continuar
            </Botao>
            {trofeu ? verNoQuarto(fechar, 'outro') : null}
          </>
        )}
      >
        {frase}
      </Festa>
    )
  }

  if (faixa === 'explorador') {
    const feitas =
      trilha && trilha.done > 1
        ? `${trilha.done} etapas feitas, uma diferente da outra.`
        : 'Você fez todas as etapas.'
    const frase = trofeu ? `${feitas} O troféu já está no seu quarto.` : feitas
    return (
      <Festa
        {...comum}
        ouvir={[titulo, frase]}
        resumo={<Ganhos itens={ganhosDoPremio(premio)} />}
        acoes={(fechar) => (
          <>
            {trofeu ? verNoQuarto(fechar, 'seguir') : null}
            <Botao
              como={Link}
              papel={trofeu ? 'outro' : 'seguir'}
              grande
              icone={Route}
              href="/trilhas"
              onClick={fechar}
            >
              Escolher outra trilha
            </Botao>
          </>
        )}
      >
        {frase}
      </Festa>
    )
  }

  const frase = [
    trilha ? `${/^trilha\b/i.test(trilha.name) ? '' : 'Trilha '}${trilha.name}.` : '',
    trofeu ? 'O troféu já está na estante do seu quarto.' : '',
  ]
    .filter(Boolean)
    .join(' ')
  const esperam = desafios
    ? `Ainda tem ${desafios.quantos === 1 ? '1 desafio' : `${desafios.quantos} desafios`} de ${desafios.ensino} esperando, para quando você quiser ir além.`
    : null
  return (
    <Festa
      {...comum}
      ouvir={[titulo, frase, esperam].filter((texto): texto is string => Boolean(texto))}
      resumo={
        <>
          <Ganhos
            emQuadros
            itens={[
              ...ganhosDoPremio(premio),
              ...(trilha
                ? [
                    {
                      icone: BadgeCheck,
                      cor: 'verde' as const,
                      texto: 'Selo novo',
                      detalhe: trilha.name,
                    },
                  ]
                : []),
            ]}
          />
          {esperam ? <p className="kz-festa-nota">{esperam}</p> : null}
        </>
      }
      acoes={(fechar) => (
        <>
          <Botao como={Link} papel="seguir" grande icone={Route} href="/trilhas" onClick={fechar}>
            Ver minhas trilhas
          </Botao>
          {trofeu ? (
            verNoQuarto(fechar, 'outro')
          ) : (
            <Botao papel="outro" grande onClick={fechar}>
              Continuar
            </Botao>
          )}
        </>
      )}
    >
      {frase || null}
    </Festa>
  )
}

/** Um curso da faixa seguinte, feito como desafio: rende XP em dobro. */
export function FestaDoDesafio({
  premio,
  titulo: desafio,
  faixaDoDesafio,
  conquista,
  onFechar,
}: DadosDoDesafio & { premio: TrackRewardView; onFechar: () => void }) {
  const faixa = useFaixa()
  const jovem = useJovem()
  const titulo = 'Você foi além!'
  const info = conquista ? badgeInfo(conquista) : null
  const outros = (
    fechar: () => void,
    papel: 'seguir' | 'outro',
    icone: LucideIcon,
    texto: string,
  ) => (
    <Botao como={Link} papel={papel} grande icone={icone} href="/trilhas/desafio" onClick={fechar}>
      {texto}
    </Botao>
  )
  const frase =
    faixa === 'faisca'
      ? null
      : faixa === 'explorador'
        ? faixaDoDesafio
          ? `Este desafio é da faixa ${faixaDoDesafio}, e você fez.`
          : 'Este desafio é de uma faixa à frente, e você fez.'
        : [
            desafio
              ? `Terminou ${desafio}, um desafio que vem da próxima faixa.`
              : 'Você terminou um desafio que vem da próxima faixa.',
            faixaDoDesafio
              ? `Quando você chegar na faixa ${faixaDoDesafio}, esta aventura já vai aparecer pronta na sua trilha.`
              : '',
          ]
            .filter(Boolean)
            .join(' ')
  return (
    <Festa
      titulo={titulo}
      cor="roxo"
      ouvir={frase ? [titulo, frase] : [titulo]}
      efeito={<KidsConfetti />}
      resumo={
        faixa === 'faisca' ? null : (
          <Ganhos
            emQuadros
            itens={[
              ...ganhosDoPremio(premio, 'em dobro').map((ganho, i) =>
                i === 0 && !jovem ? { ...ganho, texto: `${ganho.texto}, em dobro` } : ganho,
              ),
              ...(info
                ? [
                    {
                      icone: Medal,
                      cor: 'roxo' as const,
                      texto:
                        faixa === 'explorador' || jovem ? info.title : `Conquista: ${info.title}`,
                      detalhe: 'conquista nova',
                    },
                  ]
                : []),
            ]}
          />
        )
      }
      onFechar={onFechar}
      foraFecha={jovem}
      acoes={(fechar) =>
        faixa === 'faisca' ? (
          <>
            <Botao papel="seguir" grande onClick={fechar}>
              Continuar
            </Botao>
            {outros(fechar, 'outro', Star, 'Mais desafios')}
          </>
        ) : faixa === 'explorador' ? (
          outros(fechar, 'seguir', Flag, 'Ver outro desafio')
        ) : (
          <>
            {outros(fechar, 'seguir', Flag, 'Ver outros desafios')}
            <Botao
              como={Link}
              papel="outro"
              grande
              icone={ArrowLeft}
              href="/trilhas"
              onClick={fechar}
            >
              Voltar para a trilha
            </Botao>
          </>
        )
      }
    >
      {frase}
    </Festa>
  )
}

/** Quantas gavetas cabem antes de virar "+N": a festa não pode crescer com o tamanho do ganho. */
const MAX_GAVETAS = 4

/** Os blocos que um curso liberou no Estúdio. Sem som: pode acontecer a cada curso. */
export function FestaDaFerramenta({ ganho, onFechar }: { ganho: ToolsGain; onFechar: () => void }) {
  const faixa = useFaixa()
  const jovem = useJovem()
  const gavetas = toolsGainDrawers(ganho)
  // Com uma gaveta a mais que o teto, o "+1" ocuparia o mesmo lugar do nome dela.
  const visiveis = gavetas.slice(
    0,
    gavetas.length === MAX_GAVETAS + 1 ? gavetas.length : MAX_GAVETAS,
  )
  const resto = gavetas.length - visiveis.length
  const varias = gavetas.length > 1
  const cresceu = toolsGainSubline(ganho)
  const familia = toolsGainFamily(ganho)
  const ganhou = semEmoji(toolsGainHeadline(ganho))
  const figura: ReactNode = (
    <span className="kz-festa-ferramentas">
      <span>
        <Zappy pose="celebrating" />
      </span>
      {visiveis.slice(0, 3).map((gaveta, i) => (
        <Ladrilho
          key={gaveta.key}
          icone={iconeDaGaveta(gaveta.label)}
          cor={(['rosa', 'laranja', 'azul'] as const)[i]}
        />
      ))}
    </span>
  )
  const onde = varias ? 'Já estão no seu Estúdio.' : 'Já está no seu Estúdio.'
  const [titulo, frase] =
    faixa === 'faisca'
      ? ['Você ganhou blocos novos!', null]
      : faixa === 'explorador'
        ? ['Ferramenta nova!', [ganhou, cresceu, onde].filter(Boolean).join(' ')]
        : [
            ganhou,
            [
              cresceu,
              familia ? `${varias ? 'Ficam' : 'Fica'} em ${semEmoji(familia)}.` : '',
              varias
                ? 'Já estão no seu Estúdio, e são suas para sempre.'
                : 'Já está no seu Estúdio, e é sua para sempre.',
            ]
              .filter(Boolean)
              .join(' '),
          ]
  return (
    <Festa
      titulo={titulo}
      cor="teal"
      figura={figura}
      ouvir={[titulo, frase].filter((texto): texto is string => Boolean(texto))}
      efeito={<KidsConfetti sound={false} />}
      resumo={
        faixa === 'faisca' || !varias ? null : (
          <Ganhos
            itens={visiveis.map((gaveta) => ({
              icone: iconeDaGaveta(gaveta.label),
              cor: 'teal',
              texto: nomeDaGaveta(gaveta.label),
            }))}
            mais={
              resto > 0
                ? {
                    texto: `+${resto}`,
                    rotulo: `e mais ${resto} ${resto === 1 ? 'ferramenta' : 'ferramentas'}`,
                  }
                : undefined
            }
          />
        )
      }
      onFechar={onFechar}
      foraFecha={jovem}
      acoes={(fechar) =>
        faixa === 'faisca' || faixa === 'explorador' ? (
          <>
            <Botao
              como={Link}
              papel="seguir"
              grande
              icone={Blocks}
              href="/estudio"
              onClick={fechar}
            >
              Abrir o Estúdio
            </Botao>
            {faixa === 'faisca' ? (
              <Botao papel="outro" grande onClick={fechar}>
                Depois
              </Botao>
            ) : null}
          </>
        ) : (
          <Botao papel="seguir" grande onClick={fechar}>
            Continuar
          </Botao>
        )
      }
    >
      {frase}
    </Festa>
  )
}

export interface CursoFeito {
  readonly titulo: string
  /** "Você vai entregar" do curso, quando a equipe escreveu. */
  readonly entrega?: string | null
  readonly capa: string | null
  readonly certificado: boolean
}

/** A última aula do curso: a capa, o que a pessoa terminou e o certificado. */
export function FestaDoCurso({ curso, onFechar }: { curso: CursoFeito; onFechar: () => void }) {
  const jovem = useJovem()
  const frase = `Você terminou “${curso.titulo}”. ${curso.entrega?.trim() || 'Tudo o que você fez está guardado.'}`
  return (
    <Festa
      titulo="Curso feito!"
      cor="azul"
      figura={curso.capa ? <img src={curso.capa} alt="" className="kz-festa-capa" /> : undefined}
      ouvir={['Curso feito!', frase]}
      efeito={<KidsConfetti />}
      onFechar={onFechar}
      foraFecha={jovem}
      acoes={(fechar) => (
        <>
          <Botao
            como={Link}
            papel="seguir"
            grande
            icone={ArrowRight}
            href="/trilhas"
            onClick={fechar}
          >
            Próximo curso
          </Botao>
          {curso.certificado ? (
            <Botao
              como={Link}
              papel="outro"
              grande
              icone={Award}
              href="/certificados"
              onClick={fechar}
            >
              Pegar o certificado
            </Botao>
          ) : null}
        </>
      )}
    >
      {frase}
    </Festa>
  )
}

/** Uma conquista nova. É janela, e não tela cheia, porque acontece mais vezes. */
export function JanelaDaConquista({ slug, onFechar }: { slug: string; onFechar: () => void }) {
  const explorador = useFaixa() === 'explorador'
  const info = badgeInfo(slug)
  if (!info) return null
  const texto = (explorador && CONQUISTA_EXPLORADOR[slug as BadgeSlug]?.ganhou) || info.description
  const frase = /[.!?]$/.test(texto) ? texto : `${texto}.`
  return (
    <Janela
      semX
      titulo={info.title}
      frase={frase}
      figura={
        <Ladrilho icone={info.icon as LucideIcon} cor="verde" className="kz-ladrilho--grande" />
      }
      ouvir={['Conquista nova!', info.title, frase]}
      onFechar={onFechar}
      acoes={(fechar) => (
        <Botao papel="seguir" icone={explorador ? Check : undefined} onClick={fechar}>
          {explorador ? 'Legal!' : 'Continuar'}
        </Botao>
      )}
    >
      <span className="kz-janela__antes">
        <Selo tipo="feito" icone={Medal}>
          Conquista nova
        </Selo>
      </span>
    </Janela>
  )
}
