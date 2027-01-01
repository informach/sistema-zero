import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type Browser, expect, type Locator, type Page, test } from '@playwright/test'
import {
  ATIVA,
  abrirEstudio,
  abrirQuatroJogadores,
  abrirSalaDaEquipe,
  bloqueiosVistos,
  botaoDoProjeto,
  CORES_DAS_VAGAS,
  caso,
  codigosDaRodada,
  convidadaNoKids,
  criarProjetoPython,
  ESCOLA,
  type Estado,
  editorAberto,
  encerrarUltimaSala,
  entrar,
  equipeNoKids,
  escreverCodigo,
  esperarFase,
  estadoDaSala,
  evidenciar,
  faseDaSala,
  fecharExtensoes,
  focarTela,
  foto,
  idGuardado,
  instalar,
  irParaPonte,
  type Json,
  janelaNovoProjeto,
  limpar,
  lugarDaCrianca,
  ms,
  objeto,
  ondeEstaACor,
  passo,
  pixelsNoQuadro,
  quadrosDe,
  RAIZ_DO_REPO,
  RODADA,
  resultado,
  rodarEConferir,
  salaDaEquipe,
  slug,
  trazerEAbrir,
  ultimoGravado,
  WORKER,
} from './estudio'
import { bff, borda, controles, entrarNaBorda, mascarar, type Pessoa, RAIZ } from './staging'

/**
 * Aceite da release Python Multiplayer na staging (MP-22 e MP-30/31/36-44), PELA TELA, com as contas
 * de teste e nada mais. Desde 29/12/2026 o perfil Kids da própria conta da equipe tem o catálogo
 * inteiro na staging (`PREVIA-EQUIPE-KIDS-20261229.md`): o "Novo projeto" oferece o Python, a
 * galeria abre os projetos do laboratório e a aba "Quatro jogadores" aparece.
 *
 * Cada caso é um teste próprio (um que falha não impede os outros) e termina num resultado
 * (`resultado.json`): `passou` ou `falhou`, com o que foi medido. Não existe "não provado": o que a
 * conta não alcança é uma falha com o motivo lido do produto (Members, BFF ou tela).
 */

const NOVA = {
  releaseId: '2026-12-28-multiplayer-sdk-1',
  manifestSha256: '036f7caa6e34e135d8709436efe6472bd3d6a65c74c0307f3b4fc767a05045db',
}
const ANTIGA = {
  releaseId: '2026-12-24-multiplayer-raylib-1',
  manifestSha256: '5b2c99712c42dc4d89c3e8d1d082250dd80437d6c21075f63bfa5f4e6d79ce38',
}

/** A sala do Jogo 2D (prova de sala da staging), como nos aceites anteriores. */
const SALA_MINUTOS = Number(process.env.ACEITE_SALA_ABERTA_MIN ?? '10')
/** Cada sala Python jogada pela tela. */
const SALA_PYTHON_MINUTOS = Number(process.env.ACEITE_SALA_PYTHON_MIN ?? '3')

const VERMELHO: [number, number, number] = [220, 38, 38]
const AZUL: [number, number, number] = [17, 34, 170]

/**
 * "Abrir as quatro telas" de um projeto Python: as quatro vagas jogam no próprio computador, cada
 * tela num quadro protegido do executor. Cada tela mostra o personagem da sua vaga (a cor dela), e
 * a seta na tela do Jogador 1 move o personagem dele na tela do Jogador 2.
 */
async function quatroTelasPython(pessoa: Pessoa, nome: string) {
  const { page } = pessoa
  return passo(pessoa, `quatro telas ${nome}`, async () => {
    await abrirQuatroJogadores(pessoa)
    const inicio = performance.now()
    await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
    const janela = page.getByRole('dialog', { name: 'Testar com quatro jogadores' })
    await expect(janela).toBeVisible({ timeout: 30_000 })
    const fase = janela.locator('[role="status"][data-phase]')
    await expect(fase).toHaveAttribute('data-phase', /playing|failed/, { timeout: 240_000 })
    if ((await fase.getAttribute('data-phase')) !== 'playing')
      throw new Error(`O laboratório parou: ${limpar((await janela.textContent()) ?? '')}`)
    const ateJogando = ms(inicio)
    await expect(janela.locator('iframe[data-player]')).toHaveCount(4)
    const tela = (vaga: number) => page.locator(`iframe[data-player="${vaga}"]`)
    const vistas: Record<number, boolean> = {}
    await expect
      .poll(
        async () => {
          for (const vaga of [1, 2, 3, 4]) {
            if (vistas[vaga]) continue
            const cor = CORES_DAS_VAGAS[vaga]
            if (cor) vistas[vaga] = Boolean(await ondeEstaACor(await quadrosDe(tela(vaga)), cor))
          }
          return [1, 2, 3, 4].filter((v) => vistas[v])
        },
        { timeout: 180_000, intervals: [1_000, 2_000, 3_000] },
      )
      .toEqual([1, 2, 3, 4])
    const ateQuatroPersonagens = ms(inicio)
    const cor1 = CORES_DAS_VAGAS[1] ?? VERMELHO
    const antes = await ondeEstaACor(await quadrosDe(tela(2)), cor1)
    let teclaAteOutraTela: number | null = null
    if (antes) {
      await focarTela(tela(1))
      const t0 = performance.now()
      await page.keyboard.down('ArrowRight')
      try {
        await expect
          .poll(
            async () =>
              Math.abs(
                ((await pixelsNoQuadro(antes.quadro, [cor1], 3))[0]?.x ?? antes.x) - antes.x,
              ),
            { timeout: 30_000, intervals: [200, 300, 500] },
          )
          .toBeGreaterThan(4)
        teclaAteOutraTela = ms(t0)
      } finally {
        await page.keyboard.up('ArrowRight')
      }
    } else throw new Error('A tela do Jogador 2 não mostra o personagem do Jogador 1.')
    await foto(page, `quatro-telas-${slug(nome)}`)
    await janela.getByRole('button', { name: 'Encerrar' }).click()
    await expect(page.locator('iframe[data-player]')).toHaveCount(0, { timeout: 30_000 })
    return { ateJogando, ateQuatroPersonagens, teclaAteOutraTela }
  })
}

/**
 * O caso inteiro de uma sala Python pela tela: a equipe cria o projeto, instala o motor e o
 * Multiplayer, escreve o programa do laboratório, abre a sala na aba "Quatro jogadores" e gera o
 * convite; a convidada (outra família) abre o link do convite no app Kids, pede, o responsável dela
 * deixa e a equipe aprova; as duas ficam prontas, a partida começa e as duas jogam.
 */
