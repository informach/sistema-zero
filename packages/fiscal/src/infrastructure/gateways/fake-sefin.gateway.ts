import type { Logger } from '@sistemazero/core/logging'
import type {
  DpsDispatch,
  EmitDpsInput,
  EmitResult,
  SefinNacionalGateway,
} from '../../domain/ports/sefin-gateway.port'

/**
 * Gateway FAKE da Sefin — Fase 1 (o real, com mTLS + assinatura do spike, entra
 * na Fase 2). Emite chaves sintéticas e loga ALTO que nada foi à Sefin. NUNCA
 * pode rodar com NFSE_AMBIENTE=producao (guard no composition-root).
 */
export class FakeSefinGateway implements SefinNacionalGateway {
  constructor(private readonly logger: Logger) {}

  async emitDps(input: EmitDpsInput, dispatch?: DpsDispatch): Promise<EmitResult> {
    const xml = dispatch?.preparedXml ?? `<DPS-FAKE id="${input.dpsId}"/>`
    if (dispatch && !(await dispatch.beforeSend(xml)))
      throw new Error('DPS claim changed before dispatch')
    const accessKey =
      `00000000000000000000000000000000000000${String(input.dpsNumber).padStart(12, '0')}`.slice(
        -50,
      )
    this.logger.warn('fiscal.FAKE_sefin_emit', { dpsId: input.dpsId, accessKey })
    return {
      kind: 'accepted',
      accessKey,
      nfseXml: `<NFSe-FAKE dpsId="${input.dpsId}"/>`,
      dpsXml: xml,
    }
  }

  async findNfseByDpsId(): Promise<{ accessKey: string } | null> {
    return null
  }

  async cancelNfse(input: { accessKey: string }): Promise<{ kind: 'accepted'; eventXml: string }> {
    this.logger.warn('fiscal.FAKE_sefin_cancel', { accessKey: input.accessKey })
    return { kind: 'accepted', eventXml: '<evento-FAKE/>' }
  }
}
