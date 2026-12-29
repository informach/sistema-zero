# MP-13: proveniência explícita da gestão administrativa

Data: 30/11/2026. Estado: **checkpoint local; MP-13 permanece aberto**. Nenhum push, deploy ou dado de produção.

A normalização financeira não pode deduzir uma intervenção humana pela versão da matrícula: expiração automática também altera essa versão. Além disso, uma nova tentativa explícita de revogar uma matrícula já revogada continua sendo uma decisão administrativa.

## Implementação

`DrizzleEntitlementAdminUnitOfWork` bloqueia o proprietário gravado e a matrícula, lê o relógio depois dos locks e executa a gestão sobre os repositórios da mesma transação. Grava `entitlement_admin_actions` com ator, ação, versões, estados anterior/posterior, fonte original e hashes. A tabela conserva somente os identificadores e estados necessários, sem copiar contato, token, dados de cartão ou o snapshot inteiro.

O campo `ownerId` conserva o dono da matrícula. Não afirma que um perfil legado é uma conta Auth e não fabrica uma assinatura para uma concessão manual. A identidade financeira original permanece intacta quando o Admin estende ou reativa um acesso.

A composição real de Members usa essa unidade. O PATCH administrativo encaminha o ator pelo header confiável do Gateway, depois das verificações existentes de token interno e papel ativo. O corpo não fornece esse ator. Identidade ausente ou inválida recusa a alteração; não há ator fictício. A invalidação do cache ocorre após o commit. O contrato anterior dos adaptadores em memória foi preservado.

Uma falha no registro reverte a matrícula. A sequência administrativa não aceita retrocesso de versão ou horário; registros confirmados não podem ser editados ou apagados. O guard exige que o estado resultante corresponda à matrícula real. Datas inválidas e prazos fora do calendário não são persistidos como uma extensão.

## Migrações

- `0188_entitlement_admin_actions`: tabela, índices e constraints gerados pelo comando oficial.
- `0189_entitlement_admin_action_guards`: migração customizada oficial com imutabilidade, conferência do estado real, exclusão e continuidade dos registros administrativos.
- Sem backfill: não converter mudanças antigas de versão em decisões humanas presumidas. O ensaio de Members aplica agora suas 190 migrações reais.
- A geração oficial não produziu diferenças e preservou hashes, journals e snapshots nos cinco proprietários: Multiplayer, Members, Hub, Funil e Payments. Nenhuma migração histórica foi reescrita.

## Evidência

- PostgreSQL e HTTP reais em ambiente descartável: **51 testes passaram, zero falhas**, 290 asserções, oito arquivos. Incluem os testes anteriores de compra, fonte, projeção, política e HTTP, além de nove cenários administrativos.
- Duas conexões registram as duas alterações concorrentes sem perder intenção nem encurtar a maior extensão. A fonte original continua sendo a compra real.
- Revogação repetida produz registros explícitos; `expireLapsed` não produz ação administrativa fictícia. Estender uma revogada reativa deliberadamente e conserva os estados exatos.
- Falha na inserção real do registro por trigger controlada reverte status e versão, e a nova tentativa conclui o conjunto. SQL não consegue alterar, apagar ou inventar o estado resultante de um registro.
- A rota privada foi exercitada em listener loopback: ator ausente é recusado sem alterar acesso, papel insuficiente recebe 403 e o ator confiável acompanha a ação gravada. O teste cobre a fronteira interna de Members, não uma autenticação JWT real no Gateway.
- Relógio em retrocesso e conta cercada por exclusão não produzem nova alteração ou registro.
- Regressão direcionada anterior: **49 testes passaram**, 162 asserções, no Admin e no motor de concessão.
- Regressão ampliada de Members: **2.816 passaram, 834 pulados e zero falhas**, 21.902 asserções, 422 arquivos. Os gates pulados não foram contados como SQL executado.
- Typecheck completo de Members aprovado com o orçamento existente de 8 GiB; Biome conferiu os 11 arquivos próprios e `git diff --check` está limpo.

Recibos em `.cache/mp13-admin-*.log`. Os dados e atores dos ensaios são controlados e existem apenas no banco descartável.

## Trabalho seguinte

Estes registros ainda precisam participar da precedência da autoridade e da projeção de hospedagem, preservando concessões manuais e licenças independentes. Registrar uma ação não altera, por si só, a interpretação financeira de uma fonte. A proteção de todos os writers antigos e síncronos continua obrigatória; não substituir esse trabalho por inferência de status ou versão. O evento financeiro novo continua respondendo 503 até o consumidor completo estar pronto.
