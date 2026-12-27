import {
  type EdicaoDeFinancas,
  prepararCenas,
} from '@sistemazero/core/activity-games/edicoes-financas'

// As edições avançadas reutilizam os casos do nível anterior. A do Realizador
// reutiliza também o filme e as fontes do Visionário. Não carregar esses
// materiais ao jogar outras edições.
async function pratica(tier: EdicaoDeFinancas) {
  switch (tier) {
    case 'realizador':
      return { basico: (await import('./realizador-pratica.json')).default }
    case 'realizador-intermediario': {
      const [casos, perguntas] = await Promise.all([
        import('./realizador-intermediario-cenarios.json'),
        import('./realizador-intermediario-pratica.json'),
      ])
      return { casos: casos.default, perguntas: perguntas.default }
    }
    case 'realizador-avancado': {
      const [casos, filme, avancado] = await Promise.all([
        import('./realizador-intermediario-cenarios.json'),
        import('./visionario-avancado-pratica.json'),
        import('./realizador-avancado-pratica.json'),
      ])
      return { casos: casos.default, filme: filme.default, avancado: avancado.default }
    }
    case 'visionario-avancado': {
      const [casos, filme] = await Promise.all([
        import('./visionario-pratica.json'),
        import('./visionario-avancado-pratica.json'),
      ])
      return { casos: casos.default, filme: filme.default }
    }
    case 'visionario-intermediario':
      return { casos: (await import('./visionario-pratica.json')).default }
    default:
      return {}
  }
}
export async function prepararJogo(tier: EdicaoDeFinancas = 'basico') {
  const [cenas, materiais] = await Promise.all([prepararCenas(tier), pratica(tier)])
  return { ...cenas, ...materiais }
}