async function salaPython(
  browser: Browser,
  motor: { chave: 'main.py' | 'raylib2d' | 'raylib3d'; nome: string; extensao?: string },
  minutos: number,
) {
  const { contas } = await entrar()
  const fonte = (
    JSON.parse(
      readFileSync(
        join(
          RAIZ_DO_REPO,
          'packages/studio/e2e-runtime/fixtures/multiplayer-python-lab/source.json',
        ),
        'utf8',
      ),
    ) as Record<string, string>
  )[motor.chave]
  if (!fonte) throw new Error(`Sem o programa do laboratório para ${motor.nome}.`)
  const tempos: Json = {}
  const evidencia: Json = { motor: motor.nome, tempos }
  const equipe = await equipeNoKids(browser)
  const convidada = await convidadaNoKids(browser)
  let aberta = false
  try {
    const criado = await criarProjetoPython(equipe, contas.kids, {
      nome: `Aceite sala ${motor.nome} ${RODADA}`,
      jeito: 'blocos',
      ...(motor.extensao ? {} : { ponto: /^Desenho com a tartaruga/ }),
    })
    tempos.criarAteEditor = criado.criarAteEditor
    await irParaPonte(equipe)
    if (motor.extensao) tempos.instalarMotor = await instalar(equipe, motor.extensao)
    tempos.instalarMultiplayer = await instalar(equipe, 'Multiplayer')
    await fecharExtensoes(equipe.page)
    evidencia.colagem = await escreverCodigo(equipe, fonte)
    // A sala nasce do projeto guardado na conta ("Salve e espere o projeto subir para a conta
    // antes de abrir"): espera "Guardado", volta à galeria (a saída sobe o projeto) e reabre.
    const nome = `Aceite sala ${motor.nome} ${RODADA}`
    tempos.ateGuardado = await passo(equipe, 'guardar e reabrir', async () => {
      const inicio = performance.now()
      await expect(equipe.page.getByText('Guardado', { exact: true }).first()).toBeVisible({
        timeout: 120_000,
      })
      const ateGuardado = ms(inicio)
      await equipe.page.getByRole('button', { name: 'Voltar para Meus projetos' }).click()
      await expect(equipe.page.getByRole('button', { name: 'Novo projeto' })).toBeVisible({
        timeout: 60_000,
      })
      await equipe.page.waitForTimeout(5_000)
      await botaoDoProjeto(equipe.page, nome).click()
      await expect(editorAberto(equipe.page)).toBeVisible({ timeout: 90_000 })
      return ateGuardado
    })
    const partes: Record<string, { estado: Estado; erro?: string }> = {}
    evidencia.partes = partes
    const parte = async (nome: string, corpo: () => Promise<unknown>) => {
      try {
        evidencia[nome] = (await corpo()) ?? true
        partes[nome] = { estado: 'passou' }
      } catch (erro) {
        partes[nome] = { estado: 'falhou', erro: limpar(String(erro)).slice(0, 800) }
        const medida = (erro as { medida?: unknown }).medida
        if (medida) evidencia[nome] = medida
      }
    }
    const desde = Date.now()
    // O id do projeto aberto: o endereço do editor, a última gravação da página ou a galeria.
    const projetoId =
      new URL(equipe.page.url()).searchParams.get('projeto') ??
      (await idGuardado(equipe.page, nome)) ??
      ultimoGravado.get(equipe.page) ??
      null
    evidencia.idDoProjeto = projetoId ? 'achado' : 'não achado'
    if (projetoId) mascarar(projetoId)

    // 1. As quatro telas do laboratório, no próprio computador (sem rede).
    await parte('quatroTelas', () => quatroTelasPython(equipe, motor.nome))

    // 2. A sala online pela tela: a equipe abre na aba "Quatro jogadores" e a convidada entra
    // pelo link do convite no app Kids.
    await parte('salaPelaTela', async () => {
      await abrirQuatroJogadores(equipe)
      const painel = salaDaEquipe(equipe.page)
      await expect(painel).toBeVisible({ timeout: 30_000 })

      const inicioDaSala = performance.now()
      evidencia.tentativasDeAbrir = await passo(equipe, 'abrir a sala online', () =>
        abrirSalaDaEquipe(equipe.page),
      )
      aberta = true
      tempos.abrirAteSala = ms(inicioDaSala)
      evidencia.abertaUtc = new Date().toISOString()
      const codigoDaSala = (await painel.locator('[data-online-code]').textContent())?.trim() ?? ''
      if (codigoDaSala) {
        mascarar(codigoDaSala)
        codigosDaRodada.push(codigoDaSala)
      }
      await painel.getByRole('button', { name: 'Gerar o convite' }).click()
      const campoDoConvite = painel.locator('[data-online-invitation-code]')
      await expect(campoDoConvite).toHaveText(/\S{20,}/, { timeout: 30_000 })
      const convite = ((await campoDoConvite.textContent()) ?? '').trim()
      mascarar(convite)
      codigosDaRodada.push(convite)

      // A convidada abre o link do convite já com a sessão dela.
      const inicioDoPedido = performance.now()
      const pedido = await passo(convidada, 'pedir para entrar', async () => {
        await convidada.page.goto(`${contas.kids}/sala#${convite}`)
        await expect(
          convidada.page.getByRole('heading', { name: 'Você recebeu um convite para jogar' }),
        ).toBeVisible({ timeout: 60_000 })
        const pedir = convidada.page.getByRole('button', { name: 'Pedir para entrar' })
        await expect(pedir).toBeEnabled({ timeout: 60_000 })
        const resposta = convidada.page.waitForResponse(
          (r) =>
            r.url().endsWith('/api/multiplayer/convites/pedido') && r.request().method() === 'POST',
          { timeout: 60_000 },
        )
        await pedir.click()
        const r = await resposta
        const corpo = (await r.json().catch(() => null)) as Json | null
        const request = objeto(corpo?.request) ? corpo.request : {}
        return { http: r.status(), id: String(request.id ?? ''), status: request.status ?? null }
      })
      if (pedido.id) {
        mascarar(pedido.id)
        codigosDaRodada.push(pedido.id)
      }
      evidencia.pedido = { http: pedido.http, status: pedido.status }
      if (pedido.http !== 201 && pedido.http !== 200)
        throw new Error(`O pedido para entrar respondeu ${pedido.http}.`)
      if (pedido.status === 'guardian_pending') {
        const { familia } = await entrar()
        const aprovou = await fetch(
          `${contas.gateway}/multiplayer/v1/guardian/admissions/${pedido.id}/approve`,
          {
            method: 'POST',
            headers: { authorization: `Bearer ${familia}`, 'content-type': 'application/json' },
            body: '{}',
          },
        )
        evidencia.responsavel = { http: aprovou.status }
        if (!aprovou.ok) throw new Error(`O responsável não conseguiu deixar: ${aprovou.status}.`)
      }
      await passo(equipe, 'aprovar o pedido', async () => {
        const pedidos = painel.locator('[data-online-requests]')
        await expect(pedidos.getByRole('button', { name: 'Aprovar' })).toHaveCount(1, {
          timeout: 60_000,
        })
        await pedidos.getByRole('button', { name: 'Aprovar' }).click()
      })
      await passo(convidada, 'entrar na sala', async () => {
        await convidada.page.waitForURL(/\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 60_000 })
        await expect(
          convidada.page.getByRole('heading', { name: 'Você está na sala' }),
        ).toBeVisible({
          timeout: 60_000,
        })
      })
      tempos.pedidoAteNaSala = ms(inicioDoPedido)
      await expect(estadoDaSala(equipe.page)).toContainText('Na sala: 2 de 4', { timeout: 60_000 })

      // Prontas e a partida.
      const inicioDaPartida = performance.now()
      await passo(convidada, 'estou pronta', () =>
        convidada.page.getByRole('button', { name: 'Estou pronto' }).click(),
      )
      await painel.getByRole('button', { name: 'Estou pronto' }).click()
      await expect(estadoDaSala(equipe.page)).toContainText('Prontos: 2', { timeout: 60_000 })
      await painel.getByRole('button', { name: 'Começar a partida' }).click()
      await passo(equipe, 'partida começa', () => esperarFase(equipe.page, 'playing', 300_000))
      tempos.comecarAteJogando = ms(inicioDaPartida)

      // As duas telas mostram as duas peças: a da equipe (Jogador 1) e a da convidada.
      const vaga = await lugarDaCrianca(convidada.page)
      evidencia.vagaDaConvidada = vaga
      const telaDaCrianca = convidada.page
        .getByRole('region', { name: 'Jogo' })
        .locator('iframe[data-online-screen]')
      const telaDaEquipe = painel.locator('iframe[data-online-screen]')
      const corDaEquipe = CORES_DAS_VAGAS[1]!
      const corDaCrianca = CORES_DAS_VAGAS[vaga]!
      const inicioDasPecas = performance.now()
      await passo(convidada, 'as duas peças na tela da convidada', async () => {
        await expect(telaDaCrianca).toHaveCount(1, { timeout: 180_000 })
        await expect
          .poll(
            async () => {
              const qs = await quadrosDe(telaDaCrianca)
              return [
                Boolean(await ondeEstaACor(qs, corDaEquipe)),
                Boolean(await ondeEstaACor(qs, corDaCrianca)),
              ]
            },
            { timeout: 240_000, intervals: [1_000, 2_000, 3_000] },
          )
          .toEqual([true, true])
      })
      await passo(equipe, 'as duas peças na tela da equipe', async () => {
        await expect(telaDaEquipe).toHaveCount(1, { timeout: 120_000 })
        await expect
          .poll(
            async () => {
              const qs = await quadrosDe(telaDaEquipe)
              return [
                Boolean(await ondeEstaACor(qs, corDaEquipe)),
                Boolean(await ondeEstaACor(qs, corDaCrianca)),
              ]
            },
            { timeout: 240_000, intervals: [1_000, 2_000, 3_000] },
          )
          .toEqual([true, true])
      })
      tempos.jogandoAteAsDuasPecas = ms(inicioDasPecas)
      await foto(equipe.page, `sala-${slug(motor.nome)}-equipe`)
      await foto(convidada.page, `sala-${slug(motor.nome)}-convidada`)

      // O teclado da convidada move a peça dela na tela da equipe (o servidor confirma).
      const moverNaTelaDaEquipe = async (
        quem: Pessoa,
        tela: Locator,
        cor: [number, number, number],
      ) => {
        const antes = await ondeEstaACor(await quadrosDe(telaDaEquipe), cor)
        if (!antes) throw new Error('A peça sumiu da tela da equipe.')
        await focarTela(tela)
        const inicio = performance.now()
        await quem.page.keyboard.down('ArrowRight')
        try {
          await expect
            .poll(
              async () =>
                Math.abs(
                  ((await pixelsNoQuadro(antes.quadro, [cor], 3))[0]?.x ?? antes.x) - antes.x,
                ),
              { timeout: 30_000, intervals: [200, 300, 500] },
            )
            .toBeGreaterThan(4)
        } finally {
          await quem.page.keyboard.up('ArrowRight')
        }
        return ms(inicio)
      }
      tempos.teclaDaConvidadaAteTelaDaEquipe = await passo(
        convidada,
        'a convidada move a peça',
        () => moverNaTelaDaEquipe(convidada, telaDaCrianca, corDaCrianca),
      )

      // Jogam por alguns minutos: as duas apertam teclas, e a cada 2 s a tela diz como está a sala.
      const quedas = { equipe: 0, convidada: 0 }
      const amostras: Json[] = []
      const fimDoJogo = performance.now() + minutos * 60_000
      let rodada = 0
      let ultimaEquipe = ''
      let ultimaConvidada = ''
      while (performance.now() < fimDoJogo) {
        const frase = (
          (await estadoDaSala(equipe.page)
            .textContent()
            .catch(() => '')) ?? ''
        ).trim()
        const fraseDaCrianca =
          (
            await convidada.page
              .getByRole('status')
              .filter({ hasText: /Na sala|Jogando|conexão|Voltando/ })
              .first()
              .textContent({ timeout: 1_000 })
              .catch(() => '')
          )?.trim() ?? ''
        if (/caiu|Voltando/.test(frase) && !/caiu|Voltando/.test(ultimaEquipe)) quedas.equipe++
        if (/caiu|Voltando/.test(fraseDaCrianca) && !/caiu|Voltando/.test(ultimaConvidada))
          quedas.convidada++
        ultimaEquipe = frase
        ultimaConvidada = fraseDaCrianca
        if (rodada % 15 === 0)
          amostras.push({
            t: new Date().toISOString(),
            fase: await faseDaSala(equipe.page),
            equipe: limpar(frase),
            convidada: limpar(fraseDaCrianca),
          })
        if (rodada % 5 === 0) {
          const quem = rodada % 10 === 0 ? convidada : equipe
          const tela = quem === convidada ? telaDaCrianca : telaDaEquipe
          await focarTela(tela).catch(() => undefined)
          const tecla = rodada % 20 < 10 ? 'ArrowLeft' : 'ArrowRight'
          await quem.page.keyboard.down(tecla)
          await quem.page.waitForTimeout(400)
          await quem.page.keyboard.up(tecla)
        }
        rodada++
        await equipe.page.waitForTimeout(2_000)
      }
      evidencia.partida = { minutos, quedas, amostras }
      if ((await faseDaSala(equipe.page)) !== 'playing')
        throw new Error(`A partida não seguiu até o fim: fase ${await faseDaSala(equipe.page)}.`)
      // Depois de minutos de jogo, as duas peças continuam nas duas telas.
      for (const [tela, quem] of [
        [telaDaEquipe, 'equipe'],
        [telaDaCrianca, 'convidada'],
      ] as const) {
        const qs = await quadrosDe(tela)
        const pecas = [
          Boolean(await ondeEstaACor(qs, corDaEquipe)),
          Boolean(await ondeEstaACor(qs, corDaCrianca)),
        ]
        if (!pecas.every(Boolean))
          throw new Error(`No fim, a tela da ${quem} não mostra as duas peças: ${pecas}.`)
      }
      tempos.teclaDaConvidadaNoFim = await moverNaTelaDaEquipe(
        convidada,
        telaDaCrianca,
        corDaCrianca,
      )

      // A equipe encerra; a página da convidada diz que a sala fechou.
      await passo(equipe, 'encerrar a sala', async () => {
        await painel.getByRole('button', { name: 'Encerrar a sala' }).click()
        await esperarFase(equipe.page, 'closed', 60_000)
      })
      aberta = false
      evidencia.fechadaUtc = new Date().toISOString()
      await passo(convidada, 'a sala fechou', () =>
        expect(convidada.page.getByRole('heading', { name: 'A sala fechou' })).toBeVisible({
          timeout: 60_000,
        }),
      )
    })
    evidencia.bloqueios = [
      ...new Set(bloqueiosVistos.filter((b) => b.t >= desde).map((b) => `${b.quem}: ${b.texto}`)),
    ].slice(0, 10)
    // A sala que ficou aberta pela tela fecha antes da prova pela borda (uma sala por anfitrião).
    if (aberta) {
      await salaDaEquipe(equipe.page)
        .getByRole('button', { name: 'Encerrar a sala' })
        .click({ timeout: 10_000 })
        .catch(() => undefined)
      aberta = false
      await equipe.page.waitForTimeout(5_000)
    }
    if (partes.salaPelaTela?.estado === 'falhou')
      evidencia.encerrarDepoisDaFalha = await encerrarUltimaSala(equipe.page).catch((e) =>
        limpar(String(e)).slice(0, 200),
      )

    // 3. A mesma sala pela borda pública com o host oficial do navegador (a prova de sala da
    // staging): duas pessoas, a equipe e a convidada, jogando pelos minutos pedidos.
    await parte('salaPelaBorda', async () => {
      if (!projetoId) throw new Error('O id do projeto guardado não foi achado na galeria.')
      await abrirEstudio(equipe.page, contas.kids)
      return provaDeSala(
        equipe,
        convidada,
        projetoId,
        minutos,
        `sala-${slug(motor.nome)}.jsonl`,
        motor.chave === 'raylib3d' ? '3d' : '2d',
      )
    })
    evidencia.errosDasPaginas = {
      equipe: equipe.erros.slice(-10).map(limpar),
      convidada: convidada.erros.slice(-10).map(limpar),
    }
    return evidencia
  } catch (erro) {
    evidencia.tempos = tempos
    throw Object.assign(new Error(String(erro)), { evidencia })
  } finally {
    if (aberta) {
      evidencia.fechadaUtc = new Date().toISOString()
      await salaDaEquipe(equipe.page)
        .getByRole('button', { name: 'Encerrar a sala' })
        .click({ timeout: 10_000 })
        .catch(() => undefined)
    }
    await equipe.contexto.close().catch(() => undefined)
    await convidada.contexto.close().catch(() => undefined)
  }
}

