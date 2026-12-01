# Plano de liberação gradual das novidades

<!-- current-global-staging-audit -->

**Levantamento global de staging versus produção — 30/11, 23:55 UTC.** O fechamento CT01–CT05 cobre o recorte anterior; ainda há código exclusivo da staging. O [levantamento completo, priorizado e com evidências](../qa/2026-11-30-staging-versus-producao.md) registra 33 itens, separa a branch 644806e7 do ambiente ainda em 8ad59ead e compara as fontes de cada serviço. Prioridade: correções financeiras de estorno/crédito/cancelamento, moderação, caixa de colisão do Pinta e bloco de aula do Molda; depois concluir as integrações familiares na ordem oficial. A nova fase 1 está not_released: 1 etapa concluída, 4 parciais e 16 pendentes. Não substituir produção pela árvore/banco da staging: preservar CT03, certificados, campanhas e cursos mais avançados em produção. Moedas Kids está 2/2 publicado na staging e 0/1 rascunho em produção; Meu Jeito está 1/1 na staging contra 9/9 em produção, e Nave 7/7 contra 10/10. Conteúdo permanece na fase final e Arquipélago/LG10 por último. Esta conferência não iniciou deploy ou processo pesado local.

<!-- /current-global-staging-audit -->

<!-- current-selected-code-promotion -->

