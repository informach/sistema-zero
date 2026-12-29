/**
 * Os textos da moldura do Família no Molda (17/12/2026). A moldura em si (o nome da ferramenta,
 * "Meus modelos" e "Ver modelo") vem do host (`EditorFrameInfo`); aqui só o que o Molda diz.
 * Arquivo próprio: o `copy.ts` é editado por mais de uma frente.
 */
export const FAMILIA_FRAME_COPY = {
  /** O estado de guardar no cabeçalho marinho, sempre com palavra. */
  save: {
    account: 'Guardado na conta',
    device: 'Guardado neste aparelho',
    saving: 'Guardando…',
    pending: 'Alteração ainda não guardada',
    failed: 'Não deu para guardar',
  },
  /** O nome do campo do lápis do título. */
  renameLabel: 'Nome da criação',
  /** O nome do grupo da barra branca. */
  bar: 'Comandos do Molda',
  /** A ação principal com o modelo à mostra: o mesmo botão volta a editar. */
  backToEditing: 'Voltar a editar',
} as const
