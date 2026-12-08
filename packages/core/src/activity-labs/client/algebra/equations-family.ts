// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { advancedEquationsTool } from './advanced-equations'
import { combineTools } from './combine-tools'
import { equationsTool } from './equations'
export const equationsFamilyTool = combineTools(equationsTool, advancedEquationsTool)
