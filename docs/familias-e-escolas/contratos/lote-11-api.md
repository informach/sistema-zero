# Lote 11: contrato da API (convites, pessoas, aceite)

Contrato combinado entre o serviço `institutions`, a borda e as telas (Admin e comunidade adulta).
Tudo passa pelo gateway. Datas em ISO-8601. Erros no envelope `{ error: { code, message } }`.

## Tipos

```ts
type InstitutionPersonStatus = 'pending' | 'active' | 'ended' | 'revoked' | 'expired'

interface InstitutionPersonView {
  invitationId: string
  email: string                 // o e-mail convidado (minúsculo)
  role: InstitutionStaffRole    // gestao | coordenacao | professor | profissional
  status: InstitutionPersonStatus
  // pending: convite enviado, ainda não aceito e no prazo
  // expired: convite pendente com o prazo vencido
  // active: aceito, vínculo ativo no auth
  // ended: aceito e depois retirado da instituição
  // revoked: convite cancelado antes do aceite
  userId: string | null         // a conta que aceitou
  name: string | null           // o nome da conta no aceite (snapshot)
  invitedAt: string
  expiresAt: string
  acceptedAt: string | null
  endedAt: string | null
}

interface InvitationPublicView {
  institutionName: string
  institutionKind: InstitutionKind
  role: InstitutionStaffRole
  emailHint: string             // e-mail mascarado: "pa***@exemplo.com.br"
  state: 'valid' | 'expired' | 'used' | 'revoked'
}
```

## Rotas da equipe (Admin), prefixo `/institutions/admin/institutions`

- `GET /:id/people` (equipe) → `{ people: InstitutionPersonView[] }`, convites mais novos primeiro.
- `POST /:id/invitations` (admin) `{ email, role }` → 201 `{ person: InstitutionPersonView, emailSent: boolean }`.
  O papel precisa existir no tipo da instituição (`staffRolesFor`). Convite pendente para o mesmo
  e-mail na mesma instituição → 409 `INVITATION_EXISTS`. Pessoa já ativa com o mesmo e-mail → 409
  `PERSON_ALREADY_ACTIVE`. Prazo de 14 dias. O e-mail sai pelo Messaging (template
  `institutions-staff-invite`); falha no envio não desfaz o convite (`emailSent: false`).
- `POST /:id/invitations/:invitationId/resend` (admin) → `{ person, emailSent }`. Só convite
  pendente ou vencido: gera token novo (o antigo para de valer), prazo novo de 14 dias.
- `POST /:id/invitations/:invitationId/revoke` (admin) → `{ person }`. Pendente ou vencido vira
  `revoked`; ativo vira `ended` (o vínculo no auth é encerrado antes). Repetir é idempotente.
- Já existentes (lote 9): `GET ''`, `POST ''`, `GET /:id`, `PATCH /:id`, `POST /:id/codes`,
  `POST /:id/entries` `{ reason }`.

## Rotas de quem foi convidado

- `GET /institutions/invitations/:token` (pública, limite por IP) → `{ invitation: InvitationPublicView }`;
  token desconhecido → 404 `INVITATION_NOT_FOUND`. Nunca devolve o e-mail inteiro nem ids.
- `POST /institutions/invitations/accept` (JWT, conta ativa; sessão de perfil, sessão Kids e sessão
  de suporte recusadas) `{ token }` → `{ institutionId, institutionName, role }`.
  - O e-mail da conta precisa ser o do convite (sem diferença de maiúsculas); senão 409
    `INVITATION_EMAIL_MISMATCH` com a dica do e-mail certo na mensagem.
  - Vencido → 410 `INVITATION_EXPIRED`; já usado ou cancelado → 409 `INVITATION_UNAVAILABLE`.
  - Grava o vínculo no auth (`POST /auth/internal/institution-links`, papel do convite, tipo da
    instituição) ANTES de marcar o convite como aceito; falha no auth → 502 e o convite continua
    pendente (pode tentar de novo). O vínculo entra no token na renovação seguinte.

## E-mail `institutions-staff-invite`

Variáveis: `instituicao` (nome), `papel` (rótulo do papel), `link`
(`${COMMUNITY_URL}/convite/instituicao?token=<token>`). Texto: quem convidou (a instituição), o que a
pessoa vai fazer, que entra com a conta que já tem no Sistema Zero ou cria uma, e o prazo de 14 dias.

## Página de aceite na comunidade adulta: `/convite/instituicao?token=`

Pública (fora da exigência de login). Lê `GET /institutions/invitations/:token` e mostra "A <instituição>
convidou você para trabalhar no Sistema Zero como <papel>". Sem sessão: "Entrar" (login com o e-mail
do convite) e "Criar minha conta". Com sessão de e-mail igual: "Aceitar o convite" →
`POST /institutions/invitations/accept`. Com sessão de outro e-mail: explica e oferece sair e entrar
com o e-mail certo. Estados vencido, usado e cancelado têm recado próprio. Depois do aceite: recado de
pronto (a área das instituições chega num lote seguinte; por ora o recado diz que o espaço está sendo
preparado e que o convite ficou registrado).

## Acertos durante a implementação (28/11/2026)

- Os tipos acima moram em `@sistemazero/core/institutions` (`InstitutionPersonStatus`,
  `InstitutionPersonView`, `InvitationPublicView` com `InvitationPublicState`,
  `INSTITUTION_INVITATION_TTL_DAYS`, `INSTITUTION_PERSON_STATUS_LABELS`, `maskInvitationEmail`): o
  serviço e as telas importam de lá.
- Erros a mais: 404 `INVITATION_NOT_FOUND` também nas rotas do Admin (convite de outra
  instituição); 409 `INVITATION_UNAVAILABLE` no reenviar de convite aceito, retirado ou cancelado;
  400 `INSTITUTION_INVALID` para e-mail ou papel inválido; 502 `UPSTREAM_ERROR` quando o auth falha
  no aceite ou no retirar; 403 `FORBIDDEN` no aceite em sessão de perfil, Kids ou suporte. Convite
  VENCIDO para o mesmo e-mail também responde 409 `INVITATION_EXISTS` (a tela oferece "Reenviar").

## Acertos da revisão (28/11/2026)

- **Instituição pausada ou encerrada** não recebe pessoas: convidar, reenviar e aceitar respondem 409
  `INSTITUTION_UNAVAILABLE` ("Esta instituição não está recebendo pessoas agora."), e a consulta
  pública devolve o estado `unavailable`. Quem já está ativo continua (encerrar a instituição não
  retira ninguém neste lote).
- **Consulta pública por POST:** o token sai do caminho (o log de acesso da borda grava o caminho).
  `POST /institutions/invitations/lookup` `{ token }` → `{ invitation: InvitationPublicView }`; a rota
  `GET /institutions/invitations/:token` deixa de existir. Mesmo limite por IP.
- **Estados públicos novos:** `InvitationPublicState` ganha `ended` (a pessoa foi retirada da
  instituição: o convite não vale mais) e `unavailable` (instituição pausada ou encerrada). Cada um
  tem recado próprio na página de aceite.
- **Vínculo compartilhado:** retirar só encerra o vínculo do auth quando nenhum outro convite aceito
  da mesma instituição usa o mesmo vínculo; na corrida do aceite, só encerra o vínculo se ele foi
  criado por aquele aceite (o auth responde 201 ao criar e 200 ao atualizar).
- **Trilha:** retirar e cancelar registram quem fez (`actorId`); o aceite tem `audit: {}` na borda.
- O e-mail da conta (`x-auth-user-email`) é decodificado antes de comparar (a borda codifica
  caracteres fora do ASCII).