// ── O que o Members autoriza (pergunta do editor) e o Worker serve.

function politicas(dados: Json | null) {
  const catalogo = objeto(dados?.catalog) ? dados.catalog : null
  return ((catalogo?.releases as Json[] | undefined) ?? []).map((p) => {
    const runtime = objeto(p.runtime) ? p.runtime : {}
    return { releaseId: runtime.releaseId, manifest: runtime.manifestSha256, status: p.status }
  })
}

/** O projeto Turtle de referência do curso arquivado "A Tartaruga", fixado numa release. */
function sujeitoTurtle(release: { releaseId: string; manifestSha256: string } | null) {
  const arquivo = join(
    RAIZ_DO_REPO,
    'docs/aulas-interativas/arquivados/a-tartaruga/tartaruga-aula-1.szproject.json',
  )
  const projeto = JSON.parse(readFileSync(arquivo, 'utf8')) as Json & {
    runtime: Json
    python: Json & { dependencyLock: Json }
    installedExtensions: Json[]
  }
  const runtime = release
    ? { profileId: 'python-browser', ...release }
    : (projeto.runtime as { profileId: string; releaseId: string; manifestSha256: string })
  return {
    formatVersion: 3,
    id: projeto.id,
    programmingLanguage: 'python',
    kind: projeto.kind,
    mode: projeto.mode,
    runtime,
    installedExtensions: projeto.installedExtensions.map(({ id, version }) => ({ id, version })),
    python: {
      ...projeto.python,
      dependencyLock: {
        ...projeto.python.dependencyLock,
        runtimeManifestSha256: runtime.manifestSha256,
      },
    },
    requirements: '',
  }
}

