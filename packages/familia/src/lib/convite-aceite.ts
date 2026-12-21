import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import type { GuardianInvitationPreview } from '@sistemazero/core/family-identity/guardian-management'
import { diaPorExtenso, PERMISSOES_DA_GRADE } from './convite-de-adulto'

/**
 * O aceite do convite de outro adulto (Mesa da família, lote 7, prancha `ConviteResponsavel`):
 * regras puras da prévia, que só aparece depois de entrar (decisão da pessoa; o Auth só mostra a
 * prévia para a conta convidada). Os nomes vêm do Auth; nada é inventado nem tem gênero.
 */

/** "Theo", "Theo e Sofia", "Theo, Sofia e Bia". */
export function juntarNomes(nomes: readonly string[]): string {
  if (nomes.length <= 1) return nomes[0] ?? ''
  return `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`
}

export interface CriancaDoConvite {
  profileId: string
  nome: string
  permissions: readonly ProfileGuardianPermission[]
}

/** As crianças do convite: as do link de várias (`profiles`) ou a única de sempre. */
export function criancasDoConvite(preview: GuardianInvitationPreview): CriancaDoConvite[] {
  const lista = preview.profiles ?? [
    {
      profileId: preview.profileId,
      profileLabel: preview.profileLabel,
      permissions: preview.permissions,
    },
  ]
  return lista.map((item) => ({
    profileId: item.profileId,
    nome: item.profileLabel,
    permissions: item.permissions,
  }))
}

/** "Mariana" de "Mariana Lima"; um e-mail ou um rótulo de uma palavra fica inteiro. */
export function primeiroNome(rotulo: string): string {
  const limpo = rotulo.trim()
  if (limpo.includes('@')) return limpo
  return limpo.split(/\s+/)[0] ?? limpo
}

/** "Mariana convidou você para acompanhar Theo e Sofia" (sem artigo: o gênero não é dado). */
export function tituloDoConvite(quemConvidou: string, criancas: readonly CriancaDoConvite[]) {
  return `${primeiroNome(quemConvidou)} convidou você para acompanhar ${juntarNomes(criancas.map((c) => c.nome))}`
}

/** O que cada permissão quer dizer no dia a dia (as frases de apoio da prancha). */
const O_QUE_E: Readonly<Record<ProfileGuardianPermission, string>> = {
  read_progress: 'A semana, as aulas e os jogos publicados.',
  communicate: 'Os recados da criança com a equipe.',
  organize_activities: 'Autorizar um aparelho, sugerir atividades, montar duplas e o cadastro.',
  manage_consents: 'Comunidade, publicação, microfone e câmera nas oficinas.',
}

export interface LinhaDoAceite {
  permissao: ProfileGuardianPermission
  rotulo: string
  texto: string
  /**
   * `pode`: em todas as crianças do convite; `fica`: em nenhuma (fica com quem convidou);
   * `algumas`: só em parte delas (`nomes` diz em quais).
   */
  estado: 'pode' | 'fica' | 'algumas'
  nomes: string[]
}

/** "O que você vai poder fazer": as quatro permissões do Auth, na ordem da grade de Adultos da casa. */
export function linhasDoAceite(criancas: readonly CriancaDoConvite[]): LinhaDoAceite[] {
  return PERMISSOES_DA_GRADE.map(({ permissao, rotulo }) => {
    const com = criancas.filter((crianca) => crianca.permissions.includes(permissao))
    const estado =
      com.length === 0 ? 'fica' : com.length === criancas.length ? 'pode' : ('algumas' as const)
    return {
      permissao,
      rotulo,
      texto: O_QUE_E[permissao],
      estado,
      nomes: estado === 'algumas' ? com.map((crianca) => crianca.nome) : [],
    }
  })
}

/** A etiqueta da linha: "Pode", "Fica com Mariana" ou "Pode com Theo". */
export function etiquetaDaLinha(linha: LinhaDoAceite, quemConvidou: string): string {
  if (linha.estado === 'pode') return 'Pode'
  if (linha.estado === 'fica') return `Fica com ${primeiroNome(quemConvidou)}`
  return `Pode com ${juntarNomes(linha.nomes)}`
}

/** "sexta, 18 de dezembro" (com o ano só fora do corrente), no fuso de São Paulo. */
export function prazoDoConvite(iso: string, now: Date = new Date()): string {
  const semana = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
  })
    .format(new Date(iso))
    .replace(/-feira$/, '')
  return `${semana}, ${diaPorExtenso(iso, now)}`
}
