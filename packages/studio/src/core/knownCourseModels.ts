import { COURSE_MODEL_LOADERS } from './course-models/registry.generated'

/** O sha256 conhecido por esta versão do Estúdio (geração e testes). */
export function knownCourseModels(): string[] {
  return Object.keys(COURSE_MODEL_LOADERS)
}