// ── Os casos.

test.describe.configure({ mode: 'default' })

test('0. o Worker serve as releases e o Members autoriza a execução Python em cada uma', async () => {
  test.setTimeout(5 * 60_000)
  const { contas, staff } = await entrar()
  const worker: Json = {}
  const execucao: Json = {}
  await caso('0-worker-e-members', { worker, execucao }, async () => {
    for (const [nome, caminho] of [
      ['healthz', '/healthz'],
      ['ativa', `/v1/runtime-deployments/${ATIVA.manifestSha256}`],
      ['nova', `/v1/runtime-deployments/${NOVA.manifestSha256}`],
      ['antiga', `/v1/runtime-deployments/${ANTIGA.manifestSha256}`],
      ['escola', `/v1/runtime-deployments/${ESCOLA.manifestSha256}`],
    ] as const) {
      const inicio = performance.now()
      const r = await fetch(`${WORKER}${caminho}`)
      const corpo = await r.text()
      worker[nome] = {
        status: r.status,
        release: /"releaseId":"([^"]+)"/.exec(corpo)?.[1] ?? null,
        ms: ms(inicio),
      }
    }
    for (const [nome, release] of [
      ['ativa', ATIVA],
      ['nova', NOVA],
      ['antiga-24-12', ANTIGA],
      ['salva-25-10', null],
      ['escola', ESCOLA],
    ] as const) {
      const sujeito = sujeitoTurtle(release)
      const inicio = performance.now()
      const r = await borda(
        contas,
        'POST',
        '/members/studio/free-runtime',
        {
          operation: 'execute',
          subject: sujeito,
          revision: createHash('sha256').update(JSON.stringify(sujeito)).digest('hex'),
          context: { kind: 'free', audience: 'kids', projectId: sujeito.id },
        },
        staff,
      )
      const decisao = r.dados
      const frame = objeto(decisao?.frame) ? String(decisao.frame.url) : null
      const frameStatus = frame ? (await fetch(frame)).status : null
      execucao[nome] = {
        status: r.status,
        ms: ms(inicio),
        release: objeto(decisao?.runtime) ? decisao.runtime.releaseId : null,
        releaseStatus: decisao?.releaseStatus ?? null,
        frameOrigem: frame ? new URL(frame).origin : null,
        frameCaminho: frame ? new URL(frame).pathname : null,
        frameStatus,
      }
    }
    for (const nome of ['ativa', 'nova', 'antiga', 'escola'])
      expect((worker[nome] as Json).status, `Worker ${nome}`).toBe(200)
    for (const [nome, release] of [
      ['ativa', ATIVA.releaseId],
      ['nova', NOVA.releaseId],
      ['antiga-24-12', ANTIGA.releaseId],
      ['escola', ESCOLA.releaseId],
    ] as const) {
      const e = execucao[nome] as Json
      expect(e.status, `execução ${nome}`).toBe(200)
      expect(e.release, `release ${nome}`).toBe(release)
      expect(e.frameStatus, `frame.html ${nome}`).toBe(200)
    }
    expect((execucao['salva-25-10'] as Json).frameStatus).toBe(200)
  })
})

test('1. a criança comum não vê o Python nem a extensão Multiplayer que não conquistou', async ({
  browser,
}) => {
  test.setTimeout(5 * 60_000)
  const { contas } = await entrar()
  const evidencia: Json = {}
  await caso('1-negativo-crianca-comum', evidencia, async () => {
    const convidada = await convidadaNoKids(browser)
    const equipe = await equipeNoKids(browser)
    try {
      evidencia.galeria = await abrirEstudio(convidada.page, contas.kids)
      const opcoes = await bff(convidada.page, '/api/studio/free-options')
      const opcoesDaEquipe = await bff(equipe.page, '/api/studio/free-options')
      evidencia.freeOptions = {
        convidada: {
          status: opcoes.status,
          canCreatePython: opcoes.dados?.canCreatePython ?? null,
          teamPreview: opcoes.dados?.teamPreview ?? null,
        },
        equipe: {
          status: opcoesDaEquipe.status,
          canCreatePython: opcoesDaEquipe.dados?.canCreatePython ?? null,
          teamPreview: opcoesDaEquipe.dados?.teamPreview ?? null,
          politicas: politicas(opcoesDaEquipe.dados as Json | null),
        },
      }
      expect(opcoes.status).toBe(200)
      expect(opcoes.dados?.canCreatePython).not.toBe(true)
      expect(opcoes.dados?.teamPreview).not.toBe(true)
      expect(opcoesDaEquipe.dados?.teamPreview).toBe(true)
      expect(opcoesDaEquipe.dados?.canCreatePython).toBe(true)
      const ativa = politicas(opcoesDaEquipe.dados as Json | null).filter(
        (p) => p.status === 'active',
      )
      evidencia.ativa = ativa
      expect(ativa.map((p) => p.manifest)).toEqual([ATIVA.manifestSha256])

      // O "Novo projeto" da convidada: sem Python.
      await convidada.page.getByRole('button', { name: 'Novo projeto' }).click()
      const janela = janelaNovoProjeto(convidada.page)
      await expect(janela).toBeVisible()
      evidencia.novoProjeto = (await controles(convidada.page, janela)).map(limpar)
      await foto(convidada.page, '1-convidada-novo-projeto')
      await expect(janela.getByRole('radio', { name: /^Python/ })).toHaveCount(0)
      await expect(janela.getByText(/Python/)).toHaveCount(0)

      // Um projeto dela (o mesmo a cada run): "Mais blocos" sem o Multiplayer.
      const nome = 'Aceite sem Multiplayer'
      const abrir = botaoDoProjeto(convidada.page, nome)
      await janela.getByRole('button', { name: 'Agora não' }).click()
      await expect(janela).toBeHidden()
      if (
        await abrir
          .waitFor({ state: 'visible', timeout: 8_000 })
          .then(() => true)
          .catch(() => false)
      )
        await abrir.click()
      else {
        await convidada.page.getByRole('button', { name: 'Novo projeto' }).click()
        await expect(janela).toBeVisible()
        const js = janela.getByRole('radio', { name: /^JavaScript/ })
        if (await js.isVisible()) await js.click()
        await janela.locator('input[name="new-project-name"]').fill(nome)
        await janela.getByRole('button', { name: 'Criar e abrir', exact: true }).click()
      }
      await expect(editorAberto(convidada.page)).toBeVisible({ timeout: 120_000 })
      // "+ Mais blocos" da caixa de blocos; sem ela, o do painel "Mais opções".
      let maisBlocos = convidada.page.locator('button.sz-more-blocks').first()
      if (
        !(await maisBlocos
          .waitFor({ state: 'visible', timeout: 20_000 })
          .then(() => true)
          .catch(() => false))
      ) {
        await convidada.page.getByRole('button', { name: 'Mais opções', exact: true }).click()
        maisBlocos = convidada.page
          .getByRole('complementary', { name: 'Mais opções' })
          .getByRole('button', { name: 'Mais blocos', exact: true })
        await maisBlocos.waitFor({ state: 'visible', timeout: 10_000 }).catch(() => undefined)
      }
      if (await maisBlocos.isVisible().catch(() => false)) {
        await maisBlocos.click()
        const extensoes = convidada.page.getByRole('dialog', { name: 'Mais blocos', exact: true })
        await expect(extensoes).toBeVisible({ timeout: 30_000 })
        evidencia.extensoes = (await controles(convidada.page, extensoes)).map(limpar)
        await foto(convidada.page, '1-convidada-mais-blocos')
        await expect(extensoes.getByText('Multiplayer', { exact: true })).toHaveCount(0)
        await expect(extensoes.getByRole('button', { name: /Multiplayer/ })).toHaveCount(0)
      } else evidencia.extensoes = 'sem "Mais blocos" no painel da convidada'
      await expect(convidada.page.getByRole('tab', { name: 'Quatro jogadores' })).toHaveCount(0)
      await expect(convidada.page.getByRole('tab', { name: 'Jogar junto' })).toHaveCount(0)
    } catch (erro) {
      await evidenciar(convidada, 'falha-1-negativo')
      throw erro
    } finally {
      await convidada.contexto.close()
      await equipe.contexto.close()
    }
  })
})

