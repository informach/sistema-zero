import * as Blockly from 'blockly/core'

/**
 * A gaveta aberta (o painel dos blocos, ao lado da paleta) com lugar para um título em cima: no
 * Kids quem desenha o título e o "Fechar" é `components/blocks/AltoDaGaveta.tsx`. Sem ninguém
 * pedindo o lugar (`reserveTop`), ela é a gaveta vertical do Blockly, sem diferença nenhuma: é o
 * caso da Lixeira, que abre uma gaveta desta mesma classe.
 */
export class TitledVerticalFlyout extends Blockly.VerticalFlyout {
  private topPx = 0
  private onChange: (() => void) | null = null

  /** Avisa quando a gaveta abre, fecha ou muda de lugar. */
  watch(onChange: () => void): () => void {
    this.onChange = onChange
    return () => {
      if (this.onChange === onChange) this.onChange = null
    }
  }

  /** O lugar do título, em pixels da tela. */
  reserveTop(px: number): void {
    if (this.topPx === px) return
    this.topPx = px
    this.position()
  }

  override getY(): number {
    return this.topPx
  }

  override setVisible(visible: boolean): void {
    super.setVisible(visible)
    this.onChange?.()
  }

  protected override positionAt_(width: number, height: number, x: number, y: number): void {
    // `position()` mede a mesa inteira; os blocos rolam só no que sobra embaixo do título.
    this.height_ = Math.max(0, height - this.topPx)
    super.positionAt_(width, this.height_, x, y)
    this.onChange?.()
  }
}
