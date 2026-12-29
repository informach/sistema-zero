// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import type { ToolLaunch, ToolModule } from '../types'
export function combineTools(base: ToolModule, ...extensions: ToolModule[]): ToolModule {
  const modules = [base, ...extensions],
    modes = modules.flatMap((module) => [...module.modes])
  if (
    modules.some((module) => module.family !== base.family) ||
    new Set(modes).size !== modes.length
  )
    throw new Error('Extensões algébricas têm famílias ou modos incompatíveis.')
  const select = (launch: ToolLaunch) => {
    const module = modules.find(
      (candidate) => candidate.family === launch.family && candidate.modes.includes(launch.mode),
    )
    if (!module) throw new Error('Experiência algébrica desconhecida.')
    return module
  }
  return {
    family: base.family,
    modes,
    parse: (launch, raw) => select(launch).parse(launch, raw),
  }
}
