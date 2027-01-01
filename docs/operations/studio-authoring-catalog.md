# Catálogo do Estúdio no Members

O catálogo aprovado contém os manifestos e as permissões das releases. Não contém tokens nem
origens dos serviços. O catálogo com duas releases excede os 32.768 bytes aceitos em uma variável
do Railway. Em staging e produção, ele acompanha o código da imagem; a variável
`STUDIO_AUTHORING_POLICY_SHA256` seleciona o arquivo por SHA-256 dos bytes completos.

Os arquivos ficam em `packages/members/src/infrastructure/config/studio-authoring-catalogs/`.
O Dockerfile já copia essa árvore de fontes. Não é necessário copiar docs, caches ou provas para
a imagem. O Members verifica tamanho, hash, schema, manifestos e consistência do catálogo antes
de abrir conexões. Arquivo ausente ou inválido interrompe o boot. Não há download nem fallback.

## Preparar uma revisão

1. Gere e revise o catálogo pelo plano canônico de promoção Python, preservando as releases
   necessárias para projetos salvos. Empacotar um arquivo não qualifica um runtime.
2. Formate o JSON antes de empacotar. A partir da raiz, execute:

   ```sh
   bun packages/members/scripts/package-studio-authoring-policy.ts caminho/catalogo.json
   bun test packages/members/tests/unit/studio-policy-configuration.test.ts
   ```

3. Versione o arquivo produzido e revise suas diferenças. Não renomeie nem edite um arquivo
   depois de calcular o hash. Uma alteração produz outro arquivo. O teste confere todos os
   arquivos distribuídos, inclusive os mantidos para rollback.
4. Integre e implante o código com o novo arquivo, mantendo a configuração atual até o serviço
   concluir a atualização. Confirme o SHA da aplicação e a presença do arquivo na imagem.

## Ativar e voltar

`STUDIO_AUTHORING_POLICY_JSON` continua disponível para configurações locais e implantações
existentes. As duas origens são mutuamente exclusivas: configurar JSON e SHA256 juntos falha.
Ausência de ambas preserva o comportamento JavaScript sem catálogo Python.

Após a qualificação do runtime e sem uma onda concorrente de deploy:

1. Confira o plano aprovado e leia as variáveis atuais sem registrar credenciais.
2. Com `variable set --skip-deploys`, configure juntos o SHA256 e `STUDIO_RUNTIME_HOSTS_JSON`
   do mesmo plano. Releia e confira os valores. A CLI não oferece `--skip-deploys` em
   `variable delete`: remova `STUDIO_AUTHORING_POLICY_JSON` **por último**, quando essa remoção
   já puder disparar o deploy da configuração final coerente. Não reinicie no estado intermediário.
3. Releia as três variáveis e acompanhe o deployment disparado. Se a remoção não iniciar um,
   faça o redeploy do Members. Aguarde a saúde da nova instância e confirme o ambiente realmente
   carregado. Verifique descoberta, abertura de projeto existente e execução na release nova.
4. Para rollback, restaure o conjunto completo de política e hosts anteriores, com a mesma
   supressão de deploys intermediários, releia e reinicie. Não deixe os hosts de uma release que
   não existe no catálogo selecionado.

O seletor não altera direitos por conta, conquistas, privilégios de admin ou curadoria de aulas.
É somente a origem da configuração de implantação. Revogar uma release ou excluir seu arquivo
é uma decisão separada: não faça isso para reduzir tamanho de variável.

## Catálogos empacotados