const MOTORES = [
  {
    nome: 'Turtle',
    extensao: 'Turtle',
    marcador: 'aceite-turtle-ok',
    cores: [{ rgb: VERMELHO, minimo: 30 }],
    fonte: `import turtle
tela = turtle.Screen()
tela.setup(640, 480)
tela.bgcolor("white")
turtle.hideturtle()
turtle.pensize(12)
turtle.pencolor("#dc2626")
turtle.forward(150)
print("aceite-turtle-ok")
turtle.done()
`,
  },
  {
    nome: 'Pygame Zero',
    extensao: 'Pygame Zero',
    marcador: 'aceite-pgzero-ok',
    cores: [{ rgb: VERMELHO, minimo: 500 }],
    fonte: `import pgzrun
WIDTH = 320
HEIGHT = 240
print("aceite-pgzero-ok")


def draw():
    screen.fill((220, 38, 38))


pgzrun.go()
`,
  },
  {
    nome: 'Pygame-ce',
    extensao: 'Pygame-ce',
    marcador: 'aceite-pygame-ok',
    cores: [{ rgb: VERMELHO, minimo: 500 }],
    fonte: `import sys
import pygame

pygame.init()
tela = pygame.display.set_mode((320, 240))
print("aceite-pygame-ok", flush=True)
relogio = pygame.time.Clock()
while True:
    for evento in pygame.event.get():
        if evento.type == pygame.QUIT:
            pygame.quit()
            sys.exit()
    tela.fill((220, 38, 38))
    pygame.display.flip()
    relogio.tick(30)
`,
  },
  {
    nome: 'Raylib 2D',
    extensao: 'Raylib 2D',
    marcador: 'aceite-raylib2d-ok',
    cores: [{ rgb: VERMELHO, minimo: 500 }],
    fonte: `from pyray import *

init_window(320, 240, "Aceite 2D")
set_target_fps(30)
print("aceite-raylib2d-ok", flush=True)
while not window_should_close():
    begin_drawing()
    clear_background(Color(220, 38, 38, 255))
    end_drawing()
close_window()
`,
  },
  {
    nome: 'Raylib 3D',
    extensao: 'Raylib 3D',
    marcador: 'aceite-raylib3d-ok',
    cores: [
      { rgb: VERMELHO, minimo: 500 },
      { rgb: AZUL, minimo: 50 },
    ],
    fonte: `from pyray import *

init_window(320, 240, "Aceite 3D")
set_target_fps(30)
camera = Camera3D(Vector3(4, 4, 4), Vector3(0, 0, 0), Vector3(0, 1, 0), 45, CAMERA_PERSPECTIVE)
print("aceite-raylib3d-ok", flush=True)
while not window_should_close():
    begin_drawing()
    clear_background(Color(220, 38, 38, 255))
    begin_mode_3d(camera)
    draw_cube(Vector3(0, 0, 0), 2, 2, 2, Color(17, 34, 170, 255))
    end_mode_3d()
    end_drawing()
close_window()
`,
  },
] as const

test('2. Python no editor: "Novo projeto" > Python e os cinco motores abrem e rodam', async ({
  browser,
}) => {
  test.setTimeout(25 * 60_000)
  const { contas } = await entrar()
  const motores: Json = {}
  await caso('2-python-no-editor', { motores }, async () => {
    const equipe = await equipeNoKids(browser)
    try {
      for (const motor of MOTORES) {
        const registro: Json = {}
        motores[motor.nome] = registro
        try {
          const criado = await criarProjetoPython(equipe, contas.kids, {
            nome: `Aceite ${motor.nome} ${RODADA}`,
            jeito: 'blocos',
          })
          registro.jeito = criado.jeito
          registro.galeria = criado.galeria
          registro.pythonPronto = criado.pythonPronto
          registro.criarAteEditor = criado.criarAteEditor
          if (criado.jeito === 'blocos') await irParaPonte(equipe)
          registro.instalar = await instalar(equipe, motor.extensao)
          await fecharExtensoes(equipe.page)
          registro.colagem = await escreverCodigo(equipe, motor.fonte)
          Object.assign(registro, await rodarEConferir(equipe, motor.marcador, [...motor.cores]))
          await foto(equipe.page, `2-${slug(motor.nome)}-rodando`)
          registro.estado = 'passou'
        } catch (erro) {
          registro.estado = 'falhou'
          registro.erro = limpar(String(erro)).slice(0, 1_000)
        }
      }
    } finally {
      await equipe.contexto.close()
    }
    const falhas = Object.entries(motores).filter(([, r]) => (r as Json).estado !== 'passou')
    if (falhas.length)
      throw new Error(`Motores que não abriram e rodaram: ${falhas.map(([n]) => n).join(', ')}`)
  })
})

for (const [indice, motor, minutos] of [
  ['3', { chave: 'main.py', nome: 'Turtle' }, SALA_PYTHON_MINUTOS],
  ['4', { chave: 'raylib2d', nome: 'Raylib 2D', extensao: 'Raylib 2D' }, SALA_PYTHON_MINUTOS],
  ['5', { chave: 'raylib3d', nome: 'Raylib 3D', extensao: 'Raylib 3D' }, 2],
] as const)
  test(`${indice}. ${motor.nome} com o Multiplayer: as quatro telas, a sala pela tela e a sala de duas pessoas`, async ({
    browser,
  }) => {
    test.setTimeout(14 * 60_000)
    const base = `${indice}-${slug(motor.nome)}`
    let evidencia: Json
    try {
      evidencia = await salaPython(browser, motor, minutos)
    } catch (erro) {
      // O projeto nem chegou à aba "Quatro jogadores": as três partes falham pelo mesmo motivo.
      const antes = (erro as { evidencia?: Json }).evidencia ?? {}
      const motivo = limpar(String(erro)).slice(0, 2_000)
      for (const parte of ['quatro-telas', 'sala-pela-tela', 'sala-duas-pessoas-pela-borda'])
        resultado(`${base}-${parte}`, 'falhou', { ...antes, erro: motivo })
      throw erro
    }
    const partes = (evidencia.partes ?? {}) as Record<string, { estado: Estado; erro?: string }>
    const comum = { motor: motor.nome, tempos: evidencia.tempos, colagem: evidencia.colagem }
    for (const [chave, parte] of [
      ['quatroTelas', 'quatro-telas'],
      ['salaPelaTela', 'sala-pela-tela'],
      ['salaPelaBorda', 'sala-duas-pessoas-pela-borda'],
    ] as const) {
      const p = partes[chave] ?? { estado: 'falhou' as const, erro: 'não rodou' }
      resultado(`${base}-${parte}`, p.estado, {
        ...comum,
        medida: evidencia[chave] ?? null,
        ...(chave === 'salaPelaTela'
          ? {
              pedido: evidencia.pedido ?? null,
              responsavel: evidencia.responsavel ?? null,
              partida: evidencia.partida ?? null,
              abertaUtc: evidencia.abertaUtc ?? null,
              fechadaUtc: evidencia.fechadaUtc ?? null,
              bloqueios: evidencia.bloqueios ?? null,
            }
          : {}),
        ...(p.erro ? { erro: p.erro } : {}),
      })
    }
    const falhas = Object.entries(partes).filter(([, p]) => p.estado !== 'passou')
    expect(falhas.map(([n, p]) => `${n}: ${p.erro ?? ''}`)).toEqual([])
  })

