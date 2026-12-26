import { existsSync, writeFileSync } from 'node:fs'
import { ARQUIVO, contar, lerTrava, passou } from './contagem'

/** Grava a contagem menor do que ainda está fora do design system. Nunca aceita um número maior. */
const agora = contar()
const avisos = existsSync(ARQUIVO) ? passou(lerTrava(), agora) : []
if (avisos.length) {
  console.error(
    `Fora do design system (use as peças de @sistemazero/ui/kids):\n${avisos.join('\n')}`,
  )
  process.exit(1)
}
writeFileSync(ARQUIVO, `${JSON.stringify(agora, null, 2)}\n`)
const soma = (desenho: 'classe' | 'janela' | 'cor' | 'controle') =>
  Object.values(agora.telas).reduce((total, tela) => total + (tela[desenho] ?? 0), 0)
console.log(
  `Ainda fora do design system: ${Object.keys(agora.telas).length} telas (${soma('classe')} classes antigas, ${soma('janela')} janelas à mão, ${soma('cor')} cores à mão, ${soma('controle')} controles nativos), ${Object.keys(agora.folhas).length} folhas e ${Object.keys(agora.porFaixa).length} componentes com nome de faixa.`,
)
