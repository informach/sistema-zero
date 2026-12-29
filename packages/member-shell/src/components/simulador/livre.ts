import {
  type AppDoComputador,
  acoesLivres,
  reproduzir,
  type SimConfig,
  type SimPlay,
  simConfig,
} from '@sistemazero/core/activity-games/simulador'

const PRATICAS: AppDoComputador[] = ['Digitação', 'Oficina de Ideias']
/** Os ícones da mesa: os da faixa e as duas práticas (prancha PcMesa em
 * propostas/digitacao-e-oficina-2026-12-29). O menu vem das missões da própria faixa
 * (computador/uso-livre.ts). */
export const naMesa: Record<SimConfig['band'], AppDoComputador[]> = {
  faisca: ['Arquivos', 'Desenho', 'Ajustes', ...PRATICAS],
  explorador: ['Arquivos', 'Desenho', 'Navegador', ...PRATICAS],
  construtor: ['Arquivos', 'Ajustes', 'Lixeira', ...PRATICAS],
  inventor: ['Arquivos', 'Texto', 'Ajustes', 'Lixeira', ...PRATICAS],
  arquiteto: ['Arquivos', 'Desenho', 'Mensagens', 'Lixeira', ...PRATICAS],
  visionario: ['Arquivos', 'Texto', 'Planilha', 'Lixeira', ...PRATICAS],
  realizador: ['Arquivos', 'Texto', 'Mensagens', 'Lixeira', ...PRATICAS],
}

export type Paineis = Partial<Record<AppDoComputador, unknown>>

/** Cada painel usa registros próprios, para que escolher uma notícia não mude outra simulação. */
export function exemploLivre(
  c: SimConfig,
  app: AppDoComputador,
  paineis: Paineis,
): SimConfig | null {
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