/** "Abrir as quatro telas": as quatro vagas jogam no editor (sala local do laboratório). */
async function quatroTelas(pessoa: Pessoa, nome: string) {
  const { page } = pessoa
  return passo(pessoa, `quatro telas ${nome}`, async () => {
    await abrirQuatroJogadores(pessoa)
    const inicio = performance.now()
    await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
    const janela = page.getByRole('dialog', { name: 'Testar com quatro jogadores' })
    await expect(janela).toBeVisible({ timeout: 30_000 })
    const fase = janela.locator('[role="status"][data-phase]')
    await expect(fase).toHaveAttribute('data-phase', /playing|failed/, { timeout: 240_000 })
    if ((await fase.getAttribute('data-phase')) !== 'playing')
      throw new Error(`O laboratório parou: ${limpar((await janela.textContent()) ?? '')}`)
    const ateJogando = ms(inicio)
    await expect(janela.locator('iframe[data-player]')).toHaveCount(4)
    for (const vaga of [1, 2, 3, 4])
      await expect(
        page.frameLocator(`iframe[data-player="${vaga}"]`).locator('body'),
      ).toHaveAttribute('data-partida', 'pronta', { timeout: 90_000 })
    const ateQuatroProntas = ms(inicio)
    // O teclado da tela do Jogador 1 move o personagem dele (o kernel confirma a pose).
    const quadro = await (
      await page.locator('iframe[data-player="1"]').elementHandle()
    )?.contentFrame()
    let andou: number | string = 'sem leitura'
    if (quadro) {
      const x = () =>
        quadro.evaluate(() =>
          Number(
            (
              window as unknown as { SZWorld3D?: { playerPos(e: string): number } }
            ).SZWorld3D?.playerPos('x'),
          ),
        )
      const antes = await x().catch(() => Number.NaN)
      if (Number.isFinite(antes)) {
        await page.locator('iframe[data-player="1"]').click()
        await page.keyboard.down('ArrowRight')
        await expect.poll(x, { timeout: 20_000 }).toBeGreaterThan(antes)
        await page.keyboard.up('ArrowRight')
        andou = Number(((await x()) - antes).toFixed(2))
      }
    }
    await foto(page, `6-${slug(nome)}-quatro-telas`)
    await janela.getByRole('button', { name: 'Encerrar' }).click()
    await expect(page.locator('iframe[data-player]')).toHaveCount(0, { timeout: 30_000 })
    return { ateJogando, ateQuatroProntas, andou }
  })
}

/** A sala online do projeto aberto pela aba "Quatro jogadores", só a equipe, e o encerramento. */
async function salaOnlineSoAEquipe(pessoa: Pessoa, nome: string) {
  const { page } = pessoa
  return passo(pessoa, `sala online ${nome}`, async () => {
    await abrirQuatroJogadores(pessoa)
    const painel = salaDaEquipe(page)
    await expect(painel).toBeVisible({ timeout: 30_000 })
    const abertaUtc = new Date().toISOString()
    const inicio = performance.now()
    let preparando = false
    const vigia = setInterval(() => {
      void estadoDaSala(page)
        .textContent({ timeout: 500 })
        .then((t) => {
          if (t?.includes('Preparando o mundo')) preparando = true
        })
        .catch(() => undefined)
    }, 500)
    let tentativas: string[] = []
    try {
      tentativas = await abrirSalaDaEquipe(page)
    } finally {
      clearInterval(vigia)
    }
    const ateSala = ms(inicio)
    const codigo = (await painel.locator('[data-online-code]').textContent())?.trim() ?? ''
    if (codigo) {
      mascarar(codigo)
      codigosDaRodada.push(codigo)
    }
    await foto(page, `6-${slug(nome)}-sala-aberta`)
    // A partida com uma pessoa só: medida (a regra da sala pode pedir mais gente; não reprova).
    let partida: Json = {}
    try {
      await painel.getByRole('button', { name: 'Estou pronto' }).click()
      await expect(estadoDaSala(page)).toContainText('Prontos: 1', { timeout: 30_000 })
      const inicioDaPartida = performance.now()
      await painel.getByRole('button', { name: 'Começar a partida' }).click()
      await esperarFase(page, 'playing', 180_000)
      await expect(painel.locator('iframe[data-online-screen]')).toHaveCount(1, {
        timeout: 120_000,
      })
      partida = { ateJogando: ms(inicioDaPartida) }
      await page.waitForTimeout(15_000)
      await foto(page, `6-${slug(nome)}-sala-jogando`)
    } catch (erro) {
      partida = {
        semPartida: limpar(String(erro)).slice(0, 400),
        frase: limpar(
          (await estadoDaSala(page)
            .textContent()
            .catch(() => '')) ?? '',
        ),
      }
    }
    await painel.getByRole('button', { name: 'Encerrar a sala' }).click()
    await esperarFase(page, 'closed', 60_000)
    return {
      abertaUtc,
      fechadaUtc: new Date().toISOString(),
      preparando,
      tentativas,
      ateSala,
      partida,
    }
  })
}

/**
 * A sala de um projeto guardado pelo BFF do Kids (`POST /api/multiplayer/salas`, o pedido do painel),
 * repetindo a MESMA criação enquanto o servidor prepara o mapa do Mundo 3D (202); a equipe toma o
 * lugar (`/entrada`), lê o jogo da sala (`GET /jogo`) e o jogo do Pro (`POST /jogo-pro`), joga 60 s
 * e encerra.
 */
async function salaPeloBff(page: Page, projectId: string) {
  return page.evaluate(async (id) => {
    const sessao = document.querySelector('meta[name="sz-session"]')?.getAttribute('content') ?? ''
    const cabecalhos = {
      accept: 'application/json',
      'content-type': 'application/json',
      ...(sessao ? { 'x-sz-session': sessao } : {}),
    }
    const pedir = async (
      caminho: string,
      metodo: string,
      corpo?: unknown,
      chave = `aceite-${crypto.randomUUID()}`,
    ) => {
      const inicio = performance.now()
      const r = await fetch(caminho, {
        method: metodo,
        headers: { ...cabecalhos, 'idempotency-key': chave },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
        cache: 'no-store',
      })
      const texto = await r.text()
      let dados: Record<string, unknown> | null = null
      try {
        dados = JSON.parse(texto)
      } catch {}
      return {
        status: r.status,
        ms: Math.round(performance.now() - inicio),
        dados,
        bytes: texto.length,
      }
    }
    const codigo = (d: Record<string, unknown> | null) =>
      ((d?.error as Record<string, unknown> | undefined)?.code as string | undefined) ?? null
    const abertaUtc = new Date().toISOString()
    const chave = `aceite-${crypto.randomUUID()}`
    const preparando: unknown[] = []
    const inicio = performance.now()
    const origem = { origin: { kind: 'saved-project', projectId: id } }
    let criada = await pedir('/api/multiplayer/salas', 'POST', origem, chave)
    while (criada.status === 202 && performance.now() - inicio < 300_000) {
      const espera = Number(
        (criada.dados?.preparing as Record<string, unknown> | undefined)?.retryAfterMs ?? 2000,
      )
      preparando.push({ ms: criada.ms, retryAfterMs: espera })
      await new Promise((ok) => setTimeout(ok, Math.min(Math.max(espera, 500), 15_000)))
      criada = await pedir('/api/multiplayer/salas', 'POST', origem, chave)
    }
    const room = (criada.dados?.room ?? null) as Record<string, unknown> | null
    const saida: Record<string, unknown> = {
      abertaUtc,
      criar: {
        status: criada.status,
        ateResposta: Math.round(performance.now() - inicio),
        preparando,
        codigo: codigo(criada.dados),
      },
    }
    if (!room?.roomId) return saida
    const sala = String(room.roomId)
    const geracao = Number(room.generation)
    const entrada = await pedir(`/api/multiplayer/salas/${sala}/entrada`, 'POST', {
      generation: geracao,
    })
    saida.entrada = { status: entrada.status, ms: entrada.ms, codigo: codigo(entrada.dados) }
    for (const [rota, metodo] of [
      ['jogo', 'GET'],
      ['jogo-pro', 'POST'],
    ] as const) {
      const r = await pedir(
        `/api/multiplayer/salas/${sala}/${rota}`,
        metodo,
        metodo === 'POST' ? { generation: geracao } : undefined,
      )
      saida[rota] = { status: r.status, ms: r.ms, codigo: codigo(r.dados), bytes: r.bytes }
    }
    await new Promise((ok) => setTimeout(ok, 60_000))
    const fim = await pedir(`/api/multiplayer/salas/${sala}/fim`, 'POST', { generation: geracao })
    saida.fim = { status: fim.status }
    saida.fechadaUtc = new Date().toISOString()
    return saida
  }, projectId)
}

