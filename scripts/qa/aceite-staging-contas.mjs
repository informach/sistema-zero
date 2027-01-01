// Lê o segredo `SZ_STAGE_TEST_ACCOUNTS` (contas de teste da staging, todas @teste.invalid), mascara
// no log do GitHub cada valor que identifica uma conta ou um perfil e grava o JSON num arquivo fora
// do repositório, só para o dono do processo. Nada do segredo é impresso: só o que falta, se faltar.
//
//   node scripts/qa/aceite-staging-contas.mjs "$RUNNER_TEMP/contas-staging.json"
import { writeFileSync } from 'node:fs'

const multiplayer = process.argv[2] === '--multiplayer'
const destino = process.argv[multiplayer ? 3 : 2]
const bruto = process.env.SZ_STAGE_TEST_ACCOUNTS ?? ''
if (!destino) throw new Error('Uso: aceite-staging-contas.mjs <arquivo de saída>')
if (!bruto.trim()) throw new Error('O segredo SZ_STAGE_TEST_ACCOUNTS está vazio.')

let contas
try {
  contas = JSON.parse(bruto)
} catch {
  throw new Error('O segredo SZ_STAGE_TEST_ACCOUNTS não é JSON.')
}

// Os endereços públicos do ambiente (já citados no roteiro) não são mascarados; todo o resto é.
const PUBLICOS = new Set(['ambiente', 'kids', 'gateway'])
function mascarar(valor, chave) {
  if (typeof valor === 'string') {
    if (!PUBLICOS.has(chave) && valor.length >= 3) console.log(`::add-mask::${valor}`)
    return
  }
  if (Array.isArray(valor)) for (const item of valor) mascarar(item, chave)
  else if (valor && typeof valor === 'object')
    for (const [k, v] of Object.entries(valor)) mascarar(v, k)
}
mascarar(contas, '')

const falta = []
const texto = (v) => typeof v === 'string' && v.length > 0
for (const campo of ['kids', 'gateway']) if (!texto(contas[campo])) falta.push(campo)
for (const quem of ['familia', 'admin'])
  for (const campo of ['email', 'password', 'userId'])
    if (!texto(contas[quem]?.[campo])) falta.push(`${quem}.${campo}`)
if (!Array.isArray(contas.criancas) || contas.criancas.length < 2) falta.push('criancas (2)')
else
  contas.criancas.forEach((c, i) => {
    if (!texto(c?.name) || !texto(c?.profileId)) falta.push(`criancas[${i}]`)
  })
if (!texto(contas.adminPerfil?.name) || !texto(contas.adminPerfil?.profileId))
  falta.push('adminPerfil')
if (falta.length) throw new Error(`Faltam campos no segredo: ${falta.join(', ')}`)

// A medida de publicações usa só a conta adulta. Para o Multiplayer, nunca
// conceder prévia a um perfil do admin ou usar o admin quando falta staff.
if (multiplayer) {
  const raw = process.env.SZ_STAGE_TEST_STAFF
  if (!raw?.trim()) throw new Error('Configure SZ_STAGE_TEST_STAFF para o aceite do Multiplayer.')
  let staff
  try {
    staff = JSON.parse(raw)
  } catch {
    throw new Error('SZ_STAGE_TEST_STAFF precisa ser JSON.')
  }
  if (
    ![
      staff?.email,
      staff?.password,
      staff?.userId,
      staff?.perfil?.name,
      staff?.perfil?.profileId,
    ].every((v) => texto(v) && v.trim() && !/[\r\n]/.test(v)) ||
    !/^[^@\s]+@teste\.invalid$/i.test(staff.email)
  )
    throw new Error(
      'Confira email, password, userId e perfil com name e profileId em SZ_STAGE_TEST_STAFF.',
    )
  const igual = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()
  if (
    [contas.admin, contas.familia].some(
      (c) => igual(c.email, staff.email) || igual(c.userId, staff.userId),
    ) ||
    [contas.adminPerfil, ...contas.criancas].some((p) =>
      igual(p.profileId, staff.perfil.profileId),
    ) ||
    igual(staff.userId, staff.perfil.profileId)
  )
    throw new Error('Staff precisa de uma conta de teste distinta com perfil próprio.')
  const { email, password, userId, perfil } = staff
  contas.staff = {
    email,
    password,
    userId,
    perfil: { name: perfil.name, profileId: perfil.profileId },
  }
  mascarar(contas.staff, '')
}

writeFileSync(destino, JSON.stringify(contas), { mode: 0o600 })
console.log('Contas de teste lidas e mascaradas.')