**Concluído em produção em 01/12/2026 — itens 3, 4 e 15 (SP05, SP06 e parte de código de SP28).** Pinta com colisão corrigida; bloco de aula Molda completo no escopo de autoria, rascunho/conta, reabertura, entrega/revisão e material do Estúdio; código das 13 cenas e quizzes integrado até a entrada HTTP. [PR 309](https://github.com/informach/sistema-zero/pull/309), produção `d31741126`, árvore idêntica à candidata `a530e0482`.

[CI integral](https://github.com/informach/sistema-zero/actions/runs/46615033849): **13/13 grupos**, tentativa 1. [Qualificação dirigida](https://github.com/informach/sistema-zero/actions/runs/46615021231): **12/12**. Suíte completa Members, plano vazio e equivalência aprovados. As três ondas de [Gateway](https://github.com/informach/sistema-zero/actions/runs/46628073122), [Members/Auth/comunidades](https://github.com/informach/sistema-zero/actions/runs/46629119331) e [Admin](https://github.com/informach/sistema-zero/actions/runs/46632210057) passaram. Seis serviços saudáveis na fonte nova e seis instâncias anteriores removidas.

Aceite final às 11:13 UTC: saúde pública 3/3; migração oficial 0178 confirmada por hash e enums; **297 cursos integralmente preservados** nos metadados comparados, Jornada 4 e campanhas mantidas. **Nenhum curso importado, editado ou publicado.** Provas funcionais com fixtures isoladas no GitHub; confirmação produtiva somente leitura. Conteúdo permanece separado, LG03 na fase final e LG10/Arquipélago por último. [Recibo e limites do aceite](../qa/2026-12-01-pinta-molda-cenas-producao.md) · [Plano de execução](2026-12-01-pinta-molda-cenas-promocao.md).

<!-- /current-selected-code-promotion -->

<!-- current-technical-state -->

**Fechamento técnico confirmado após a retomada.** CT01–CT05 estão concluídas em produção. Conferência final dos gates existentes e dos oito serviços: seis promovidos saudáveis emd726d4cd, seis predecessores retirados e duas campanhas preservadas na fonte5400ea1d. As listas antigas dos oito subplanos CT03 foram reconciliadas com essas provas; nenhum novo deploy ou teste pesado foi iniciado nesta retomada. [Recibo consolidado](../qa/levantamento-tecnico-2026-11-30/fechamento-codigo-producao.json). Esse fechamento cobre CT01–CT05; a nova fila técnica global está no levantamento de staging acima, mantendo conteúdo/LG03 na fase final e Arquipélago/LG10 por último. A staging pertence à frente Famílias e Escolas ainda em execução; sua preservação e o espelhamento posterior dos certificados ficam registrados separadamente.



**Estado atual — 30/11/2026:** CT01–CT05 e o código novo dos certificados estão em produção. A [PR307](https://github.com/informach/sistema-zero/pull/307) foi integrada em `d726d4cd4b6d3e379eab9fb0557f6d479922dfb7`, com árvore idêntica à candidata51b aprovada em 13/13 grupos oficiais, 11/11 dirigidos, configuração e equivalência. As três ondas canônicas passaram: [Gateway](https://github.com/informach/sistema-zero/actions/runs/46511036507), [Members/Auth e Comunidade/Kids](https://github.com/informach/sistema-zero/actions/runs/46512190949), [Admin por último](https://github.com/informach/sistema-zero/actions/runs/46515498240). Os seis serviços novos estão saudáveis e os seis predecessores foram retirados. Há um único escritor novo ativo; leitores históricos permitem abrir e recuperar materiais anteriores.

Campanhas preservadas: 119 arquivos idênticos e dois arquivos compartilhados com acréscimos exclusivos dos certificados, sem remoções. Funnel e Referrals continuam na fonte comercial5400ea1d. Jornada permanece na versão4 e a distribuição Python6c99885a… continua única e inalterada. O [aceite publicado](../qa/levantamento-tecnico-2026-11-30/ct03-certificados-aceite-publicado.json) confirmou as rotas novas, a recusa de modelos inexistentes e os três exemplos restritos à equipe.

**Primeiro curso: Frustrações.** Já publicado em produção com **1 hora**, o fundo enviado pela usuária, Helena pela empresa e Vivianne Lima C. Moura como ministrante, formação e CRP. Somente o bloco do certificado foi alterado; vídeos, demais blocos, seções e metadados foram preservados. Nenhuma emissão, revogação ou concessão de progresso foi realizada. [Recibo de produção](../qa/certificados-2026-11-30/primeiro-curso-producao.json). O [PDF com as URLs efetivamente publicadas](https://github.com/informach/sistema-zero/actions/runs/46519935012) passou no GitHub; a imagem foi conferida visualmente, com1hora e ambas as assinaturas legíveis.

**Pendente deste curso:** aplicar o mesmo ajuste na staging e reconciliar seus materiais canônicos. Members e Admin da staging ainda servem 8ad59ead, anterior aos novos campos. A outra sessão está concluindo Famílias e Escolas nessa branch; sua entrega deve ser preservada. A sincronização automática de main para staging46510795544 encontrou conflito e não alterou a branch. Não copiar a produção por cima dessa frente nem mesclar os journals de migração sem reconciliação explícita. [Plano dos certificados](2026-11-30-certificados-producao.md).

Toda instalação, teste, build, geração e renderização pesada permanece no GitHub. A aba original do Pinta foi preservada. LG03 e demais conteúdos ficam na fase final; LG10/Arquipélago permanece por último.

**Segundo curso: Transformando o vilão em aliado.** Publicado e verificado em produção com **2 horas**, Júlio Felipe pela Informach e Helena Oliveira como ministrante, formação Engenheira de software. Fundo corrigido a pedido da usuária com referências oficiais de Helena/Dedé e tela adaptada de uma captura real do Estúdio/Farol; PDF aprovado no GitHub46533824241 e inspecionado visualmente. Curso e aula comparados integralmente: somente carga e certificado alterados; vídeos, presente e demais conteúdos preservados. [Recibo](../qa/certificados-2026-11-30/vilao-producao.json). Staging dos dois certificados aguarda a conclusão da outra sessão, confirmada pela usuária; produção está concluída.

**Certificado emitido: carga corrigida.** O registro apontado pela usuária guardava1hora por ter sido emitido antes da edição do curso. Corrigido somente seu snapshot para2horas, preservando série/datas/demais campos; validação pública confirmou2horas. Nenhum outro ativo do curso permanece com1hora. [Recibo](../qa/certificados-2026-11-30/vilao-carga-corrigida.json).

<!-- /current-technical-state -->

**Ordem vigente — código primeiro; conteúdo ao final (orientação da usuária em 29/11/2026)**

Priorizar a integração, qualificação e implantação das entregas que dependem somente de código. Tudo o que exige elaboração de aulas, vídeos, atividades, arte, desenho de mundo, curadoria ou construção de conteúdo fica para a fase final. Essa dependência determina a ordem; o número do lote não determina o próximo trabalho.

1. **Fila técnica CT01–CT05 concluída em produção.** Código integrado, provas, fontes implantadas e aceite reconciliados; fechamento confirmado em30/11, sem repetir implantações aprovadas. Os lotes LG01, LG02, LG04, LG05, LG06, LG07 e LG08 já constam como concluídos em produção, e LG09 como qualificada por simulação. Esses estados não significam que toda observação técnica residual esteja encerrada e não justificam repetir deploys já comprovados. A fila técnica foi reconstruída a partir das 21 frentes do levantamento original, da matriz ampliada e das implantações conferidas: [rastreio e execução CT01–CT05](2026-11-29-retomada-tecnica-do-levantamento.md).
2. **Fila técnica ampliada da staging — próxima prioridade.** Preparar reconciliação de fontes, migrações e variáveis, preservando a produção atual. SP05, SP06 e a parte de código de SP28 foram promovidos em 01/12. Priorizar agora correções financeiras SP01–03 e moderação SP04; concluir os itens parciais familiares pela etapa ativa P1-02, com a outra frente, sem liberar oferta incompleta. [Inventário global com 33 itens e classificação de completude](../qa/2026-11-30-staging-versus-producao.md). Aprovação de uma candidata/CI e aceite em produção continuam obrigatórios; esta auditoria não autoriza merge integral de staging.
3. **Fase final: LG03 e demais entregas dependentes de conteúdo.** Aulas, vídeos, materiais, atividades, curadoria dos exemplos e seu encaixe na Jornada aguardam elaboração e prontidão. LG03 deixa de ser a próxima frente e não bloqueia o trabalho de código. A leitura de 30/11 atualizou o cadastro: Pinta permanece em rascunho nos dois ambientes/públicos; Moedas Kids está publicado 2/2 na staging e em rascunho 0/1 em produção.
4. **Por último: LG10 — Arquipélago V2.** O mundo ainda não está pronto para integrar. Aguardar sua construção e validação pela frente responsável, além da conclusão das entregas anteriores, para integrar e estrear preservando progresso, casa e itens.

Os IDs LG03 e LG10 são mantidos para preservar o histórico. Suas dependências de conteúdo não devem ser convertidas em tarefas técnicas fictícias nem antecipadas após a LG09.

**Restrição operacional definida pela usuária — 2026-11-28T20:30:21.934Z**

Não executar processos pesados na máquina local. Builds, suítes de testes, typecheck, Docker, geração de pacotes e medições pesadas devem rodar exclusivamente nos runners do GitHub Actions. O wrapper local `pesado.mjs` não torna a execução permitida. Localmente ficam apenas edição de arquivos, Git e consultas leves, leitura de recibos e aceite leve pela interface publicada. Compilações solicitadas pela interface executam no serviço hospedado. As próximas provas de aceitação do executor e qualquer empacotamento necessário à publicação serão encaminhados a workflows; preservar as candidatas de produção já aprovadas.

As reproduções locais e a suíte de cinco aulas registradas abaixo ocorreram antes desta instrução e já encerraram. Seus resultados continuam históricos; não repetir localmente. A prévia local de layout foi encerrada.

**LG09 concluída no escopo simulado — 2026-11-29T21:54:44.426Z**

Exemplos atuais qualificados conforme a escolha da usuária: 77 contratos, 14 casos dos motores, 7 do Jogo D, 6 execuções Python 3D, 20 Python 2D e 12 Reino Zero/Pro. O [mundo completo](https://github.com/informach/sistema-zero/actions/runs/46313645015) passou cinco percursos pelas 16 regiões, sem erros de página. Nos retornos ao mesmo ponto: 91 geometrias, 6 texturas e 9 programas estáveis; inventário de 6/6 texturas incluindo uniforms do solo, estimativa lógica de 88.099.860 bytes (84,02 MiB), abaixo dos 96 MiB e estável nas quatro voltas aquecidas. A [leitura final dos recibos](https://github.com/informach/sistema-zero/actions/runs/46313943606) passou; cinco casos do cálculo de texturas também passaram.

Limites registrados: coletas de memória no ponto inicial e nos retornos, sem medir pico entre quadros; estimativa lógica exclui custos do driver e não certifica VRAM física. MemoryInfra foi recusado como prova de texturas. Aparelhos físicos, FPS nesses aparelhos e tamanhos ampliados da auditoria ficam futuros, fora do aceite escolhido. Toda carga pesada rodou no GitHub. A LG09 não exigiu deploy nem alterou produto, campanhas, catálogo, contas ou a distribuição Python ativa. Próxima frente: **fechamento técnico independente de conteúdo**. LG03 fica na fase final por depender de conteúdo; LG10 fica por último e aguarda a construção do Arquipélago, conforme orientação posterior da usuária. [Plano LG09](../superpowers/plans/2026-11-29-lg09-aparelhos-e-exemplos.md) · [QA](../qa/2026-11-29-lg09-aparelhos-e-exemplos.md) · [Avaliação física futura](../qa/lg09/roteiro-aparelhos.md).

**LG07 concluída em produção — 2026-11-29T20:09:45.019Z**

LG07 concluída em produção na fonte `f45209fca800525e6e819ce1102ead68dc14278d` (PR303). A [onda canônica 46303384020](https://github.com/informach/sistema-zero/actions/runs/46303384020) terminou com sucesso: Community e Kids saudáveis, chave1 carregada e os dois predecessores retirados. A [prova pública 46304194646](https://github.com/informach/sistema-zero/actions/runs/46304194646) passou em Chromium, Firefox e WebKit nos quatro endereços. As contas normais adulta e Kids salvaram, executaram, pararam, reiniciaram e reabriram os mesmos projetos pela nuvem em contextos novos, sem armazenamento local copiado; teclado nativo aprovado no adulto. Há um único caminho novo padrão, sem seletor de versão. Campanhas, Python único ativo, Cenários e configurações preservados. Os quatro projetos próprios de QA foram removidos pela interface após backup; os 53 registros alheios anteriores e as quatro abas originais, inclusive Pinta, permanecem preservados. Testes pesados somente no GitHub. A LG09 foi concluída depois no escopo simulado. Pela ordem vigente, fechar primeiro as pendências exclusivamente técnicas; LG03 e LG10 aguardam conteúdo na fase final, com Arquipélago por último. [Plano LG07](../superpowers/plans/2026-11-29-lg07-previa-isolada.md) · [QA LG07](../qa/2026-11-29-lg07-previa-isolada.md).

**LG06 e promoção Python concluídas em produção — 2026-11-29T05:48:10.146Z**

Cenários está aberto para todos os alunos que já têm acesso ao Molda, com Regiões e percursos JavaScript/Python qualificados. Autoria do Arquipélago Vagalume fica restrita à equipe. A versão Python nova é a única ativa para novas criações; projetos anteriores foram preservados. [aceite público de produção](https://github.com/informach/sistema-zero/actions/runs/46230138854) aprovado, aceite da conta e limpeza próprios concluídos. Campanhas preservadas. Próxima etapa: LG07.

**LG05 concluído em produção — 2026-11-28T21:33:56.692Z**

As PRs [299](https://github.com/informach/sistema-zero/pull/299) e [301](https://github.com/informach/sistema-zero/pull/301) foram promovidas em duas ondas. Fonte final `998851970b1da4ad707528a0fa8d759ca6667a0a`, onda [46190622754](https://github.com/informach/sistema-zero/actions/runs/46190622754) aprovada e Jornada publicada na versão 4. Os sete serviços desta entrega estão na fonte final, seus sete predecessores foram retirados e os nove serviços conferidos estão saudáveis. Funnel e Referrals mantêm os deployments das campanhas. Os 121 arquivos da fonte comercial `5400ea1d1` permanecem idênticos.

O público usa integralmente o caminho novo: gravador causal 8 e formato nativo 9, sem seletor para produzir a versão substituída. Os leitores necessários à abertura e recuperação dos arquivos anteriores permanecem. O painel do Pinta foi conferido com margem e espaço entre cards de 12 px; celular de 390 px sem transbordamento. Conta, reabertura sem dados locais, livros, projeções e projeto Pro foram preservados no aceite de staging `766777e8c`.

As três projeções reais, seus PNGs e o aquecimento passaram em produção na fonte final pelo GitHub [46190951736](https://github.com/informach/sistema-zero/actions/runs/46190951736), tentativa 1, perfil `7c1ad83a…`. A qualificação de staging e das duas candidatas passou integralmente em 13/13 grupos. Worker `9af926f9-2181-40c5-9dd2-6bc161fa9641`, pools Pro 17/Three 10, imagem `8a7bef4a…`: cinco instâncias disponíveis em cada grupo, 100% da versão nova e nenhuma antiga. Configuração, vínculos, variáveis e cron preservados; os 19 gatilhos nativos continuam desabilitados. Nenhuma nova execução pesada local foi usada após a restrição da usuária.

Limpeza de QA confirmada pela conta em contexto sem armazenamento local: seis materiais Pinta e dois projetos Studio próprios removidos após backup; os dez materiais anteriores preservados. Nenhum post, recado, curso ou progresso foi alterado. A etapa seguinte foi LG06, concluída em 29/11. A orientação de 28/11 ampliou seu escopo para todos os alunos com Molda, incluindo os leitores Python e Regiões necessários; Arquipélago Vagalume fica só com a equipe, e a prévia isolada mantém sua etapa própria. LG03 continua parcial: Farol 3/3 e Jardim 2/2 publicados; Pinta e Moedas em rascunho 0/1 nos dois públicos.

**Primeira onda em produção concluída — 2026-11-28T21:14:50.771Z**

PR 299 integrada em `a524132031ff7d6943694fd6667731f62c726680`. A onda [46188933802](https://github.com/informach/sistema-zero/actions/runs/46188933802) passou integralmente: sete serviços na fonte aprovada, predecessores retirados e Jornada publicada na versão 4. O Worker `9af926f9-2181-40c5-9dd2-6bc161fa9641` usa a imagem exata `8a7bef4a…`, com dois grupos de cinco instâncias disponíveis, 100% da nova versão e nenhuma antiga. Configuração, vínculos e cron preservados.

As três projeções reais e o aquecimento passaram em produção no GitHub [46189399475](https://github.com/informach/sistema-zero/actions/runs/46189399475), fonte M1 e perfil `7c1ad83a…`. Os 19 gatilhos nativos continuam desabilitados. A limpeza dos seis materiais Pinta e dois projetos Studio próprios de QA foi confirmada em sessão sem armazenamento local; os dez materiais anteriores permanecem. A segunda onda foi promovida depois a partir do gravador `43f7e60fe`, aprovado 13/13, preservando as campanhas. Seu aceite e o fechamento de LG05 estão registrados acima.

**Estado em 2026-11-28T20:50:06.783Z:** staging concluída: 13/13 grupos, oito serviços saudáveis, oito predecessores retirados, barreira publicada e aceite completo pela conta. Pro salvo e reaberto sem dados locais, três projeções nativas 9 idênticas e espaçamento aprovado em desktop/celular. Provas e pacote do Worker aprovados no GitHub `46187408150`; execução pesada local proibida. Faltam as duas ondas de produção; campanhas preservadas; final com gravador único 8/nativo 9.

Registrado em 23/11/2026. Atualizado em 29/11 para registrar LG06/LG08 e LG07 em produção e LG09 concluída por qualificação simulada dos exemplos atuais. LG01, LG02, LG04, LG05, LG06, LG07 e LG08 estão concluídas em produção. LG03 segue parcial: Farol 3/3 e Jardim 2/2 publicados; Pinta e Moedas em rascunho 0/1 nos dois públicos, conforme a última leitura registrada em 28/11.

LG05 está concluído em produção: gravador único 8/nativo 9, projeções e continuidade da conta aprovados. A distribuição Python foi promovida junto com LG06 e LG08 em 29/11. [Fontes, provas e sequência de promoção](../superpowers/plans/2026-11-27-lg05-regras-projecoes.md).

A prioridade é integrar e implantar primeiro os fluxos completos que dependem só de código: criar, guardar, voltar depois e continuar usando o projeto nos destinos oferecidos. A publicação de aulas e outras entregas dependentes de elaboração de conteúdo ficam na fase final.


**Conferência de cursos — 2026-11-28T21:19:01.793Z:** leitura somente, no Members da segunda onda `998851970`. Ilha do Farol segue publicada 3/3 e Jardim Secreto 2/2 nos dois públicos. Meu primeiro desenho no Pinta e Moedas no caminho continuam em rascunho, 0/1 nos dois públicos. Nenhum curso, progresso ou publicação foi alterado nesta etapa.

## Base do plano

- [Levantamento ampliado de funcionalidades, limitações e liberações](../../.audits/review-7-dias-2026-11-23/limitacoes-e-liberacoes.md).
- [Relatório da revisão e correções](../../.audits/review-7-dias-2026-11-23/relatorio.md).
- [Consulta de publicação dos cursos em produção](../../.audits/review-7-dias-2026-11-23/production-course-status.json).
- [Proposta de auditoria dos tetos e dos aparelhos reais](2026-11-23-auditoria-dos-tetos-proposta.md), para coordenar os jogos de referência e as medições sem duplicar o trabalho.

O levantamento de 23/11 é histórico; o quadro e os registros datados abaixo distinguem as entregas posteriores. Ao retomar uma etapa, conferir o código e a configuração vigentes antes de decidir o que ainda falta. Implementação local, qualificação em staging e liberação em produção são estados distintos.

**Preservação das campanhas (27/11):** implantação urgente encerrada e retomada autorizada. A fonte comercial `5400ea1d1` está integrada; os 121 arquivos permanecem idênticos nas duas candidatas de produção; a staging preserva os recibos comerciais atualizados e o DTO adicional dos cursos. As promoções continuam vinculadas às fontes exatas qualificadas.

## Ordem e acompanhamento

| ID | Frente | Prioridade | Dependência principal | Estado |
| --- | --- | --- | --- | --- |
| LG01 | Primeira versão com correções e melhorias prontas | 1 | Contratos, migrações e aplicativos compatíveis | Concluída em produção em 24/11: sete serviços saudáveis, runtime/imagem qualificados, CI e provas finais aprovados. Aquecimento excluído |
| LG02 | Qualificação do aquecimento da verificação no executor real | 1 | Corrigir a vida compartilhada do contêiner e repetir as provas | Concluída em produção em 24/11: sete serviços em `0180e39fd`, Worker/imagem qualificados, CI, staging e aceite infantil aprovados. [Recibo e limites](../qa/2026-11-24-lg02-aquecimento-seguro.md) |
| LG04 | Fluxo regional completo do Pinta até a conta e o Mural | 2 | Integração do cliente com armazenamento e publicação compatíveis | Entregue em produção em 25/11, PR #289, fonte `fed288d8e`; atualização R2 corrigida e mesmo post/link aprovado em staging. A versão de produção conferida em 27/11 inclui a entrega. [Fechamento](https://github.com/informach/sistema-zero/pull/289) |
| LG05 | Regras e projeções novas do Pinta | 2 | Gravador, fila e leitores admitindo o formato novo | Concluído em produção em 28/11: fonte `998851970`, sete serviços saudáveis e seus predecessores retirados; gravador único 8/nativo 9. Layout, conta e três projeções aprovados. [Fechamento e provas](../qa/2026-11-27-lg05-oficina-projetada.md) |
| LG06 | Molda Cenários para alunos com acesso ao Molda | 3 | Acesso, Jornada e percursos completos JavaScript/Python | Concluída em produção em 29/11, fonte `7fe1073a8`: Cenários/Regiões abertos aos alunos elegíveis, Arquipélago só equipe; uma release Python ativa, conta/reabertura/retrato e limpeza aprovados. [Plano](../superpowers/plans/2026-11-28-lg06-molda-cenarios.md) e [provas](../qa/2026-11-28-lg06-molda-cenarios.md) |
| LG07 | Habilitação da prévia isolada do Studio | 3 | Runtime, origens e browsers qualificados; continuidade da conta | Concluída em produção em 29/11: PR303/f45209fca, onda 46303384020 aprovada, dois apps saudáveis e predecessores retirados. Três engines/quatro origens aprovadas em 46304194646; contas adulta/Kids salvaram e reabriram sem dados locais. Quatro QA próprios limpos, campanhas/Python preservados. [Plano](../superpowers/plans/2026-11-29-lg07-previa-isolada.md) · [QA](../qa/2026-11-29-lg07-previa-isolada.md) |
| LG08 | Promoção da nova distribuição Python | 3 | Qualificação e configuração coerentes em todas as pontas | Concluída junto com LG06 em 29/11: distribuição exata qualificada, Worker/catálogo/aplicativos alinhados, uma release ativa e projetos existentes preservados. [Provas](../qa/2026-11-28-lg06-molda-cenarios.md) |
| LG09 | Qualificação simulada dos exemplos atuais | 4 | Contratos, cobertura e estabilidade no runner | Concluída em 29/11: mundo 16 regiões × 5 voltas, inventário lógico 6/6 texturas, 84,02 MiB estáveis nos retornos; Python 2D 20/20 e Reino Zero/Pro 12/12, além da bateria anterior. Leitura final 46313943606 aprovada. Aparelhos e ampliações futuros. Sem deploy. [Plano](../superpowers/plans/2026-11-29-lg09-aparelhos-e-exemplos.md) · [QA](../qa/2026-11-29-lg09-aparelhos-e-exemplos.md) |
| LG03 | Publicação gradual das aulas | Final — conteúdo | Vídeos, atividades, materiais e Jornada conferidos | Adiada para a fase final por depender de conteúdo; não bloqueia código. Parcial, conferida em produção em 28/11: Ilha do Farol 3/3 e Jardim Secreto 2/2 em Kids e Adultos; Pinta e Moedas em rascunho, 0/1 em cada público |
| LG10 | Integração e estreia do Arquipélago V2 | Última | Arquipélago pronto e validado para integração; demais pendências anteriores concluídas | Adiada por orientação da usuária em 29/11: o Arquipélago ainda não está pronto. Integrar e estrear somente ao final, preservando progresso, casa e itens. Não iniciar como sucessora automática da LG09 |

Entregas exclusivamente técnicas avançam primeiro, sem esperar LG03 ou LG10. LG02 só entra na versão pública após sua qualificação. LG06 inclui a distribuição Python necessária aos cenários. A promoção definida na LG08 foi incorporada integralmente à LG06. LG07 e LG09 foram concluídas em 29/11, respectivamente em produção e por qualificação simulada. A próxima frente é o fechamento técnico independente de conteúdo. LG03 fica na fase final e LG10 é a última entrega, aguardando a prontidão do Arquipélago e o encerramento das pendências anteriores.

## Funcionalidades do levantamento ainda por concluir — prioridade atual

[Rastreio completo das21frentes, evidências e plano de execução](2026-11-29-retomada-tecnica-do-levantamento.md). O critério é concluir funcionalidade → integrar → qualificar → publicar → conferir em produção. Os estados abaixo foram cruzados com o código, incluindo a fonte efetivamente publicada; não são apenas ausências de recibo.

| ID / ordem | Funcionalidade | Falta confirmada | Entrega necessária |
| --- | --- | --- | --- |
| CT01 — publicado e aceito | Criança editar o apelido público | Publicado em 385ea6a9a; renovação de sessão e preservação do nome privado; CI 13/13 | Aceite Kids concluído em 30/11: edição, recarga e restauração do apelido |
| CT02 — publicado | Gerador de voz com concorrência adequada | Concorrência 4 e lote 12 publicados; complemento PR306/main 6e5a593af, onda Admin 46361916726 | Conservar cache e retomada; sem produzir aulas |
| CT03 — SQL qualificado; gates finais | Pinta regional nos blocos de aula | SQL, Members HTTP/Postgres completos, Pensa, demais bancos, Auth e tipos Members aprovados em QA817; tipos globais em paralelo | Nova fonte com 11+13/config; merge protegido, três ondas e aceite técnico publicado |
| CT04 — publicado para equipe e aceito | Exemplos grandes atuais para a equipe | Origem ativa em Community/Kids 385ea6a9a; equipe HEAD 200, anônimo 401 e aluno autenticado 404 nos três arquivos | Conservar restrição de equipe; curadoria e abertura ao aluno são conteúdo futuro |
| CT05 — publicado | Medidor canônico de texturas | Publicado em 385ea6a9a com artefato fe7d6802 qualificado por 95 s no GitHub; cobertura completa de 4/4 texturas e 83.888.132 bytes lógicos ao final | Conservar limites: cobertura desconhecida não aprova; resultado lógico final não é pico, VRAM física ou promessa de desempenho geral |

O fechamento do mundo regional da oficina livre nas LG04/LG05 não incluiu o bloco de aula CT03. A qualificação simulada LG09 não entregou a infraestrutura de produção CT04 nem corrigiu o medidor CT05. Essas lacunas técnicas não dependem da criação de aulas ou do Arquipélago.

O exportador regional da galeria pessoal e a rolagem do quarto já possuem implementações equivalentes na fonte publicada; não reabrir por ausência de um SHA de commit. Histórico local, cache, ícone alternativo sem WebGL e compilação hospedada continuam nos limites aceitos. Os recibos e o rastreio distinguem entregas concluídas, código existente ainda por promover, integração a implementar, conteúdo e regras mantidas.

Toda carga pesada fica no GitHub. Ao concluir uma transição, manter o caminho novo integralmente em uso, preservando dados e retirando as implementações de autoria/salvamento substituídas.

## Primeira versão com melhorias prontas

**LG01** reúne as correções da revisão, miniaturas dos modelos 3D, botão que entra e sai da tela cheia, pedido de ajuda na recuperação do Pinta e atualização da publicação do mesmo jogo no Mural.

- [x] Conferir os commits, contratos e migrações que precisam acompanhar cada entrega.
- [x] Validar criação e reabertura no perfil infantil indicado, menu e miniaturas na prévia Admin e demais percursos/falhas nas provas automatizadas, com os limites descritos no recibo de aceite.
- [x] Implantar a versão compatível e registrar o resultado observado em produção.

Resultado: `538ae843b7534239a715a1d0a6c2a9d32d54604d`, sete serviços saudáveis, Worker e imagem qualificados, catálogo Python anterior preservado. O CI passou nos 13 jobs; rotas públicas, executor e preservação dos cursos passaram após a implantação. [Entrega e escopo do aceite](../qa/2026-11-23-lg01-melhorias-prontas.md), [recibo de produção](../../.audits/review-7-dias-2026-11-23/lg01-production-release.json). Na sessão compartilhada, fullscreen foi recusado pelo próprio navegador e passou nos testes reais de Chrome/CI; ajuda e Mural positivos foram verificados com PostgreSQL de teste, sem enviar recados ou posts reais.

**LG02** qualifica o aquecimento e a reutilização do contêiner em staging com o executor real.

- [x] Medir a primeira verificação e as seguintes no executor real, com jogos sintéticos; [resultados e limites da prova](../qa/2026-11-23-lg02-executor-real.md).
- [x] Concluir as provas de duas abas do perfil, aquecimento, execução e limpeza após corrigir a destruição compartilhada. A reserva SQLite com posse exclusiva passou os casos de falha na máquina reutilizável e preservou a outra aba.
- [x] Conferir isolamento entre perfis, limites de capacidade e comportamento quando o contêiner dorme.
- [x] Decisão de 23/11: excluir aquecimento e reutilização da LG01. Os pontos foram corrigidos e a qualificação hospedada passou em 24/11.
- [x] Concluir o CI da fonte final, repetir aquecimento/verificação e recusas nos aplicativos atualizados de staging e promover pelo fluxo canônico.

Resultado: PR #286, fonte `0180e39fd`, onda `45409371184`, sete serviços saudáveis e Worker `99386c58`. A imagem exata passou 66 cenários; a matriz hospedada cobriu falhas entre abas, capacidade, suspensão, Pro e navegação 3D. Duas abas autenticadas aprovaram 6/6 e 5/5 objetivos, sem prêmio duplicado. Main foi integrado normalmente em staging, preservando Jardim, vozes, apelido e quarto. Permanecem os limites de capacidade, cache de cinco minutos e duração dos objetivos; Python fica fora do aquecimento. [Fechamento e provas](../qa/2026-11-24-lg02-aquecimento-seguro.md).

Entradas posteriores ao plano: o apelido infantil editável e a correção de rolagem do quarto não entraram na LG02 de produção. O quarto recebeu publicações posteriores pela frente de construção, registradas no [fechamento de 26/11](../reviews/2026-11-25-campanhas-embaixadores-origens/funcionamento-apos-publicacao.md); não reabrir como pendência da LG02. A promoção específica do apelido não foi confirmada nesta conferência e conserva seu acompanhamento próprio, com os limites de identidade e as permissões do responsável.

## Publicação das aulas

**LG03 — fase final, dependente de conteúdo.** Retomar depois das entregas exclusivamente técnicas. Começar por **Meu primeiro desenho no Pinta** e **Moedas no caminho** quando vídeos, materiais e atividades estiverem finais; depois, os demais cursos conforme a sequência pedagógica e sua prontidão. Não iniciar elaboração, reconciliação editorial ou publicação como sucessora automática da LG09. A concorrência do gerador de voz foi separada como CT02, na fila de código anterior à LG03.

- [ ] Conferir vídeo, instruções, atividade e material de cada aula contra a interface atual.
- [x] Promover materiais/cadastro do Jardim: publicado nos dois públicos, com vídeos finais e caderno; recibo e consulta de 27/11 abaixo.
- [ ] Conferir o papel do curso, o acesso e a apresentação na Jornada.
- [ ] Publicar individualmente e percorrer a aula com um perfil elegível.
- [ ] Reconciliar os títulos dos materiais com os registros do Admin antes de criar ou importar cursos.

Na primeira consulta de 23/11, **A Ilha do Farol** estava em rascunho com 0/3 aulas publicadas; **O Jardim Secreto**, com 0/2; **Meu primeiro desenho no Pinta** e **Moedas no caminho**, com 0/1 cada. Uma nova leitura de produção às 00:08 UTC de 24/11 (21:08 de 23/11 em São Paulo) confirmou **A Ilha do Farol publicada com 3/3 aulas em Kids e Adultos**, por outra frente. Members, Admin e Kids receberam o ajuste de 32 falas em `8d87bbff8`, já incorporado à LG01. **Transformando o vilão em aliado** já estava publicado com 7/7 aulas e não é uma publicação nova desta etapa.

**Conferência de 27/11, 11:11 UTC (08:11 em São Paulo):** consulta GET ao Members de produção confirmou Ilha do Farol 3/3 e **Jardim Secreto 2/2 publicados nos dois públicos**. [Recibo de publicação do Jardim](../aulas-interativas/faisca/o-jardim-secreto/publicacao-production.json). Pinta e Moedas permanecem em rascunho, com 0/1 aula em cada público. Moedas tem duas aulas cadastradas em staging; seu [recibo](../aulas-interativas/faisca/poder-moedas-no-caminho/publicacao-staging.json) ainda registra vídeos provisórios, que não autorizam publicação em produção. Materiais e roteiros seguem o trabalho da LG03.

A proposta posterior do Construtor está no PR #287, em rascunho, com seis protótipos nativos e apoio de telas/reinício preparado. Sua receita Windows foi corrigida em `61de040ee`, preservando os projetos. Esse currículo segue revisão própria: importar e avaliar na interface/WebGL, concluir artes 3D e avaliação de aparelhos, fechar a matriz pedagógica e só então reescrever/publicar roteiros, manifestos e materiais. A prioridade dos cursos já listados na LG03 permanece. [Revisão e limites dos protótipos](../qa/2026-11-24-lg02-aquecimento-seguro.md).

## Integrações regionais do Pinta

**LG04 foi entregue em produção em 25/11**, com o percurso regional compatível no Estúdio livre. O [PR #289](https://github.com/informach/sistema-zero/pull/289) registra o fechamento posterior aos documentos de qualificação: CI com 13 jobs, onda de produção `45587390047`, sete serviços em `fed288d8e`, Worker e imagem qualificados. A correção de ETag do R2 passou na atualização do mesmo post/link em staging. A fonte `61ba772a6`, ativa em Members e Kids na conferência de 27/11, descende dessa entrega. Os registros intermediários do [plano](2026-11-24-lg04-pinta-estudio-conta-mural.md) e do [QA](../qa/2026-11-24-lg04-pinta-estudio-conta-mural.md) são históricos e não substituem esse fechamento.

- [x] Integrar a captura e a biblioteca regional aos caminhos públicos do Studio.
- [x] Concluir o uso do escritor compatível no cliente, incluindo adoção e leitura dos projetos anteriores.
- [x] Comprovar criar → importar → editar → salvar na conta → fechar → reabrir em contexto vazio → publicar → atualizar a publicação → jogar. Aceite infantil em staging; produção teve conferência de fontes, build/check e interface pública. Dois contextos no mesmo computador, sem segundo aparelho físico (LG09).
- [x] Exercitar interrupção, conflito entre escritores e recuperação sem perda de referências nas provas da LG04, com os limites discriminados no fechamento do PR.
- [x] Conferir separadamente os blocos de aula legados: checkpoints preservados e importação regional explicitamente recusada nesses blocos.

**LG05** libera regras e projeções novas apenas quando o gravador, a fila, os leitores e os destinos preservarem os novos documentos. Elevar o teto anunciado do formato depende dessa integração.

Retomada autorizada em 27/11: conferir autoria e edição do nativo 9, persistência local/causal, leitura e escrita de nuvem 8, recuperação e exportação, incluindo a admissão do corpo pelo BFF. Preservar os originais, recusar leitores incompatíveis e qualificar os destinos antes de elevar capacidades públicas. A distribuição Python estava prevista para a LG08 nessa retomada; foi concluída junto com LG06/LG08 em 29/11. Prévia isolada e Arquipélago V2 conservam suas etapas próprias.

[Plano de execução LG05](../superpowers/plans/2026-11-27-lg05-regras-projecoes.md): entrega A prepara leitor causal 8, prova do BFF e instalação integral da cópia da conta, conservando gravador 7/teto público 8. A entrega B integra autoria projetada e destinos antes de ativar gravador 8/teto 9. Não confundir a leitura preparada localmente com liberação pública ou produção.

Orientação adicional de 27/11: ao terminar a transição, a implementação nova deve ser o caminho único em uso. Retirar os gravadores, seletores e fluxos substituídos; preservar arquivos e projetos existentes pela leitura/importação e migração compatíveis, sem manter dois sistemas de autoria ou salvamento em paralelo.

O download regional já existe. A janela focal oferece edição leve; Avançado abre o editor completo. Esses caminhos devem ser preservados durante a evolução da integração.

## Liberações controladas

**LG06 — Molda Cenários (orientação atualizada em 28/11):** abrir para todo aluno que já tenha acesso ao Molda, preservando produto, faixas e Jornada. A parte do Arquipélago Vagalume fica exclusiva da equipe. Concluir os percursos oferecidos em JavaScript e Python antes de encerrar a liberação; as regiões também dependem dos leitores qualificados nos dois destinos. A distribuição Python necessária aos cenários passa a integrar a LG06, com alinhamento de catálogo, runtime e aplicativos; a promoção prevista na LG08 foi atendida nesta mesma liberação. A lista piloto anterior foi substituída por esta orientação. [Execução e provas](../superpowers/plans/2026-11-28-lg06-molda-cenarios.md).

**LG07 — Prévia isolada:** implantar runtime e origens permitidas, validar os navegadores atendidos e habilitar o recurso em uma etapa própria. Acompanhar execução, erros e comportamento do editor; manter uma forma de retornar ao caminho anterior.

**LG08 — Python (concluída junto com LG06 em 29/11):** a distribuição qualificada foi promovida com Worker, serviços, catálogo, autorizações e origens/CSP alinhados. Uma release ativa para novas criações; projetos existentes e seus runtimes preservados. A qualificação e a promoção estão registradas no relatório LG06, sem uma segunda liberação duplicada.

Para cada liberação:

- [ ] Registrar a configuração anterior e a configuração aplicada.
- [ ] Validar o percurso principal e as recusas com os perfis envolvidos.
- [ ] Acompanhar o uso antes de ampliar o público.
- [ ] Registrar a verificação e a forma de retorno à configuração anterior.

## Mundos grandes e Arquipélago V2

**LG09** qualifica os exemplos atuais por testes remotos e simulação, conforme escolha da usuária em 29/11. Registrar cobertura, estabilidade, tamanhos e memória sem extrapolar para desempenho físico. Notebook com GPU integrada, aparelhos móveis e metas ampliadas da auditoria ficam como avaliações futuras, fora do bloqueio de encerramento.

A galeria de exemplos grandes permanece para a equipe até a seleção de exemplos adequados a cada etapa da Jornada, com o percurso de criação, armazenamento e publicação comprovado.

**LG10 — última entrega, aguardando prontidão:** o Arquipélago ainda está em desenvolvimento e não está pronto para integração, conforme orientação da usuária em 29/11. Retomar este lote somente depois de concluir as demais pendências do plano e de a frente do Arquipélago entregar o mundo pronto e validado para integração. Nesse momento, conferir o escopo existente, concluir a ligação com o jogo integrado e comprovar a preservação de progresso, casa e itens antes da estreia. Manter autoria/publicação restritas à equipe. A LG10 não bloqueia aulas nem outras entregas independentes.

## Limites que podem ser mantidos

- Histórico local do Pro com até 50 versões ou 20 MiB por projeto, com comunicação clara de que é local e de quais conteúdos cobre.
- Cache de 64 miniaturas e uso do ícone quando não houver WebGL ou leitura válida do modelo.
- Compilação hospedada para os projetos que não forem compatíveis com a montagem local.
- Suspensão do contêiner após cinco minutos, sujeita aos resultados das medições de custo e latência.
- Compra pelo responsável e ferramentas compatíveis com as faixas da Jornada.

Histórico em nuvem fica como possível evolução conforme a necessidade observada. Os limites de memória, custo e armazenamento devem ser revistos com medidas, sem aumentos gerais antecipados.

## Como retomar cada etapa

Escolher um ID do quadro e registrar seu escopo antes de executar. Ao concluir, atualizar o estado, marcar os critérios atendidos e acrescentar links para os commits, verificações e configuração aplicada. Se uma etapa for dividida, manter a ligação com seu ID original.

| Data | ID | Resultado e evidências |
| --- | --- | --- |
| 30/11/2026 | Código / onda principal | PR305 / 385ea6a9a publicado nos cinco serviços pela onda 46349972183; CT01, concorrência 4 e CT04/CT05 em produção. Aceites autenticados pendentes; complemento de lote de voz no PR306; CT03 em implementação |
| 29/11/2026 | Ordem / código primeiro | Orientação ampliada: integrar e implantar primeiro o que depende só de código; LG03 e LG10 ficam ao final por dependerem de conteúdo, com Arquipélago por último. Retomar as funcionalidades do levantamento por CT01–CT05, com estado confirmado em código e produção |
| 29/11/2026 | Ordem / LG10 | Usuária determinou Arquipélago por último: ainda não está pronto para integrar. LG10 adiada até prontidão e conclusão das demais pendências. A indicação inicial de LG03 como próxima foi substituída pela prioridade de código registrada acima |
| 29/11/2026 | LG09 | Concluída no escopo simulado escolhido: cinco voltas nas 16 regiões, 6/6 texturas inventariadas, 84,02 MiB lógicos estáveis nos retornos; galerias atuais 20+12. Mundo46313645015 e leitura46313943606 success. Sem certificação física, ampliações ou deploy. A indicação inicial de LG10 como próxima foi substituída pela reordenação registrada acima |
| 29/11/2026 | LG09 — preparação anterior | Bateria remota e roteiro entregues; motores/jogoD46306176829 success (14+7), contratos77, mundo2km2 e Python6; recibos qualificados em46307414272. Integral pendente de aparelhos e critérios de cobertura/memória/metas. Nenhum deploy |
| 29/11/2026 | LG07 | Concluída: PR303/f45209fca, onda 46303384020 e prova pública 46304194646 aprovadas; contas adulta/Kids com nuvem e reabertura sem dados locais, quatro QA próprios limpos. Dois apps novos únicos ativos, campanhas/Python preservados. Próxima técnica LG09 |
| 29/11/2026 | LG06/LG08 | Concluídas em produção: modo aberto/regiões true, uma release Python ativa, JavaScript/Python qualificados; aceites públicos 46228282769 e 46230138854 aprovados, CORS corrigido, conta/reabertura/retrato e limpeza próprios aprovados. Sete serviços na fonte 7fe1073a8, campanhas preservadas. Próxima LG07 |
| 28/11/2026 | LG06 | Escopo atualizado: todos os alunos com acesso ao Molda; Arquipélago Vagalume só equipe. 95 recibos visuais, cobertura dos blocos, famílias Python, publicação JS e contratos de acesso aprovados no GitHub; catálogos dos dois ambientes gerados. Candidata `8735519b4` aprovada em 13/13 gates e integrada pelo PR 302 em `7fe1073a8`; Python/JS qualificados. Fixture do Clube corrigido e Kids 1.792/1.792; nova validação staging corrigida em `46220919006`. Código de produção publicado em `46213194827`, sete serviços saudáveis e predecessores retirados; catálogo anterior e Cenários fechados até o aceite/ativação |
| 28/11/2026 | LG05 | Concluído: PRs 299/301, fonte `998851970`, ondas `46188933802` e `46190622754` aprovadas; três projeções/aquecimento no GitHub `46190951736`; nove serviços saudáveis, um gravador 8/nativo 9, campanhas 121/121 preservadas. Layout e reabertura aprovados; QA próprio limpo. Próximo LG06; LG03 continua parcial |
| 27/11/2026 | LG05 A | Leitor causal 8/BFF e instalação canônica separados da escrita pública 7/teto 8. Três variantes nativas 9 preservadas; offline, ACK perdido, leitores antigos e formatos inválidos conferidos. Core 3.371, Pinta 3.010 e Member Shell 2.832 aprovados; 893 guardas, cinco aulas em Chrome e sete objetivos do Farol aprovados. Tipos, Biome e gerados conferidos. Sem deploy; [qualificação e condicionais](../qa/2026-11-27-lg05-leitor-compativel.md) |
| 27/11/2026 | LG05 | Responsável autorizou seguir com a etapa e manter este plano atualizado. Levantamento e implementação locais em andamento; produção ainda sem a liberação dos formatos novos |
| 27/11/2026 | Conferência | API de produção confirmou LG03 parcial: Ilha 3/3 e Jardim 2/2 nos dois públicos, Pinta e Moedas 0/1. Railway: Members/Kids saudáveis em `61ba772a6`, incluindo LG04; sem operação pendente. `CENARIOS_MODO` e `CENARIOS_REGIOES` ausentes; prévia isolada e origem da galeria ausentes nos dois apps; política anterior preservada. Nenhuma mutação remota |
| 25/11/2026 | LG04 | Entregue pelo [PR #289](https://github.com/informach/sistema-zero/pull/289), fonte `fed288d8e`, onda `45587390047`. Conta, reabertura fria e publicação/atualização no mesmo link aceitas em staging; produção conferida sem posts de QA. Nativo 8/nuvem 7 e PNG 5/cena 4 preservados. Reabertura em dois contextos, sem segundo aparelho físico |
| 24/11/2026 | LG02 | Concluída: PR #286, CI com 13 jobs, plano zero e onda canônica `45409371184` aprovados. Sete serviços em `0180e39fd`, Worker `99386c58`, duas aplicações saudáveis na imagem qualificada. Staging teve 20 serviços e aceite infantil aprovados; main integrado sem mudar seu conteúdo concorrente. Runtime, rotas públicas, catálogo, cursos e controles conferidos após o deploy. [Recibo e limites](../qa/2026-11-24-lg02-aquecimento-seguro.md) |
| 24/11/2026 | LG01 | Concluída: PRs #283/#285 integrados, CI com 13 jobs e plano aprovados, onda canônica `45315948453` concluída. Sete serviços em `538ae843b`, dois contêineres ready, HTTP 200 nas rotas públicas e no executor após o deploy. Cursos preservados; aquecimento permanece na LG02 |
| 23/11/2026 | Registro | Proposta preservada para execução gradual; etapas pendentes |
| 23/11/2026 | LG01 | Push reexecutado com 13 checks aprovados e PR #283 integrado normalmente. R15: índice vazio do GitHub impede o controlador de localizar o PR válido; correção isolada no PR #285, com 113 testes e prova readonly real aprovados, em qualificação remota |
| 23/11/2026 | LG01 | CI do PR, plano vazio e onda canônica aprovados; oito serviços no SHA final, menu e 24 miniaturas conferidos, projeto infantil reaberto salvo. O cancelamento da rodada automática deixou sete checks obrigatórios cancelados; reexecução integral solicitada, sem alterar proteção |
| 23/11/2026 | LG03 | Confirmada publicação concorrente de A Ilha do Farol: 3/3 aulas em Kids e Adultos. Leitura de produção, sem executar o publicador nem alterar conteúdo pela LG01. Os demais minicursos seguem em rascunho |
| 23/11/2026 | LG01 | R14 reproduzido e corrigido: gestos do Pinta conservam a prévia após deslocamento do papel. 76 testes UI e quatro percursos desktop/toque aprovados, tipos Pinta/Studio sem erros. Nova candidata `9a8a1a9f2` em CI e homologação |
| 23/11/2026 | LG01 | Miniaturas dos 24 modelos conferidas na prévia Admin autenticada. Defeito R13 no menu incorporado corrigido em `a5d684728`, com testes de regressão e navegador. Nova rodada final de CI, plano e staging em andamento; produção ainda pendente |
| 23/11/2026 | LG01 | Candidata em `release/lg01-melhorias-prontas-20261123`, baseada em `f8910ee05`, com aquecimento removido. [Escopo, dependências, provas e sequência de implantação](../qa/2026-11-23-lg01-melhorias-prontas.md) |
| 23/11/2026 | LG02 | Consulta autenticada ao executor real de staging: `/v1/check/warm` respondeu 404. Aquecimento e reutilização excluídos da candidata; faltam implantação e provas reais de falhas, concorrência e isolamento |
| 23/11/2026 | LG02 | Worker implantado em staging para a prova. Falha em uma aba derrubou outra verificação válida da mesma identidade; identidades diferentes passaram. [Reprodução R12 e contraprovas](../qa/2026-11-23-lg02-executor-real.md). A candidata LG01 passou no mesmo caso com contêineres exclusivos e substituiu o Worker de staging |
| 23/11/2026 | LG01 | Preparadas somente as listas de dependências do build em seis serviços de produção; deployments ativos preservados. Plano Railway atualizado: zero diferenças. CI completo do PR e implantação ainda em acompanhamento |
| 23/11/2026 | LG01 | Sessão QA localizada; host antigo de homologação recusava capacidades do catálogo novo, inclusive ao criar JavaScript. Contrato da candidata aceita a mesma resposta. Staging alinhada a `3664ae334`; implantação canônica restrita aos oito serviços da etapa no run `45251978046` |
| 23/11/2026 | LG03 | Revisados os commits concorrentes `d86ce9eab`, `9a03115e0` e `ca8c490a0`, com 81 testes aprovados. Missão do Jardim, caderno único e correção do operador preservados no trabalho local, fora da candidata congelada da LG01 |

Registro histórico LG05 de 27/11, superado pelo fechamento acima: o leitor causal da PR 298 está integrado em main (`0a8d77918c3aec8c1409afad81334a3629602e8f`), com CI completo aprovado. Ainda não há novo deploy de produção atribuído à LG05. A entrega B passou nas provas reais de edição e recuperação desktop/toque e no botão Jogar → Studio para isométrico/hexagonal; suíte ampla e atualização/publicação continuam em qualificação. O escritor público segue 7/teto 8 até a implantação do retorno compatível, que precisa incluir PNG 6. [Acompanhamento e evidências](../superpowers/plans/2026-11-27-lg05-regras-projecoes.md).


**2026-11-29 01:54 UTC — contrato de orçamento corrigido:** a rodada `46212363473` recusou a barreira inicial de manutenção porque a expectativa de `staging-deploy-workflow.test.ts` ainda fixava 90 minutos, enquanto o workflow foi atualizado para 120. Ajuste somente do valor esperado para o novo orçamento já documentado; todos os deadlines individuais e demais asserções permanecem. A falha ocorreu antes do deploy. A expectativa será validada no primeiro passo da nova rodada oficial; nenhum teste pesado local.


**2026-11-29 — preparação de código em paralelo, abertura ainda condicionada à staging:** a onda de produção de sete serviços pode antecipar exclusivamente as imagens da main `7fe1073a8`, árvore da candidata `8735519b4` aprovada em 13/13 gates. O diff com a produção LG05 contém provas/recibos, metadados de exemplos, catálogos inativos e preservação dos nomes de configuração; não muda as implementações de autorização/armazenamento dos serviços. Permanecem `CENARIOS_MODO=desligado`, `CENARIOS_REGIOES=false`, catálogo/hosts Members e seletores Worker anteriores. Essa preparação substitui a espera pela staging somente para o código já qualificado; a ativação funcional nova, Worker/Python e abertura aos alunos exigem aceite da staging. O controlador oficial continua exigindo SHA exato, plano sem deriva, triggers desligados, Members/Auth juntos, V1 e retirada dos predecessores. Funnel/Referrals não entram nesta onda; campanhas preservadas. Não há build local.


**2026-11-29 01:59 UTC — preparação de produção em andamento:** workflow `46213194827`, fonte main `7fe1073a8`, publicou Members `92def714-2782-48d2-a259-ced0f580814b`; predecessor LG05 observado `REMOVED`. Leitura SSH readonly confirmou fonte/deployment, arquivo da política nova `1d2224e2…` e seu SHA, mas seletor efetivo continua `022e5b54…`, modo `desligado` e regiões `false`. Nenhuma ativação Python/Cenários. Auth e aplicativos seguem pela barreira canônica, sem POST manual adicional. A staging `46213048402` aprovou a barreira de manutenção corrigida e prossegue nas suítes completas.


**2026-11-29 02:12 UTC — código em produção concluído:** `46213194827` aprovado, estado `PRODUCTION_WAVE_PASSED`, Jornada versão 4 preservada. Sete serviços conferidos por metadados nativos: fonte exata `7fe1073a8`, `SUCCESS`, predecessor de cada um `REMOVED`; sem alterações de configuração pendentes. Funnel/Referrals conservam os mesmos deployments. Members continua com seletor `022e5b54…`, dois hosts, `desligado`/`false`, sem lista. A API publicada confirma `{aberto:false,regioes:false}`. Worker sem deriva nos dois ambientes e pools saudáveis. **LG06 continua incompleto:** faltam CI/deploy/aceite da staging e a ativação coordenada e aceite de produção.


**2026-11-29 02:18 UTC — staging 12/13:** o workflow oficial `46213048402` concluiu os 12 gates paralelos e a suíte geral de pacotes web/serviços, agora sem a falha do fixture de moderação. O job geral continua nos testes do Studio e nas verificações finais; nenhum deploy staging foi iniciado. A definição nativa do serviço Instituições também foi comparada à declaração atual: build/deploy/source correspondentes, saudável e sem configuração pendente. Produção de código permanece concluída e fechada funcionalmente.


**2026-11-29 02:34 UTC — somente tipos restantes:** staging `46213048402` concluiu testes Studio, fontes/exports dos kits, autorizações Python e Members com PostgreSQL, Pensa integrado e sessões Auth/desktop/navegador. Job geral no typecheck de todos os pacotes, mantendo compiladores sequenciais e 6 GiB; demais 12 gates aprovados. Ainda sem deploy staging ou ativação nova. Nenhuma suíte/build/typecheck local.


**2026-11-29 03:06 UTC — tipos bloquearam a staging:** `46213048402` terminou em 12/13, sem job de deploy. Todas as suítes passaram; o typecheck encontrou incompatibilidades das entregas integradas de habilidades, moderação, uso de tempo e Instituições. Correção isolada: enum de habilidades a partir da lista canônica (sem inferir `never[]`), fixture de moderação derivado da porta real, tuplas/índices/headers tipados, linhas SQL comparadas como valores, quiz completo tipado pelo esquema e validação real do quiz importado. O caso intencionalmente inválido de habilidades continua negativo e explícito. Nenhuma regra de acesso, asserção ou deadline removida. Conferir tipos dos seis pacotes afetados, HTTP/fixtures e SQL descartável no GitHub antes da próxima rodada oficial. Produção continua saudável, com catálogo anterior e Cenários fechado.


**2026-11-29 03:14 UTC — correções de tipos aprovadas:** workflow `46218849492`, fonte da prova `9a0109f62`, correção `ec352fada`. Tipos dos seis pacotes aprovados; 177 testes aprovados, zero falhas, incluindo HTTP e PostgreSQL real de Members (107) e Instituições (11). Biome conferiu os nove arquivos sem modificações; seus SHA-256 são idênticos aos efetivamente executados no runner. Retomar o CI oficial dos 16 serviços com esses contratos corrigidos. Nenhuma implantação ou ativação feita pela prova.


**2026-11-29 03:20 UTC — lote 11 preservado e CI retomado:** antes do push, a staging avançou para `1866412f1` (correções de tipos da outra frente + Admin/convites/pessoas das Instituições). A integração `b406ac8eb` preserva essa linhagem e LG06. Os cinco conflitos eram representações de tipos/fixtures: mantido o contrato da porta de moderação e os guards explícitos, e preservado o fixture SQL parcial intencional da outra frente. Workflow oficial `46219754419`, CSV 16 e Instituições independente excluída. A rodada ancestral `46218602525` foi encerrada só após comprovar ancestralidade, ausência de job de deploy e substituta explícita pendente. A prova ampliada `46219867068`, fonte `31e5954da`, confere nove pacotes, testes novos e SQL sobre a integração atual, em paralelo com o CI. Aceite público preparado `67cacb29b`, ainda sem push, agora fixado em `b406ac8eb`. Produção permanece no código saudável `7fe1073a8`, Python anterior e Cenários fechado.


**2026-11-29 03:35 UTC — falhas novas do lote 11 antecipadas e corrigidas:** `46219867068` aprovou sete dos nove pacotes, mas encontrou o contrato de ref do Input no Admin e cinco incompatibilidades dos fixtures de convites. Fonte `e11323a5c` corrige o tipo compartilhado para as props nativas do React 19 (o componente já encaminha as props ao input), exige vínculo existente nos fixtures e tipa os contextos HTTP de recusa. Nenhuma asserção/limiar removido. CI oficial `46220919006`; a ancestral `46219754419` foi encerrada sem job de deploy após a substituta explícita ficar pendente. Prova ampliada `46220970963`, fonte `6be91d13f`, inclui dez pacotes, testes novos e SQL. Instituições observada em implantação independente da mesma fonte `e11323a5c`, preservada fora do CSV. Aceite preparado, ainda sem push, também fixado nessa fonte. Produção continua saudável e funcionalmente fechada para LG06.


**2026-11-29 03:45 UTC — integração completa aprovada antecipadamente:** `46220970963`, fonte `6be91d13f`, aprovou tipos dos dez pacotes, 455 testes, zero falhas, incluindo HTTP, interfaces, UI e SQL real de Members (107) e Instituições (15). Biome conferiu 12 arquivos sem modificá-los; SHA-256 dos 12 idênticos à fonte oficial `e11323a5c`. A árvore da prova só acrescenta seu próprio workflow de diagnóstico à árvore oficial. A rodada oficial `46220919006` continua na mesma fonte; nenhum novo ajuste ou reinício necessário. Produção ainda com catálogo anterior e Cenários fechado.


**2026-11-29 04:41 UTC — CI oficial aprovado em 13/13:** `46220919006`, tentativa 1, fonte `e11323a5c`, concluiu todas as suítes e o typecheck global. A etapa `deploy-staging` começou na mesma rodada, com CSV dos 16 serviços e Instituições independente preservada. Não antecipar os seletores Worker/Members: aguardar fonte, saúde e retirada dos predecessores na onda. Produção já tem código saudável `7fe1073a8`; Python novo/Cenários continuam sem ativação.


**2026-11-29 05:16 UTC — staging ativada; aceite publicado em andamento:** CI/onda `46220919006` aprovado, 16 serviços na fonte `e11323a5c`, predecessores retirados. Worker `4ca855ce-1b05-4ba4-a8c0-3a2463933780` preserva configuração/pools/imagem e troca somente os seletores. Members `348a90c9-f175-4d59-ba6b-97d0aa001617`, mesma fonte, carrega política `293ffdef…`, seis hosts, modo aberto/regiões true. A API confirma uma única release Python ativa (`2026-11-28-cenarios-1`); anteriores retiradas da autoria e mantidas para projetos existentes. Cena própria reaberta sem armazenamento local após a onda, revisão/documento idênticos ao backup. Cena e mundo próprios removidos, ambos 404, conteúdo anterior preservado. Aceite canônico no GitHub `46228282769` em andamento; produção continua sem ativação. Nova staging concorrente `e76051e37` observada, preservada; não substituir a fonte implantada nem cancelar seu CI.


**2026-11-29T05:21:05.068Z — aceite de staging aprovado; ativação funcional de produção:** [46228282769](https://github.com/informach/sistema-zero/actions/runs/46228282769), fonte do operador `10307393e`, aprovou entrega pública por hashes/representações/CSP e os três casos Python, com limpeza lógica confirmada e nenhum resultado remoto desconhecido. Recibos preservados em `.cache/lg06/public-acceptance-staging/`. Worker de produção promovido para `73a68208-68c2-4062-9721-5d95fa688b34`, somente seletores alterados, pools/imagem/cron/subdomínio preservados, 5+5 saudáveis. Configuração Members aplicada: política `1d2224e2…`, três hosts, modo aberto/regiões true, sem lista. Reinício da mesma fonte `7fe1073a8` em `1c0583b1-3952-48d1-9d97-2c995e856475` ainda em andamento; aceite final e limpeza de produção pendentes.


**2026-11-29 05:29 UTC — aceite de conta de produção e CORS corrigido:** fonte Members `7fe1073a8`, deployment `1c0583b1-3952-48d1-9d97-2c995e856475` saudável e predecessor `92def714…` REMOVED. API de acesso retorna aberto/regiões true; catálogo publicado tem exatamente uma release Python ativa `2026-11-28-cenarios-1`, anteriores retired para compatibilidade. Mundo/cena próprios criados pela interface, editados, salvos na revisão 1 e reabertos em contexto sem armazenamento local: documento/revisão idênticos ao backup.

O aceite identificou CORS ausente para o cabeçalho `if-none-match` no bucket UGC de produção, já corrigido em staging pelo procedimento existente `packages/member-shell/qa/cenarios-cors-staging.mjs`. Reprodução mínima: preflight somente content-type 204, com if-none-match 403 nos apps adulto/infantil. Aplicado exclusivamente esse cabeçalho à regra production, preservando as quatro origens, métodos, regra do Admin e bucket privado. Readback exato aprovado; preflights adulto/infantil passaram a 204; origem alheia continua 403. Retrato autoral passou a salvar e carregar na galeria (640×464), inclusive no contexto sem armazenamento local. Nenhuma mudança de código/rebuild necessária. Provas leves de configuração e interface, sem suíte pesada local. [Contrato CORS R2](https://developers.cloudflare.com/r2/buckets/cors/).

Cena e mundo de QA próprios removidos após backup, ambos 404; conta voltou ao estado inicial sem mundos. Limpeza lógica confirmada; não alegar remoção física imediata dos blobs sujeitos à política de coleta. Aceite público GitHub de produção `46228967184` ainda em execução. Nenhum post, recado, curso ou progresso alterado.


**2026-11-29 05:35 UTC — encerramento do operador de QA:** a primeira prova pública de produção `46228967184` aprovou entrega, todos os três oráculos, recusa de anônimo/release alheia, callbacks, captura PNG e todas as confirmações de limpeza. O resultado global FAILED é preservado: a limpeza final terminou após 240 s de trabalho (dentro do teto total de 300 s), e o checkpoint seguinte usou o prazo de trabalho já vencido. Nenhum resultado remoto desconhecido; prévia 404 e inputs 410 confirmados. Correção restrita ao operador QA: separar a última retirada no orçamento independente de 60 s de limpeza, sem alterar 240/60/300 s ou prazo das requisições; impedir novo trabalho após o prazo. Reprodução vermelha, teste completo e contraprovas de vencimento antes da captura/prazo total preparados na fonte `1ec4b77e0`, exclusivamente no GitHub. Não refazer deploy de produto para corrigir o operador, nem repetir execução sem limpar/conferir a anterior. LG06 aguarda a prova corrigida.


**2026-11-29 05:40 UTC — operador corrigido aprovado:** [46229992619](https://github.com/informach/sistema-zero/actions/runs/46229992619), fonte `33e942479`, reproduziu a falha original no checkpoint final (0/1) e aprovou os 29 testes com a correção (zero falhas, 964 asserções), também após formatação. Contraprovas recusam trabalho vencido antes da captura e prazo total vencido na limpeza. Os limites 240/60/300 s e os oráculos não mudaram. Arquivos conferidos pelos SHA-256 exatos. A fonte final do operador `2e925aa0e` iniciou o novo aceite público `46230138854`; a rodada anterior foi mantida como falha e não tinha recursos remotos pendentes.


**2026-11-29T05:48:10.146Z — LG06 concluído em produção; LG08 incorporada:** código `7fe1073a8f918782aa55369b885a5bfe5d4441fe`, Members `1c0583b1-3952-48d1-9d97-2c995e856475`, Worker `73a68208-68c2-4062-9721-5d95fa688b34`. Cenários aberto para quem já tem Molda, Regiões true, sem lista; autoria do Arquipélago Vagalume exclusiva da equipe, preservando produto/Jornada/perfis. Uma release Python ativa para novas criações, `2026-11-28-cenarios-1`; projetos existentes conservam seus manifestos e leitores compatíveis.

O [aceite público de produção](https://github.com/informach/sistema-zero/actions/runs/46230138854) passou na tentativa 1, fonte do operador `2e925aa0e`: 129 arquivos, 16 representações gzip, três oráculos Python, PNG/callbacks e limpeza lógica confirmados; zero falhas ou resultados remotos desconhecidos. A prova de regressão dessa mesma fonte [46230138824](https://github.com/informach/sistema-zero/actions/runs/46230138824) também passou. A falha anterior e sua reprodução permanecem registradas; nenhum prazo/oráculo foi relaxado. Os percursos completos JavaScript/Python, importação/execução/exportação e restrições foram qualificados nos workflows funcionais; o aceite de conta publicado confirmou criação, edição, salvamento, retrato e reabertura sem dados locais.

Conferência final: sete serviços LG06 na fonte exata e saudáveis, nove serviços conferidos incluindo as campanhas; predecessores retirados. Funnel e Referrals mantêm seus deployments da fonte comercial `5400ea1d1`, e os 121 arquivos comerciais permanecem preservados. Worker conserva configuração, imagem, pools, cron e subdomínio; Members usa política `1d2224e2…` e três hosts. CORS UGC corrigido apenas para if-none-match, origens/métodos/regra do Admin preservados; adulto/infantil 204 e origem alheia 403. QA próprio dos dois ambientes limpo logicamente após backup, conteúdo anterior preservado. Nenhum post, recado, curso ou progresso alterado; nenhuma execução pesada local.

A promoção Python definida na LG08 foi integralmente atendida pela LG06 e não exige outra promoção ou segunda opção de autoria. Próxima etapa: LG07, prévia isolada. LG03 segue parcial conforme a última leitura registrada; a avaliação física da LG09 fica futura por decisão posterior da usuária e LG10 continua a estreia própria do Arquipélago V2.

### Integração completa no CI canônico — 2026-11-29T13:19:21.875Z

Fonte `aba6fa633d5ed131e095479e77e641f34b3027d8`, [CI 46266385789](https://github.com/informach/sistema-zero/actions/runs/46266385789), tentativa 1. Preserva fffc5d54b e todas as entregas concorrentes recebidas. Os dez grupos dirigidos de 46265669279 passaram. A validação substituída 46263978023 já falhara no perfil Python e no tipo de fixture da cortesia; foi encerrada apenas após confirmar sucessora enfileirada, ancestralidade integral e ausência de implantação. Ambos os pontos estão corrigidos e qualificados; nenhum deployment cancelado. Publicação de staging e produção continuam condicionadas ao CI integral e aceite real.

### Lint isolado e prova concorrente preservada — 2026-11-29T13:27:48.989Z

O CI 46266385789 bloqueou antes da publicação por um erro de formatação. Diagnóstico remoto [46267167464](https://github.com/informach/sistema-zero/actions/runs/46267167464), job 141359597897, identificou somente a asserção de art-slots-course.test.ts:296. Correção 9962ba075 altera apenas quebras de linha; comparação e regra mantidas. Conferência leve de um único arquivo, com biome.json e .gitignore exatos, aprovada em 19 ms; nenhuma suíte/build/typecheck local. Integração 5b1cd0084 preserva também a prova de navegador Molda → jogo recebida em 159c7f688/5cc082396. Nova rodada canônica integral obrigatória antes de qualquer publicação.

### Diagnóstico da suíte e ensaio Molda — 2026-11-29T13:56:41.765Z

CI staging 46267585687 bloqueado por dois testes: timeout de 15 s no wrapper de ajuda ao vivo (inalterado) e seletor ambíguo no novo ensaio Molda. Quatro comparações isoladas de 46269735834 passaram nas duas fontes, sem alterar prazos/asserts. Correção c89ee0fa3 usa o título exato do manifesto no seletor e preserva a atualização de gravidade recebida em 1a5970a23. Prova dirigida 46270018738 executa a suíte canônica de pacotes com rastreamento do filho e os três percursos reais de vagas de arte. Produção permanece LG07 desligada, candidata 4ee6245d5 aprovada 13/13.

### Cabeçalho composto confirmado no artefato — 2026-11-29T14:01:33.167Z

A correção inicial c89ee0fa3 falhou na prova 46270018738, job 141368597731: o nome acessível completo é a aula, uma vírgula e o título da parte. Fonte b7cc8b8ab usa regex ancorada conferindo Conhecer o Molda e fazer a peça e Faça a sua peça, com espaços flexíveis apenas na separação. Sem first(), remoção de asserções ou alteração de prazos. Pinta passou nos dois percursos dessa rodada; Molda é repetido integralmente com eles em 46270468331. A prova de serviços/timeout da mesma rodada continua independente em execução.

### Vagas de arte aprovadas e ordem de alternativas — 2026-11-29T14:06:40.583Z

Os três ensaios reais Pinta/Molda → Estúdio passaram em 46270468331 (3/3, job 141370012811), com cabeçalho composto corrigido em b7cc8b8ab. O timeout de rascunhos não reapareceu nas quatro comparações nem na suíte instrumentada (Kids 1901/0; wrapper 761 ms). Essa suíte falhou no Core pela proporção de alternativas corretas após a revisão de gravidade (37/124). Fonte 352ce6226 conserva a alternativa correta na primeira posição da questão altura, com mesmos textos/explicação e fonte/manifesto correspondentes; verificação dos gerados e suíte canônica sem instrumentação em 46270940283. CI completo/publicação/aceites LG07 ainda pendentes. Produção segue desligada, candidata 4ee6245d5 aprovada 13/13. O ajuste de alternativas está restrito aos arquivos de autoria e manifesto; nenhuma aula foi importada, editada ou publicada no Admin. A proporção exigida e todas as asserções/prazos são mantidos. A instrumentação existiu somente no checkout de diagnóstico do runner, sem entrar na fonte do produto.

### Prova original e preparo corrigido do operador — 2026-11-29T14:14:43.055Z

46270940283 confirmou gerados exatos, 11 testes de distribuição e 18 contratos da aula. No job de serviços, Kids 1901/0 (wrapper original 676 ms) e Core 3961/0 passaram; não há correção de produto ou prazo no wrapper. A parada em live-recorder foi executável Chromium ausente no workflow dirigido, omitido ao preparar essa prova. Operador 802a212c5, run 46271617889, inclui o Node 24 e o preparo canônico de mídia/Chromium, com sandbox mantido. O CI de produto já continha esse preparo. Nenhum deployment iniciado/cancelado por essas falhas; todas as fontes concorrentes preservadas.

### CI consolidada e substituição confirmada — 2026-11-29T14:18:36.132Z

Fonte consolidada `c3af84825b051bf694f48ac90d90287cc05e1280`, [CI integral 46271756573](https://github.com/informach/sistema-zero/actions/runs/46271756573), tentativa 1. A predecessora 46268618767 falhou efetivamente no Core (37/124), conforme log do job 141369235974; encerrada somente após conferir fonte integral preservada, sucessora enfileirada, provas de conteúdo/fluxos e ausência de implantação iniciada. Intenção/ACK privados registrados; nenhum deployment cancelado.

### Escopo da prova suplementar — 2026-11-29T14:32:24.794Z

A prova dirigida 46271617889 aprovou 45 pacotes, incluindo os alterados, e falhou depois no studio-runtime: 426 testes passaram e 25 falharam porque runtime/node_modules não fora instalado no operador (Three, Vite e TypeScript ausentes). O CI canônico já contém npm ci pinado e instalação do Chromium próprio do executor. A prova complementar 393531c51 executa só studio-runtime, tui e ui com essas dependências, sem repetir os 45 pacotes, mudar versões ou desabilitar testes. Não chamar o workflow anterior inteiro de aprovado. A rodada canônica c3af84825/46271756573 continua obrigatória.

### Provas dirigidas dos pacotes completadas — 2026-11-29T14:36:49.099Z

Provas dirigidas da integração concluídas: 45 pacotes aprovados em 46271617889 e os três restantes em 46273293958 (runtime 451/0, TUI 7/0, UI 135/0; skips padrão preservados). O primeiro workflow inteiro permanece falhado por preparo incompleto do operador; não o contar como CI aprovado. Gerados exatos e 11+18 contratos em 46270940283; vagas de arte Pinta/Molda 3/3 em 46270468331. CI canônico 46271756573 da fonte c3af84825 continua em execução, com 12 grupos paralelos aprovados; o job geral está nos testes do Estúdio, sem falhas na leitura de 14:58 UTC. Publicação e aceites ainda pendentes. Candidata de produção 4ee6245d5 aprovada 13/13; LG07 desligada, campanhas e Python preservados. O resultado do runtime inclui 54 skips já definidos pelo escopo padrão; Docker, Python real, banco e plataformas são conferidos nos passos próprios do pipeline obrigatório, sem novos skips/relaxamentos.


### Tipos finais canônicos — 2026-11-29T17:28 UTC

O CI canônico 46284221561 passou todas as etapas de banco, incluindo a restauração Members corrigida e o Pensa com API/PostgreSQL reais; o job geral está no typecheck final de todos os pacotes, sequencial e com 8 GiB, e os outros 12 grupos estão aprovados. A prova dirigida adicional de cenas compartilhadas passou 32/32 em 46286280769. Leitura somente de produção às 17:26 UTC confirmou Cenários aberto, Regiões ligadas e uma única distribuição Python ativa (2026-11-28-cenarios-1), catálogo 1d2224e29fd44e80811c276ba597807017b43b3541d8763a74808719e839c38d. Publicação e aceites reais da LG07 ainda pendentes; nenhum processo pesado local.


### Validação integral aprovada, publicação iniciada — 2026-11-29T18:01 UTC

A fonte integrada 6062c44f270d4d55e4e0d5356cf3d3dbb13b80c2 passou os 13 grupos de validação do CI canônico 46284221561, tentativa 1. O job geral concluiu todas as suítes, bancos e o typecheck sequencial dos 52 pacotes. A onda automática de implantação em staging iniciou no job 141439802446; o workflow inteiro ainda está em andamento e não deve ser marcado como sucesso antes de terminar a publicação. Provas dirigidas atuais também aprovadas: tipos 52, bancos 1229 + Pensa nativo, arte 3/3, cursos/Palco 1186 e cenas compartilhadas 32. Candidata de produção 4ee6245d5 aprovada em 13/13, base main 7fe1073a8 reconferida às 17:57 UTC. LG07 ainda desligada em produção. Faltam publicação e aceites reais de staging, promoção dos dois apps e aceite/limpeza finais. Nenhum processo pesado local.


### Falha do reconciliador de caminhos — 2026-11-29T18:13 UTC

CI 46284221561: os 13 grupos de validação passaram na fonte6062c44f2; o workflow inteiro terminou em failure no job de publicação141439802446. Falha reproduzida no código: watchPathsPatch rejeita o Members porque falta seu ID na lista fixa, embora a IaC agora acrescente /packages/molda/** aos caminhos de build. O plano tinha somente Admin/Members build.watchPatterns; a falha ocorreu antes de qualquer commit de configuração ou deploy de aplicativo e a consulta remota confirmou staged=null. Correção mínima prevista: reconhecer o ID já existente do Members, mantendo todos os guards de ambiente/árvore/base e mudanças exclusivas de watchPatterns; prova vermelha/verde e reconciliação de configuração exclusivamente no GitHub, skipDeploys=true, com intenção/ACK. Retomar apenas a publicação da mesma fonte qualificada após ler o estado real; os 13 grupos aprovados permanecem prova válida dessa fonte. Produção LG07 continua0/0, sem promoção.


### Reconciliação concluída e retomada em fila — 2026-11-29T18:24 UTC

A prova 46294006996 reproduziu a recusa na fonte antiga e passou na correção. A seleção inicial do Bun incluiu as cópias do teste no checkout qualificado e na pasta do operador: 16 execuções correspondem a oito casos distintos. A seleção por caminho exato foi corrigida; 46294847406 passou os oito casos, zero falha, 24 asserções, sem nova escrita de configuração. O operador 46294244821 confirmou a operação commitChanges/f634cff6-aafb-4804-8b69-172fad4e946e/e2ea184d-cc16-4223-8266-1377e5a2b0d7, somente dois build.watchPatterns, skipDeploys=true, plano final com zero mudanças. A tentativa 2 de 46284221561 retoma apenas o job de publicação; os 13 grupos da tentativa 1 continuam preservados na mesma fonte. Se a integração mais nova iniciar uma publicação antes dessa retomada, encerrar somente a retomada própria ainda pendente e qualificar a fonte nova, evitando regressão de staging. Nenhuma outra sessão foi cancelada.


### Estado vigente — 30/11, 02:16 UTC (29/11 em São Paulo)

A fonte b5023baab passou nos 160 testes dirigidos CT01/CT02 e nos tipos do Admin. A rodada 46338597130 falhou apenas por formatação em dois arquivos; o patch exato do runner foi aplicado em 2b3fc5be4264337bf34f4654e6abbb3d31a58799. As contraprovas anteriores reproduziram telefone sem apelido, apelido antigo após refresh, aliases com permissão antiga e espera circular entre mudança de modo e renovação. Os quatro percursos têm correções e provas verdes. Qualificação 46339321723, CI completo 46339327386 e plano 46339327422 são as verificações vigentes da fonte final. Sem merge ou implantação.

As correções foram incorporadas na CT05, fonte 47203814630cee0cd3663b37aaeb649cedca515c, para a promoção seguinte preservá-las. Novas rodadas: dirigida 46339342391, CI 46339348630 e plano 46339348552. O sucesso anterior 13/13 de 8bc157807 não substitui a validação da nova árvore. Os três objetos CT04 continuam publicados, sem ativação dos apps.

Na CT03, a rodada 46337450756 passou integralmente na fonte 43890a3ba: 95 casos (71 base/host/transporte, 3 referência, 11 HTTP e 10 SQL), formatação e tipos Pinta, Members, Member Shell, Kids e Admin. As duas contraprovas SQL falharam antes da correção, em 46336990136 (8 antigos verdes, 2 novos vermelhos). Agora o protocolo existente retém a cópia exata junto da entrega/evidência e devolve o recibo vencedor nos retries, sem migration nem protocolo paralelo. A fonte 2449fe1e1 incorpora as correções de sessão. Ainda faltam serviço de entrega e bordas, autoria inicial, produtor/recuperação completos e leitores/retomada. Sem ativação CT03.

Mantidas as campanhas e as abas originais. Instalações, suítes, tipos, compilação e renderização somente no GitHub; LG03/conteúdo e LG10/Arquipélago permanecem ao final.


### Acompanhamento — 30/11, 02:34 UTC (29/11 em São Paulo)

A candidata CT01/CT02 89dc7eeae passou na qualificação 46340081045, com 160 casos funcionais e tipos Member Shell/Admin. O narrowing da asserção de tokens foi corrigido após o typecheck da CT05 apontar string opcional; os dois workflows agora verificam esse consumidor. CI completo 46340086779 em andamento e plano 46340086531 aprovado. A CT05 7a1ef7ca1 incorpora essa correção; seu job técnico passou em 46340085576, com prova do artefato ainda rodando, CI 46340094343 em andamento e plano 46340092960 aprovado. Sem merge, variável ou implantação.

Na CT03, a fonte 772d3432b tem serviço, bordas Members/BFF, rotas dos dois apps e gateway. Na rodada 46340549852 passaram oito casos de envio nativo, dez de regressão da galeria, 72 de BFF/configuração/HMAC e os 11 SQL. O formato do runner foi aplicado; a etapa de tipos Members falhou e seu diagnóstico precisa ser lido antes de qualificar a nova fonte. O produtor de rascunho completo está em implementação, ainda sem uso na interface. Autoria, recuperação completa, consumidores e retomada permanecem pendentes.

Consulta de produção em 02:33 UTC: staged=null, deployments de Community/Kids, Members/Auth/Admin e campanhas inalterados; main permanece f45209fca. Não iniciar a origem CT04 antes de concluir a primeira onda. A sessão Kids ainda pede login; a aba original do Pinta continua preservada.


### Promoção autorizada dos itens 3, 4 e 15 — 01/12/2026

Escopo ativo: SP05 (hitbox Pinta), SP06 (bloco de aula Molda) e SP28 (motor/cenas/quizzes e modelos de execução), somente código. Plano de execução: [Pinta, Molda e cenas](2026-12-01-pinta-molda-cenas-promocao.md); PR [309](https://github.com/informach/sistema-zero/pull/309), sobre main d726d4cd, sem a frente concorrente de Famílias/Escolas. Nenhum curso ou conteúdo será importado, editado ou publicado; LG03/LG10 continuam ao final.

A rodada dirigida7fb0556 aprovou os nove pacotes em tipos e os contratos HTTP/Core/shell/Admin/Pinta/Molda. Migração0178 e reexecução idempotente passaram no Postgres completo descartável. Ajustes em expectativas Python e separação das fixtures SQL seguem para repetição remota. Acrescentada prova de navegador das 13 cenas novas em390/1280px e interação completa da grade/troca de arma. CI integral e aceite de navegador ainda pendentes; nenhum deploy de aplicação iniciado.

Fase operacional restrita: o plano46603066023 mostrou apenas dois acréscimos de watchPatterns; foram aplicados via configuração sem redeploy e verificados (Members7bfe4e1f, Admin524bd295, ambos SUCCESS, nenhuma outra configuração alterada). A próxima geração de plano deve comprovar delta zero. O guard canônico não foi alterado. Todos os processos pesados continuam exclusivamente no GitHub.


### Aceite dirigido de Pinta, Molda e cenas — 01/12, 08:33 UTC

Candidata final b046991a2, PR309. A qualificação dirigida46606368564 aprovou12/12grupos:9pacotes em tipos,6.582casos funcionais,38SQL, schema completo migrado, contraprova de precisão do Pinta,28ensaios de cenas e3percursos Pinta/Molda→Estúdio com executor real. O modelo criado no Molda chegou ao jogo, cumpriu objetivos e foi entregue com os mesmos bytes. A única mudança posterior foi formatação/documentação; os gates da árvore final são46607422689 (dirigido),46607430736 (CI),46607430312 (plano) e46607430323 (equivalência).

Ainda sem merge/deploy de aplicação. A configuração está conciliada (plano anterior com delta zero). A referência para preservação dos cursos é a leitura SQL readonly completa de297ids únicos, fonte d726d4cd, migration0177. A paginação anterior do Admin tinha uma linha duplicada; os296registros únicos dela coincidem com a referência completa. Nenhum curso será publicado por esta entrega. Detalhes no [plano de execução](2026-12-01-pinta-molda-cenas-promocao.md).


<!-- scene-manifest-cleanup-audit -->

## Conferência para limpeza de cenas — 01/12/2026

Conferência concluída dos **84 manifestos previstos na staging `984273ef`**, em23 pastas de cursos. O checkout local `da7d0d3f` tem80 manifestos e história divergente (54 commits exclusivos locais/297 remotos), além de trabalho em curso; a auditoria leu a revisão remota sem reset/merge ou sincronização do checkout. Quatro manifestos adicionais são de A Tartaruga e Minha primeira peça.

**Meu Jeito usa somente as cenas novas:** oito cenas de atividade e24 previsões. Elas estão vinculadas aos manifestos remotos e não são órfãs. Catálogo produtivo:81 cenas de atividade e70 de quiz; os manifestos vigentes usam 50 e 67, respectivamente. **31 cenas de atividade e3 de quiz são candidatas por ausência de referência direta**, incluindo 13 que deixam de ser usadas após a reescrita de Meu Jeito. Não houve exclusão de código nem publicação de conteúdo. Antes da limpeza, conferir aulas cadastradas/revisões/retomadas reais e dependências compartilhadas. Testes pesados somente no GitHub.

[Relatório, IDs e lista completa dos manifestos](../../.audits/architectural-analysis-2026-12-01-cenas-manifestos.md).

<!-- /scene-manifest-cleanup-audit -->

<!-- morada-release-checkpoint -->

### Quarto, troféus e cenas — 01/12/2026

R2 concluído nos dois buckets:6.693 arquivos por bucket, dez novos enviados, catálogo idêntico e hashes verificados. Arte integrada à main de artes-3d; secrets temporários removidos.

Paridade de código concluída pelo PR311, merge30e620cb44a0235244012026ef2c50c57d13033f, preservando a frente concorrente. A candidata de produção edb66a8c8 é ancestral da staging. O checkout integrado é sistema-zero-staging-parity; o checkout principal e seus54 commits locais permanecem preservados.

Quarto: PR310 integrado à main63db485727 e publicado pelas ondas46753133796 e46755049086 nos seis serviços, com saúde e retirada dos predecessores. Jornada4 e10 casas/218 instâncias preservadas;18 mapas de materiais vazios são a normalização já existente. Construir da Comunidade abriu a vitrine nova sem erro. O aceite Kids identificou reaproveitamento de cache CORS da Comunidade; a correção assina URLs por origem e revisa os endereços para descartar302antigos. Prova de navegador real46764390386 aprovada nos dois domínios e no retorno, com cache habilitado; secret temporário removido. Correção candidata integrada à staging pelo PR313. PR312 aguarda migração dos testes Kids que citavam cenas retiradas, novo CI integral e promoção canônica; qualificação remota46766961719 em curso. Não considerar o aceite Kids concluído apenas pelo deploy saudável.

Limpeza:84 manifestos analisados;29 cenas,3 quizzes,50 comandos e6 conexões exclusivas retirados na candidata, preservando8 cenas/24 previsões Meu Jeito e2 cenas com uso histórico real. Produção conserva63manifestos e atualiza só9referências;21novos ficam na staging. Quatro tipos e10.120 testes da retirada isolada aprovados; candidata conjunta com CORS também passou nos quatro tipos. Uma expectativa antiga da miniatura foi corrigida e repetida com19testes aprovados. Navegador/R2 real e CI integral finais ainda pendentes; nenhum deploy desta limpeza e nenhum curso publicado. Leituras readonly:297/304cursos, zero referências aos32IDs, metadados preservados, nenhuma escrita/truncagem. [Plano, provas e operações restantes](2026-12-01-quarto-cenas-staging.md).

<!-- /morada-release-checkpoint -->
