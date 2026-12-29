const result = await Bun.build({
  entrypoints: ['src/app/admin/bibliotecas/testar/[draftId]/try-client.tsx'],
  target: 'browser',
  minify: true,
  metafile: true,
})
if (!result.success) throw Error('O cliente de teste não compilou')
const meta = typeof result.metafile === 'string' ? JSON.parse(result.metafile) : result.metafile
const inputs = Object.keys(meta?.inputs ?? {})
if (inputs.length === 0) throw Error('A compilação não informou os módulos do cliente')
const forbidden = inputs.filter((p) =>
  /activity-try-handlers|activity-interactions[\\/]evaluate|activity-pieces[\\/]evaluate|activity-labs[\\/]evaluate|activity-interactions[\\/]pilot/.test(
    p,
  ),
)
if (forbidden.length)
  throw Error('A conferência privada entrou no cliente: ' + forbidden.join(', '))
console.log('Cliente compilado sem conferência privada: ' + inputs.length + ' módulos.')

export {}
