# Próxima tarefa da sessão externa: paleta Python da MP-30

**Entrega recebida e integrada em 02/12/2026:** os commits externos `b7719c32c`, `05909c1b2` e `9c4418425` entraram como `46e97eb76`, `7c21eca32` e `6a52e4447`. A [revisão da integração](integracao-editor-20261202.md) registra correções, testes completos e conferência no navegador. O escopo abaixo fica como histórico da atribuição, não como trabalho ainda pendente da sessão externa.

Trabalhar em branch/worktree própria, partindo de `f52727ec8`, a integração local que já contém os nove commits informados da MP-31 e as correções anteriores do compilador. A frente principal revisa MP-31, persistência, Core e runtime; a paleta abaixo fica reservada à sessão externa.

## Problema e resultado esperado

A revisão encontrou 45 codecs visíveis em seis subcategorias. O contrato prevê 31 operações comuns organizadas em cinco subcategorias: Sala e jogadores, Mundo compartilhado, Cooperação, Turnos e Ação e competição. Conferir os contratos do plano, a paleta JavaScript e a Python e corrigir duplicações/apresentação para a criança encontrar os mesmos conceitos nas duas linguagens.

Codecs internos podem continuar existindo para preservar documentos e conversões. Não esconder blocos necessários nem apagar variantes só para alcançar uma contagem. A distinção entre declaração de regra compartilhada e efeito local precisa continuar correta e compreensível. Usar textos claros para crianças e a identidade visual Kids.

## Escopo

Paleta, codecs e apresentação Python do Multiplayer, com os ajustes indispensáveis nos contratos de blocos e testes. Preservar projetos existentes, encaixes e ida e volta Código/Ponte/Blocos com os cinco motores Python. Não alterar persistência da MP-31, compilador compartilhado, Core, SDK, runtime, publicação, financeiro ou infraestrutura. Necessidade fora desse limite deve ser registrada para integração, sem criar um desvio provisório.

## Verificação e entrega

Usar CPython 3.14.2 e testes direcionados por arquivo, incluindo ida e volta, negativas, instalação e regressões dos blocos afetados. Registrar a contagem real da superfície apresentada, além da contagem de operações únicas. Testar os mesmos artefatos canônicos das regras nas linguagens. Não contornar a autorização/declaração do complemento que depende da MP-22.

Fazer revisão final e entregar commits locais, arquivos alterados, resultados e pendências. Não fazer push, merge ou deploy. Suíte completa e tipos serão repetidos na integração pela frente principal. Atualizar somente o QA da MP-30 e sua seção no subplano 04; não mexer na matriz 09 ou no plano principal, nem marcar a MP-30 inteira como concluída. MP-22 continua sendo dependência real.
