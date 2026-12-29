import { randomBytes } from 'node:crypto'
import { qualificationDocker as docker, prepareQualificationImage } from './docker'

const REDIS_IMAGE = 'redis@sha256:7aec734b2bb298a1d769fd8729f13b8514a41bf90fcdd1f38ec52267fbaa8ee6'

export async function createQualificationRedis(): Promise<{
  url: string
  namespace: string
  dispose(): Promise<void>
}> {
  await prepareQualificationImage(REDIS_IMAGE)
  const namespace = `mp_test_${randomBytes(12).toString('hex')}`
  const id = await docker([
    'run',
    '--detach',
    '--rm',
    '--label',
    `sistemazero.multiplayer.qualification=${namespace}`,
    '--publish',
    '127.0.0.1::6379',
    REDIS_IMAGE,
    'redis-server',
    '--save',
    '',
    '--appendonly',
    'no',
  ])
  if (!/^[a-f0-9]{64}$/.test(id)) throw new Error('Identidade do container de teste inválida.')
  const dispose = async () => {
    const owner = await docker([
      'inspect',
      '--format',
      '{{index .Config.Labels "sistemazero.multiplayer.qualification"}}',
      id,
    ])
    if (owner !== namespace) throw new Error('Container não pertence a esta qualificação.')
    await docker(['rm', '--force', id])
  }
  try {
    const address = await docker(['port', id, '6379/tcp'])
    if (!/^127\.0\.0\.1:\d+$/.test(address))
      throw new Error('Redis de teste não está limitado ao loopback.')
    // Como o Postgres descartável: o servidor pode ainda não aceitar conexão logo depois do
    // `docker run`, e o `redis-cli ping` recusado não é falha, é "ainda não".
    for (let attempt = 0; attempt < 100; attempt++) {
      let ready: boolean
      try {
        ready = (await docker(['exec', id, 'redis-cli', 'ping'])) === 'PONG'
      } catch {
        ready = false
      }
      if (ready) return { url: `redis://${address}/0`, namespace, dispose }
      await Bun.sleep(100)
    }
    throw new Error('Redis descartável não ficou pronto.')
  } catch (error) {
    await dispose()
    throw error
  }
}
