# Lote 4 — observações humanas

Registro de objetivo e referência do guia, dia, situação, apoios, ação observada e próximo passo. Os quatro estados conservam a redação do guia. Quem decide e quem opera o aparelho são campos separados; acessibilidade não reduz automaticamente a autonomia. A comparação entre situações exige outra observação do mesmo contexto, descrição do que mudou e da ação observada; não produz diagnóstico ou nota global.

Na Escola, o registro fica no trabalho individual de quem recebeu a atividade. A equipe é revalidada e o professor alcança somente suas turmas. No Admin, fica no acompanhamento da aula da conversa autorizada, com a autoridade atual de equipe já existente. A autoria de cursos continua com seu escopo editorial: ela não concede acesso geral a dados individuais de alunos.

Cada correção acrescenta uma versão com motivo, autor identificado, instante e versão do conteúdo. A revisão esperada impede sobrescrever mudanças concorrentes. Repetir o mesmo envio aceito não duplica o registro. Evidências do Admin precisam pertencer ao mesmo aluno e à mesma aula. Não há envio automático de observações à família ou ao aluno.

O armazenamento do Admin usa a identidade canônica qualificada da conversa, com bloqueios de identidade encerrada e cascata na exclusão da conversa. O armazenamento da Escola tem chave composta para o destinatário da mesma instituição, FORCE RLS e histórico sem UPDATE ou DELETE pelos papéis de aplicação. A retenção da matrícula remove o histórico associado por cascata. O cadastro de cobertura de exclusão do Members inclui as observações.

Verificação local em 11/12/2026:

- 76 testes focados passaram: contratos, serviços de Escola, cobertura de exclusão, rotas de conversa e gateway.
- 6 testes de PostgreSQL para o acompanhamento privado passaram: disputa de correções, reenvio, imutabilidade, outro sujeito, identidade encerrada e janela de autorização.
- 74 testes de isolamento da Escola passaram, incluindo as novas tabelas e respectivas políticas.
- Tipos Core, UI, Members, Institutions, Escola e Admin passaram.
- Chromium a 390 px: cadastro, separação decisão/operação, correção assinada, versões, teclado e ausência de rolagem horizontal. Sem erros de página.
- Biome e `git diff --check` passaram.

Migrations geradas: Members 0322 e Escola 0042. Migrations custom de integridade/políticas: Members 0323 e Escola 0043.
