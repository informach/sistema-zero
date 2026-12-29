/**
 * Partes puras do pedido de síntese. Moram no core desde 11/12/2026 (`learning/scene/voz-sintese.ts`)
 * porque o BFF do Kids também gera a voz do Zappy para o "Ouvir" da plataforma, no MESMO bucket e
 * com a MESMA key: as duas pontas precisam montar o hash igual. Reexportadas aqui para quem já as
 * importava (o teste direto do contrato continua em `tests/voz-zappy.test.ts`).
 */
export {
  assinaturaDoCacheDaVozDoZappy,
  payloadDaSinteseDoZappy,
} from '@sistemazero/core/learning/scene'
