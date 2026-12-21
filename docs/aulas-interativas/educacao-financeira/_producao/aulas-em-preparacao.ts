/** Opera um curso por vez em staging. Cópias integrais e identidade ficam na .cache privada. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { AMBIENTES, noServico } from '../../../../scripts/cursos/lib/railway'

const [action, courseId, slug] = process.argv.slice(2)
if (
  (action !== 'read' && action !== 'publish' && action !== 'verify') ||
  !courseId ||
  !/^[0-9a-f-]{36}$/i.test(courseId) ||
  !slug ||
  !/^(educacao-financeira-[a-z-]+|matematica-olimpica-faisca)$/.test(slug)
) {
  throw Error('Uso: aulas-em-preparacao.ts <read|publish|verify> <UUID do curso> <slug>')
}
const root = resolve(import.meta.dir, '../../../..')
const cache = resolve(root, '.cache/olitef')
const actor = JSON.parse(readFileSync(resolve(cache, 'operador.json'), 'utf8'))
if (actor.environmentId !== AMBIENTES.staging) throw Error('Identidade de outro ambiente')
const code = readFileSync(resolve(import.meta.dir, 'aulas-em-preparacao-remoto.mjs'), 'utf8')
const directory = resolve(cache, 'shell-courses')
mkdirSync(directory, { recursive: true })
const backupPath = resolve(directory, `${courseId}.backup.private.json`)
const call = (command: string, backup?: unknown) =>
  noServico('staging', 'members', code, {
    action: command,
    actorId: actor.actor.id,
    courseId,
    slug,
    backup,
  })
if (!existsSync(backupPath)) {
  if (action === 'verify') throw Error('Falta cópia anterior à publicação para comparar a fonte')
  const backup = await call('read')
  writeFileSync(backupPath, JSON.stringify(backup, null, 2), { flag: 'wx' })
}
if (action !== 'read') {
  const backup = JSON.parse(readFileSync(backupPath, 'utf8'))
  const result = await call(action, backup)
  writeFileSync(
    resolve(directory, `${courseId + (action === 'verify' ? '.verified' : '')}.json`),
    JSON.stringify(result, null, 2),
  )
}
console.log(`Operação concluída em staging: ${action} ${slug}`)
