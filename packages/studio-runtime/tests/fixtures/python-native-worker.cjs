// Shared remote-only workerd launcher; no production credentials or containers.
const { createRequire } = require('node:module')
const fs = require('node:fs/promises')
exports.openPythonTestWorker = async () => {
  if (process.env.GITHUB_ACTIONS !== 'true')
    throw new Error('Native worker proofs run only on GitHub')
  const localRequire = createRequire(
    require.resolve('wrangler/package.json', { paths: [process.cwd()] }),
  )
  const { unstable_dev } = localRequire('wrangler')
  const seed = JSON.parse(await fs.readFile(process.argv[3], 'utf8'))
  const worker = await unstable_dev(process.argv[2], {
    config: process.argv[4],
    ip: '127.0.0.1',
    port: 0,
    local: true,
    persist: false,
    envFiles: [],
    logLevel: 'error',
    experimental: {
      disableExperimentalWarning: true,
      disableDevRegistry: true,
      watch: false,
      forceLocal: true,
      enableContainers: false,
    },
  })
  return { seed, worker }
}
