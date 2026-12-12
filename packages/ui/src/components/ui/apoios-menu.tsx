'use client'

import type { ApoiosDeUso } from '@sistemazero/core/kids-platform'
// `clsx` e não o `cn` (que leva o tailwind-merge, ~25 kB): estes controles entram na primeira
// tela das ferramentas (a lista do Estúdio tem teto, `initialBundleBudget.test.ts`) e só juntam
// as classes próprias com a do chamador, sem conflito de utilitárias para resolver.
import { clsx as cn } from 'clsx'
import { Captions, CirclePause, Maximize2, SlidersHorizontal, Volume2, X } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { type FaixaDosControles, faixaPequena, LinhaInterruptor } from './band-controls'

/**
 * O menu "Apoios" (proposta "Atividades, perfil, apoios e ferramentas nas 7 faixas", 12/12/2026):
 * o mesmo em todas as páginas e dentro das quatro ferramentas, no canto de cima. Quatro opções, cada
 * uma com o `Interruptor` da faixa e uma frase do que faz de verdade. A mudança vale NA HORA: não
 * existe mais "Guardar apoios". Quem chama grava (`onMudar`) e devolve se deu certo; enquanto isso
 * o interruptor já mostra a escolha, e volta atrás se a gravação falhar.
 */
export interface ApoioDoMenu {
  chave: keyof ApoiosDeUso
  nome: string
  /** A frase das faixas pequenas (Faísca e Explorador) e a das demais. */
  frase: readonly [pequena: string, demais: string]
  cor: string
  icone: ReactNode
}

export const APOIOS_DO_MENU: readonly ApoioDoMenu[] = [
  {
    chave: 'largeControls',
    nome: 'Botões maiores',
    frase: ['Os botões ficam maiores.', 'Aumenta botões, controles e texto em um degrau.'],
    cor: '#1b5cf3',
    icone: <Maximize2 />,
  },
  {
    chave: 'reducedMotion',
    nome: 'Menos movimento',
    frase: [
      'As coisas param de mexer.',
      'Desliga transições, animações, o mascote animado e vídeos automáticos.',
    ],
    cor: '#0b7a54',
    icone: <CirclePause />,
  },
  {
    chave: 'words',
    nome: 'Palavras junto aos ícones',
    frase: [
      'O nome aparece embaixo das figuras.',
      'Mostra o nome dos ícones no menu, nas barras e nos cartões.',
    ],
    cor: '#6d3bf5',
    icone: <Captions />,
  },
  {
    chave: 'listen',
    nome: 'Botão para ouvir',
    frase: ['O Zappy lê para você.', 'Mostra o botão Ouvir em títulos, orientações e cartões.'],
    cor: '#b55a00',
    icone: <Volume2 />,
  },
]

