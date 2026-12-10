# MP-10: autoria e inventário

Código qualificado: `a21d616c6`. Etapa implementada e revisada no worktree isolado. A integração local é registrada separadamente. Não houve push, deploy ou alteração de dados de produção. O resolver sozinho não autoriza execução nem abre salas; será consumido por MP-11 e pelas autorizações seguintes.

## Comportamento

Os recibos novos do member-shell preservam conta e espécie de identidade. O hash do dono conserva os bytes do protocolo anterior, com vetor SHA-256 fixo em teste. Recibos antigos continuam legíveis para limpeza, sem classificação financeira inferida. A coluna nullable do Hub recebe a espécie somente em reservas novas. Reenvio e finalização não completam o legado.

A consulta interna exige HMAC do corpo e caminho. Lê reserva, postagem, autor, conta, público e espaço em uma transação somente de leitura. Recusa duplicidade entre públicos, identidade desconhecida, conteúdo oculto e escopo indisponível. Um espaço desconhecido não vira público por fallback. A resposta não contém nomes e recebe `private, no-store`.

Members revalida essa origem, a propriedade atual do perfil no Auth e a revisão exata no serviço privado de publicação. Identidade de conta não vira perfil, mesmo existindo um perfil novo com o mesmo UUID. Vínculo salvo não substitui revalidação. A consulta de evidência foi separada da persistência; o inventário não recebe uma porta de escrita fictícia. Não há concessão de matrícula ou hospedagem neste fluxo.

O repositório serializa por conta, perfil e publicação, confere todas as linhas incompatíveis e grava vínculo e outbox na mesma transação. Nova revisão avança a versão por publicação; reenvio conserva recibo e versão. O hash exclui a revisão ativa e a versão mutável da publicação, preservando o recibo de uma revisão anterior válida.

## Inventário operacional

Executar `bun --no-env-file scripts/multiplayer/inventory-publications.ts` com oito variáveis explícitas:

- `MP_INVENTORY_HUB_DATABASE_URL` e `MP_INVENTORY_OUTPUT_DIRECTORY`;
- `MP_INVENTORY_HUB_URL` e `MP_INVENTORY_HUB_HMAC_SECRET`;
- `MP_INVENTORY_AUTH_URL` e `MP_INVENTORY_AUTH_TOKEN`;
- `MP_INVENTORY_RUNTIME_URL` e `MP_INVENTORY_RUNTIME_TOKEN`.

Usar credencial SQL com SELECT. Não existe fallback para `DATABASE_URL` ou token de outra aplicação. O comando não aplica migração nem escreve no banco. Percorre reservas e postagens sem reserva com cursor e páginas limitadas em transações READ ONLY. A leitura da espécie pelo JSON da linha funciona antes da expansão. Dados sem prova ficam não resolvidos; não são vinculados por nome ou identificador homônimo.

Metadados observados são comparados às autoridades atuais. Mudança detectada durante a leitura impede classificá-los como verificados. Cada revisão é conferida pelas três autoridades, sem baixar código ou artefatos do jogo. JSON e CSV usam criação exclusiva, hash canônico e identificador único da execução. O CSV protege fórmulas em identificadores inválidos. O relatório declara consistência por página e autoridades atuais, não um snapshot distribuído instantâneo. Limite excedido interrompe a emissão de relatório completo. Escrita futura sobre legado exige plano aprovado, hash do inventário e revalidação das fontes; não existe backfill financeiro automático.

O inventário foi exercitado com serviços reais e dados sintéticos em infraestrutura descartável. Os arquivos `MP-10-inventario-local.json` e `.csv` são exemplos desse ensaio, não dados de staging ou produção. Hash: `0b87eb6db896f04be32474b75985195962b55bdf22ef8897d1260a7602d9bd39`; duas publicações, uma com evidência e uma legada sem resolução. A coleta dos ambientes publicados pertence à ativação, depois de disponibilizar leitores internos e credenciais, e não pode ser substituída pelo exemplo.

## Verificação e revisão

- Fundação: **105 testes, 49.643 asserções, zero falhas**, 20 arquivos. SQL real, Worker de produção em workerd/R2 nativo, Auth e Hub por HTTP, kernel, previsão e lifecycle de migrações.
- Proveniência: cinco casos; HMAC ausente/adulterado, duplicidade no mesmo público e entre Kids/adulto, conteúdo oculto e espaço desconhecido.
- Vínculo: seis casos. Duas instâncias com pools independentes no mesmo processo produziram um recibo/evento; não substitui a prova de duas réplicas de MP-17. Nova revisão preservou o recibo histórico. Perfil arquivado, troca de família, dono divergente no R2 e espécie ausente foram recusados. Falha SQL na outbox desfez vínculo/evento, permitindo repetir após retirar a falha. Zero matrículas criadas.
- Inventário: três casos; paginação, posts sem reserva, leitura pré-expansão, hash repetível, ausência de escrita, arquivos exclusivos e proteção do CSV.
- Hub: **309 aprovados, 12 ignorados, zero falhas**, 1.516 asserções. Os ignorados exigem bancos auxiliares próprios de moderação e seed; não são declarados aprovados. A expectativa antiga do teste Python agora respeita `Criador(a)` sem autoridade atual de identidade, sem alterar a política de produção.
- Recibos, limpeza e gateway Auth: **25 testes, 116 asserções, zero falhas**. Rota existente de propriedade após extração: **um teste, sete asserções, zero falhas**.
- Core: **66 testes, 605 asserções, zero falhas** nos contratos Multiplayer. Typechecks completos Core, Hub e Multiplayer passaram. Multiplayer verifica servidor sem DOM e testes com os tipos exigidos pelos contratos de conteúdo. Typecheck focado dos arquivos Members passou.
- Biome: 51 arquivos sem erros; diff sem whitespace inválido. Geração Multiplayer/Members/Hub sem diff, hashes preservados e journals/snapshots válidos. Plano com 64 tarefas, sem links quebrados ou ciclos.

A limitação registrada em MP-09 permanece: o typecheck completo de Members excede heap de 6 GiB também na contraprova com schema anterior. Não foi desligado nem declarado aprovado. Os arquivos alterados têm checagem focada e integração executada.

## Migrações e continuidade

Hub: `0030_studio_author_identity` e `0031_studio_publication_inventory`; Members: `0182_studio_publication_binding_versions`. Geradas pelos scripts dos donos, sem edição manual de SQL gerado. Expandir Hub antes dos escritores. Antes de aplicar, conferir unicidade publicação/versão e orçamento de lock/tamanho dos índices. Duplicidade impede aplicar, sem renumerar autoria automaticamente. Reversão da aplicação conserva as expansões aditivas.

Auth mudou somente extração da rota e helper de teste. O rig instala até `0028_institution_links`. Nunca promover `0030_institution_source_authority_cutover`, exclusivo de staging, como dependência deste trabalho. A `0030` de Hub pertence a outro serviço/journal.

Mudança de autoria ou escopo de vínculo existente falha fechado. MP-27 precisa tratar mudança legítima de visibilidade/escopo com recibo e versão próprios. MP-17 exige revisão ativa para uma sala nova, embora uma revisão histórica possa continuar legível para restauração. MP-09 permanece aberto até terminar o rig integrado de HTTP, direitos e salas de MP-10 a MP-18.
