# Lote 2 — ferramentas, prévias e políticas

Revisado em 11/12/2026, antes da integração em staging.

- Matriz 4 × 7 usa os resolvedores de apresentação existentes e a política em edição. Abrir a prévia não publica a política.
- Pensa manual separado do planejador com IA; as prévias não têm conta, progresso nem provedor de IA.
- Pensa usa transporte temporário com confirmação/reabertura/histórico em memória e indicação explícita de armazenamento na prévia.
- Pinta usa o editor nativo com persistência `none`; Molda usa a oficina nativa com um editor temporário sem namespace IndexedDB da galeria.
- Estúdio usa o componente nativo, pacote essencial e versões oficiais de extensões. Simulação de blocos de curso permite conferir instalação e exclusividade pelo instalador existente. A seleção de um novo motor contém somente uma extensão inicial; o Multiplayer continua seguindo a disponibilidade original.
- Ensaio de aula recebe faixa no contexto local e reinicia ao trocá-la. O contexto impede usar preferências ou identidade de um aluno real.
- Política tem comparação atômica da revisão lida e histórico transacional. O servidor retorna a revisão efetivamente aceita. Uma edição concorrente é recusada sem registrar uma alteração fictícia.

## Evidências

- 28 combinações de ferramenta × faixa abertas em Chromium, incluindo canvas nativo do Molda: zero erros de página e zero pedidos às APIs da conta.
- Interações adicionais: quadro do Pensa criado e confirmado na prévia; oficina Molda carregada; conquista simulada e seleção da extensão 2D avançada no Estúdio. Zero erros de página e zero pedidos às APIs da conta.
- PostgreSQL descartável local com migrations reais: 8 testes passaram, incluindo disputa concorrente, histórico e proteção etária; migrations reaplicadas pelo contrato da suíte.
- Core: contrato de políticas, 1 teste. Members: retenção 13 testes e Realizador 4. Admin: faixas 15, ensaio 4 e transporte temporário 1. Estúdio: essenciais 16 e fábrica de prévia 1. Pensa: gravação serializada 4. Total: 67 testes focados passando.
- Checagens de tipos de Core, Members, Molda e Admin passaram. Biome dos arquivos alterados e `git diff --check` passaram.

## Implantação

Aplicar a migration gerada `0321_band_tool_policy_history` antes de iniciar os novos leitores/escritores do Members. Regenerada sobre a staging de 11/12 para preservar a 0320 da frente “Conheça a aula”. Ela só acrescenta tabela e índice, sem transformar conquistas ou políticas existentes. O histórico começa nas alterações aceitas depois desta versão; não se reconstrói autoria de alterações antigas.

Validar novamente na revisão geral e no CI, junto dos lotes seguintes. Nenhuma implantação ou mudança de dados de staging foi feita neste lote.
