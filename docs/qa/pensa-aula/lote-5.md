# Lote 5 — revisão completa e staging

## Fonte qualificada

`6aeff638ee14e0190d4e1cff19f612037feb4d3e`, integrada por fast-forward à staging local (`C:/Users/tocha/projects/sistema-zero-staging`) e `origin/staging`. A integração incorporou as atualizações concorrentes antes da migração 0327. Não houve mudança de produção/main.

[CI completo](https://github.com/informach/sistema-zero/actions/runs/48913967692): todos os checks e o job `deploy-staging` passaram; workflow encerrado com `success`. Tipos globais em quatro runners; testes dos pacotes, Estúdio, banco PostgreSQL real, sandbox, multiplayer, geração/lint e suítes de navegador exigidas pelo pipeline. Não substituir essa prova pelo CI focado, que recusa mudanças desta abrangência.

## Revisão

Revisados contratos e limites de documento, reserva/commit canônicos, prova de bytes, limpeza e exclusão de sujeito, estado local com CAS, nonce de reenvio, semente editorial, identidade de aprendizagem e troca de sessão, autoria, prévia, player, confirmação de entrega, progresso, leitura docente e rotas nos três aplicativos.

Os achados das rodadas foram corrigidos antes da implantação: ordem prioritária do catálogo Conheça; fixtures de tipos e contagens; leitura incompleta upstream; resposta tardia após SID; layout persistente; texto somente leitura; rota própria de aula da professora na Escola. Detalhes e resultados estão na [revisão integrada](revisao-integrada.md).

Nenhum bloqueio funcional aberto. Os quatro blocos mantêm os resolvedores nativos das sete faixas, inclusive Realizador 18–24 no Kids. A faixa altera apresentação e apoios, sem reescrever modelo/conteúdo/dificuldade ou o trabalho salvo.

## Provas de persistência e navegador

- PostgreSQL real: novo tipo em intent/objeto, entrega composta, confirmação, evidência e isolamento. A prova exige recusa explícita de acesso por outro sujeito.
- [Chromium real na fonte integrada](https://github.com/informach/sistema-zero/actions/runs/48913967814): sete faixas × três larguras, sem overflow; preview sem gravação em conta/IndexedDB; pendência de texto bloqueia envio; resposta perdida repete operação/documento; retomada e troca de faixa preservam o quadro; alunos e blocos distintos permanecem isolados.
- Duas páginas no mesmo contexto compartilham IndexedDB: conflito preserva edição local, escolha da versão guardada é explícita e a outra página retoma a edição posterior.
- O BFF da prova de componente é simulado e identificado como tal. Essa prova não representa autenticação nem desempenho de conta real. O banco real e as conferências autenticadas de staging são evidências separadas.

## Publicação

Publicação concluída e conferida. Gateway, Members, Admin, Família, Kids e Escola executam `6aeff638ee`, com deployments `SUCCESS`. Consulta readonly confirmou enums novos, migração 0327 (`1797032245802`) e os três CHECKs validados. Rotas recusaram ausência de sessão nos três aplicativos; sessão real no Família confirmou leitura autorizada e recusa de outro viewer. Curso/aula de referência abriram com `200`, navegação e vídeo presentes, sem erros de JavaScript. Medidas e limites estão na revisão integrada.

Checagem final do ambiente: 27 serviços, nenhum com falhas/alertas, nenhuma falha recente e nenhum deployment pendente. Cinco lotes encerrados; nenhum achado funcional aberto. O fechamento posterior destes registros altera somente documentação e preserva o runtime qualificado acima.
