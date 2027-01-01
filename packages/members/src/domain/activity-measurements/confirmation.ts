import { LearningIdentityUnavailableError } from '../learning/learning-identity.errors'

/** Exclusivo da transação cujo COMMIT o PostgreSQL já confirmou. Nunca repetir a soma. */
export class MeasurementConfirmationExpiredError extends LearningIdentityUnavailableError {}

/** A janela fechou durante as conferências do banco, antes de enviar qualquer INSERT. */
export class MeasurementPreparationExpiredError extends LearningIdentityUnavailableError {}
