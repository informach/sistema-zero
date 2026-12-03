import { appendFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  buildPythonRuntimeDistribution,
  PYTHON_RELEASE_BUILD_OPTIONS,
} from '../../packages/studio/scripts/build-python-runtime'

if (!process.env.GITHUB_ACTIONS || !process.env.GITHUB_ENV)
  throw Error('Este preparo pesado deve rodar somente no GitHub Actions.')
const built = await buildPythonRuntimeDistribution(PYTHON_RELEASE_BUILD_OPTIONS)
const output = resolve('.cache/ct03-browser')
await mkdir(output, { recursive: true })
await writeFile(
  resolve(output, 'distribution.json'),
  JSON.stringify(
    { source: process.env.GITHUB_SHA, distribution: built.hash, manifest: built.manifest },
    null,
    2,
  ) + '\n',
)
await appendFile(
  process.env.GITHUB_ENV,
  'PYTHON_PROBE_DISTRIBUTION_DIRECTORY=' +
    built.directory +
    '\nPYTHON_PROBE_DISTRIBUTION_SHA256=' +
    built.hash +
    '\n',
)
console.log(JSON.stringify({ distribution: built.hash, features: built.manifest.features }))
