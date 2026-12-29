// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { advancedSequencesTool } from './advanced-sequences'
import { combineTools } from './combine-tools'
import { sequencesTool } from './sequences'
export const sequencesFamilyTool = combineTools(sequencesTool, advancedSequencesTool)
