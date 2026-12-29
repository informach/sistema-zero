import type { AgeBand } from '@sistemazero/core/age-bands'
import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import {
  Balao,
  Cartao,
  Cartaz,
  type CorDeFuncao,
  Foto,
  Grade,
  Ladrilho,
} from '@sistemazero/member-shell/components/kids'
import { desde } from '@sistemazero/ui/kids'
import {
  BadgeCheck,
  CircleHelp,
  ClipboardCheck,
  Heart,
  Image,
  Lightbulb,
  type LucideIcon,
  Mail,
  MessageCircle,
  MessagesSquare,
  Puzzle,
  Shield,
  Target,
  ThumbsUp,
  Users,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { arteDaFamilia, Familia } from '../moldura/familia'
import { Parte } from '../moldura/parte'

/**
 * A Comunidade, do Construtor em diante: as portas para a turma, o Mural, o Clube e os Recados, e o
 * que cabe num bom comentário. A Faísca e o Explorador entram direto no Mural.
 */
export function Comunidade({
  faixa,
  naoLidos,
  comMural,
  numeros,
}: {
  faixa: AgeBand
  /** Recados ainda não lidos. */
  naoLidos: number
  /** O Mural sai para quem não o lê pelo plano da conta. */
  comMural: boolean
  /** Dias, moedas e XP, no alto. */
  numeros?: ReactNode
}) {
  const titulo = desde(faixa, 'arquiteto') ? 'Comunidade' : 'Nossa turma'
  const frase = kidsPageCopy(faixa).community
  const portas = portasDaFaixa(faixa, naoLidos).filter(({ href }) => comMural || href !== MURAL)
  return (
    <>
      <AltoDaPagina titulo={titulo} frase={frase} fala={[`${titulo}.`, frase]} numeros={numeros} />
      <nav aria-label="Lugares da comunidade">
        <Grade colunas={portas.length > 3 ? 4 : 3}>
          {portas.map(({ href, nome, icone, cor, frase: linha, arte }) => (
            <li key={href}>
              <Cartaz
                como={Link}
                href={href}
                prefetch={false}
                nivel="h2"
                foto={arte}
                nome={
                  <span className="flex items-center gap-[.6em]">
                    <Ladrilho icone={icone} cor={cor} />
                    {nome}
                  </span>
                }
                frase={linha}
              />
            </li>
          ))}
        </Grade>
      </nav>
      <BomComentario faixa={faixa} />
    </>
  )
}

const MURAL = '/mural-dos-criadores'
const CENA = 'aspect-[16/10] bg-(--kz-acao-suave)'

interface PortaDaComunidade {
  href: string
  nome: string
  icone: LucideIcon
  cor: CorDeFuncao
  frase: string
  arte: ReactNode
}

function portasDaFaixa(faixa: AgeBand, naoLidos: number): PortaDaComunidade[] {
  const arquiteto = faixa === 'arquiteto'
  return [
    ...(arquiteto
      ? [
          {
            href: '/comunidade/turma',
            nome: 'Nossa turma',
            icone: Users,
            cor: 'teal',
            frase: 'Os colegas da sua oficina ao vivo.',
            arte: <Foto src={arteDaFamilia('brincar', faixa)} className={CENA} />,
          } as const,
        ]
      : []),
    {
      href: MURAL,
      nome: 'Mural dos Criadores',
      icone: Image,
      cor: 'rosa',
      frase: arquiteto
        ? 'Projetos da faixa, com decisões e créditos.'
        : 'Jogue os projetos e comente o que achou.',
      arte: <Foto src="/ilustra/jogos-novos.svg" className={CENA} />,
    },
    {
      href: '/clube-dos-criadores',
      nome: 'Clube dos Criadores',
      icone: MessagesSquare,
      cor: 'azul',
      frase: arquiteto
        ? 'Desafios do mês e conversas da comunidade.'
        : 'Troque ideias, tire dúvidas e acompanhe os desafios.',
      arte: (
        <Foto
          src={null}
          className={CENA}
          figura={
            <span className="flex w-full items-center justify-center gap-3 text-(--sz-action)">
              <Familia arte="rosto-dede" faixa={faixa} className="w-[28%] rounded-full" />
              <MessagesSquare className="size-11 flex-none" strokeWidth={2.4} aria-hidden />
              <Familia arte="rosto-debinha" faixa={faixa} className="w-[28%] rounded-full" />
            </span>
          }
        />
      ),
    },
    {
      href: '/recados',
      nome: 'Recados',
      icone: Mail,
      cor: 'noite',
      frase:
        naoLidos > 0
          ? `${naoLidos} ${naoLidos === 1 ? 'recado não lido' : 'recados não lidos'}`
          : 'Veja o que a equipe achou dos seus projetos e continue a conversa.',
      arte: (
        <Foto
          src={null}
          className={CENA}
          figura={<Familia arte="recado" faixa={faixa} className="h-full max-h-36 w-auto" />}
        />
      ),
    },
  ]
}

interface Dica {
  icone: LucideIcon
  cor: CorDeFuncao
  nome: string
  frase?: string
}
const DO_PROJETO: readonly Dica[] = [
  { icone: ThumbsUp, cor: 'verde', nome: 'Algo que você gostou' },
  { icone: MessageCircle, cor: 'azul', nome: 'Uma dúvida que ficou' },
  { icone: Lightbulb, cor: 'amarelo', nome: 'Uma ideia para melhorar' },
]
const DICAS: Partial<Record<AgeBand, readonly Dica[]>> = {
  construtor: [
    { icone: Heart, cor: 'rosa', nome: 'Diga do que gostou', frase: 'Gostei de…' },
    { icone: Lightbulb, cor: 'amarelo', nome: 'Dê uma ideia', frase: 'Uma ideia:' },
    { icone: CircleHelp, cor: 'azul', nome: 'Pergunte algo', frase: 'Como você fez…?' },
  ],
  inventor: [
    {
      icone: Puzzle,
      cor: 'roxo',
      nome: 'Fale de uma parte do projeto',
      frase: 'Do projeto, e não da pessoa.',
    },
    {
      icone: ClipboardCheck,
      cor: 'verde',
      nome: 'Conte o que você testou',
      frase: 'Diga o que fez e o que aconteceu.',
    },
    {
      icone: MessagesSquare,
      cor: 'azul',
      nome: 'Discordar pode',
      frase: 'Diga o motivo e leia a resposta.',
    },
  ],
  arquiteto: [
    { icone: Target, cor: 'azul', nome: 'Comente uma decisão do projeto, não a pessoa.' },
    { icone: ClipboardCheck, cor: 'verde', nome: 'Diga o que testou e o que aconteceu.' },
    { icone: Lightbulb, cor: 'amarelo', nome: 'Sugira um caso que pode quebrar a regra.' },
    { icone: BadgeCheck, cor: 'roxo', nome: 'Dê crédito quando usar a ideia de alguém.' },
  ],
}

function BomComentario({ faixa }: { faixa: AgeBand }) {
  const dicas = DICAS[faixa] ?? DO_PROJETO
  const arquiteto = faixa === 'arquiteto'
  return (
    <Parte id="bom-comentario" titulo="Um bom comentário ajuda a criar">
      <Grade colunas={arquiteto ? 2 : 3} noTablet={1}>
        {dicas.map(({ icone, cor, nome, frase }) => (
          <Cartao
            como="li"
            key={nome}
            className="flex items-center gap-[calc(var(--fx-vao)*.55)] p-[calc(var(--fx-vao)*.6)]"
          >
            <Ladrilho icone={icone} cor={cor} />
            <span className="min-w-0 flex-1">
              <b className="kz-nome block">{nome}</b>
              {frase ? <span className="kz-apoio">{frase}</span> : null}
            </span>
          </Cartao>
        ))}
      </Grade>
      {arquiteto ? (
        <Balao pose="speaking" ouvir={null} largo>
          <span className="kz-apoio block">Um exemplo</span>
          Testei a fase 2, e o pulo por tempo deixa subir em parede. Você testou encostando no
          canto?
        </Balao>
      ) : null}
      {desde(faixa, 'visionario') ? null : (
        <Lembrete>Sem nomes completos, fotos ou endereços.</Lembrete>
      )}
    </Parte>
  )
}

/** A regra de segurança, com o escudo. */
export function Lembrete({ children }: { children: ReactNode }) {
  return (
    <p className="kz-apoio m-0 flex items-center gap-2">
      <Shield className="size-5 flex-none" aria-hidden />
      {children}
    </p>
  )
}
