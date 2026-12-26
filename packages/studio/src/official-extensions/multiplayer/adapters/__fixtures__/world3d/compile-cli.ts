/**
 * CLI Bun do e2e da MP-38: fotografa o mundo da criança (o mapa publicado), compila as regras da
 * floresta pelo compilador real (que usa `node:crypto` e não roda no navegador), junta o mapa e
 * imprime as regras da sala com o mapa.
 *
 *   bun --no-env-file <este arquivo> <kernelHash>
 */
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (import.meta.main) {
  const kernelHash = process.argv[2]
  if (!kernelHash || !/^[0-9a-f]{64}$/.test(kernelHash)) {
    console.error('Informe o hash do kernel qualificado.')
    process.exit(2)
  }
  GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
  const { photographHeadless } = await import('./headless')
  const { compileWorld3dRules } = await import('./rules')
  const photo = await photographHeadless()
  const compiled = await compileWorld3dRules('competitive-action', kernelHash, photo)
  const output = JSON.stringify({
    rules: compiled.rules,
    map: compiled.map,
    rulesHash: compiled.compiled.manifest.rulesHash,
  })
  // Sai só depois de o texto inteiro passar pelo cano: com o chão em placas (lote D) as regras
  // passam de 64 KiB, e um `exit` logo depois do `write` cortava o JSON no meio.
  await new Promise<void>((done, fail) =>
    process.stdout.write(output, (error) => (error ? fail(error) : done())),
  )
  process.exit(0)
}
