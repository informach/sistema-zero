# Limpeza de cenas sem uso — concluída em produção

## Resultado

Publicada e aceita na fonte 01ef34e39fa68cef78212fd37acbef079156cbd6, PR312. CI oficial46801183949 aprovado nos17 grupos, plano46801183956 vazio, ondas46807806621/46808824002 aprovadas. Sete serviços saudáveis; leitores de estados guardados e dados existentes preservados. [Plano e provas da entrega](2026-12-01-quarto-cenas-staging.md).

## Etapas concluídas

- [x] Conferir os84 manifestos atuais da staging, incluindo Meu Jeito novo: oito cenas e24 previsões.
- [x] Consultar aulas ativas/arquivadas, rascunhos/revisões, tentativas/progresso e snapshots em staging/produção, com conexão readonly, limite por SELECT e recusa de truncamento, sem identidade de alunos.
- [x] Preservar copy-vs-original e lives por uso real. Retirar29 cenas, três quizzes,50 comandos, seis conexões e componentes privados exclusivos sem consumidor.
- [x] Manter52 cenas/67 previsões e leitores dos estados guardados. Retirar autoria, geradores e prévia Jardim antigos substituídos, sem aliases/stubs que reabram a autoria retirada.
- [x] Migrar as provas genéricas Kids para cenas mantidas, preservando HUD, controles, toque e acessibilidade; retirar somente testes exclusivos das cenas aposentadas.
- [x] Sincronizar fontes/roteiros/derivados atuais dos dois cursos e regenerar o repertório no GitHub. Manter63 manifestos produtivos, dez atualizados, sem importar ou publicar cursos cadastrados.
- [x] Preservar o mesmo código na staging e seus avanços concorrentes; fechamento de história/documentação no PR317, sem alteração funcional diante da staging.
- [x] Passar qualificação dirigida e CI integral na fonte exata, fazer merge normal e promover pelo controlador canônico.
- [x] Repetir consultas readonly e aceite publicado Comunidade/Construir → Kids/Meu quarto com cache normal. Modelos carregados, zero erros, sem compra/colocação de peça ou salvamento manual.
- [x] Registrar recibos, plano e auditoria. A publicação da staging e seu aceite seguem o CI concorrente, separados do aceite produtivo já concluído.

## IDs retirados

Cenas: aim, axis-z, camera, camera-3d, circle-collision, contact, cooldown, delta-time, diagonal, enemy-type, entity-state, fill-stroke, frames, group-loop, hold-vs-press, mesh, motion-amount, onion-skin, pick-ray, pixel-vector, pool, published-copy, same-rules-new-skin, shading, sheet-vs-sprite, symmetry, tilemap, two-clocks e unique-names.

Quizzes: jardim-height, jardim-memory e jardim-view.

## Preservação e evidências

Consulta final em 2026-12-02T04:40:04.671Z:10 casas/218 instâncias, nenhuma perda, alteração, rejeição indevida ou casa inválida; fingerprint idêntico e nenhuma escrita pelos probes. Uso atual:297/304 cursos em produção/staging, zero referências aos32 IDs retirados e zero mudanças de cargas/metadados/cursos. Corpus editorial de referência84; inventário de QA51 em produção e70 na staging. Os21 manifestos adicionais da staging não foram promovidos; nenhum curso cadastrado foi importado, editado ou publicado.

Qualificações dirigidas preservadas: Kids46768137826 (1.723 testes), autoria/Core/Blockly46788204728 (1.022/3.545/1.369), staging46787666381 (1.232), Arquipélago/repertório46789418710 (2.870) e SQL integral46801182652. O CI oficial final46801183949 aprovou todos17 grupos; provas anteriores vermelhas não foram usadas como aprovação. Quatro fixtures SQL corrigidos sem mudança de runtime ou retirada de asserções/proteções; todos os passos canônicos e pré-requisitos conservados.

Aceite produtivo:46 GET R2 na Comunidade e82 no Kids, todos200; zero erros de console, Casa guardada/Salvo e vitrine/modelos/texturas visíveis. A correção CORS integra a origem à assinatura e revisa os redirecionamentos; o teste não limpou cache nem usou no-store. Avisos14/1 registrados à parte. Isso não amplia a qualificação de desempenho para outros aparelhos.

Auditoria: ../../.audits/architectural-analysis-2026-12-01-cenas-manifestos.md. Recibo público: ../qa/scene-cleanup-20261201/candidate-qualification.json. Política: ../qa/scene-cleanup-20261201/usage-policy.json. Evidências privadas: .cache/scene-cleanup-20261201 e .cache/morada-trofeus-20261201.

## Regras preservadas

Testes/compiladores/builds/geração/Blender somente no GitHub. Checkout compartilhado54/WIP e aba original Pinta preservados; integração limpa em C:/Users/tocha/projects/sistema-zero-staging-parity. Nenhuma migration adicional de produto, edição/publicação de curso ou alteração de campanhas/certificados/Jornada4/distribuição Python nesta entrega. LG03, LG10 e Arquipélago V2 ficam por último, conforme as decisões de conteúdo.
