# Apresentação por perfil e condução por voz

## Decisões da entrega

A base teórica acontece em vídeo, apresentada por Helena ou Júlio, ainda a definir. O roteiro não depende dessa escolha. O Zappy conduz as atividades, com instruções curtas por estado e botão Ouvir. O áudio não começa automaticamente nem se sobrepõe ao vídeo. Os roteiros de voz estão separados; não foram produzidos MP3 no ElevenLabs.

As apostilas foram revistas para que a imagem explique a relação, em vez de apenas ornamentar texto. As falas integrais continuam nos roteiros de produção. O material do acompanhante fica separado da apostila da criança. Nenhuma faixa exige escrita como única forma de demonstrar uma ideia financeira.

| Público | Como apresentar | Consulta escrita | Resposta e apoio |
|---|---|---|---|
| Faísca 5 a 6 | Cena familiar, objetos contáveis, uma ação e seu efeito; antes e depois | Frases curtas, cerca de 35 palavras principais por parte; ilustração ocupa a maior área; não pressupõe leitura | Apontar, escolher imagem, falar, desenhar ou comunicação assistida; adulto pode operar sem decidir |
| Explorador 7 a 8 | Sequências curtas, imagens e áudio; uma mudança por comparação | Síntese de até cerca de 85 palavras; exemplo visível e rótulos apresentados | Leitura compartilhada, previsão e demonstração; sem presumir tabuada ou leitura fluente |
| Construtor 9 a 10 | Ligar desenho, tabela e conta; mostrar a passagem entre representações | Síntese de até cerca de 130 palavras, com figura conceitual e dados | Separar instrução, tentativa e conferência; porcentagens usuais ensinadas; juros por tabelas preparadas |
| Inventor 11 a 12 | Partir de caso numérico e ensinar a regra; explicitar base e período | Diagrama, explicação e exemplo resolvido, com paginação quando preciso | Retomar fundamentos sem infantilizar; pedir uma justificativa ligada aos dados |
| Arquiteto 13 a 14 | Comparar cenários e critérios; alterar uma condição | Esquemas e exemplos com premissas; evitar blocos comprimidos | Justificar e indicar contraexemplo; preservar consulta e apoio quando necessário |
| Visionário 15 a 17 | Modelos, fluxos e limites; separar dado e hipótese | Diagramas de tempo, curvas e comparações; explicações completas em vídeo | Calcular, testar uma condição e reconhecer a informação que falta |
| Realizador aluno 18 a 24 | Tratamento adulto, propósito relevante e bases observadas | Modelo, caso resolvido e limites; roteiro financeiro até Ensino Médio | Trilha única em três dificuldades; não exigir ano escolar ou experiência financeira |
| Pais e responsáveis | Base financeira comum e casos de acompanhamento | Consulta adulta; orientações para preservar a decisão da criança | Planejar apoios, observar e retomar; não responder pela criança |
| Professores e educadores | Base financeira comum e planejamento de ensino | Matriz, diagnóstico, casos de mediação e avaliação | Separar barreira de acesso e conceito; escolher retomadas e analisar transferência |

Os limites de palavras são escolhas editoriais de composição, não durações de atenção ou marcos cognitivos universais. O guia define Realizador a partir de 18 anos; neste produto, o recorte do aluno foi definido pelo usuário como 18 a 24. Papéis parentais e docentes são públicos próprios e não novas etapas de desenvolvimento.

## O que mudou na revisão

No Faísca, saíram os parágrafos expositivos da apostila. Entraram cenas com grupos, escolhas, caixas e movimentos, mais duas ilustrações narrativas produzidas para este curso. Os roteiros foram reescritos para falar com a criança; orientações como como observar, o que não exigir e como mediar ficam no documento do adulto.

No Explorador e no Construtor, o texto foi reduzido e ligado a uma cena. No Construtor, a prática de juros usa tabelas prontas, sem exigir inversão de fórmulas; retorno real aparece como interpretação do poder de compra. Nas faixas seguintes, figuras e diagramas acompanham hipóteses, cálculos e exemplos. Quando uma parte não cabe, o material continua em outra página.

Nas atividades Faísca, a representação visual usa os dados do enunciado. O arrasto tem seleção e botões equivalentes; a câmera 3D livre não é exigida. O desafio final usa escolhas orais e visuais, sem prova formal. Nos demais perfis, a transferência se aproxima progressivamente do formato de cinco alternativas.

## Contrato do Zappy

O texto da etapa é a fonte da fala. Ao mudar de etapa, o balão e a fila do controle Ouvir mudam juntos, e uma fala incompatível é interrompida. O MP3 deve corresponder ao texto e ao perfil de pronúncia efetivos; um texto revisado não reutiliza um áudio antigo só por ocupar a mesma posição.

O fluxo de referência já existe no repositório em `ZappyOuvirButton`, `use-scene-voice` e no contrato de foco de mídia da aula. A integração deve reutilizá-lo. As prévias locais usam síntese do navegador para demonstrar a interação e avisam essa condição; isso não é apresentado como áudio do Zappy no ElevenLabs.

As falas por estado e os lotes para produção estão em `audio-zappy/`. Voz do apresentador, voz do Zappy, texto, áudio gerado, áudio escutado, edição e publicação são estados separados. O avatar do vídeo e os MP3 definitivos ainda dependem da etapa de produção.

## Organização no repositório

- Cursos infantojuvenis: `docs/aulas-interativas/{faixa}/educacao-financeira/`.
- Aluno 18 a 24: `docs/aulas-interativas/realizador/educacao-financeira/`.
- Pais e responsáveis: `docs/aulas-interativas/pais/educacao-financeira/`.
- Professores e educadores: `docs/aulas-interativas/professores/educacao-financeira/`.
- Pesquisa, índice e recursos comuns: `docs/aulas-interativas-tecnico/educacao-financeira/`.

Cada curso reúne roteiro, biblioteca, apostila e revisão. A base de 14 aulas financeiras dos três públicos adultos é compartilhada; pais e educadores acrescentam seis aulas próprias. Essa organização evita misturar a experiência do aluno adulto com a formação de um responsável ou de um professor.


## Identidade dos personagens por público

Nas ilustrações infantis, os personagens humanos são Dedé e Debinha, usando as referências oficiais da plataforma. Nos adolescentes, são evoluções reconhecíveis dos mesmos personagens. Nos adultos, são André e Débora. Rosto, cabelo, olhos e óculos preservam a continuidade; idade aparente, proporções, figurino e pose acompanham o público. Isso se aplica também às figuras dos diagramas. Esses personagens ilustrativos não substituem Helena ou Júlio na apresentação dos vídeos nem o Zappy na condução das atividades.
