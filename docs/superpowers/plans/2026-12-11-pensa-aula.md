# Pensa na aula — execução do plano aprovado

## Decisões

- Quadro manual genérico, sem chamadas de IA ou planejador de jogos.
- A faixa efetiva atual vem do servidor. Apresentação e apoios mudam; conteúdo e dificuldade continuam editoriais.
- As sete faixas incluem Realizador (18–24 no Kids). Manter estilos e resolvedores existentes das quatro ferramentas.
- Um quadro por identidade de aprendizagem, aula e bloco; rascunhos distintos dos quadros livres.
- Exploração ou entrega, com os mesmos critérios de confirmação dos outros blocos. Guardar não demonstra domínio.
- Executar cinco lotes, revisar entre eles e fazer revisão integrada antes de staging.

## Estado deste checkpoint

Worktree `C:/Users/tocha/projects/sistema-zero-pensa-aula-20261211`, branch `qa/pensa-aula-20261211`, base `417c2611c4`.

**Plano em execução. Lote 1 implementado e revisado; qualificação integrada de tipos/SQL pendente. Lote 2 implementado e revisado. Lote 3 implementado e revisado; lote 4 revisado; lote 5 de qualificação integrada em andamento. Sem integração ou deploy em staging.**

Fundação implementada: `PensaLessonBlockSchema`, validação do modelo inicial, impressão digital do quadro e entrada `@sistemazero/pensa/lesson`. O componente reutiliza o editor manual com o contexto pedagógico, abre somente o quadro indicado, não lista a conta, não oferece apagar o quadro ou navegar à galeria e não aciona IA. Mantém suporte somente leitura. Testes cobrem sete faixas e faixa desconhecida, mudança de faixa sem reinicialização, troca de aluno e erro ao abrir.

Na revisão, a habilitação em manifestos/menus/progresso foi adiada: não registrar o novo tipo no contrato geral antes de completar persistência e entrega no servidor. Os contratos novos têm subpaths próprios e o componente não está conectado ao player publicado.

## Trabalho restante em ordem

1. **Contratos e persistência:** registrar `pensa` em todos os contratos de aula e `lesson-pensa` no armazenamento canônico. Codificação `pensa_board_document` v1, sem partes. Expandir validação/prova de bytes no BFF, fingerprints, limites, limpeza/exclusão, reservas e confirmações para família, adulto e escola. Migração aditiva dos enums e CHECKs, gerada sobre a staging atual. Testar CAS, idempotência, isolamento e SQL real.
2. **Editor incorporado:** conectar o componente extraído ao canal canônico de rascunhos e ao coordenador da aula. Semear apenas na primeira entrada; rascunho existente vence modelo editorial. Preservar conflitos, trabalho local, histórico e saída com edição pendente. Carregamento sob demanda.
3. **Autoria e entrega:** campos no Admin para modelo inicial e finalidade. Prévia temporária sem efeitos. GET/POST `.../lessons/:lessonId/blocks/:blockId/pensa-submission`, usando serviço compartilhado; `pensaState` e `PENSA_GATE_NOT_SUBMITTED`, progresso de seções, envio em dia, revisão docente e visualização somente leitura. Duplicação, publicação e manifesto completos. Não habilitar ferramenta em curso para pais quando os irmãos são vedados.
4. **Quatro blocos:** conferir faixa e apoios em Studio/Pinta/Molda/Pensa, aulas normais, escola e ao vivo. Preservar permissões e curadoria docente, não depender da licença da ferramenta livre, não reinicializar documento em aniversário ou troca de faixa.
5. **Revisão integrada:** 28 combinações, acessibilidade, primeira entrada/retomada, falha de rede, duas abas, dois blocos na mesma aula, troca de aluno, aniversário/turma, faixa desconhecida, preview sem efeitos, SQL real, CI remoto e desempenho. Só então integrar e implantar staging e registrar commit local/remoto.

## Verificação da fundação

Executar testes focados do Core (`pensa-block.test.ts`, regressões de Molda, requisitos e seções) e Pensa (`PensaLesson.test.tsx`, galeria e `usePensaBoard.test.tsx` com preload DOM). Tipos de Core e Pensa. Biome nos arquivos alterados e `git diff --check`. Suítes completas e banco real ainda pendentes; testes do componente com transporte de teste não qualificam autorização nem persistência reais.

Resultado local deste checkpoint: Core 27 testes passaram; Pensa 18 testes passaram; tipos Core/Pensa passaram; Biome dos nove arquivos TypeScript/JSON e `git diff --check` sem erros. Total de 45 testes focados, incluindo regressões. Nenhuma migração aplicada, nenhuma chamada de publicação ou deploy.

Revisão do lote 1: `docs/qa/pensa-aula/lote-1.md`. Migração 0327 gerada pelo Drizzle; verificar conflito de numeração com outras frentes antes da integração. Não editar SQL/snapshot gerados à mão.

Revisão do lote 2: `docs/qa/pensa-aula/lote-2.md`. Tipos de Members passaram após correção do parser canônico; versão de TypeScript usa heap de 8 GB e cache incremental local.

Revisão do lote 3: `docs/qa/pensa-aula/lote-3.md`. Qualificação SQL e tipos globais seguem para o CI remoto antes de integrar staging.

Revisão do lote 4: `docs/qa/pensa-aula/lote-4.md`. Nenhum bloqueio pendente de produto; qualificação remota e integração ainda não realizadas.
