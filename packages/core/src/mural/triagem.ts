/** Piloto restrito ao projeto e ao ambiente oficiais. Nunca ler esta decisão do formulário. */
export function pilotoMural(env: Readonly<Record<string, string | undefined>>) {
  return (
    env.RAILWAY_PROJECT_ID === '415d5a1c-5f75-432c-8445-b395d0977ce3' &&
    env.RAILWAY_ENVIRONMENT_ID === 'f634cff6-aafb-4804-8b69-172fad4e946e'
  )
}

export const conviteDoJogo = 'Que tal jogar e tentar superar seu próprio resultado?'

/** Gerados no mesmo caminho dos kits da galeria. Mudou o gerador? Revisar de novo. */
export const modelosDoMural = [
  ['Pong (na mão)', 'f9b8c95285b01bcba0f5a346ce4bda05ae23b9c1ef25124d6f42c51e8c93b926'],
  ['Dino Corredor (na mão)', 'd312ef0648e0f43f9719fa0437b7e345c58c512aadaa55df36c997bab6a616c7'],
  [
    'Labirinto dos Robôs (na mão)',
    '0a4472b9cbe20a6a1a6c828fc9e2559fd82a1807b0ea8a8212d5df82f33de4e5',
  ],
  ['Corrida Infinita (na mão)', 'f2572ec5846ca40cf6806c8ad3e648d6af21c6b4c63723141eaea6a9ba80d611'],
] as const

/** Informação de serviço a serviço. Nunca é recebida das telas. */
export interface TriagemMural {
  versao: string
  pedido?: string
  modelo?: string
}
