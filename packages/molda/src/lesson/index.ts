/**
 * `@sistemazero/molda/lesson` — o Molda embarcado num BLOCO DE AULA (React).
 *
 * Consumidor: o member-shell monta `<MoldaLesson>` para a criança, com a faixa de ferramentas e o
 * teto de triângulos do professor, e guarda cada revisão pelo `onChange` (rascunho `lesson-molda`)
 * e envia pelo `handle.flush()`.
 *
 * ⚠️ **O servidor não entra aqui.** Para validar na borda (`readSceneDocument`,
 * `sceneTriangleCount`, `sceneToJson`) use `@sistemazero/molda/scene-document`, que é livre de
 * React: importar QUALQUER coisa deste barril avalia a oficina inteira. A separação é do grafo de
 * módulos, com teste-guarda em `assets/purity.test.ts`.
 */

export type { LessonSceneDraftState, ReplaceLessonSceneDraftOptions } from './lessonStore'
export {
  inspectLessonSceneDraft,
  readLessonSceneDraft,
  replaceLessonSceneDraft,
} from './lessonStore'
export type {
  MoldaLessonHandle,
  MoldaLessonProps,
  MoldaLessonUnreadableReason,
} from './MoldaLesson'
export { MoldaLesson, moldaLessonViewNamespace } from './MoldaLesson'
// Reexportado por conveniência do navegador. Quem está no servidor importa de `/scene-document`.
export * from './sceneDocument'
