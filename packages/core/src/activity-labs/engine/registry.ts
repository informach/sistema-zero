import { equationsFamilyTool } from './algebra/equations-family'
import { functionsFamilyTool } from './algebra/functions-family'
import { numbersTool } from './algebra/numbers'
import { sequencesFamilyTool } from './algebra/sequences-family'
import { trianglesFamilyTool } from './algebra/triangles-family'
import { countingTool } from './elementary/counting'
import { fractionsTool } from './elementary/fractions'
import { geometryTool } from './elementary/geometry'
import { measuresTool } from './elementary/measures'
import { ratiosTool } from './elementary/ratios'
import { routesTool } from './elementary/routes'
import { solidsTool } from './elementary/solids'
import { transformsTool } from './elementary/transforms'
import { comCasosDoInventor } from './inventor'
import { budgetTool } from './reasoning/budget'
import { combinatoricsTool } from './reasoning/combinatorics'
import { dataTool } from './reasoning/data'
import { financeTool } from './reasoning/finance'
import { logicTool } from './reasoning/logic'
import { probabilityTool } from './reasoning/probability'
import type { ToolFamilyId, ToolModule } from './types'
import { comCasosDoVisionario } from './visionario'

const tools: Record<ToolFamilyId, ToolModule> = {
  L01: countingTool,
  L02: fractionsTool,
  L03: ratiosTool,
  L04: measuresTool,
  L05: geometryTool,
  L06: transformsTool,
  L07: routesTool,
  L08: equationsFamilyTool,
  L09: comCasosDoVisionario(sequencesFamilyTool),
  L10: numbersTool,
  L11: functionsFamilyTool,
  L12: comCasosDoInventor(combinatoricsTool),
  L13: comCasosDoVisionario(probabilityTool),
  L14: dataTool,
  L15: comCasosDoVisionario(comCasosDoInventor(logicTool)),
  L16: budgetTool,
  L17: financeTool,
  L18: trianglesFamilyTool,
  L19: solidsTool,
}

export function getActivityLabEngine(family: ToolFamilyId): ToolModule {
  return tools[family]
}
