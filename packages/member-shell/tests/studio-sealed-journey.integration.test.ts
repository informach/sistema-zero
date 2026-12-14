import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

const enabled = Boolean(
  process.env.STUDIO_SEALED_JOURNEY_DATABASE_URL &&
    process.env.R2_S3_ENDPOINT &&
    process.env.R2_UGC_BUCKET,
)

// O gateway e o cliente S3 leem a configuração uma única vez por processo.
// A prova precisa das próprias portas e chaves mesmo depois de testes com mocks.
test.skipIf(!enabled)(
  'LG04: salvamento real com perda de confirmação, concorrência e exclusão',
  async () => {
    const child = Bun.spawn(
      [
        process.execPath,
        '--no-env-file',
        'test',
        resolve(import.meta.dirname, 'fixtures/studio-sealed-journey.fixture.ts'),
      ],
      {
        cwd: resolve(import.meta.dirname, '..'),
        stdout: 'inherit',
        stderr: 'inherit',
        windowsHide: true,
      },
    )
    try {
      expect(await child.exited).toBe(0)
    } finally {
      if (child.exitCode === null) child.kill()
    }
  },
  100_000,
)
