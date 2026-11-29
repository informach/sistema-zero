import type { JeitoSceneId, SceneReading } from '@sistemazero/core/learning/scene'

/**
 * ⭐ Os exemplos da faixa e da frase das cenas `jeito-*` (O Jogo do Meu Jeito reescrito, 29/11/2026),
 * que o `scene-display-samples.ts` espalha. Textos para medir a moldura, não passos do motor.
 * ⚠️ Módulo folha (só tipos): o `scene-display-samples` monta a tabela na carga do módulo.
 */
export const AMOSTRAS_DO_JEITO: Readonly<
  Record<JeitoSceneId, { readouts: readonly SceneReading[]; situations: readonly string[] }>
> = {
  'jeito-folha-quadros': {
    readouts: [
      { label: 'imagem', value: 'folha de quadros', tone: 'a' },
      { label: 'quadro', value: '16 por 16 · 8 quadros', tone: 'b' },
      { label: 'caixa de colisão', value: '42 por 48', tone: 'plain' },
    ],
    situations: [
      'A nave usa a imagem de antes. A animação está parada.',
      'A imagem minha-nave entrou como imagem simples: a nave mostra a imagem inteira, com as duas naves lado a lado no tamanho de uma.',
      'A folha foi cortada em quadros de 64 por 64: 1 quadro, maior que a imagem, com as duas naves dentro.',
      'A folha está cortada em quadros de 32 por 32: 2 quadros. A animação está ligada, com 12 quadros por segundo. A caixa de colisão aparece: 42 por 48.',
    ],
  },
  'jeito-pedras-animadas': {
    readouts: [
      { label: 'relógio de nascer', value: 'a cada 1,5 segundo', tone: 'a' },
      { label: 'animação', value: 'desligada · 16 quadros por segundo', tone: 'b' },
      { label: 'caixa de colisão', value: 'medida no desenho, 37 por 46', tone: 'plain' },
    ],
    situations: [
      'As pedras nascem a cada 1,5 segundo. Ainda não nasceu nenhuma pedra. Cada pedra nova ganha a animação, com 8 quadros por segundo.',
      'Passaram 6 segundos: nasceram 4 pedras, uma a cada 1,5 segundo. Cada pedra nova ganhou a animação, com 16 quadros por segundo.',
      'As pedras nascem a cada 3 segundos. Há 2 pedras na tela, nenhuma girando. As pedras novas nascem sem a animação. A caixa de colisão aparece: medida no desenho, 37 por 46.',
      'As pedras novas vão nascer sem a animação. As pedras que já estão na tela continuam como estavam.',
    ],
  },
  // ⭐ A próxima cena `jeito-*` AQUI.
}
