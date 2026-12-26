import type { Logger } from '../logging/logger'
import type { MetricsSnapshot } from '../persistence/drizzle/metrics.repository'

interface ChannelMetrics {
  getWhatsAppInstances(): Promise<{ registered: number; enabled: number; connected: number }>
  getMetrics(): Promise<Pick<MetricsSnapshot, 'whatsappDue' | 'whatsappOldestDueAgeSeconds'>>
}

/** O worker pode estar saudável mesmo quando nenhuma instância consegue escoar a fila.
 * Só consulta a fila sem canal. Não registra destinos, conteúdo, credenciais ou nomes. */
export async function reportWhatsAppStatus(
  metrics: ChannelMetrics,
  logger: Pick<Logger, 'info' | 'warn'>,
  configured: boolean,
): Promise<void> {
  try {
    const { registered, enabled, connected } = await metrics.getWhatsAppInstances()
    const status = { configured, registered, enabled, connected }
    if (configured && connected > 0) {
      logger.info('whatsapp.connected', status)
      return
    }
    const { whatsappDue, whatsappOldestDueAgeSeconds } = await metrics.getMetrics()
    const details = { ...status, whatsappDue, whatsappOldestDueAgeSeconds }
    if (whatsappDue > 0) logger.warn('whatsapp.queue.blocked', details)
    else logger.info('whatsapp.unavailable', details)
  } catch {
    // Um erro de observação nunca interrompe o envio ou a inicialização.
    logger.warn('whatsapp.status.failed')
  }
}