test('6. laboratório "Quatro jogadores": o Mundo 3D, o Mundo 3D do Pro, o cenário do Molda e a água', async ({
  browser,
}) => {
  test.setTimeout(25 * 60_000)
  const { contas } = await entrar()
  const equipe = await equipeNoKids(browser)
  const gerar = (fixture: string, argumento: string) =>
    JSON.parse(
      execFileSync(
        'bun',
        ['--no-env-file', `packages/studio/e2e/fixtures/${fixture}/project.ts`, argumento],
        { cwd: RAIZ_DO_REPO, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
      ),
    ) as Json
  const falhas: string[] = []
  const trazidos: string[] = []
  try {
    for (const [item, fixture, argumento, nome] of [
      [
        '6a-mundo3d-quatro-telas-e-sala',
        'multiplayer-editor-lab-world-3d',
        'cooperative',
        'Aceite MP-38 Mundo 3D',
      ],
      [
        '6b-mundo3d-pro-quatro-telas-e-sala',
        'multiplayer-editor-lab-pro',
        'mundo',
        'Aceite MP-44 Mundo 3D Pro',
      ],
    ] as const) {
      const evidencia: Json = {}
      await caso(item, evidencia, async () => {
        evidencia.trazer = await trazerEAbrir(
          equipe,
          contas.kids,
          gerar(fixture, argumento),
          `${nome} ${RODADA}`,
        )
        trazidos.push(`${nome} ${RODADA}`)
        evidencia.quatroTelas = await quatroTelas(equipe, nome)
        evidencia.salaOnline = await salaOnlineSoAEquipe(equipe, nome)
      }).catch(() => falhas.push(item))
    }

    // As salas dos dois projetos pelo BFF do Kids (o mesmo pedido do painel), como no aceite de
    // 29/12: a sala com o mapa do servidor, o lugar da equipe, o jogo da sala e, no Pro, o jogo
    // compilado no studio-runtime.
    const pelaBorda: Json = {}
    await caso('6e-salas-mundo3d-e-pro-pelo-bff', pelaBorda, async () => {
      // A sala que a tela abriu e não conseguiu conectar ainda é da equipe: encerra antes.
      pelaBorda.encerrarAntes = await encerrarUltimaSala(equipe.page).catch((e) =>
        limpar(String(e)).slice(0, 200),
      )
      await equipe.page.waitForTimeout(5_000)
      await abrirEstudio(equipe.page, contas.kids)
      for (const nome of trazidos) {
        const id = await idGuardado(equipe.page, nome)
        if (!id) throw new Error(`O projeto trazido "${nome}" não está na galeria.`)
        mascarar(id)
        const sala = await salaPeloBff(equipe.page, id)
        pelaBorda[nome.includes('Pro') ? 'mundo3dPro' : 'mundo3d'] = sala
      }
      const m = pelaBorda.mundo3d as Json | undefined
      const p = pelaBorda.mundo3dPro as Json | undefined
      const criar = (x: Json | undefined) => (objeto(x?.criar) ? x.criar.status : null)
      const rota = (x: Json | undefined, r: string) =>
        objeto(x?.[r]) ? (x[r] as Json).status : null
      expect(criar(m), 'Mundo 3D: criar a sala').toBe(201)
      expect(rota(m, 'jogo'), 'Mundo 3D: o jogo da sala').toBe(200)
      expect(criar(p), 'Mundo 3D do Pro: criar a sala').toBe(201)
      expect(rota(p, 'jogo-pro'), 'Mundo 3D do Pro: o jogo compilado').toBe(200)
    }).catch(() => falhas.push('6e-salas-mundo3d-e-pro-pelo-bff'))

    // O cenário do Molda: o que a conta da equipe tem guardado no Molda Cenários.
    const molda: Json = {}
    await caso('6c-cenario-do-molda-e-agua', molda, async () => {
      await abrirEstudio(equipe.page, contas.kids)
      const lerLista = async (caminho: string) => {
        const r = await bff(equipe.page, caminho)
        const corpo = r.dados
        const listas = objeto(corpo)
          ? Object.entries(corpo).filter(([, v]) => Array.isArray(v))
          : Array.isArray(corpo)
            ? [['itens', corpo]]
            : []
        const itens = listas.flatMap(([, v]) => v as Json[]).filter(objeto)
        return {
          status: r.status,
          chaves: objeto(corpo) ? Object.keys(corpo) : null,
          ids: itens.map((i) => String(i.id ?? '')).filter(Boolean),
        }
      }
      const acessoAoMolda = await bff(equipe.page, '/api/cenarios/acesso')
      molda.acesso = {
        status: acessoAoMolda.status,
        dados: objeto(acessoAoMolda.dados)
          ? limpar(JSON.stringify(acessoAoMolda.dados)).slice(0, 400)
          : null,
      }
      const espacos = await lerLista('/api/cenarios/espacos')
      molda.espacos = {
        status: espacos.status,
        chaves: espacos.chaves,
        quantos: espacos.ids.length,
      }
      let mundos = 0
      let cenarios = 0
      for (const espaco of espacos.ids) {
        const m = await lerLista(`/api/cenarios/espacos/${espaco}/mundos`)
        mundos += m.ids.length
        for (const mundo of m.ids)
          cenarios += (await lerLista(`/api/cenarios/mundos/${mundo}/cenarios`)).ids.length
      }
      molda.mundos = mundos
      molda.cenarios = cenarios
      // A oficina dos cenários pela tela, para saber se a conta cria um cenário ali.
      const inicio = performance.now()
      await equipe.page.goto(`${contas.kids}/molda/cenarios`)
      await equipe.page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => undefined)
      molda.oficina = {
        ms: ms(inicio),
        caminho: new URL(equipe.page.url()).pathname,
        controles: (await controles(equipe.page)).map(limpar).slice(0, 60),
        tela: limpar((await equipe.page.locator('body').innerText()).replace(/\s+/g, ' ')).slice(
          0,
          800,
        ),
      }
      await foto(equipe.page, '6c-molda-cenarios')
      if (cenarios === 0)
        throw new Error(
          `A conta da equipe não tem cenário do Molda guardado (espaços ${espacos.ids.length}, mundos ${mundos}, cenários 0): o Mundo 3D com o cenário e a água do lago pedem um cenário trazido do Molda ("Trazer do Molda" > Cenários).`,
        )
      throw new Error(
        `A conta tem ${cenarios} cenário(s) do Molda; o Mundo 3D com o cenário ainda não foi montado por este aceite.`,
      )
    }).catch(() => falhas.push('6c-cenario-do-molda-e-agua'))

    // `/jogar/<id>/sala` do Mundo 3D do Pro: pede o jogo publicado no Mural.
    const mural: Json = {}
    await caso('6d-sala-do-jogo-publicado', mural, async () => {
      await equipe.page.goto(`${contas.kids}/mural-dos-criadores`)
      await equipe.page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => undefined)
      const jogos = [
        ...new Set(
          await equipe.page
            .locator('a[href*="/jogar/"]')
            .evaluateAll((as) => as.map((a) => new URL((a as HTMLAnchorElement).href).pathname)),
        ),
      ]
      mural.jogosNoMural = jogos.length
      mural.controles = (await controles(equipe.page)).map(limpar).slice(0, 40)
      await foto(equipe.page, '6d-mural')
      let comSala = 0
      for (const jogo of jogos.slice(0, 20)) {
        await equipe.page.goto(`${contas.kids}${jogo}`)
        const jogarJunto = equipe.page.getByRole('link', { name: 'Jogar junto' })
        if (await jogarJunto.isVisible({ timeout: 15_000 }).catch(() => false)) comSala++
      }
      mural.comJogarJunto = comSala
      if (comSala === 0)
        throw new Error(
          `Nenhum jogo do Mural alcançável pela equipe tem "Jogar junto" (${jogos.length} jogo(s) no Mural): a sala do jogo publicado pede um jogo com o Multiplayer publicado.`,
        )
    }).catch(() => falhas.push('6d-sala-do-jogo-publicado'))
  } finally {
    await equipe.contexto.close()
  }
  expect(falhas, 'itens do laboratório que falharam').toEqual([])
})

