import { STUDIO_PROJECT_SESSION_KEYS } from './project-multiplayer-format'

/** Remove only top-level room credentials, preserving student content and clean object identity. */
export function withoutProjectSession<T extends object>(project: T): T {
  if (!Object.keys(project).some((key) => STUDIO_PROJECT_SESSION_KEYS.has(key))) return project
  const clean = { ...project }
  for (const key of STUDIO_PROJECT_SESSION_KEYS) Reflect.deleteProperty(clean, key)
  return clean
}
