# Bibliotecas de matemática · Realizador

Três níveis de dificuldade, com perguntas autorais e seleção do acervo existente. Os arquivos em `importacao/` são manifestos nativos em partes. `composicao.json` registra cada identidade.

As atividades existentes conservam origem e chave. Importar um pacote local não comprova migração de bibliotecas persistidas; conferir a prévia antes de aplicar. Não apagar bibliotecas antigas nem retirar direitos ou tentativas. Itens reservados não entram na prática. Os exemplos didáticos dos cursos não usam as sementes dos simulados.

Os tópicos ausentes no banco novo continuam cobertos por atividades curadas e pelas experiências; a matriz geral mostra as referências.

## Recados e segunda conta

Toda pergunta de número tem de um a cinco enganos previstos em `misreads`, no manifesto. O primeiro erro mostra só o engano. O segundo dá o próximo passo, com os números da tela. O terceiro aponta “Ver exemplo”. A conta inteira aparece no acerto. As duas dicas do manifesto e do banco são as mesmas de `guidance()`, em `jogos.js` de cada nível. `packages/community-kids/tests/realizador-respostas.test.ts` confere isso em todas as etapas.

A segunda conta de cada enunciado reescrito está em `docs/aulas-interativas-tecnico/matematica-olimpica/producao/contas/realizador.py`.

## Básico · Mapa do Realizador

Os seis manifestos de `importacao/matematica-realizador-basico-01.json` a `-06.json` compõem a versão editorial 2. As 198 atividades mantêm chaves, títulos e respostas. Em 25/12/2026, 124 enunciados foram reescritos em linguagem do dia a dia, com situações de trabalho e de casa. As exceções de resposta são os horários (jogo 5), que agora pedem uma conta. Cada instrução inicial identifica o jogo correspondente. O Kids reconhece o catálogo completo pelos pares de ID e título de `cadastro-staging.json`, independentemente da ordem das páginas. O cadastro registra uma conferência anterior. A publicação dos manifestos em banco requer prévia das seis partes.

O arquivo `mapa-basico.json` distribui as 200 etapas entre 25 jogos de três rodadas. Cada vínculo usa a chave da atividade, a etapa contada a partir de 1 e o caso contado a partir de 0. A Oficina 3D reúne previsão, montagem e justificativa na mesma tentativa. Os campos `ponte` descrevem as situações práticas dos desafios finais.

A plataforma registra as respostas numéricas, as justificativas e a montagem. A autoavaliação de uma explicação escrita ou oral não substitui a revisão humana. O recurso de explicação oral não grava áudio. Os 55 exemplos resolvidos ficam em “Ver exemplo”, ao lado da Dica, sempre com outros números. O diário, os rascunhos e a conclusão dos desafios finais ficam no navegador, separados por perfil e biblioteca. O diário pode ser salvo em texto.

As três perguntas de explicação do Básico (jogos 14 e 25) têm antes uma ou duas perguntas curtas, com resposta conferida na hora. A explicação com as próprias palavras é opcional.

## Intermediário · Mapa do Realizador

Os seis manifestos de `importacao/matematica-realizador-intermediario-01.json` a `-06.json` passam à versão editorial 2. O início de cada atividade identifica o jogo no mapa. As 192 atividades preservam chaves, títulos, critérios e respostas. Em 25/12/2026, 103 enunciados foram reescritos em linguagem do dia a dia. O Kids reconhece o catálogo pelos IDs e títulos de `cadastro-staging.json` quando todas as páginas foram carregadas. Para publicar os manifestos no banco, confira a prévia das seis partes. O cadastro anterior não comprova a publicação da versão 2.

O arquivo `mapa-intermediario.json` organiza 194 etapas em 25 jogos de três rodadas. O campo `etapa` começa em 1 e o campo `caso` começa em 0. A Oficina 3D reúne a previsão, o encaixe de quatro peças em duas camadas e a explicação sobre vistas da construção. Cada `ponte` corresponde à situação prática do desafio final.

Nas nove etapas de explicação, o jogo faz antes uma ou duas perguntas curtas, com resposta conferida na hora. A explicação com as próprias palavras é opcional.

A plataforma registra as respostas das atividades. As explicações passam por autoavaliação e podem ser revistas por uma pessoa. Não há gravação de voz. Os 55 temas oferecem exemplos resolvidos. O diário compara os dois testes mais recentes, conserva o histórico e permite exportar o registro em texto. Rascunhos, diário e desafios finais ficam no navegador, separados por perfil e biblioteca.

## Avançado · Mapa do Realizador

Os quatro manifestos de `importacao/matematica-realizador-avancado-01.json` a `-04.json` passam à versão editorial 2. As 108 atividades preservam as chaves, os títulos, os critérios e as respostas. Só a contagem de cubinhos da Oficina 3D teve o enunciado reescrito. As instruções iniciais indicam o jogo correspondente. O Kids reconhece o catálogo completo pelos pares de ID e título de `cadastro-staging.json`, em qualquer ordem. O cadastro registra a conferência anterior. A publicação no banco é uma operação separada, com prévia das quatro partes.

O arquivo `mapa-avancado.json` distribui 110 etapas entre 25 jogos de três rodadas. O campo `etapa` começa em 1 e o campo `caso` começa em 0. Cada `ponte` apresenta a aplicação prática do desafio final. A Oficina 3D reúne a contagem, o encaixe das seis peças no bloco de 3 × 3 × 2 e a explicação sobre projeções em uma única atividade.

Nas 108 etapas de justificativa, o jogo faz antes duas ou três perguntas curtas, com resposta conferida na hora. Só depois pede a explicação, mostra uma resposta possível e abre os critérios. As perguntas curtas, com a resposta e o recado de cada engano, estão na função `itens()` de `realizador-avancado/jogos.js`. O texto enviado à plataforma começa por essas respostas.

As 108 justificativas usam os critérios de autoavaliação de cada etapa. A plataforma registra o texto ou a indicação de que a explicação foi oral, sem gravar áudio. As orientações sobre os testes ajudam a revisar o raciocínio e a justificativa continua disponível para revisão humana. O diário, os rascunhos e a conclusão dos desafios finais ficam no navegador, separados por perfil e biblioteca.