A [publicação de staging](https://github.com/informach/sistema-zero/actions/runs/53056664981)
usou a imagem do Worker `53044830217` com MP-44 e confirmou o rollout em 01/01/2027 UTC.
A candidata de SDK descrita abaixo produz os mesmos bytes de Python. O [recibo](../qa/multiplayer/RELEASE-PGZERO-20261231.md)
distingue a preparação da implantação efetiva.

- **Release Python de staging com o redesenho do Pygame Zero na sala (31/12/2026, MP-40)**. A
  política `78711debd458a921c8e3ccd8c4a34830cfbc3473f4786d409265dfc93ddc9d78`
  declara a versão `2026-12-31-multiplayer-pgzero-1` (manifesto `3d9d41cc…`), com os mesmos cinco
  motores do Multiplayer, sobre a distribuição
  `dec5ba6b87e1119fececad668f943d63f8697dfe2f23a625fca7358bc8788993`, que leva o conserto do
  [redesenho do Pygame Zero](../qa/multiplayer/PGZERO-REDESENHO-20261231.md). O Worker usa o seletor
  `2b3a6dd0f2b993990ebef8aea0b23e8aec86deeb04954c8e8d8c262a062d528c`. Mantenha os treze hosts para
  abrir também os projetos salvos com as doze versões anteriores. A política anterior é
  `0b3c18bbeba54fb0d53ac0f3ee5750bfa68dd7532003e8cd01337a4c708fe572` (a da
  `2026-12-29-multiplayer-escola-1`, seletor `35900195…`). A produção não muda. Consulte o
  [recibo com a ativação e a reversão](../qa/multiplayer/RELEASE-PGZERO-20261231.md), a
  [imagem](https://github.com/informach/sistema-zero/actions/runs/53044958473), os
  [cenários](https://github.com/informach/sistema-zero/actions/runs/53048818013) e o
  [plano de staging](https://github.com/informach/sistema-zero/actions/runs/53048865482). A
  primeira candidata da mesma versão, com os mesmos seletor e política, usava a
  [imagem 53039523687](https://github.com/informach/sistema-zero/actions/runs/53039523687)
  (`5db653acf6`, sem o MP-44) e o
  [plano 53042985062](https://github.com/informach/sistema-zero/actions/runs/53042985062); a
  imagem fixada passou a ser a que contém o MP-44, para um deploy só do Worker levar os dois.

- **Release Python de staging com o SDK de 28/12/2026 (MP-22)**. A política
  `d03d85039b6e6402f6ef2dbf1ccbabffaf7a4c90a8ae9b8e85d974197cb78665`
  declara a versão `2026-12-28-multiplayer-sdk-1`, com os mesmos cinco motores do Multiplayer
  (Turtle, Pygame Zero, pygame-ce, Raylib 2D e Raylib 3D) sobre a distribuição
  `a2885bf484bf86e03b22d97f4d3d71198904ec152d98cc48c7b4245ccf236a08`. O Worker usa o seletor
  `a070f74ed4502d3ff68e69304cb9c62574348384fb912302e3a68310cd0795f3`.
  Mantenha os onze hosts para abrir também os projetos salvos com as dez versões anteriores.
  A política anterior é `8320724a3bed1a7421bdad769b134b0f84725073e68eecf2dfc9c89480240a88`.
  Consulte o [recibo com a ativação e a reversão](../qa/multiplayer/MP-22-RELEASE-STAGING-20261228.md),
  a [imagem](https://github.com/informach/sistema-zero/actions/runs/52375807743) e o
  [plano de staging](https://github.com/informach/sistema-zero/actions/runs/52402824992).

- **Raylib 2D e 3D, pygame-ce, Pygame Zero e Turtle online em staging (24/12/2026)**. A política
  `8320724a3bed1a7421bdad769b134b0f84725073e68eecf2dfc9c89480240a88`
  inclui os 47 blocos de Multiplayer da versão `2026-12-24-multiplayer-raylib-1`. O Worker usa
  o seletor `b41386a9ab03b93c07682e3b11288e5f9ff45277c822230e4d07d04e441b750f`.
  Mantenha os dez hosts para abrir também os projetos salvos com as versões anteriores.
  A política anterior é `b3887a78f6af5deaa3a2ce552670b9eab9f5f76d3de2b01b782c733e19d3104f`.
  Consulte o [roteiro de ativação e reversão](../plans/evidencias/2026-12-22-python-multiplayer/README.md),
  a [imagem](https://github.com/informach/sistema-zero/actions/runs/51509846580),
  os [cenários](https://github.com/informach/sistema-zero/actions/runs/51513439188) e o
  [plano de staging](https://github.com/informach/sistema-zero/actions/runs/51542058451).

- **pygame-ce, Pygame Zero e Turtle online em staging (23/12/2026)**. A política
  `b3887a78f6af5deaa3a2ce552670b9eab9f5f76d3de2b01b782c733e19d3104f`
  inclui os 47 blocos de Multiplayer da versão `2026-12-23-multiplayer-pygame-1`. O Worker usa
  o seletor `c15d61719f4c18463542ed6e32fdd02abd17f2325fc6db0e8d4c67d7b08e7acb`.
  Mantenha os nove hosts para abrir também os projetos salvos com as versões anteriores.
  A política anterior é `0e98dc50150533c005a61567b929f9633d1fee84a6005be9f5e65e317f4330f2`.
  Consulte o [roteiro de ativação e reversão](../plans/evidencias/2026-12-22-python-multiplayer/README.md),
  a [imagem](https://github.com/informach/sistema-zero/actions/runs/51398467351),
  os [cenários](https://github.com/informach/sistema-zero/actions/runs/51411472350) e o
  [plano de staging](https://github.com/informach/sistema-zero/actions/runs/51403556274).

- **Candidata anterior de Pygame Zero e Turtle, substituída antes da ativação (23/12/2026)**. A política
  `d3de71b2f163b816a244a9dfdf36f4656e183c9a0104ed220686b62fdbeb00aa`
  inclui os 47 blocos de Multiplayer da versão `2026-12-23-multiplayer-pgzero-1`. O Worker usa
  o seletor `4872ffe9231c4419fa0a60757c8dfe8c48f5e819a0ab50ec59306b82ff87614d`.
  Mantenha os nove hosts para abrir também os projetos salvos com as versões anteriores.
  A política anterior é `0e98dc50150533c005a61567b929f9633d1fee84a6005be9f5e65e317f4330f2`.
  Consulte o [roteiro de ativação e reversão](../plans/evidencias/2026-12-22-python-multiplayer/README.md),
  a [imagem](https://github.com/informach/sistema-zero/actions/runs/51347902010),
  os [cenários](https://github.com/informach/sistema-zero/actions/runs/51352521504) e o
  [plano de staging](https://github.com/informach/sistema-zero/actions/runs/51352581795).

- **Turtle online em staging (22/12/2026)**. A política
  `0e98dc50150533c005a61567b929f9633d1fee84a6005be9f5e65e317f4330f2`
  inclui os 47 blocos de Multiplayer da versão `2026-12-22-multiplayer-1`. O Worker usa
  o seletor `d114555304c2fda9c4a3976e5abff67c9dcbcf86da603c138022143ea799ae3c`.
  Mantenha os oito hosts para abrir também os projetos salvos com `2026-12-12-objectives-1`.
  A política anterior é `fb64348b44f6c0e23b840829e9345e1474482b4d7594d3531122e1b4c3d4dafc`.
  Consulte o [roteiro de ativação e reversão](../plans/evidencias/2026-12-22-python-multiplayer/README.md),
  a [imagem](https://github.com/informach/sistema-zero/actions/runs/51138997704),
  os [cenários](https://github.com/informach/sistema-zero/actions/runs/51145416245) e o
  [plano de staging](https://github.com/informach/sistema-zero/actions/runs/51145425325).

- **Áreas do projeto no Python + regiões do Raylib 3D (22/11/2026; ATIVO no staging desde
  23/11/2026, produção não):**
  `01c079c1b34563d23b93c57d4ad88eb3b932fd5de75ef699675d254ec6729eee`, 191.810 bytes. Release
  nova `2026-11-22-areas-1` (manifesto `c74c1500…`, distribuição Linux `f3b6ef00…`), ativa; a
  `2026-11-20-pinta-cenarios-6` vira `retired`. Cinco blocos novos (`sz_py_turtle_every` e os
  quatro de cenário do Raylib 3D). Baseline: o catálogo `12220f13…` e o seletor de staging
  `fa8847d2…` da release do Pinta. Seletor novo do Worker de staging: `1dd32fdc…`. Plano,
  entrada e roteiro: `docs/plans/evidencias/2026-11-22-python-areas-motor/`.
- Gere o arquivo como os anteriores: `canonicalJson` de `configuration.members`, depois
  `JSON.stringify(…, null, 2)` e o biome. Do JSON compacto o biome deixa objetos curtos numa
  linha só, e os bytes (o hash) mudam.

- Catálogo após conciliação das extensões JavaScript e Python: `3cbc366dcb213c5f26d996aef7898e0a1d47bce340fe501539982fcd33f3231d`.
- Tamanho: 79.822 bytes formatados.
- Conteúdo igual a `configuration.members` dos planos integrados R1 de staging e produção.
- Release nova: `2026-10-25-integrated-games-1`, com Turtle, Pygame Zero, Pygame-ce e Raylib 2D/3D.
- Distribuição: `ecb8756beb4b6b0450aa3fdb5ffc9ec70a53d16f72a8ec4d264477e99de47735`.
- A release `2026-10-22-visual-games-3` é mantida como `retired`; seus manifestos não mudam.
- Empacotamento não significa ativação: o seletor só muda após a qualificação e o deploy da imagem.

O plano canônico também permite concluir uma implantação interrompida: se Worker e Members
divergem apenas entre `active` e `retired` para a mesma identidade imutável do perfil substituído,
uma nova release pode retirar essa versão nas duas autoridades. O plano registra o estado real
anterior sem reescrevê-lo. A configuração final continua exigindo estados iguais. Divergências
envolvendo `revoked`, outro perfil, identidade ou conteúdo são recusadas; repetir uma versão
retirada não a reativa.

Catálogos anteriores, preservados como artefatos de histórico (não selecionados automaticamente):

- Pygame antes da conciliação: `2747a0372378b1bf6768796e11b9b261625aa6a5cebac0bfff6c18778fffff5f`,
  80.597 bytes; release `2026-10-25-pygame-1`, distribuição `74b006e5…`. Não qualifica o motor
  resultante da conciliação com as revisões locais.

- SHA256: `88a14e73605fa5b3ddaee7344c35b3571db8bba7cd9d1e7722856e356430e6c7`.
- Tamanho: 74.491 bytes formatados; o JSON compacto tinha 51.612 bytes.
- Conteúdo igual ao campo `configuration.members` dos planos R4 de staging e produção.
- Inclui as duas releases; a nova é `2026-10-25-raylib-1`.
- Provas locais do carregador não substituem CI, implantação ou a aceitação pelas interfaces.
