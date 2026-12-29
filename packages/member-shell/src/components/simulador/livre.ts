import {
  type AppDoComputador,
  acoesLivres,
  reproduzir,
  type SimConfig,
  type SimPlay,
  simConfig,
} from '@sistemazero/core/activity-games/simulador'
import ambientes from './ambientes.json'

/** Ícones da prancha Mesa em propostas/computador-das-atividades-2026-12-28/gen/t1-computador.
 * O menu vem das missões da própria faixa (computador/uso-livre.ts). */
export const naMesa: Record<SimConfig['band'], AppDoComputador[]> = {
  faisca: ['Arquivos', 'Desenho', 'Ajustes'],
  explorador: ['Arquivos', 'Desenho', 'Navegador'],
  construtor: ['Arquivos', 'Ajustes', 'Lixeira'],
  inventor: ['Arquivos', 'Texto', 'Ajustes', 'Lixeira'],
  arquiteto: ['Arquivos', 'Desenho', 'Mensagens', 'Lixeira'],
  visionario: ['Arquivos', 'Texto', 'Planilha', 'Lixeira'],
  realizador: ['Arquivos', 'Texto', 'Mensagens', 'Lixeira'],
}

export const computadorLivre = (band: SimConfig['band']) => simConfig.parse(ambientes[band].base)

/** Cada painel usa registros próprios, para que escolher uma notícia não mude outra simulação. */
export function exemploLivre(c: SimConfig, app: AppDoComputador): SimConfig | null {
  const paineis: Partial<Record<AppDoComputador, unknown>> = ambientes[c.band].paineis
  const exemplo = paineis[app]
  if (!exemplo || !c.apps.includes(app)) return null
  return simConfig.parse({ ...c, apps: [app], ...exemplo })
}

export const chaveLivre = (perfil: string, faixa: SimConfig['band']) =>
  `sz:meu-computador:1:${faixa}:${perfil}`
export function restaurar(c: SimConfig, salvo: string | null): SimPlay {
  const steps = salvo ? acoesLivres.parse(JSON.parse(salvo)) : []
  if (!reproduzir(c, steps)) throw new Error('Registro incompatível')
  return { mechanic: 'simulador', id: c.id, steps }
}
