// Execuções independentes para separar os custos de montagem do movimento sustentado.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

function mediana(serie) {
  assert.ok(serie.length && serie.every(Number.isFinite), 'Medida ausente ou inválida')
  const ordenada = [...serie].sort((a, b) => a - b)
  const i = Math.floor(serie.length / 2)
  return serie.length % 2 ? ordenada[i] : (ordenada[i - 1] + ordenada[i]) / 2
}

function perfil({
  faixa,
  ilha,
  patio,
  segundos,
  aquecimento,
  navegador,
  tela,
  meta,
  dispositivo,
  escala,
  qualidade,
  movimentoReduzido,
  worker,
  avatar,
  sementes,
}) {
  return {
    faixa,
    ilha,
    patio,
    segundos,
    aquecimento,
    navegador,
    tela: tela.slice(0, 2),
    meta,
    dispositivo,
    escala,
    qualidade,
    movimentoReduzido,
    worker,
    avatar,
    sementes,
  }
}

export function comparar(pares) {
  assert.ok(pares.length > 0)
  const [inicio, fim] = pares[0]
  const ambiente = perfil(inicio)
  for (const par of pares) {
    assert.equal(par.length, 2)
    for (const [i, amostra] of par.entries()) {
      assert.deepEqual(perfil(amostra), ambiente, 'Ambientes incompatíveis')
      assert.equal(amostra.versao, pares[0][i].versao, 'O build mudou durante o ensaio')
    }
  }
  function resumo(ler, limiteMs) {
    const base = pares.map(([a]) => ler(a)),
      candidato = pares.map(([, b]) => ler(b))
    const referencia = mediana(base),
      atual = mediana(candidato)
    assert.ok(Math.min(...base, ...candidato) > 0)
    const variacao = mediana(candidato.map((v, i) => v / base[i] - 1))
    const dispersao = mediana(base.map((v) => Math.abs(v / referencia - 1)))
    return {
      referencia,
      atual,
      piorBase: Math.max(...base),
      piorAtual: Math.max(...candidato),
      variacao,
      dispersao,
      investigar: variacao > Math.max(0.05, dispersao),
      limiteMs,
      excedeu: limiteMs === undefined ? undefined : atual > limiteMs,
    }
  }
  return {
    ambiente,
    versoes: [inicio.versao, fim.versao],
    pares: pares.length,
    janelaCompleta: pares.length >= 5 && ambiente.segundos >= 90 && ambiente.aquecimento >= 15,
    software: /swiftshader|llvmpipe|software/i.test(ambiente.dispositivo),
    p50: resumo((x) => x.intervalo.p50),
    p95: resumo((x) => x.intervalo.p95, ambiente.meta === 60 ? 16.7 : 33.3),
    p99: resumo((x) => x.intervalo.p99, ambiente.meta === 60 ? 33.3 : 66.7),
    primeiraMontagem: resumo((x) => x.fria),
    reabertura: resumo((x) => x.quente),
  }
}

function executar() {
  const [base, atual, pasta] = process.argv.slice(2)
  assert.ok(pasta && base && atual, 'Informe os dois diretórios de cliente e o diretório de saída')
  const total = Number(process.env.PARES ?? 5)
  const faixa = process.env.LIST ?? 'explorador'
  assert.ok(Number.isSafeInteger(total) && total > 0 && /^[a-z]+$/.test(faixa))
  const pares = []
  for (let i = 0; i < total; i++) {
    const par = []
    for (const k of i % 2 ? [1, 0] : [0, 1]) {
      const destino = resolve(pasta, String(i + 1), k ? 'atual' : 'base')
      execFileSync(
        process.execPath,
        [fileURLToPath(new URL('verificar-aventura.mjs', import.meta.url))],
        {
          stdio: 'inherit',
          env: {
            ...process.env,
            DIST: resolve(k ? atual : base),
            VIS: '1',
            ANIMAR: '1',
            ROTA: 'medir',
            LIST: faixa,
            EVIDENCIAS: destino,
          },
        },
      )
      par[k] = JSON.parse(readFileSync(join(destino, 'medida.json'), 'utf8'))
    }
    pares.push(par)
    writeFileSync(join(pasta, 'comparacao.json'), JSON.stringify(comparar(pares), null, 2))
  }
  console.log(comparar(pares))
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) executar()
