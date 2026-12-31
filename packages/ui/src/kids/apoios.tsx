'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { ApoiosDeUso } from '@sistemazero/core/kids-platform'
import { clsx } from 'clsx'
import { Accessibility, Maximize2, Move, RotateCcw, Type, Volume2 } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { BotaoDeAbertura } from './abertura'
import { Botao } from './botao'
import { Desenho } from './icone'
import { Janela } from './janela'
import { Ladrilho } from './ladrilho'
import { Interruptor, Lista } from './lista'
import { type CorDeFuncao, desde } from './regua'
import type { Icone } from './tipos'

type Apoio = {
  chave: keyof ApoiosDeUso
  nome: string
  icone: Icone
  cor: CorDeFuncao
  /** O que muda na tela: a frase até o Explorador e a do Construtor em diante. */
  frase: readonly [pequena: string, demais: string]
}

const APOIOS: readonly Apoio[] = [
  {
    chave: 'largeControls',
    nome: 'Botões maiores',
    icone: Maximize2,
    cor: 'roxo',
    frase: ['Os botões ficam maiores.', 'Aumenta botões, controles e texto em um degrau.'],
  },
  {
    chave: 'reducedMotion',
    nome: 'Menos movimento',
    icone: Move,
    cor: 'cinza',
    frase: [
      'As coisas param de mexer.',
      'Desliga animações, o Zappy animado e os vídeos automáticos.',
    ],
  },
  {
    chave: 'words',
    nome: 'Palavras junto aos ícones',
    icone: Type,
    cor: 'laranja',
    frase: [
      'O nome aparece embaixo das figuras.',
      'Mostra o nome dos ícones no menu, nas barras e nos cartões.',
    ],
  },
  {
    chave: 'listen',
    nome: 'Botão para ouvir',
    icone: Volume2,
    cor: 'azul',
    frase: ['O Zappy lê para você.', 'Mostra o botão Ouvir em títulos, orientações e cartões.'],
  },
]

// Na Faísca, ouvir vem primeiro e as explicações são faladas.
const apoiosDaFaisca = [
  ...APOIOS.filter(({ chave }) => chave === 'listen'),
  ...APOIOS.filter(({ chave }) => chave !== 'listen'),
].map((apoio) =>
  apoio.chave === 'words' ? { ...apoio, nome: 'Palavras junto aos desenhos' } : apoio,
)
const opcoes = (faixa: AgeBand) => (faixa === 'faisca' ? apoiosDaFaisca : APOIOS)

const tituloDosApoios = (faixa: AgeBand) =>
  faixa === 'explorador' ? 'Para ficar mais fácil' : 'Apoios'

/** O que o Ouvir da janela lê. São frases fixas, então podem ir ao serviço de voz. */
export function falaDosApoios(faixa: AgeBand): string[] {
  const qual = desde(faixa, 'construtor') ? 1 : 0
  return [
    `${tituloDosApoios(faixa)}.`,
    ...opcoes(faixa).map(({ nome, frase }) => `${nome}: ${frase[qual]}`),
  ]
}

/**
 * O botão "Apoios", no fim do cabeçalho, com a janela das quatro opções. Cada toque vale na hora:
 * quem chama grava em `onMudar`, e a escolha volta atrás se a gravação falhar.
 */
export function Apoios({
  apoios,
  faixa,
  onMudar,
  somenteLeitura = false,
  ouvir,
  className,
}: {
  apoios: ApoiosDeUso
  faixa: AgeBand
  onMudar: (mudanca: Partial<ApoiosDeUso>) => Promise<void>
  somenteLeitura?: boolean
  ouvir?: ReactNode
  className?: string
}) {
  const [aberta, setAberta] = useState(false)
  const [mudando, setMudando] = useState<Partial<ApoiosDeUso> | null>(null)
  const [falhou, setFalhou] = useState(false)
  const pequena = !desde(faixa, 'construtor')
  const atuais = { ...apoios, ...mudando }

  async function mudar(mudanca: Partial<ApoiosDeUso>) {
    setFalhou(false)
    setMudando(mudanca)
    try {
      await onMudar(mudanca)
    } catch {
      setFalhou(true)
    } finally {
      setMudando(null)
    }
  }

  return (
    <>
      <BotaoDeAbertura
        aria-haspopup="dialog"
        onAbrir={() => {
          setFalhou(false)
          setAberta(true)
        }}
        className={clsx('kz-ouvir kz-ouvir--apoios', className)}
      >
        <Desenho icone={Accessibility} />
        <span>Apoios</span>
      </BotaoDeAbertura>
      {aberta ? (
        <Janela
          className="kz-janela--apoios"
          aEsquerda
          titulo={tituloDosApoios(faixa)}
          simbolo={<Ladrilho icone={Accessibility} cor="azul" />}
          ouvir={ouvir}
          onFechar={() => setAberta(false)}
          acoes={
            pequena
              ? (fechar) => (
                  <Botao
                    papel="terminar"
                    grande={faixa === 'explorador'}
                    cheio={faixa === 'faisca'}
                    onClick={fechar}
                  >
                    {faixa === 'faisca' ? 'Pronto!' : 'Pronto'}
                  </Botao>
                )
              : undefined
          }
        >
          {falhou || somenteLeitura ? (
            <p role={falhou ? 'alert' : undefined} className="kz-quase">
              {falhou ? <Desenho icone={RotateCcw} /> : null}
              {!falhou
                ? 'Esta sessão só permite consultar.'
                : pequena
                  ? 'Não deu para guardar agora. Tente de novo.'
                  : 'Não conseguimos guardar agora. A escolha anterior foi mantida. Tente de novo.'}
            </p>
          ) : null}
          <Lista juntas>
            {opcoes(faixa).map(({ chave, frase, ...apoio }) => (
              <Interruptor
                key={chave}
                {...apoio}
                frase={faixa === 'faisca' ? undefined : frase[pequena ? 0 : 1]}
                ligado={atuais[chave]}
                desligado={somenteLeitura || mudando !== null}
                onMudar={(ligado) => void mudar({ [chave]: ligado })}
              />
            ))}
          </Lista>
          {faixa === 'faisca' ? null : (
            <p className="kz-apoio">
              {pequena
                ? 'Vale aqui e nas ferramentas. Fica guardado no seu perfil.'
                : 'As mudanças valem na hora, na plataforma e nas ferramentas.'}
            </p>
          )}
        </Janela>
      ) : null}
    </>
  )
}
