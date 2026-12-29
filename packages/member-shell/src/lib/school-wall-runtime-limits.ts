/**
 * Revisão do D2 (Sistema Zero Escola): os prazos do jogo do mural da escola, os mesmos no BFF (o
 * tablet e o Escola) e na página. O prazo do servidor vale para a cadeia inteira do pedido (o
 * serviço das escolas, a leitura dos bytes e o Members ou o compilador do Pro) e começa quando o
 * pedido chega. O da página fica acima dele: o BFF sempre responde antes, com o 504 tipado
 * (`SCHOOL_WALL_TIMEOUT`), e a página diz "demorou demais, tente de novo".
 */
export const SCHOOL_WALL_RUNTIME_DEADLINES = {
  /** O ambiente do Python: o serviço das escolas, os bytes e o Members. */
  ambiente: { serverMs: 30_000, clientMs: 40_000 },
  /** O jogo do Pro: o serviço das escolas, os bytes e o compilador do Pro (até 60 s sozinho). */
  pro: { serverMs: 80_000, clientMs: 90_000 },
} as const

/** O código do 504 que o BFF responde quando o prazo da cadeia acaba. */
export const SCHOOL_WALL_TIMEOUT_CODE = 'SCHOOL_WALL_TIMEOUT'

/** O que a tela diz quando o jogo demorou demais para abrir (no prazo do BFF ou no da página). */
export const SCHOOL_WALL_TIMEOUT_TEXT = 'Demorou demais para abrir o jogo. Tente de novo.'
