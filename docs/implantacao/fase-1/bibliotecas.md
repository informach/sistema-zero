# Bibliotecas de atividades — execução da fase 1

As bibliotecas Escolar e Autonomia e Convivência compartilham o vocabulário com os benefícios comerciais. A licença cobre o acervo aplicável e as novas publicações durante a vigência; este modelo não cria uma coleção limitada a seis atividades.

## Contratos preparados no Core

`activity-library` contém referências de materiais por identidade e hash, ficha de conteúdo, variantes, etapas, critérios, rascunhos, comandos e projeção infantil. Não contém ORM, outro motor de jogos ou decisão de acesso. Os projetos e documentos referenciados precisam ser resolvidos e verificados pelo dono do material com os formatos nativos existentes.

A atividade distingue construir, completar e adaptar. Cada variante descreve a contribuição autoral, mudanças necessárias, ponto de partida, solução, duração estimada, pré-requisitos, apoios, alternativas e dispositivos. Cada etapa possui seu documento do aprendiz. A construção usa o baseline declarado; continuações e importações apontam somente para projetos anteriores. A experimentação usa a etapa mais recente do projeto principal e ocorre depois da última edição.

Critérios de artefato são distintos das ações do aprendiz. É obrigatório indicar ao menos uma mudança autoral no artefato e vinculá-la à construção do projeto principal em cada variante. Ainda faltar jogar ou responder à reflexão não demonstra que o baseline tem espaço de construção. `requiresAuthorialChange` registra a intenção editorial; não comprova que houve uma avaliação. O qualificador real precisará demonstrar a lacuna no baseline e o atendimento na solução, com avaliação nativa ou revisão editorial documentada, ligadas à versão e aos hashes. Resultado inconclusivo bloqueia publicação. Não se infere aquisição de habilidade, diagnóstico, autoria por percentual de código ou por contagem de cliques.

O guia doméstico é exigido quando há variante doméstica; o profissional, quando há variante profissional. Não são criadas referências fictícias para uma audiência inexistente. A referência curricular escolar precisa identificar BNCC, código e documento de origem, mas o parser não verifica a correção desse vínculo. A validação curricular, pedagógica, de aparelhos e de licenças pertence ao fluxo de qualificação antes da publicação.

Materiais infantis não podem usar a solução de nenhuma variante da revisão, por ID ou hash. Uma identidade de material não muda de conteúdo ou finalidade dentro da ficha. Referências imutáveis não são URLs abertas de armazenamento. O registro dono deverá confirmar hash, tipo, versão nativa e disponibilidade antes de permitir publicação ou entrega.

## Rascunho e leitura infantil

O rascunho representa explicitamente campos ainda vazios, documentos/projetos não definidos e etapas em elaboração. Ele pode ser salvo sem simular conteúdo publicável. Publicação usa outro contrato, com versão esperada, versão publicada anterior, preview e hash revisado. O servidor deverá resolver esse preview e seus resultados reais; receber um UUID ou `reviewed: true` não é prova de qualificação.

A projeção infantil usa uma lista própria de campos. Exclui solução, guias de adultos e regras privadas de verificação. Antes de produzi-la, o serviço precisa resolver publicação, licença, audiência, variante e política atual do perfil. A função pura do Core não autoriza acesso nem transforma um rascunho em publicação.

## Provas e trabalho aberto

A revisão independente encontrou três problemas estruturais: solução privada de outra variante podia aparecer no baseline, a escolha interna do ponto de partida ainda era mutável e os guias eram exigidos para audiências inexistentes. Os três casos foram reproduzidos com testes falhando e corrigidos. Contratos e projeção têm 18 testes e 77 asserções aprovados. A distinção artefato/ação também foi conferida na revisão.

Persistência, catálogo dinâmico, arquivos imutáveis, qualificador nativo/editorial, licenças, revisão/publicação/retirada duráveis, APIs, editor, player e conteúdo continuam em implementação. Nenhuma atividade foi publicada por esses contratos; P1-10 permanece aberta. A futura persistência deve reaproveitar os mecanismos de publicação, preview, aprovação e armazenamento existentes, com migrações geradas e provas de concorrência reais.
