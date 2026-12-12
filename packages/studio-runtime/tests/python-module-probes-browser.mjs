// QA entry point mounted only by the remote smoke; never copied into a production image.
import fs from 'node:fs/promises'
import { runPythonQaSession } from './python-qa-browser-session.mjs'

const options = JSON.parse(await fs.readFile('options.json', 'utf8'))
const result = await runPythonQaSession(
  options,
  async (session) => {
    const observations = []
    for (const probe of options.probes) {
      try {
        observations.push({ status: 'observed', result: await session.observe(probe) })
      } catch (error) {
        observations.push({ status: 'technical', error: error.message.slice(0, 2000) })
        break
      }
    }
    return { observations }
  },
  options.waitCompleted !== false,
)
await fs.writeFile('result.json', JSON.stringify(result), { flag: 'wx' })
