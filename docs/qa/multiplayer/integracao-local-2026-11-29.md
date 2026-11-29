# Multiplayer: integração local do primeiro lote

Data: 29/11/2026. Escopo: MP-01, MP-02 e MP-03. Nenhuma publicação remota ou alteração de produção foi realizada.

## Commits aplicados à staging local

| Implementação | Staging local | Conteúdo |
| --- | --- | --- |
| `57993dc5f` | `be6f1d515` | MP-01: dependências, toolchain e qualificação real. |
| `5273b3e31` | `fc33576a7` | Evidência MP-01 e identidade Kids. |
| `718bcd10a`, reaplicado como `28f0e53c3` na branch atualizada | `d1b3ee011` | Composição, lifecycle e protocolo. |
| `c1bd50e08` | `4f3e479e6` | Hidratação verificada por cenário, com a mesma cobertura de campos. |
| `52a17f334` | `87afafd1c` | Autorização por composição, corpus e lifecycle compatível. |
| `16da8c835` | `7c4b28d82` | Referências indiretas, código não verificável e consentimento de rede. |
| `f60751a76` | `65e225769` | Aceite MP-02/03 e atualização das tarefas. |

## Verificações depois da integração

- Core: 33 testes direcionados aprovados, zero falhas, e typecheck aprovado.
- Estúdio: 55 testes direcionados aprovados, zero falhas, incluindo o processo isolado de consentimento. Os seis casos internos de consentimento também passaram.
- Arquivos novos de Multiplayer e inspeção de referências idênticos aos da implementação verificada.
- Verificador do plano: 64 tarefas, 11 documentos, 48 links locais válidos e nenhuma dependência circular.
- Os três arquivos rastreados com alterações de outras frentes mantiveram os mesmos hashes. Todos os caminhos de trabalho que já estavam pendentes continuaram presentes. Nenhum deles foi incluído nos commits deste lote.

A primeira tentativa de executar testes de Core e Estúdio a partir da raiz não carregou o DOM do `bunfig` do Estúdio. Ela não conta como aprovação. A repetição pelo diretório de cada pacote passou sem alteração do código.

## Base de verificação e continuidade

A implementação segue na branch `feat/multiplayer-completo-20261129`, no worktree `C:/Users/tocha/projects/sistema-zero-multiplayer-20261129`, baseado na staging publicada `4cec49a5c`. Nessa cópia passaram o Core completo (4.598 testes), o Estúdio completo (1.013 arquivos em 183 processos isolados), ambos os typechecks e os checks dos arquivos alterados. Ver [MP-02](MP-02.md) e [MP-03](MP-03.md).

A staging local compartilhada preserva a sua linha de base anterior. Ela já apresentava referências a `MoldaLessonBlock` e `ArtSlotAssetKind` sem os respectivos contratos de Core, que existem na staging publicada. O teste de tipos completo desse checkout anterior não é declarado aprovado por este lote. A reconciliação das demais frentes e o CI integrado continuam necessários antes de publicar a árvore compartilhada. Não acrescentar tipos substitutos para apenas esconder essa divergência.

O próximo entregável é MP-04, regras declarativas e cálculo de orçamento. As tarefas MP-04 a MP-64 permanecem pendentes. Multiplayer ainda não é instalável pelo usuário e não há salas de usuários liberadas. As novas interfaces deverão herdar a identidade Kids já definida no plano.
