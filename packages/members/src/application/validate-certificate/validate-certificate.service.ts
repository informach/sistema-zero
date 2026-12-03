import type { CertificateRepository } from '../../domain/ports/certificate-repository.port'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import {
  type CertificateValidationView,
  certificateInstructor,
  toCertificateValidationView,
} from '../mappers/views'

/**
 * Validação PÚBLICA do certificado pelo id (lido do QR / `/validar/:id`). Devolve só
 * dados não-sensíveis (nome de exibição + curso + data + série + carga horária + quem
 * ministrou) — é o propósito de um validador. Inexistente / revogado → `valid:false`.
 * Sem efeitos colaterais.
 *
 * Quem ministrou vem da config VIVA do bloco de certificado do curso (a mesma que o PDF usa),
 * pela assinatura com `role: 'instructor'`. Sem `courses`, a validação segue sem esse dado.
 */
export class ValidateCertificateService {
  constructor(
    private readonly certificates: CertificateRepository,
    private readonly courses?: Pick<CourseRepository, 'findPublishedCertificateBlock'>,
  ) {}

  async execute(id: string): Promise<CertificateValidationView> {
    const record = await this.certificates.findById(id)
    if (!record || !this.courses) return toCertificateValidationView(record)
    const config = await this.courses.findPublishedCertificateBlock(record.courseId)
    return toCertificateValidationView(record, certificateInstructor(config))
  }
}

/** Revoga um certificado (admin) — a validação pública passa a mostrar inválido. Idempotente. */
export class RevokeCertificateService {
  constructor(
    private readonly certificates: CertificateRepository,
    private readonly clock: () => Date,
  ) {}

  async execute(id: string): Promise<void> {
    await this.certificates.revoke(id, this.clock())
  }
}
