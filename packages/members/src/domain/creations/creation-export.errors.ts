import { DomainError } from '@sistemazero/core/errors'

/** Só o perfil da criança, na própria sessão, registra e lê as imagens exportadas. */
export class ExportacaoSoDaCriancaError extends DomainError {
  readonly code = 'EXPORTACAO_SO_DA_CRIANCA'
  constructor() {
    super('Só o perfil da criança guarda as imagens que baixou.')
  }
}

/** O serviço das exportações não foi montado (composição sem a porta). */
export class ExportacoesIndisponiveisError extends DomainError {
  readonly code = 'EXPORTACOES_INDISPONIVEIS'
  constructor() {
    super('Não foi possível guardar a imagem baixada agora. Tente de novo.')
  }
}
