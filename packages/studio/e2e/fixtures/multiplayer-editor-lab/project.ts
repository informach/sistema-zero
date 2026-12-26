import { labProject } from './labProject'
import { labModeFromArgs } from './mode'

process.stdout.write(JSON.stringify(labProject(labModeFromArgs())))
