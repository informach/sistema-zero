/**
 * Publica bibliotecas na staging, do Node, com a sessão já aberta de quem está logado no Admin.
 * Guia: `docs/operations/publicar-bibliotecas.md`. Uso, na raiz do repositório:
 *
 *   python docs/aulas-interativas-tecnico/qa/arquivos-para-publicar.py <sha publicado> > lista.json
 *   node docs/aulas-interativas-tecnico/qa/publicar-bibliotecas.mjs lista.json resumo.json andamento.json [biblioteca ...]
 *
 * Com `SO_PREVIA=1` nada é gravado: só pergunta ao Admin o que cada arquivo mudaria e onde há conflito.
 *
 * `resumo.json`: { "geral": "...", "criterio": "..." }, com a verdade sobre a conferência.
 * O Chrome logado precisa ter a porta de depuração (padrão 9333). O roteiro abre uma aba nova, usa só
 * ela para o `fetch` e a fecha no fim; as outras abas e a senha ficam com a pessoa. Os relógios rodam
 * aqui, porque o Chrome atrasa os da aba em segundo plano. Só aceita o Admin da staging.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { abrirAdmin } from './aba-do-admin.mjs'
import { publicarTudo } from './publicar-bibliotecas-no-admin.js'

const [lista, textos, andamento, ...so] = process.argv.slice(2)
const resumo = JSON.parse(readFileSync(textos, 'utf8'))
const manifestos = JSON.parse(readFileSync(lista, 'utf8'))
  .filter((x) => !so.length || so.includes(x.biblioteca))
  .map((x) => JSON.parse(readFileSync(x.arquivo, 'utf8')))
if (!manifestos.length) throw Error('Nenhum arquivo para publicar.')

const { chamar, fechar } = await abrirAdmin()
const conta = {}
const anotar = () => writeFileSync(andamento, JSON.stringify(conta, null, 1))
const relogio = setInterval(anotar, 5000)
/** O que cada arquivo mudaria, sem aplicar: quantas atividades por situação e os conflitos. */
async function soPrevia() {
  conta.arquivos = []
  for (const manifest of manifestos) {
    const arquivo = { biblioteca: manifest.library.slug, atividades: manifest.activities.length }
    conta.arquivos.push(arquivo)
    try {
      const previa = await chamar('/manifests/preview', 'POST', { manifest, targetLibraryId: null })
      arquivo.nome = previa.library.status
      arquivo.itens = Object.fromEntries(
        Object.entries(Object.groupBy(previa.items, (i) => i.status)).map(([s, i]) => [
          s,
          i.length,
        ]),
      )
      const conflitos = [previa.library, ...previa.items].filter((i) => i.status === 'conflict')
      if (conflitos.length) arquivo.conflitos = conflitos.map((c) => `${c.key}: ${c.reason ?? ''}`)
    } catch (e) {
      arquivo.erro = String(e.message ?? e)
    }
  }
}
try {
  if (process.env.SO_PREVIA) await soPrevia()
  else await publicarTudo({ manifestos, resumo, chamar, conta })
} catch (e) {
  conta.parou = String(e.message ?? e)
  process.exitCode = 1
} finally {
  clearInterval(relogio)
  anotar()
  await fechar()
}
console.log(
  JSON.stringify({ ...conta, arquivos: conta.arquivos?.length, falhas: conta.falhas?.length }),
  conta.falhas?.slice(0, 5) ?? '',
)
