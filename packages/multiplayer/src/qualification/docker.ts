/** Comandos locais conservam o prazo curto; imagens são provisionadas em etapa própria. */
export async function qualificationDocker(
  args: readonly string[],
  timeoutMs = 15_000,
): Promise<string> {
  const child = Bun.spawn(['docker', ...args], {
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: timeoutMs,
  })
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  if (code !== 0)
    throw new Error(`Docker de qualificação (${args[0]}, saída ${code}): ${stderr.trim()}`)
  return stdout.trim()
}

/** Executar antes de alocar serviços; mantém o digest fixado pelo chamador. */
export async function prepareQualificationImage(image: string): Promise<void> {
  await qualificationDocker(['pull', image], 120_000)
}
