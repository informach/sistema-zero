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

O próximo entregável é MP-05, núcleo de simulação 2D. As tarefas MP-05 a MP-64 permanecem pendentes. Multiplayer ainda não é instalável pelo usuário e não há salas de usuários liberadas. As novas interfaces deverão herdar a identidade Kids já definida no plano.

## Integração de MP-04

Entrega verificada `6515fdfbd`, integrada à staging local como `7b0a36a6c`. O relatório [MP-04](MP-04.md) contém a evidência completa na base publicada: Core com 4.616 testes, typechecks Core/Studio/simulação, contratos nos três hosts e builds reproduzíveis.

Na árvore compartilhada passaram 65 testes direcionados, 770 asserções, o `gen:bindings --check` e o typecheck de Core. A primeira tentativa detectou a ausência do novo link de workspace do Core em `multiplayer-sim`; a instalação congelada, com scripts desativados, criou esse link. Nenhum código ou contrato foi alterado para contornar o preparo das dependências.

Os três arquivos rastreados de outras frentes mantiveram os hashes anteriores. Os 26 caminhos que já estavam pendentes continuaram presentes. O índice estava livre antes do cherry-pick; não houve stash, reset, inclusão de arquivos de outras frentes nem merge integral da staging publicada.

Esta integração continua sem publicação remota ou deploy. A ressalva acima sobre os contratos ausentes de Molda no checkout compartilhado permanece válida.

## Preparação de MP-05 e correção de precisão

`4ab50ca98` foi integrado como `08287e33f`: codec tipado e contagem da largura dos argumentos, preservando IDs/gerações de 32 bits. `2943f24da` foi integrado como `9d231aa9a`: qualificação da restauração física com Postcard e registro das condições ainda pendentes de MP-05. Nenhuma caixa de aceite integrado de MP-05 foi marcada.

A árvore isolada passou em 4.627 testes do Core, nos typechecks Core/Studio/simulação, no build reproduzível, nos testes Rust/Python e na integração direcionada do Studio. O [progresso de MP-05](MP-05-progresso.md) distingue o teste físico nativo da sessão WASM ainda não implementada.

Após os dois cherry-picks, a staging local passou em 76 testes direcionados, 805 asserções, `gen:bindings --check` e typecheck do Core. Os três arquivos modificados de outras frentes mantiveram os hashes e os 26 caminhos de trabalho anteriores continuaram presentes. O índice estava vazio antes da integração. Nenhum push ou deploy foi feito.
