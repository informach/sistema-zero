# MP-46: a jornada do convite patrocinado (convidado gratuito e criança de outra família), 24/12/2026

Segue a MP-46 do subplano
[`07-produto-desktop-e-conteudo.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/07-produto-desktop-e-conteudo.md),
a seção 5.4 do [desenho da Etapa 5](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md)
(convidados gratuitos, MP-15) e a proposta aprovada pela dona em 23/12/2026
(`docs/propostas/multiplayer-mp45-48-2026-12-23/`, pranchas `Convidado-Entrar`, `Convidado-Convite` e
as janelas do pedido de `Kids-Convite`, com os post-its de `notas.json`).

- **Onde (fechamento):** worktree `D:/sz-mp-mp56-20261224`, branch
  `feat/multiplayer-mp45-48-fechar-20261224`, base `origin/staging` `bdac6e7a47`, com a
  `origin/staging` juntada por merge (`0f1f812b4b`, `c47bbbcde0` e `520690e9e0`).
- **CI completo:** ver "CI" no fim.
- **Core:** nenhuma mudança nesta entrega (o contrato `core/family-identity/sponsored-play` e a claim
  `core/security/guest-session` são da 5.4, aprovados por ela em 22/12). **Migration:** nenhuma.
  **Variável nova:** nenhuma. Tudo atrás de `MULTIPLAYER_FAMILY_CONTROLS` (desligada; não ligada).

## Como o convite patrocinado funciona (o que já estava na staging)

O modelo aprovado na Etapa 5 não cria uma conta gratuita para a família do colega: quem cria o
convidado é um **responsável com conta**, na própria sessão regular do Família ("Convidados", até
três por responsável, purpose `sponsored-play` no Auth). O convidado ocupa uma vaga da sala, nunca uma
vaga de aprendizagem, e não recebe curso, editor, publicação, recompensas nem compras. A criança de
outra família que já tem conta entra pelo mesmo convite, com a aprovação do responsável dela.

- **Servidor (5.4, 22/12):** Auth (migration 0065: criar, listar, apagar, gerar o código de 32 bytes,
  uso único, 24 h; a troca pública do código pela sessão do convidado, com limite por IP; apagar
  revoga códigos e sessões e avisa o Multiplayer); borda (o token do convidado só alcança o próprio
  perfil, o convite e a sala); Members (o convidado participa sem licença nem chave dos pais, nunca
  hospeda); Multiplayer (migration 0018: pede sempre como outra família, `guardian_pending`, rótulo é
  o apelido, nunca recebe a vez de anfitrião).
- **Telas (lote D, `ab12e51df9`, 23/12):** a sessão PRÓPRIA do convidado no Kids (cookie
  `sz_kids_convidado`, httpOnly; o token nunca volta ao navegador; `claimsToUser` continua recusando o
  token `guest`, então nenhuma página do app vê o convidado); `/convidado` ("Entrar como convidado",
  "Oi, {apelido}!", o convite colado ou já preenchido) e `/convidado/sala/<id>` (a mesma sala da
  criança); as rotas `/api/convidado/*` numa lista fechada (o resto é 404 sem chamar ninguém);
  "Sair" apaga a sessão neste aparelho; no Família, "Copiar o link de entrada" (`/convidado#<código>`
  no Kids).
- **As janelas do pedido** (`member-shell/src/components/multiplayer-pedido.tsx`): "Pedido enviado"
  (`guardian_pending`), "Seu responsável deixou" (`pending`), "Desta vez não deu" (recusado, vencido
  ou revogado, sem dizer quem recusou) e "Cancelar o pedido" valendo de verdade (lote A, `e71d293cb2`).
- **O responsável aprova** no Família ("Pedidos de jogo" na aba Limites, 5.3b) e quem abriu a sala
  aprova depois. Antes do responsável, quem abriu nem vê o pedido.

## O que esta entrega acrescentou

- `994ea29507`: no ensaio do app Kids (`studio/e2e/multiplayer-editor-online-kids.spec.ts`), do
  aparelho do convidado, já dentro da sala, as chamadas diretas ao resto do app não passam:
  gamificação (`GET /api/members/gamification/me`), abrir uma sala pela rota do app
  (`POST /api/multiplayer/salas`), rota fora da lista do convidado (`GET /api/convidado/cursos`) e
  abrir sala pela rota do convidado (`POST /api/convidado/salas`): 401, 403 ou 404.
- `e81ed9e476`: o Axe na entrada do convidado (ver a MP-45).
- A sala a partir do player (MP-45): o adulto autor no Família convida pela página do convite do
  Kids, a mesma que o convidado usa.

## O plano, item por item

| O plano pede | Onde está a prova | Situação |
| --- | --- | --- |
| E2E: colega sem curso entra depois das duas aprovações; nenhuma compra | `multiplayer-editor-online-kids.spec.ts` (Chromium e WebKit): a criança de outra família e o convidado pedem, o responsável aprova pela borda com a sessão regular dele, quem abriu aprova, os dois jogam. O ensaio não sobe Payments nem checkout: não há caminho de compra | Feito (a contagem de compras não é conferida porque não há serviço de compras no ensaio) |
| Cadastro/login do responsável, vínculo, perfil com o purpose certo, consentimento no contexto, admissão do host | responsável cria o convidado na própria sessão (`familia/tests/multiplayer-responsavel.test.tsx`, `auth/tests/db/sponsored-play.test.ts`, borda `api-gateway/tests/unit/guest-access.test.ts`: "o responsável gere os convidados com JWT de conta ativa"); purpose `sponsored-play`; o pedido passa pelo responsável e pelo host | Feito no modelo da Etapa 5 (o responsável precisa de conta; ver decisões) |
| Texto diz quem convidou sem expor dado privado | o convite só diz o público e o prazo; as janelas dizem "quem abriu a sala" (nota de `Kids-Convite`); `multiplayer-convite-da-sala.test.tsx` ("mostra o prazo sem dizer de quem é a sala") | Feito |
| Reabrir o link retoma a etapa, sem duplicar | o serviço devolve o MESMO pedido enquanto o anterior espera (`invitation.service.ts`); a página do convite retoma o pedido pela situação dele (`convite-da-sala.tsx`) | Feito |
| Recusa, expiração, troca de aparelho, responsável ausente, revogação posterior | recusa e vencimento: "Desta vez não deu" (`multiplayer-pedido`); código vencido, usado ou cancelado e "o novo cancela o anterior" (`sponsored-play.test.ts`); pedido espera no máximo 10 min (responsável ausente vence sozinho); apagar o convidado revoga a sessão na hora e avisa o Multiplayer (`sponsored-play.test.ts`); "Sair" apaga a sessão no aparelho (`multiplayer-convidado.test.ts`) | Feito |
| Responsável também joga com a própria identidade, numa das quatro vagas | — | **Não feito:** o Família não tem página para o adulto entrar na sala de outra pessoa (as pranchas aprovadas só têm a da criança e a do convidado). O adulto AUTOR abre a sala do próprio jogo pelo player (MP-45) |
| Não compartilhar o login do adulto com a criança; código não prova idade/vínculo | o convidado tem sessão e cookie próprios; o código é de uso único, gerado na sessão do responsável, e só troca pela sessão do convidado | Feito |
| E2E sem assinatura, conta já existente, família/escola, adulto sem vínculo | sem assinatura: o convidado no ensaio; conta existente: a criança de outra família no ensaio; escola: a sala da turma nunca recebe ninguém de fora (ESCOLA-MULTIPLAYER, `tests/db/school-rooms`); adulto sem vínculo: o token do convidado não alcança a área dos pais e o responsável de outra conta não vê nem apaga convidado alheio (`sponsored-play.test.ts`) | Feito, exceto o adulto sem vínculo como e2e no navegador |
| Bloqueio de edição/cursos/recompensas em chamadas diretas | borda: `guest-access.test.ts` (curso, editor, publicação, recompensas, compras, área dos pais e mandar na sala); BFF: `multiplayer-convidado.test.ts`; navegador: as chamadas diretas desta entrega | Feito |

## Testes

| Arquivo | Resultado |
| --- | --- |
| `community-kids/tests/multiplayer-convidado.test.ts` | rodado no CI (`ci-pacotes`) |
| `community-kids/tests/multiplayer-convite-da-sala.test.tsx` | rodado no CI |
| `familia/tests/convidado-link-de-entrada.test.ts`, `familia/tests/multiplayer-responsavel.test.tsx` | rodados no CI |
| `api-gateway/tests/unit/guest-access.test.ts` | rodado no CI |
| `auth/tests/db/sponsored-play.test.ts` (Postgres real) | rodado no CI (`ci-banco`) |
| `studio/e2e/multiplayer-editor-online-kids.spec.ts` (chamadas diretas e Axe, novos) | só no CI (`multiplayer-online-browser`) |

## Decisões tomadas pela recomendação

1. **O convite patrocinado segue o modelo da Etapa 5 aprovado por ela:** o convidado é criado por um
   responsável com conta, na sessão regular dele; não há cadastro gratuito novo só para o convidado.
   O "cadastro do responsável" do plano é o cadastro de conta que já existe.
2. **As chamadas diretas no navegador** conferem a régua de verdade do Kids (o cookie do convidado não
   é sessão do app; a lista das rotas dele é fechada), sem ir à borda por fora.
3. **Nenhuma frase nova.**

## Limites e o que depende dela

- **O adulto jogando na sala de outra pessoa** pede prancha e decisão: hoje o responsável joga só na
  sala que ele mesmo abre.
- **Ensaio em aparelhos de verdade** (o link aberto no celular de outra família) depende de uma conta
  de teste da staging com o Multiplayer ligado para as famílias.

A caixa da MP-46 na matriz fica aberta pelo primeiro item.

## CI

O mesmo run da MP-45: [51585597997](https://github.com/informach/sistema-zero/actions/runs/51585597997),
ref `qa/multiplayer-mp45-48-20261224-f`, SHA `9507b75a7563da59656fee16e229813d340db56a`, **verde na
primeira tentativa** (34 jobs; `deploy-staging` pulado fora da staging). O ensaio com as chamadas
diretas do convidado passou no Chromium e no WebKit; `multiplayer-convidado`, `guest-access` e
`sponsored-play` (Postgres real) passaram nos seus jobs. As rodadas anteriores estão no recibo da
[MP-45](MP-45-sala-nas-telas-kids-e-adulto-20261224.md).
