import { STUDIO_PROJECT_SESSION_KEYS } from '@sistemazero/core/studio/project-multiplayer-format'

/**
 * Tira os dados de uma sala (convite, tíquete, tokens) que tenham parado no objeto do projeto.
 * São nomes exatos do nível principal e nunca conteúdo do aluno: o código não é procurado nem
 * alterado. Sem nenhum deles, devolve o MESMO objeto (a linhagem local depende da identidade).
 */
export function withoutProjectSession<T extends object>(project: T): T {
  if (!Object.keys(project).some((key) => STUDIO_PROJECT_SESSION_KEYS.has(key))) return project
  const clean = { ...project }
  for (const key of STUDIO_PROJECT_SESSION_KEYS) Reflect.deleteProperty(clean, key)
  return clean
}