export function ApoiosMenu({
  apoios,
  onMudar,
  faixa,
  somenteLeitura = false,
  variante = 'pagina',
  lado = 'fim',
  aviso = null,
  ocupado = false,
  extra = null,
  className,
}: {
  apoios: ApoiosDeUso
  /** Grava a mudança no perfil. `false` (ou erro) desfaz a escolha na tela e mostra o aviso. */
  onMudar: (patch: Partial<ApoiosDeUso>) => Promise<boolean | undefined>
  faixa?: FaixaDosControles
  somenteLeitura?: boolean
  /** `pagina`: o botão "Apoios" com o nome; `ferramenta`: o quadrado das barras das ferramentas. */
  variante?: 'pagina' | 'ferramenta'
  /** De que lado do botão a janela abre: alinhada ao fim (canto de cima, à direita) ou ao início. */
  lado?: 'inicio' | 'fim'
  /** Um aviso de quem chama (a leitura do perfil que falhou, por exemplo). */
  aviso?: string | null
  /** Os interruptores esperam (a leitura do perfil ainda não chegou), sem o aviso de consulta. */
  ocupado?: boolean
  /** Uma ação a mais embaixo do aviso (o "Tentar novamente" da leitura que falhou). */
  extra?: ReactNode
  className?: string
}) {
  const id = useId()
  const [aberto, setAberto] = useState(false)
  const [rascunho, setRascunho] = useState<Partial<ApoiosDeUso>>({})
  const [pendente, setPendente] = useState(false)
  const [erro, setErro] = useState('')
  const raiz = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const vivo = useRef(true)
  const pequena = faixaPequena(faixa)
  const atuais = { ...apoios, ...rascunho }

  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])
  useEffect(() => {
    if (!aberto) return
    painel.current?.focus()
    const fora = (event: PointerEvent) => {
      if (event.target instanceof Node && !raiz.current?.contains(event.target)) setAberto(false)
    }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [aberto])

  function fechar() {
    setAberto(false)
    botao.current?.focus()
  }
  async function mudar(chave: keyof ApoiosDeUso, valor: boolean) {
    if (somenteLeitura || ocupado || pendente) return
    setErro('')
    setRascunho({ [chave]: valor })
    setPendente(true)
    let certo = false
    try {
      certo = (await onMudar({ [chave]: valor })) !== false
    } catch {
      certo = false
    }
    if (!vivo.current) return
    setPendente(false)
    setRascunho({})
    if (!certo)
      setErro(
        pequena
          ? 'Não deu para guardar agora. Chame um adulto ou tente de novo.'
          : 'Não conseguimos guardar agora. A escolha anterior foi mantida. Tente de novo.',
      )
  }

  return (
    <div
      ref={raiz}
      className={cn('sz-apoios', className)}
      data-faixa={faixa ?? undefined}
      data-variante={variante}
    >
      <button
        ref={botao}
        type="button"
        className={variante === 'ferramenta' ? 'sz-tool-btn-menu' : 'sz-apoios__botao'}
        aria-label={variante === 'ferramenta' ? 'Apoios' : undefined}
        aria-expanded={aberto}
        aria-controls={`${id}-p`}
        onClick={() => (aberto ? fechar() : setAberto(true))}
      >
        <SlidersHorizontal aria-hidden />
        {variante === 'ferramenta' ? null : <span>Apoios</span>}
      </button>
      <div
        ref={painel}
        id={`${id}-p`}
        role="dialog"
        aria-labelledby={`${id}-t`}
        tabIndex={-1}
        hidden={!aberto}
        className="sz-apoios__painel"
        data-lado={lado}
        data-faixa={faixa ?? undefined}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            fechar()
          }
        }}
      >
        <div className="sz-apoios__topo">
          <h2 id={`${id}-t`} className="sz-apoios__titulo">
            Apoios
          </h2>
          <button type="button" className="sz-apoios__fechar" aria-label="Fechar" onClick={fechar}>
            <X aria-hidden />
          </button>
        </div>
        <div className="sz-apoios__lista">
          {APOIOS_DO_MENU.map((apoio) => (
            <LinhaInterruptor
              key={apoio.chave}
              icone={apoio.icone}
              cor={apoio.cor}
              titulo={apoio.nome}
              frase={apoio.frase[pequena ? 0 : 1]}
              ligado={atuais[apoio.chave]}
              desligado={somenteLeitura || ocupado || pendente}
              faixa={faixa}
              onMudar={(valor) => void mudar(apoio.chave, valor)}
            />
          ))}
        </div>
        <p className="sz-apoios__nota">
          {pequena
            ? 'Vale aqui e nas ferramentas. Para os adultos: estas escolhas ficam guardadas neste perfil.'
            : 'As mudanças valem na hora, na plataforma e nas quatro ferramentas.'}
        </p>
        <p role="status" aria-live="polite" className="sz-apoios__aviso">
          {somenteLeitura ? 'Esta sessão só permite consultar.' : aviso || erro || ''}
        </p>
        {extra}
      </div>
    </div>
  )
}
