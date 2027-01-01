import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./aceite-staging-contas.mjs', import.meta.url))
const conta = (userId) => ({ userId, email: userId + '@teste.invalid', password: 'senha-ficticia' })
const perfil = (name) => ({ name, profileId: 'perfil-' + name })
const contas = {
  familia: conta('familia'),
  admin: conta('admin'),
  criancas: [perfil('um'), perfil('dois')],
  adminPerfil: perfil('admin'),
  kids: 'https://kids.teste.invalid',
  gateway: 'https://gateway.teste.invalid',
}
const staff = { ...conta('equipe'), perfil: perfil('equipe') }

function preparar(multiplayer, dados) {
  const dir = mkdtempSync(join(tmpdir(), 'contas-qa-'))
  const caminho = join(dir, 'contas.json')
  try {
    const r = spawnSync(
      process.execPath,
      [script, ...(multiplayer ? ['--multiplayer'] : []), caminho],
      {
        encoding: 'utf8',
        env: {
          SZ_STAGE_TEST_ACCOUNTS: JSON.stringify(contas),
          SZ_STAGE_TEST_STAFF: JSON.stringify(dados),
        },
      },
    )
    if (r.status !== 0) {
      assert.equal(existsSync(caminho), false)
      assert.ok(!r.stderr.includes(staff.password))
      return null
    }
    assert.equal(statSync(caminho).mode & 0o077, 0)
    if (multiplayer) {
      for (const valor of [staff.email, staff.password, staff.userId, staff.perfil.profileId]) {
        assert.ok(r.stdout.split('\n').includes('::add-mask::' + valor))
      }
    }
    return JSON.parse(readFileSync(caminho, 'utf8'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('a medição de publicações continua sem depender de staff', () => {
  assert.deepEqual(preparar(false), contas)
})
test('o Multiplayer separa equipe, administração e família', () => {
  assert.deepEqual(preparar(true, staff), { ...contas, staff })
})
test('o Multiplayer para antes de entrar se faltar staff próprio de teste', () => {
  for (const invalido of [
    undefined,
    {},
    { ...staff, email: 'nome@example.com' },
    { ...staff, email: contas.admin.email.toUpperCase() },
    { ...staff, userId: contas.familia.userId },
    { ...staff, perfil: contas.adminPerfil },
    { ...staff, perfil: contas.criancas[1] },
    { ...staff, perfil: { name: 'sem id' } },
  ])
    assert.equal(preparar(true, invalido), null)
})
