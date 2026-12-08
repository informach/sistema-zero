// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { advancedTrianglesTool } from './advanced-triangles'
import { combineTools } from './combine-tools'
import { planeTool } from './plane'
import { trianglesTool } from './triangles'
export const trianglesFamilyTool = combineTools(trianglesTool, advancedTrianglesTool, planeTool)
