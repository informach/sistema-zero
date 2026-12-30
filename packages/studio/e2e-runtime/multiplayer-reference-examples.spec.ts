import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, type Frame, type Page, test } from '@playwright/test'
import {
  abrirQuatroTelas,
  type EstadoDaTela,
  type Focar,
  focarTela,
  jogarExemplo,
  mesmaDecisao,
  type PlanoDoExemplo,
  usarExemplo,
  VAGAS,
} from './fixtures/multiplayer-reference-examples/sala'

/**
 * MP-51: a tela de cada exemplo de referência JavaScript (cinco motores, três modos e os híbridos
 * do Jogo 2D e do Jogo 3D) no editor de verdade, pela galeria da equipe. O playground liga a aba
 * "Quatro jogadores" (`?multiplayer-lab=1`, o papel da equipe) e mostra os exemplos (como as
 * contas de equipe); o projeto de um motor é importado, e a seção "Exemplos de referência" troca o
 * código pelo do exemplo. As quatro telas abrem com o kernel qualificado da sala local; cada
 * jogador anda só o seu personagem pela seta da tela dele; o Jogador 1 joga o que o exemplo pede;
 * e o placar que cada tela mostra (`mp.sharedValue`, `mp.teamScore`, `mp.isMyTurn`,
 * `mp.roundResult`, lidos dentro do jogo) é o que a sala confirmou para ela.
 */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const { planos, bases } = JSON.parse(
  execFileSync(
    'bun',
    [
      '--no-env-file',
      'packages/studio/e2e-runtime/fixtures/multiplayer-reference-examples/dados.ts',
    ],
    { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 },
  ),
) as { planos: PlanoDoExemplo[]; bases: Record<string, string> }

async function importar(page: Page, plano: PlanoDoExemplo) {
  const base = bases[plano.id]
  if (!base) throw new Error(`Sem o projeto do motor para ${plano.id}`)
  await page.locator('input[name="project-import-file"]').setInputFiles({
    name: `${plano.arquivo}.szproject.json`,
    mimeType: 'application/json',
    buffer: Buffer.from(base),
  })
  await expect(page).toHaveURL(/\/editor\//, { timeout: 30_000 })
}

/** A tela do jogador recebe o foco do teclado: sem clique se der; senão, o clique no quadro dele. */
const focar: Focar = async (page, vaga) => {
  const quadro = page.getByRole('dialog').locator(`iframe[data-player="${vaga}"]`)
  await focarTela(
    quadro,
    () => quadro.click(),
    () => quadro.contentFrame().locator('canvas').first().focus({ timeout: 10_000 }),
  )
}

async function quadro(page: Page, vaga: number): Promise<Frame> {
  const elemento = await page.locator(`iframe[data-player="${vaga}"]`).elementHandle()
  const frame = await elemento?.contentFrame()
  if (!frame) throw new Error(`Sem a tela do Jogador ${vaga}`)
  return frame
}

/** O placar que o jogo mostra em cada tela, lido do `mp` dentro dela, é o que a sala confirmou. */
async function placarDasTelas(page: Page, decidida: EstadoDaTela) {
  const campos = decidida.globals.map((item) => item.fieldId)
  const equipes = decidida.teams.map((item) => item.teamId)
  for (const vaga of VAGAS) {
    const frame = await quadro(page, vaga)
    const lido = await frame.evaluate(
      ({ campos, equipes }) => {
        const mp = (window as unknown as { mp: Record<string, (...args: unknown[]) => unknown> }).mp
        return {
          globais: Object.fromEntries(campos.map((campo) => [campo, mp.sharedValue!(campo)])),
          equipes: Object.fromEntries(equipes.map((equipe) => [equipe, mp.teamScore!(equipe)])),
          vez: mp.isMyTurn!(),
          resultado: mp.roundResult!() as { winner: number | null } | null,
        }
      },
      { campos, equipes },
    )
    expect(lido.globais, `os valores da tela ${vaga}`).toEqual(
      Object.fromEntries(decidida.globals.map((item) => [item.fieldId, item.value])),
    )
    expect(lido.equipes, `o placar da tela ${vaga}`).toEqual(
      Object.fromEntries(decidida.teams.map((item) => [item.teamId, item.score])),
    )
    // `isMyTurn` é a vez desta tela numa rodada que não acabou.
    expect(lido.vez, `a vez na tela ${vaga}`).toBe(
      !decidida.finished && decidida.currentPlayer === vaga,
    )
    expect(lido.resultado?.winner ?? null, `o vencedor na tela ${vaga}`).toBe(
      decidida.finished ? decidida.winner : null,
    )
  }
}

test.describe('MP-51: a tela de cada exemplo de referência JavaScript', () => {
  for (const plano of planos.filter((item) => item.linguagem === 'javascript'))
    test(`${plano.nome} (${plano.id})`, async ({ page }) => {
      test.setTimeout(360_000)
      const erros: string[] = []
      page.on('pageerror', (erro) => erros.push(erro.message))
      page.on('console', (mensagem) => {
        if (mensagem.type() === 'error') erros.push(mensagem.text())
      })
      await page.setViewportSize({ width: 1440, height: 1000 })
      await page.goto('/?multiplayer-lab=1')
      await importar(page, plano)
      await usarExemplo(page, plano)
      await abrirQuatroTelas(page, 120_000, erros)

      await jogarExemplo(page, focar, plano)
      await placarDasTelas(page, await mesmaDecisao(page))

      await page.getByRole('button', { name: 'Encerrar' }).click()
      await expect(page.locator('iframe[data-player]')).toHaveCount(0)
    })
})
