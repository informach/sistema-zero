# Pensa na aula — execução do plano aprovado

## Decisões preservadas

- Quadro manual genérico, sem chamadas de IA ou planejador de jogos.
- Faixa efetiva atual fornecida pelo servidor. Apresentação e apoios mudam; conteúdo e dificuldade continuam editoriais.
- Sete faixas, incluindo Realizador de 18 a 24 anos no Kids. Estilos e resolvedores nativos de Studio, Pinta, Molda e Pensa preservados.
- Um quadro por identidade de aprendizagem, aula e bloco; rascunhos separados dos quadros livres.
- Exploração ou entrega, usando confirmação do servidor para liberar progresso. Guardar ou enviar não demonstra domínio.
- Cinco lotes sequenciais, revisão entre eles, revisão integrada e integração em staging local e remoto.

## Estado

Cinco lotes concluídos, com revisão entre os lotes e revisão integrada final. CI completo e deploy aprovados em `6aeff638ee14e0190d4e1cff19f612037feb4d3e`. Fonte integrada à staging local e `origin/staging`, publicada e conferida no ambiente remoto. Migração 0327 validada; testes reais pós-deploy aprovados. Produção/main não alteradas. O commit de fechamento posterior atualiza somente estes registros, sem alterar o runtime qualificado.

Worktree de execução `C:/Users/tocha/projects/sistema-zero-pensa-aula-20261211`, branch `qa/pensa-aula-20261211`, base inicial `417c2611c4`. Integração local em `C:/Users/tocha/projects/sistema-zero-staging`, incorporando as demais frentes antes da qualificação final.

## Lotes e revisões

1. **Contratos e persistência — concluído.** `pensa` nos contratos de aula; `lesson-pensa` no armazenamento canônico; documento `pensa_board_document` v1 sem partes; validação/prova de bytes no BFF; fingerprints, limites, limpeza/exclusão, reserva e confirmação para família, adulto e escola. Migração aditiva 0327 gerada pelo Drizzle, sem editar SQL/snapshot à mão. Porta legada continua recusando o novo tipo. [Revisão do lote 1](../../qa/pensa-aula/lote-1.md).
2. **Editor incorporado — concluído.** Quadro nativo único, modelo editorial apenas na primeira entrada; trabalho salvo prevalece. Canal canônico de rascunho, IndexedDB com CAS, nonce estável, histórico de 20 versões, Outra versão, proteção de versão futura e coordenador de saída/avanço. Carregamento sob demanda; prévia e suporte sem escrita na conta do aluno. [Revisão do lote 2](../../qa/pensa-aula/lote-2.md).
3. **Autoria e entrega — concluído.** Admin com finalidade e modelo visual temporário, catálogo, duplicação, manifesto e ensaio. GET/POST `.../lessons/:lessonId/blocks/:blockId/pensa-submission`, serviço compartilhado, `pensaState`, `PENSA_GATE_NOT_SUBMITTED`, seções/envio em dia, revisão docente e download preservado. Aulas da professora na Escola usam também a porta própria `/api/members`. Ferramenta permanece excluída dos cursos para pais conforme os outros blocos. [Revisão do lote 3](../../qa/pensa-aula/lote-3.md).
4. **Quatro blocos e faixas — concluído.** Conferidos Studio/Pinta/Molda/Pensa em aulas normais, escola e ao vivo. Faixa desconhecida usa apoios conservadores; faixa não entra na identidade do documento. Permissão da aula suficiente, sem exigir licença da ferramenta livre. Apoios readonly em prévia/suporte e faixa própria no ensaio. Matriz das 28 combinações coberta. [Revisão do lote 4](../../qa/pensa-aula/lote-4.md).
5. **Revisão integrada e staging — concluído.** PostgreSQL real, quatro shards de tipos e todas as suítes obrigatórias do CI aprovados; Chromium real com sete faixas × três larguras, resposta perdida, duas abas, dois blocos, troca de aluno/faixa e prévia sem efeitos. Inspeção visual com CSS/fontes nativos. Publicação confirmada por SHA servido, migração/CHECKs, autorização da rota e curso/aula de referência. Ambiente com 27 serviços sem falhas/alertas e nenhum deployment pendente. [Revisão do lote 5](../../qa/pensa-aula/lote-5.md).

## Qualificação e recuperação

Resultados, correções encontradas nas rodadas, desempenho e limites das provas estão na [revisão integrada](../../qa/pensa-aula/revisao-integrada.md). [CI completo da fonte integrada](https://github.com/informach/sistema-zero/actions/runs/48913967692).

A migração é aditiva. Em falha, preservar documentos, objetos e rascunhos; reverter o aplicativo para uma versão compatível. Não remover valores dos enums nem apagar quadros. Credenciais e sessões de homologação não entram no repositório. A implantação de código não publica conteúdo curricular.
