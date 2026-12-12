import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioPythonModuleNameSchema } from './python-namespace-sdk'

/** Private declaration-analysis control flow, never a wrong-answer verdict.
 * The host may request this exact namespace from the ORIGINAL SDK curator and
 * retry from detached source facts. Repeating a fulfilled demand is inconclusive;
 * callers must stop rather than guessing or importing learner/author source.
 */
export class StudioPythonSdkNamespaceRequiredError extends ProjectSymbolResolutionError {
  readonly module: string
  constructor(module: string) {
    super()
    this.module = StudioPythonModuleNameSchema.parse(module)
  }
}
