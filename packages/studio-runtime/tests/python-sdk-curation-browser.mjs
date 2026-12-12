// Streams a controlled SDK capture using the EXISTING original SDK probe protocol.
import fs from 'node:fs/promises'
import { runPythonQaSession } from './python-qa-browser-session.mjs'

const options = JSON.parse(await fs.readFile('options.json', 'utf8'))
const result = await runPythonQaSession(
  options,
  async (session) => {
    const header = (await session.observe(options.headerProbe)).observation
    const outcome = header.type === 'functionReturns' && header.cases?.[0]
    if (!outcome?.ok) return { header, pages: [] }
    const manifest = outcome.value
    if (
      !manifest ||
      !Number.isInteger(manifest.pages) ||
      manifest.pages < 1 ||
      manifest.pages > 4096 ||
      typeof manifest.token !== 'string' ||
      !/^[a-f0-9]{64}$/.test(manifest.token)
    )
      throw new Error('Invalid SDK stream header')
    const pages = []
    for (let first = 0; first < manifest.pages; first += 8) {
      const args = []
      for (let index = first; index < Math.min(first + 8, manifest.pages); index++)
        args.push([manifest.token, index])
      pages.push(
        (
          await session.observe({
            type: 'functionReturns',
            id: `sdk_page_${first}`,
            name: '_sz_sdk_page',
            args,
          })
        ).observation,
      )
    }
    return { header, pages }
  },
  !options.payload.snapshot.configuration.extensions.some(
    (extension) => extension.id === 'python-pgzero',
  ),
)
await fs.writeFile('result.json', JSON.stringify(result), { flag: 'wx' })
