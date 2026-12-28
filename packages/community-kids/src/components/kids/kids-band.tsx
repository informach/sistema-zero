import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * Faixa de seção que pinta a LARGURA TODA e centraliza o conteúdo por dentro.
 *
 * Desde a paleta do Pen (11/09/2026) a página tem UM fundo só: toda faixa é o chão
 * (`--chao`), e a de FECHAMENTO, que por convenção é a `lilas`, é o chão alternativo
 * (`--chao-alt`), como a última faixa das telas do Pen. Os tons `creme`, `menta`,
 * `ceu`, `rosa` e `amarelo` ficaram no tipo para as páginas não mudarem: todos viram o
 * chão. O ritmo da página agora vem do respiro e dos cartões brancos, não da cor.
 *
 * ⚠️ A cor sangra até a borda, mas o TEXTO não fica mais largo: o container
 * interno tem régua própria. E a faixa mede a coluna à direita do menu, não a
 * janela — por isso `w-full` e nunca `100vw`, que estouraria a largura da barra
 * lateral.
 *
 * A margem dos lados é a da régua da faixa (`--fx-margem`: de 52px na Faísca a 36px no
 * Realizador; 28px no tablet e 16px no celular), a mesma das galerias. A largura para em
 * `--kids-content-width`, a coluna ao lado do menu a 1440px; em tela maior, centraliza.
 */
export type BandTone = 'creme' | 'menta' | 'ceu' | 'lilas' | 'rosa' | 'amarelo' | 'branco'

const FUNDO: Record<BandTone, string> = {
  creme: 'bg-(--chao)',
  menta: 'bg-(--chao)',
  ceu: 'bg-(--chao)',
  rosa: 'bg-(--chao)',
  amarelo: 'bg-(--chao)',
  lilas: 'bg-(--chao-alt)',
  branco: 'bg-card',
}

export function KidsBand({
  tone,
  children,
  className,
  innerClassName,
  larga = false,
  style,
}: {
  tone: BandTone
  children: ReactNode
  /**
   * Régua mais larga (85rem) para a tela que é feita de figuras grandes e precisa da largura (o
   * Início da Faísca, 15/12/2026). As outras páginas ficam na régua das telas-modelo.
   */
  larga?: boolean
  /** Só para o fundo da faixa (decoração, `overflow`). */
  className?: string
  /** Para o container interno (espaçamento vertical da parte). */
  innerClassName?: string
  /** Variáveis de cor da faixa (a cor da ilha da tela de jogo da Faísca). */
  style?: CSSProperties
}) {
  return (
    <div
      className={cn(
        'w-full',
        // A ÚLTIMA faixa vai até o fim: cresce até o pé da janela quando a página é curta
        // (o `<main>` é `flex-col`) e desce por baixo da barra de abas do celular. O
        // `<main>` reserva a altura dela (`--kids-barra`), e sem isto esse vão aparecia
        // como uma tira do fundo da página abaixo do lilás: a margem negativa devolve o
        // espaço e o padding pinta a cor nele; o conteúdo continua acima da barra.
        'last:grow last:-mb-(--kids-barra) last:pb-(--kids-barra)',
        FUNDO[tone],
        className,
      )}
      style={style}
    >
      <div
        className={cn(
          // No tablet e no celular, a margem de cima segue a medida própria da tela.
          'kids-pagina mx-auto w-full px-(--fx-margem) pt-[var(--kids-respiro,min(2.5rem,calc(var(--fx-margem)*0.8)))] pb-[calc(var(--fx-margem)*1.2)]',
          larga ? 'max-w-[85rem]' : 'max-w-(--kids-content-width)',
          innerClassName,
        )}
      >
        {children}
      </div>
    </div>
  )
}
