# Admin e Escola — perfis pedagógicos

Plano autorizado em 11/12/2026. Executar os seis lotes em sequência, revisão entre lotes e revisão geral antes de integrar e implantar em staging. Preservar componentes, tokens e identidade visual atuais. Atualizar a base da staging entre lotes e antes da integração, conservando as correções da outra frente.

## Decisões confirmadas

- Guia oficial de 06/12/2026 versionado; adaptações ficam nos cursos e atividades.
- Observação entra diretamente, assinada pelo professor autorizado, com correções rastreáveis.
- Faixa cronológica, faixa efetiva da turma, dificuldade da tarefa e apoios são dimensões distintas.
- Faixa no evento e versões ficam no histórico. Não inferir domínio por uso, salvamento ou conclusão.
- Manter permissões: professor autor nos contextos dos seus cursos, professor da Escola nas turmas atribuídas, equipe e coordenação conforme a autoridade existente.
- Preservar agregações com piso 10 e supressão complementar; registro individual só no contexto autorizado.
- Conta da equipe tem acesso comercial integral e perfis ilimitados; experiência infantil e familiar segue as regras normais de cada perfil.

## Lotes

1. **Referencial e oferta:** catálogo rastreável das sete faixas, condições de observação, consulta para professor, oferta por faixa e lacunas de trilhas. Concluído e revisado localmente. Fonte DOCX conferida por igualdade integral do catálogo; 6269 parágrafos de faixas. Core: tipos e 3 testes passaram. Admin: tipos passaram com heap de 8 GB, 40 testes passaram (23 navegação, 15 telas, 2 referência). Biome e diff sem erros. A primeira tentativa dos tipos do Admin esgotou o heap padrão de 4 GB; o comando com o limite do CI passou.
2. **Ferramentas e prévias:** matriz 4×7 com resolvedores reais, manual Pensa separado da IA opcional, essenciais e origem dos grants; instalação de extensões com exclusividade atual e exceção Multiplayer; prévias e ensaio isolados de projetos, progresso, métricas e chamadas pagas; histórico de alterações de política e proteção contra edição concorrente. Concluído e revisado: 67 testes focados, 28 combinações no navegador sem erros ou chamadas à conta, tipos Core/Members/Molda/Admin passando. Evidências em `docs/qa/admin-perfis-pedagogicos/lote-2.md`.
3. **Autoria:** vincular objetivos ao guia, demandas de leitura/escrita/matemática/comunicação/operação, conhecimentos prévios, apoios, evidência observável e aprofundamento; revisão editorial atual; legado pendente sem inferência; referência no planejamento da Escola. Concluído e revisado no commit `0552ca8057`: 78 testes focados, 74 testes PostgreSQL, tipos de cinco pacotes e verificação visual/teclado. Evidências em `docs/qa/admin-perfis-pedagogicos/lote-3.md`.
4. **Observações:** objetivo → situação → apoios → ação → próximo passo, quatro estados exatos do guia, decisão separada da operação, evidências e correções; transferência explícita; autorização atual e exclusão por aluno. Concluído e revisado: 76 testes focados, 6 testes PostgreSQL de acompanhamento e 74 de isolamento escolar, seis pacotes com tipos passando e conferência visual. Evidências em `docs/qa/admin-perfis-pedagogicos/lote-4.md`.
5. **Dados:** reconciliar fontes legadas dos indicadores com fatos canônicos; cobertura histórica; identidade/faixas/versões no evento; backfill só com fonte confiável; instrumentação das quatro ferramentas e idempotência; exclusão de testes e diagnósticos. Concluído e revisado. Evidências, limites históricos e validações em `docs/qa/admin-perfis-pedagogicos/lote-5.md`.
6. **Indicadores:** uso/continuidade, aprendizagem observada e qualidade da experiência; filtros por período/faixa/área/objetivo/dificuldade/ferramenta/conteúdo e turma autorizada; unidades, denominadores e cobertura explícitos; estoque atual distinto de fatos históricos; sem nota global do aluno. Concluído, revisado, integrado e publicado. Evidências em `docs/qa/admin-perfis-pedagogicos/lote-6.md`; revisão geral e entrega operacional em `docs/qa/admin-perfis-pedagogicos/revisao-geral.md`.

## Verificação e entrega

Cada lote fecha com testes focados, revisão do diff, tipos relevantes e commit. Revisão geral cobre 28 combinações ferramenta×faixa, extensões, ensaios sem efeitos, isolamento entre alunos/turmas/instituições, observações/correções/acessibilidade, aniversário/mudança de turma, dados desconhecidos, contagem idempotente, exclusões de testes e pequenos grupos. Validar interface com teclado e diferentes larguras usando os estilos existentes. Executar CI completo e QA em staging; staging local e remota devem conter o commit implantado, registrado no relatório.

## Checkpoint técnico

Worktree: `C:/Users/tocha/projects/sistema-zero-perfis-20261210`; branch `feat/admin-perfis-pedagogicos-20261211`. Os seis lotes estão integrados à staging local e remota, preservando as correções concorrentes. Commits dos lotes: `991bc1e7d8`, `91e6d7b7d3`, `0552ca8057`, `3199a49494`, `4b72eeb318`, `a2a907c4c4`. Revisão geral em `docs/qa/admin-perfis-pedagogicos/revisao-geral.md`.

Members: migrations inéditas consolidadas em `0324_admin_pedagogical_profiles` e `0325_pedagogical_history_immutability`, após as migrations oficiais 0321–0323 da outra frente. Institutions conserva 0040–0043. Exclusão infantil `members-learner-v11` e adulta `members-adult-namespace-v9`, incluindo os resultados de testes da outra frente e mantendo recibos históricos. Revisão final corrigiu gravação após encerramento, purga legada, fuso da prova de conversas, gravador indevido nos ensaios e posicionamento dos rótulos acessíveis na tabela móvel. Tipos, builds dos dois aplicativos e suítes locais aprovados. CI completo e implantação final aprovados em `7b23e963e1be13a155badcc152dc91bf57ea619f`, execução `48890173818`; 23 serviços afetados saudáveis. Conferência autenticada do Admin repetiu sete faixas, 28 prévias, indicadores e larguras 390/1440 px sem erros. O teste manual da Escola ficou limitado pela ausência de vínculo escolar da conta, mantendo sua autorização; builds e provas de isolamento/agregação passaram. Backfill factual: 13 versões; repetição zero. As atualizações posteriores da Família e a correção de teste `b3e94a68c2` estão preservadas na staging local/remota e seguem seu pipeline, separadas do runtime conferido desta entrega.

O catálogo completo fica em subpath editorial separado, sem barrel infantil, consultado por componente de servidor. IDs identificam edição e parágrafo; não são classificações automáticas de habilidades nem avaliações do aluno. Importador recusa trocar a fonte de uma edição já existente.
