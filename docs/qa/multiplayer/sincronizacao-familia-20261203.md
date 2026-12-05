# Multiplayer: conferência remota e revisão Família, 03/12/2026

Estado: proposta e plano revisados; integração de código ainda não executada. Sem push, merge, deploy, envio de mensagem ou banco compartilhado.

## Fontes verificadas

- HTML indicado pela dona em Downloads e [cópia versionada no remoto](../../propostas/sistema-zero-familia-2026-12-03/index.html): texto idêntico após normalizar CRLF/LF. A pasta inteira foi materializada de `10b760a47`, sem editar HTML, imagens ou decisões preservadas.
- Primeira busca de `origin/staging`: `10b760a47eb8247f2671b9beed2f3877019c26d9`.
- Segunda busca: `6600156b856143d4dd6c2f8ddf76721650d2f473`.
- Código Multiplayer preservado: `f03e086ae4d0d4c30ecc14247de59d2a2b6bce46`.
- [Recibo com hashes e conflitos](sincronizacao-familia-20261203.json).

## Mudanças remotas conferidas por conteúdo e histórico

| Commit | Mudança relevante para o plano |
| --- | --- |
| `f5c83df5d` | Repasse do modelo por sujeito, proposta consolidada e manifestos de trabalho ainda sem aceite integrado. |
| `47ebf74fd` | Retirada de telas de instituições das experiências. |
| `448d00eb4` | Portadores de sessão do responsável, confirmação de identidade recente e fronteira de headers no Gateway. |
| `6901da5a2` | Identidade visual de Família, Kids e Escola. |
| `d25b29ac1` | Renomeação de `packages/community` para `packages/familia`, sem alteração de conteúdo nesse commit. |
| `1cffb5b3a` | Atualização de nome do pacote, scripts, caminhos e CI para Família. |
| `6600156b8` | Entrada do funil com Família/Kids e retirada da página pública do código institucional. |

Também foram lidos os contratos remotos `LearningSubjectSchema`, `StudioRuntimeSubjectSchema`, `GuardianSubjectContextRequestSchema` e a regra de portadores de sessão. Esses artefatos delimitam as integrações; a leitura não prova o funcionamento de toda a frente remota. O repasse registra pendências reais de P1-02/03/05/09/10/11/14 e não é tratado como homologação.

## Ensaio de integração

`git merge-tree --write-tree --name-only f03e086ae 6600156b8` retornou conflito, sem modificar índice ou worktree de trabalho. Foram 104 caminhos conflitantes, 50 em migrations ou metadados. Não foi executado `git pull`, merge real ou seleção global de um dos lados.

A integração exigirá checkout próprio, revisão por domínio, preservação do modelo atual por sujeito e conferência dos journals. Não renumerar migrations nem editar snapshots/`when` para ocultar a divergência. O histórico local do Multiplayer permanece íntegro e suas provas continuam ligadas à base antiga.

## Resultado documental

A [adequação normativa](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md) atualiza os treze documentos do plano, contando o principal, e as três especificações de produto. Mantém 64 tarefas e os dez motores. Reabre a adequação das MP-09 a MP-13, preservando seus aceites históricos; MP-01 a MP-08 e MP-29 conservam nove aceites técnicos. MP-30 a MP-38 continuam sendo a prioridade de conclusão, com os pré-requisitos reais.

Após explicação dos prazos, a dona confirmou continuar com Multiplayer até T e individual até T + 12 meses de calendário. Edição de trabalho iniciado até T + 30 dias e consulta/exportação até T + 90 dias são capacidades separadas. Retenção não substitui nenhuma dessas autorizações.

O verificador documental anterior tinha expectativa desatualizada de onze documentos e já recebia doze antes desta revisão. A expectativa passa a treze com o novo documento 11. A prova verifica as 64 tarefas únicas, referências locais e dependências sem ciclo; não qualifica código, SQL ou produção.

Conferência executada com Bun 1.3.11: `bun --no-env-file test scripts/multiplayer/verify-plan-contracts.test.ts` aprovou um teste e quatro asserções. `bun --no-env-file scripts/multiplayer/verify-plan-contracts.ts` encontrou 64 tarefas, treze documentos, 170 referências locais e nenhuma falha. Formatação, hashes da fonte, ativos relativos e diff são conferidos no fechamento documental. Nenhuma suíte do produto novo é declarada aprovada por esses comandos.