test('7. objetivos Python de uma aula publicada que a equipe alcança', async () => {
  test.setTimeout(12 * 60_000)
  const { contas } = await entrar()
  const admin = await entrarNaBorda(contas, contas.admin, 'admin')
  const evidencia: Json = {}
  await caso('7-objetivos-python-de-aula', evidencia, async () => {
    const cursos: Json[] = []
    const listagens: Json = {}
    for (const publico of ['kids', 'adult'] as const) {
      let lidos = 0
      for (let offset = 0; offset < 1_000; offset += 100) {
        const r = await borda(
          contas,
          'GET',
          `/members/admin/courses?audience=${publico}&status=published&limit=100&offset=${offset}`,
          undefined,
          admin,
        )
        const itens = ((r.dados?.items as Json[] | undefined) ?? []) as Json[]
        listagens[`${publico}-${offset}`] = r.status
        for (const c of itens) cursos.push({ ...c, publico })
        lidos += itens.length
        if (itens.length < 100) break
      }
      evidencia[`cursos-${publico}`] = lidos
    }
    evidencia.listagens = listagens
    // Cada aula de cada curso publicado: o conteúdo traz os blocos do Estúdio e os objetivos.
    const aulas: { curso: string; publico: unknown; id: string }[] = []
    for (const curso of cursos) {
      const d = await borda(
        contas,
        'GET',
        `/members/admin/courses/${String(curso.id)}`,
        undefined,
        admin,
      )
      const vistos = new Set<string>()
      const andar = (v: unknown, dentroDeAulas: boolean) => {
        if (Array.isArray(v)) for (const x of v) andar(x, dentroDeAulas)
        else if (objeto(v)) {
          if (dentroDeAulas && typeof v.id === 'string' && !vistos.has(v.id)) {
            vistos.add(v.id)
            aulas.push({ curso: String(curso.slug ?? curso.id), publico: curso.publico, id: v.id })
          }
          for (const [k, x] of Object.entries(v)) andar(x, k === 'lessons')
        }
      }
      andar(d.dados, false)
    }
    evidencia.aulas = aulas.length
    const comPython: Json[] = []
    const naoLidas: Json[] = []
    let lidas = 0
    for (const aula of aulas) {
      const caminho = `/members/admin/lessons/${aula.id}/content`
      let r = await borda(contas, 'GET', caminho, undefined, admin)
      for (let tentativa = 0; r.status === 429 && tentativa < 4; tentativa++) {
        await new Promise((ok) => setTimeout(ok, 20_000))
        r = await borda(contas, 'GET', caminho, undefined, admin)
      }
      if (r.status !== 200) {
        naoLidas.push({ aula: aula.id, status: r.status })
        continue
      }
      lidas++
      const texto = JSON.stringify(r.dados ?? {})
      if (!/"programmingLanguage":"python"/.test(texto)) continue
      comPython.push({
        curso: aula.curso,
        publico: aula.publico,
        aula: aula.id,
        objetivos: /"(projectChecks|checks|objectives)":\[\{/.test(texto),
      })
    }
    evidencia.aulasLidas = lidas
    evidencia.aulasNaoLidas = naoLidas
    evidencia.aulasComPython = comPython
    if (naoLidas.length)
      throw new Error(
        `${naoLidas.length} aula(s) não puderam ser lidas; a lista não está completa.`,
      )
    const comObjetivo = comPython.filter((a) => a.objetivos)
    if (!comObjetivo.length)
      throw new Error(
        `Nenhuma aula publicada na staging tem objetivo Python (${cursos.length} cursos publicados, ${aulas.length} aulas lidas, ${comPython.length} com projeto Python e nenhum com objetivo).`,
      )
    throw new Error(
      `Há ${comObjetivo.length} aula(s) com objetivo Python; a conferência pela aula ainda não foi feita por este aceite.`,
    )
  })
})

/**
 * A prova de sala da staging (`scripts/multiplayer/prova-staging-sala.ts`, MP-20/24) com as sessões
 * destas duas janelas: a equipe abre a sala do projeto guardado e convida, o responsável da
 * convidada deixa, a equipe aprova, as duas entram com o host oficial do navegador pela borda e
 * jogam (um `move` a cada 2 s, uma reação a cada 10 s) pelos minutos pedidos.
 */
async function provaDeSala(
  equipe: Pessoa,
  convidada: Pessoa,
  projetoId: string,
  minutos: number,
  arquivo: string,
  movimento: '2d' | '3d' = '2d',
) {
  const { contas, familia } = await entrar()
  const pasta = join(process.env.RUNNER_TEMP ?? tmpdir(), 'aceite-sessoes')
  const estadoEquipe = join(pasta, 'equipe.json')
  const estadoConvidada = join(pasta, 'convidada.json')
  await equipe.contexto.storageState({ path: estadoEquipe })
  await convidada.contexto.storageState({ path: estadoConvidada })
  const saida = join(RAIZ, arquivo)
  rmSync(saida, { force: true })
  let codigo: number | null
  try {
    codigo = await new Promise<number | null>((resolver) => {
      const filho = spawn(
        'bun',
        [
          '--no-env-file',
          'scripts/multiplayer/prova-staging-sala.ts',
          '--kids',
          contas.kids,
          '--borda',
          contas.gateway,
          '--anfitria',
          estadoEquipe,
          '--convidada',
          estadoConvidada,
          '--projeto',
          projetoId,
          '--minutos',
          String(minutos),
          '--saida',
          saida,
          '--movimento',
          movimento,
        ],
        {
          cwd: RAIZ_DO_REPO,
          env: { ...process.env, MP_PROVA_RESPONSAVEL_TOKEN: familia },
          stdio: ['ignore', 'inherit', 'inherit'],
        },
      )
      filho.on('exit', (code) => resolver(code))
    })
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
  const linhas = readFileSync(saida, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l) as Json)
  const evento = (nome: string) => linhas.filter((l) => l.event === nome)
  const criada = evento('sala-criada')[0]
  const encerrada = evento('sala-encerrada')[0]
  const resumos = evento('resumo')
  const conectadas = evento('conectada')
  const entre = (de: unknown, ate: unknown) =>
    typeof de === 'string' && typeof ate === 'string' ? Date.parse(ate) - Date.parse(de) : null
  const medida = {
    minutos,
    saida: codigo,
    abertaUtc: criada?.t ?? null,
    fechadaUtc: encerrada?.t ?? null,
    salaAteEquipeConectada: entre(criada?.t, conectadas[0]?.t),
    salaAteConvidadaConectada: entre(criada?.t, conectadas[1]?.t),
    recusas: evento('recusa').concat(evento('erro')).slice(0, 5),
    resumos,
  }
  if (codigo !== 0)
    throw Object.assign(new Error(`A prova de sala saiu com ${codigo}.`), { medida })
  if (resumos.length !== 2) throw new Error(`A prova de sala trouxe ${resumos.length} resumo(s).`)
  for (const r of resumos) {
    if (!(Number(r.tickFinal) > 0 && Number(r.estadosConfirmados) > 100))
      throw new Error(`A partida não andou para ${String(r.who)}.`)
    // A pessoa precisa estar na sala no fim dos minutos (uma sessão fechada no meio, por protocolo
    // ou pela sala, não é partida jogada até o fim).
    if (r.statusFinal !== 'connected')
      throw Object.assign(
        new Error(`${String(r.who)} terminou fora da sala (${String(r.statusFinal)}).`),
        { medida },
      )
  }
  return medida
}

test('8. sala de duas pessoas do Jogo 2D (prova de sala da staging)', async ({ browser }) => {
  test.setTimeout(15 * 60_000)
  const { contas } = await entrar()
  const evidencia: Json = { minutos: SALA_MINUTOS }
  await caso('8-sala-jogo-2d-duas-pessoas', evidencia, async () => {
    const equipe = await equipeNoKids(browser)
    const convidada = await convidadaNoKids(browser)
    try {
      await abrirEstudio(equipe.page, contas.kids)
      const abrir = botaoDoProjeto(equipe.page, 'Coleta da família')
      const busca = equipe.page.getByRole('searchbox', { name: /^Procurar/ })
      if (!(await abrir.isVisible()) && (await busca.isVisible()))
        await busca.fill('Coleta da família')
      await expect(abrir).toBeVisible({ timeout: 60_000 })
      const inicio = performance.now()
      await abrir.click()
      await expect(editorAberto(equipe.page)).toBeVisible({ timeout: 90_000 })
      evidencia.abrirProjetoGuardado = ms(inicio)
      evidencia.abaDoLaboratorio = await equipe.page
        .getByRole('tab', { name: 'Quatro jogadores' })
        .isVisible({ timeout: 30_000 })
        .catch(() => false)
      const projetoId =
        new URL(equipe.page.url()).searchParams.get('projeto') ??
        (await idGuardado(equipe.page, 'Coleta da família'))
      await foto(equipe.page, '8-coleta-aberta')
      if (!projetoId) throw new Error('O endereço do editor não traz o projeto aberto.')
      mascarar(projetoId)
      await abrirEstudio(equipe.page, contas.kids)
      Object.assign(
        evidencia,
        await provaDeSala(equipe, convidada, projetoId, SALA_MINUTOS, 'sala.jsonl'),
      )
    } finally {
      await equipe.contexto.close()
      await convidada.contexto.close()
    }
  })
})
