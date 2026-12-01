import type * as Molda from '@sistemazero/molda/lesson'

/**
 * O Molda da aula (oficina, three e o banco do bloco) só é baixado quando o bloco aparece: o
 * import fica aqui, atrás de uma função, para o bundle da aula não levar a oficina 3D.
 */
export type MoldaLessonModule = typeof Molda
export type MoldaLessonModuleLoader = () => Promise<MoldaLessonModule>
export type MoldaLessonModuleLoadResult =
  | { module: MoldaLessonModule }
  | { module: null; error: unknown }

/** Captura falhas do chunk para a aula oferecer "Tentar novamente" sem rejeição não tratada. */
export async function loadMoldaLessonModule(
  loader: MoldaLessonModuleLoader = () => import('@sistemazero/molda/lesson'),
): Promise<MoldaLessonModuleLoadResult> {
  try {
    return { module: await loader() }
  } catch (error) {
    return { module: null, error }
  }
}
