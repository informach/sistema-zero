# Migração de identidade familiar — ferramenta e operação

Este roteiro cobre a preservação das relações existentes no Auth. A implantação da fase 1 ainda exige a migração dos direitos em Members, a qualificação do produto completo e os demais controles de P1-20/P1-21. A ferramenta não foi aplicada aos dados reais de staging ou produção.

## Contrato da preservação

O perfil conserva seu UUID e o proprietário legado como referência histórica. A migração cria a família durável e a associação administrativa do proprietário existente, registra a autoridade pelo método `legacy_owner_record`, conserva `acceptedAt=null` e preenche a custódia familiar. Consentimentos opcionais continuam exigindo decisões próprias; preservar cadastro não constitui aceite de convite ou aferição etária nova. O histórico financeiro permanece associado aos seus documentos e pagadores.

`family_identity_backfill_runs` guarda a versão da política, comando, hash e tamanho da coorte. `family_identity_backfill_items` congela os perfis e proprietários observados, com resultado e momento por item. A migration gerada é `0034_cold_hydra`. Os itens conservam referências históricas sem FK destrutiva para usuário/perfil.

O inventário padrão abre transação PostgreSQL `READ ONLY`, sem execução ou checkpoint. Seus números representam cadastro explícito, legado a avaliar e proprietário indisponível; não representam aprovação antecipada da guarda.

A criação da execução congela os itens existentes em uma transação. A mesma chave e seleção retomam a mesma coorte; alterar a seleção com a mesma chave é conflito. Perfis criados depois da captura entram somente em outra execução. Cada avanço processa um item com checkpoint na mesma transação: run → trava do proprietário → perfil. Uma falha na persistência desfaz também família, guarda e custódia daquele item. A unidade anterior já confirmada permanece retomável.

## Estados e regularização

| Resultado do item | Significado | Encaminhamento |
|---|---|---|
| `pending` | Ainda não processado; erro inesperado mantém este estado por rollback | Corrigir a causa e retomar a mesma execução |
| `preserved` | Relação legada preservada atomicamente | Comparar com o inventário e os direitos antes do corte |
| `already_canonical` | Custódia já explícita, conservada sem remigração | Validar o fluxo e a autoridade atuais na homologação |
| `needs_review` | Proprietário indisponível/alterado, perfil removido ou conflito de família | Regularizar por procedimento verificado; manter o registro do motivo |

Guardião retirado, prova vencida ou outro principal ativo não são reativados nem substituídos. Um conflito conhecido recebe `family_conflict` e permite avançar ao próximo item. O SAVEPOINT desfaz uma família que tenha sido criada antes da detecção de conflito. Perfil removido depois da captura não é reconstruído.

O estado da execução é `running` enquanto há pendências. Ao concluir o processamento, passa a `completed` ou `needs_review`. `completed` confirma apenas a coorte processada; não valida por si só todos os consentimentos, fontes de acesso, casos de custódia já explícita ou a prontidão da plataforma.

## Comandos

Executar de `packages/auth`, usando a conexão fornecida pelo ambiente e sem imprimir variáveis de credenciais. O alvo remoto deve coincidir com `RAILWAY_ENVIRONMENT_NAME`. A ferramenta recusa declarar staging dentro do ambiente de produção. O alvo local exige endereço de loopback fora do Railway.

Inventário somente de leitura:

```text
bun run db:backfill-family-identity --environment staging --dry-run
```

Aplicação em lote, depois da qualificação e conferência do ambiente:

```text
bun run db:backfill-family-identity --environment staging --apply --run-id <UUID-da-execucao> --limit 50
```

Repetir o mesmo comando para retomar. `--profiles <UUID1,UUID2>` permite coorte delimitada, com até mil perfis; repetir a mesma seleção. A captura completa aceita até cem mil perfis, inseridos em blocos dentro da mesma transação. Cada invocação processa no máximo o limite informado: padrão cinquenta, máximo duzentos. Não há HTTP externo sob trava.

A saída contém resumo, chave da execução e contadores, sem nomes/e-mails/credenciais. Falha técnica retorna código de saída 1; execução que exige revisão retorna 2. Códigos de configuração são sanitizados antes da saída. Misturar `--apply` e `--dry-run` é erro.

## Sequência de implantação

1. Qualificar migrations e rotinas em banco descartável; confirmar aplicação da expansão no ambiente alvo e registrar o inventário de leitura com horário/hash.
2. Conferir backup e restauração ensaiada; delimitar a coorte e manter o identificador da execução no registro operacional.
3. Aplicar em staging e comparar IDs, proprietários legados, guardiões, custódia, admissão, estudo e referências de direitos. Resolver os casos de revisão por autoridade verificada, sem edição em massa que simule consentimento.
4. Provar fluxo completo com família e segundo responsável, revogação em sessão aberta, remoção adulta preservando criança, compra sem perfil e fontes independentes. O protocolo novo de remoção e a migração de direitos ainda estão em implementação.
5. No corte final, coordenar os escritores antigos e repetir a conferência dos perfis criados depois da primeira captura. Custódia nula em perfil no escopo exige tratamento antes de trocar os guards; terminar uma coorte antiga não autoriza ignorar a população posterior.
6. Registrar a qualificação comercial, financeira, de conteúdo, visual e operacional exigida pela fase. Produção é uma execução posterior no ambiente declarado, sem reaproveitar identificadores de execução de outro banco como prova.

Interromper a execução entre lotes conserva o checkpoint. Retomar usa a mesma chave; resolver uma responsabilidade por processo verificado pode exigir uma nova coorte, preservando o histórico da anterior. Recuperação não consiste em apagar guardiões ou voltar custódia para nulo. Rollback de aplicação precisa respeitar os dados canônicos já criados e as revogações efetivadas. A autorização de operação deve continuar atual durante a recuperação.

As tabelas e relatórios possuem identificadores pessoais pseudônimos. Acesso é de manutenção autorizada; retenção, exportação e descarte seguem os controles de P1-20. Nenhum endpoint público permite editar a coorte ou seus resultados.

## Evidência

A suíte familiar PostgreSQL passou com 58 testes e 257 verificações, incluindo onze casos de migração/CLI e as regressões anteriores. Provas: coorte congelada, duas execuções concorrentes, retomada em outro processo, checkpoint que falha com rollback real, guarda revogada, outro principal, prova vencida, proprietário alterado/indisponível, perfil removido e modo somente leitura. A revisão independente encontrou o bloqueio da fila por outro principal; a regressão falhou com `23505` antes da correção e passou após a classificação como conflito de domínio.
