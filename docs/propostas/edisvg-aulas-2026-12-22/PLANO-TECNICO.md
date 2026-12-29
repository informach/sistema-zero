# EdiSVG para produzir as aulas do Sistema Zero

Plano técnico complementar à [proposta de aulas](../aulas-animadas-2026-12-21/index.html). Inspeção de código em 22/12/2026, no checkout local do Informach Apps `376ec6b1`. O balanço da revisão 9 registra a execução. Os capítulos numerados preservam o diagnóstico e o desenho original do plano.

## Balanço da implementação local

[Abra o Estúdio](http://127.0.0.1:48726/) depois de iniciar o atalho na pasta Vídeos. O [guia de operação](../../../scripts/cursos/estudio/README.md) traz os comandos e os critérios de conferência. O trabalho editorial dos outros cursos continua separado.

| Prioridade | Implementação | Evidência e alcance |
| --- | --- | --- |
| P0.1 · Identidade | Perfil da área, faixa, papel e paleta incorporado ao projeto. Exportação de kits com manifesto, cartela tipográfica e integridade de cada peça | 162 combinações na galeria e seis kits abertos pelo leitor local. Fontes resolvidas no acervo do aplicativo. A revisão visual de marca cabe à equipe |
| P0.2 · Elenco | 12 variações da família, Vivianne Lima como psicóloga convidada e Zappy oficial. Recuperação de fragmento com verificação do restante do desenho | Nove poses por avatar humano e 25 quadros da elevação dos braços. O afastamento do cotovelo varia com o volume do cabelo |
| P0.3 e P0.4 · Fala | Projeto v29, convidados com voz própria, áudio final e edição de visemas por intervalo, com desfazer | Em cópia do Faísca, a alteração do quadro 6 conservou o quadro 7, a trilha de áudio e os gestos. O editor protege as trocas de falante |
| P0.5 · Filme | MP4 Full HD a 30 quadros por segundo, WebVTT e EdiAula com mídia relativa | Dois recortes de 20 segundos e três pilotos. Faísca contém as duas partes da aula 1. Arquiteto e Pais são aberturas |
| P1 · Autoria | Direção por roteiro, modelos com peças editáveis, câmera e apontar com alvo, alterações locais e revisão de conflitos | Seis receitas, quatro com filme e duas com ensaio silencioso. O lote conserva projetos válidos |
| P2 · Unidade e medição | Diagnóstico da fila, lote e montagem contínua, diário de trabalho e aprovação por versão de vídeo | Aula 1 do Faísca com 1.401 + 1.588 quadros. Nova montagem em 25,4 segundos nesta máquina. A correção de boca com seis prévias levou cerca de um segundo |

O vídeo usa o espaço para ilustrações, ações e texto didático. Marca, número da aula, faixa, parte e progresso aparecem apenas na navegação. A identidade continua presente na paleta, nas formas e na tipografia.

### O que continua aberto

A fila desta revisão inclui 182 trechos em oito cursos. Há 176 sem direção de cena e 178 sem voz alinhada, incluindo os dois ensaios. Os tempos medidos são de processamento. O diário começa vazio e registra trabalho humano e aprovação a partir de agora. Não há estimativa retroativa de horas, economia ou aprovação pedagógica.

O Estúdio local usa o código novo. O leitor de manifesto e o comando de postura do EdiSVG foram testados no código-fonte. A distribuição de um novo executável Windows segue o processo de validação do aplicativo. A biblioteca cresce com a direção dos roteiros. Máscaras especiais, capturas da plataforma e sequências específicas continuam exigindo composição de cena.

## 1. A decisão principal

O EdiSVG já tem boa parte do motor necessário: desenho vetorial, componentes, rig, trilhas, importação, receitas, preview e exportação. O investimento principal deve ser uma camada de produção de aulas sobre esse motor: identidade visual importada da plataforma, elenco com controles semânticos, narração persistente, lip sync editável, cenas reutilizáveis e entrega consistente ao EdiAula.

O resultado depende de duas frentes simultâneas: engenharia da ferramenta e direção de arte/atuação. Um editor melhor não corrige sozinho um rosto que perdeu a identidade ou uma mão mal desenhada. O acervo aprovado deve ser reutilizado, com alterações localizadas e revisão visual.

O EdiSVG cuida das cenas e da atuação. O EdiAula continua responsável pela montagem da aula, capturas reais, organização das partes e filme final. A comunicação entre os dois precisa conservar tempos e evitar áudio duplicado.

## 2. O que já existe e o que realmente falta

| Área | Base encontrada no código | Mudança necessária |
| --- | --- | --- |
| Desenho e personagem | Importação SVG, grupos, componentes, ossos, vínculos e ferramentas de rig | Contrato de personagem de aula, biblioteca de poses e editor de atuação sobre os recursos existentes |
| Identidade visual | Receitas com paleta e par de fontes; imagem de guia; importação ZIP de SVG/PNG | Kit estruturado e versionado de identidade, faixa e marca, com aplicação verificável |
| Narração | Extração de voz/transcrição do material de aula; waveform e frases no preview | Importar e guardar áudio aprovado, texto e alinhamentos como recursos portáveis da produção |
| Boca | Trilhas, visibilidade de peças e parâmetros podem servir à troca de poses | Módulo de lip sync: fala → eventos de boca → edição → preview/render |
| Áudio interativo | O núcleo possui vínculos de áudio disparados por eventos | Narração contínua de aula, com início, duração, cortes e relação estável com a animação |
| Câmera | Transformações de cena e enquadramentos de apresentadora | Planos e alvos próprios de aula vetorial, área segura, conteúdo fixo e interface separada |
| Automação | Comandos, transações do documento e MCP local; construtor `Cena` no Sistema Zero | Adaptador do roteiro/contrato de cena e operações de alto nível, sem reescrever o projeto inteiro |
| Exportação | MP4/WebM de cena; caminho dedicado VP9 com alfa no vínculo | Levar narração e alinhamento na entrega, mantendo o sincronismo e uma única reprodução da voz |
| Lotes e revisão | Receitas, execução de tarefas e registros de pipeline | Dependências por trecho, reaproveitamento de resultados e regeneração parcial |

O `DesignKit` atual é um conjunto de arquivos de arte; ainda não é um contrato completo de tema. A narração de `narration.ts` é explicitamente uma referência de preview, guardada por projeto neste computador. O MP4 comum inspecionado tem uma única trilha de vídeo. Essas distinções importam: ouvir a voz no editor não garante que ela esteja no arquivo final.

## 3. Identidade: três linguagens e sete faixas, vindas da plataforma

O perfil de aula deve separar quatro informações: área da plataforma, faixa pedagógica, papel do curso e paleta editorial. Elas não são equivalentes. Família, Kids e Escola têm assinaturas próprias; Realizador é uma faixa, e pais/educadores são papéis de curso.

A fonte de verdade deve continuar no Sistema Zero: `packages/ui/src/tokens`, `system-brand.ts`, `community-kids-theme.css`, `faixa-tokens.css`, os estilos específicos de faixa e os estilos da Família. As cores oficiais da marca não devem ser recoloridas conforme a paleta de ação.

| Família audiovisual | Faixas | Identidade e composição a transportar |
| --- | --- | --- |
| Descobrir fazendo | Faísca 5–6, Explorador 7–8, Construtor 9–10 | Formas e contornos reconhecíveis da plataforma, cartões e balões coerentes, objetos grandes, poucos focos e apoio sem exigir leitura |
| Laboratório de ideias | Inventor 11–12, Arquiteto 13–14, Visionário 15–17 | Amadurecimento de proporção, tipografia, densidade, contorno e relevo; bancada, comparação e registro de estados |
| Entender para aplicar | Realizador 18+ | Superfícies e hierarquia adultas da plataforma; precisão e leitura; nenhuma infantilização por falta de experiência |
| Cursos para pais e educadores | Papel próprio, dentro da linguagem adulta | Identidade da área em que o curso é oferecido e elenco do roteiro; no piloto dos pais, Helena narra como mãe e Júlio, Dedé e Debinha participam das cenas |

### Mudança no produto

Acrescentar um perfil de produção que referencia um kit de identidade por ID e versão. O kit reúne cores semânticas, fontes e pesos, assinaturas oficiais, contornos, raios, relevo, formas de cartões, iconografia, composição e limites de leitura no player. Cada faixa pode ajustar essas regras dentro de uma das três linguagens.

Estender a importação de kits existente para ler um manifesto tipado e suas fontes/peças. Hoje o leitor aceita SVG/PNG e deixa outros arquivos de fora. A proposta é ampliar esse contrato, preservando a importação atual, e não construir outro sistema paralelo de kits.

Criar no Sistema Zero um exportador do kit audiovisual, resolvendo os tokens e os estilos efetivos de cada faixa. O EdiSVG importa o pacote; não precisa depender do código ou de um caminho local do Sistema Zero para renderizar. A versão usada fica congelada no projeto para uma mudança futura de marca não alterar aulas antigas silenciosamente.

A conversão precisa tratar os valores da interface como regras de identidade, e não copiar pixels de CSS para o vídeo. A plataforma tem controles e relevo que variam por faixa; o vídeo usa proporções e contraste equivalentes, conferidos na largura real de exibição.

### Como verificar

Comparar lado a lado uma tela da plataforma e uma cartela de aula de cada faixa. Conferir fonte, assinatura, cores semânticas, formas e hierarquia. Validar também a área Família/Escola quando aplicável. Uma simples troca de fundo entre amarelo, azul e verde não satisfaz esse requisito.

## 4. Elenco reutilizável e poses que não desmontam o personagem

Criar uma biblioteca de personagens sobre os componentes e o rig existentes. Cada entrada contém identidade, estágio etário, vista, versão da arte, versão do rig, figurinos disponíveis, poses de mão, expressões e configuração de boca.

O elenco inclui Helena, Júlio, Dedé e Debinha crianças, seus três estágios adolescentes, André e Débora adultos. O Zappy referencia a arte oficial existente. Em Pensar também se treina, a família encena situações imaginadas. A Debinha tem oito anos e o Dedé tem doze.

Cada personagem precisa de controles compreensíveis: olhar para um alvo, apontar para um objeto, apresentar, escutar, pensar, sorrir, piscar, bater palma e levantar as mãos. O autor não deve precisar montar manualmente quarenta rotações para repetir um gesto.

### Contrato de encaixe

Todas as poses de uma mão compartilham posição do punho, escala, lado anatômico e referências de palma. A troca deve conservar a impressão de ser a mesma mão. Rosto, cabelo, corpo e roupa não são redesenhados para corrigir um dedo.

Implementar prévia da peça isolada e no personagem, comparação antes/depois e retorno à versão aprovada. Uma correção de mão permite verificar que as outras peças permaneceram iguais. A atualização de uma arte compartilhada é explícita; projetos existentes não recebem mudanças visuais inesperadas.

O comando apontar recebe um alvo da cena. Reutiliza os recursos de alvos/rig disponíveis e calcula braço, cotovelo, punho e direção do indicador, respeitando limites de pose e enquadramento. Ele deve avisar quando o alvo exigir outra vista ou um corte de câmera.

As poses de palma e mãos ao alto são prioridade no piloto Faísca. Exibir a palavra PALMA enquanto o personagem só aponta não substitui a demonstração do gesto para uma criança que ainda não lê.

## 5. Lip sync obrigatório, com edição e identidade de voz

Implementar uma trilha própria de sincronização labial por personagem e por trecho de voz. Ela precisa funcionar com os SVGs e com o relógio do projeto, tanto no preview quanto no render.

O fluxo começa pelo áudio realmente aprovado. Se a voz já foi produzida no ElevenLabs, o editor importa e reutiliza esse arquivo. Trocar cor, cenário ou enquadramento não deve gerar outra cobrança de voz nem mudar a interpretação da fala.

### A distinção que precisa orientar a implementação

O endpoint do ElevenLabs com timestamps devolve alinhamento de caracteres do texto original e normalizado. O alinhamento forçado devolve tempos de caracteres e palavras. Isso é uma entrada temporal útil, mas não é uma trilha pronta de fonemas ou de poses de boca. [Documentação de fala com tempos](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps), [alinhamento forçado](https://elevenlabs.io/docs/api-reference/forced-alignment/create).

Para obter um bom resultado, o módulo deve combinar texto falado normalizado, pronúncia contextual do português brasileiro, áudio e mapeamento para poses visuais. Uma regra de trocar uma boca por letra serve como aproximação de rascunho; não deve ser apresentada como sincronização final homologada.

### Etapas propostas

1. Importar áudio, texto original, texto falado normalizado e alinhamentos disponíveis, preservando a ligação entre eles.
2. Separar os trechos de cada falante e associá-los ao personagem correto.
3. Obter a sequência fonética do português brasileiro, com tratamento de contexto, dígrafos, nomes, siglas e números pronunciados. Reutilizar a normalização já existente em `edi-speech` onde se aplicar.
4. Alinhar essa sequência ao áudio por um adaptador de alinhamento fonético. A escolha do motor precisa ser validada em português brasileiro, com a voz real dos pilotos. O primeiro lote foi alinhado com o Montreal Forced Aligner 3.3.7. A precisão das boquinhas ainda requer revisão visual.
5. Transformar os eventos fonéticos em poses visuais do personagem, considerando os sons vizinhos, fechamento de lábios, arredondamento e pausas.
6. Permitir correção manual local, com reprodução lenta, waveform, palavra atual, pose atual e visão ampliada do rosto.
7. Salvar a trilha resultante no projeto, com a origem do áudio e as intervenções manuais. Reabrir ou renderizar não pode recalculá-la de maneira diferente.

### O banco de boquinhas

As dez poses existentes podem ser o banco inicial: repouso, MBP, A, E, I, O, U, FV, L e SZ. A revisão artística decide quais distinções são úteis em cada vista e escala. Não é necessário representar todo fonema com um desenho diferente.

As boquinhas compartilham âncora, limite de abertura e encaixe no rosto. Dentes e língua ficam recortados pela cavidade da boca. A atuação de sobrancelha e olho continua independente, sem deslocar nariz ou óculos.

A suavidade exige direção de transição: antecipação do arredondamento, fechamento legível nos sons de contato e retorno ao repouso em silêncio. Evitar uma duração mínima rígida para todos os sons; trechos curtos podem ser agrupados visualmente conforme o contexto. Interpolar desenhos só quando a geometria for compatível; sobrepor duas bocas sem critério pode produzir um rosto duplicado.

Expressão e articulação devem ser combinadas de forma controlada: falar sorrindo, por exemplo, não pode aplicar uma boca triste por causa de uma troca mecânica de visema.

### Edição e regeneração

O autor pode corrigir um fechamento, alongar uma pose ou ajustar o início de uma palavra. Essas correções ficam marcadas. Regenerar o restante da fala preserva os ajustes locais que continuam válidos.

Se o áudio for cortado, atrasado ou acelerado, a mesma transformação temporal precisa alcançar boca, gestos, eventos e legendas. Não manter relógios independentes para áudio e animação.

### Como verificar

Testar com as vozes aprovadas, em fala contínua e com pausas, incluindo “papai”, “mamãe”, “flor”, “abelha”, nomes da família, siglas e valores monetários pronunciados. Conferir plano próximo, médio e geral, seek para o meio da frase, pausa/retomada, reabertura e arquivo final. Definir tolerâncias de deslocamento no piloto; esta análise não comprova precisão automática de um quadro.

## 6. Narração e linha do tempo como fontes estáveis

Acrescentar à produção uma narração contínua persistente: recurso de áudio, trecho de origem, falante, início, duração, texto, alinhamentos e velocidade. O áudio interativo por eventos já existente no núcleo pode continuar atendendo seus usos; ele não resolve sozinho a narração de uma aula inteira.

A timeline de aula deve mostrar faixas de voz, boca, atuação, câmera e objetos. Eventos podem ser presos a uma palavra ou trecho, com um pequeno deslocamento. Assim, corrigir a fala não obriga a redigitar todos os segundos de cada ação.

Exemplo: o primeiro arco se revela na ocorrência de “outra flor”; a mão volta ao repouso depois da pergunta; os lugares vazios permanecem vazios durante a pausa de resposta. O evento tem um estado final consultável, não apenas um efeito de entrada.

O relógio canônico é compartilhado. Consultar 4,2 s depois de arrastar a timeline para trás deve produzir o mesmo estado de boca, corpo, câmera e objetos que reproduzir desde o começo. As piscadas podem ter variação artística planejada, mas seus instantes são guardados na cena.

## 7. Um compilador de roteiro para cena, com prévia editável

O contrato proposto na aula precisa de um adaptador real. O `edisvg.ts` do Sistema Zero já oferece o construtor `Cena` e importa/serializa pelo código do EdiSVG; ele não interpreta automaticamente todo JSON de curso, fala e eventos.

Proposta: validar o plano de cena, resolver kit/elenco/áudio, converter as ações semânticas em componentes e trilhas e aplicar uma transação ao documento. O resultado continua sendo um projeto editável, não um vídeo opaco impossível de revisar.

O plano guarda curso, clipe, faixa, papel, identidade/versionamento, elenco, recursos de voz, planos de câmera, ações, estados que precisam permanecer e revisões. Os identificadores são estáveis por cena e por peça.

A automação deve montar a aula com artes aprovadas. Para uma peça inédita, abre uma pendência de arte ou cria uma versão de trabalho separada; não substitui automaticamente o rosto, a mão ou o cenário que já foi aprovado.

### Operações de autoria propostas

Criar cena a partir de modelo; inserir personagem aprovado; associar voz; gerar ou corrigir lip sync; apontar para alvo; revelar caminho; construir comparação; segurar resultado; alterar plano; validar e exportar trecho. Essas operações podem entrar na interface e no MCP existentes, usando os comandos e transações do aplicativo.

Cada correção informa os alvos afetados e permite comparar antes/depois. Não precisa criar outro servidor de automação nem uma segunda implementação do renderer.

## 8. Biblioteca de cenas e movimentos extraída dos exemplos

| Recurso da referência | Componente de produção | Regra pedagógica |
| --- | --- | --- |
| V01: íris circular | Transição de cena por máscara | Distinguir transição de câmera; usar com propósito |
| V02: mensagem e reação | Cartão ancorado + expressão dirigida | Manter a mensagem legível enquanto a emoção muda |
| V03: contorno de uma parte | Destaque vetorial progressivo | Sinalizar uma região por vez, sem deformar o desenho |
| V04: operação em etapas | Estado matemático + transformação | Mostrar o motivo da operação e conservar estados necessários |
| V05: foco no campo | Destaque e enquadramento de interface | Captura real quando o objetivo é ensinar a plataforma |
| V06: agrupamento | Coleções, quantidades e expressão | Sincronizar mudança visual com a relação explicada |
| V07: rosto em plano próximo | Atuação facial + lip sync revisável | Não sustentar o rosto quando a explicação está fora dele |
| V08/V11: cópia vai ao destino | Origem, destino e instância em trajeto | Preparar o destino e manter a origem consultável |
| V09: condição e saída | Fluxo com estado de execução | O destaque segue o teste e muda conforme o resultado |
| V10: saltos na reta | Escala, arcos e rótulos derivados de dados | Câmera e escala estáveis durante o salto |

Para os pilotos atuais, a biblioteca inicial é ainda menor: fila de pares com lacunas, barra de orçamento com incógnita, comparação de propostas e papel que isola uma linha. Expandir a biblioteca com o uso real.

O componente recebe dados e intenção. A fila não completa uma lacuna por conta própria. A barra pode representar a proporção correta e conservar “?” no resultado pedido ao estudante. Números e geometria matemática vêm de dados verificáveis.

## 9. Câmera e composição como recursos de aula

Criar uma trilha de planos com alvos e transições. Geral, médio, próximo, detalhe e comparação podem ser compilados em transformações dos grupos existentes. Vista superior usa outra representação; não é uma deformação da vista frontal.

Separar mundo, personagens e interface fixa. O movimento da câmera não escala a legenda, não empurra o título para fora e não leva o professor para cima do objeto que precisa ser lido.

O enquadramento deve conhecer caixas de conteúdo, áreas reservadas para professor e legendas e tamanho do texto no player. Apontar usa o mesmo alvo que a câmera e a explicação. Se não couber, o autor escolhe um detalhe ou um corte.

Os enquadramentos de `presenterFraming.ts` atendem à apresentadora em vídeo e já têm convenções aprovadas. Acrescentar o perfil da família vetorial, preservando o fluxo existente.

### Celular

Uma letra de 56 px em um quadro de 1920 vira 10,5 px em 360 px de largura. Portanto, o verificador precisa estimar a leitura no player real, e não apenas testar um tamanho mínimo no arquivo. Quando necessário, reduzir a quantidade de texto, aproximar o conteúdo ou usar outra composição. Legendas ficam disponíveis no player e diagramas importantes podem ter versão consultável na página.

## 10. Entrega ao EdiAula e exportação com voz

A voz precisa fazer parte da entrega portável, com origem, duração e sincronismo. Reabrir o projeto em outro computador deve recuperar áudio, fontes, identidade e elenco sem depender de referências invisíveis do perfil local.

Há dois caminhos úteis. Para cena completa, exportar vídeo opaco e oferecer narração incluída, quando esse modo estiver implementado, ou entregar a narração separada com tempos explícitos. Para personagem sobre captura real, reutilizar o caminho de WebM com alfa e entregar a voz separada, alinhada ao mesmo início de cena.

O pacote declara onde está a voz e se o vídeo já a contém. O EdiAula não deve tocá-la duas vezes. O filme final precisa ser conferido com áudio, inclusive quando o preview estava correto.

Não é necessário implementar uma mesa de montagem completa dentro do EdiSVG. É necessário fechar um contrato de entrega entre as ferramentas e, quando houver exportação independente de aula narrada, acrescentar a composição de áudio ao caminho de vídeo.

Os scripts antigos que exigem `HeyGen.mp4` precisam aceitar uma origem neutra, como a mídia de aula e seu manifesto. Preservar a compatibilidade dos cursos antigos e identificar a modalidade nova. Só renomear o novo render não resolve o contrato.

## 11. Produção eficiente e correções pequenas

Reutilizar os registros de execução e tarefas existentes para acompanhar o trabalho por cena. Guardar as dependências de cada resultado: arte, rig, tema, texto, voz, alinhamento, lip sync e versão do plano.

Alterar uma cor invalida a composição visual afetada; não a voz. Corrigir uma boquinha não muda o cenário. Trocar uma frase recalcula seu alinhamento e os eventos dependentes; mantém os demais trechos e ajustes válidos. Corrigir um dedo permite provar que rosto e roupa não mudaram.

Renderizar e revisar trechos pequenos, com estados iniciais/finais claros, antes da aula completa. Os limites atuais de exportação já são declarados por formato; manter esses limites e planejar a montagem por cenas, sem simplesmente ampliá-los para qualquer duração.

Na interface, o trabalho pode aparecer como: escolher curso/faixa → conferir kit e elenco → importar fala → montar cenas → revisar voz/boca/gestos/câmera → exportar para EdiAula. O projeto mantém a edição vetorial detalhada disponível.

## 12. Prioridades de implementação

| Prioridade | Entrega | Critério de conclusão |
| --- | --- | --- |
| P0.1 | Kit de identidade por área/faixa/curso, com versão | Cartela de cada perfil conferida contra a plataforma e projeto reaberto sem mudança de aparência |
| P0.2 | Contrato do elenco e poses essenciais dos pilotos | Trocar mão ou boca conserva encaixe, identidade e demais peças; Zappy oficial preservado |
| P0.3 | Narração portável e relógio compartilhado | Áudio, seek e eventos continuam coerentes ao salvar/reabrir |
| P0.4 | Lip sync PT-BR com correção local | Voz real articulada nos planos necessários, com pausas, contatos e ajustes persistentes |
| P0.5 | Trecho até o filme final no EdiAula | Vinte segundos com identidade correta, voz única, boca, gesto e legibilidade no player |
| P1.1 | Adaptador de roteiro e biblioteca dos pilotos | Os três roteiros reais viram cenas editáveis sem duplicar fatos nem entregar respostas |
| P1.2 | Câmera com alvos e composição protegida | Professor, objeto e legenda conservam sua função nos planos usados |
| P1.3 | Automação com alteração por peça e revisão | Correções não reconstroem os trechos aprovados |
| P2 | Lotes, diagnóstico e biblioteca ampliada | Produção de uma unidade completa, com tempo de autoria e manutenção medidos |

P0.1/P0.2 podem avançar junto da investigação de voz/lip sync. A primeira prova usa os personagens já existentes. A prova da abertura dos pais usa a própria Helena com a família.

## 13. A prova de vinte segundos

Usar um trecho real do piloto Faísca, com Helena e a identidade da faixa. A voz aprovada conduz o par flor/abelha, o gesto aponta para a fila, a boca acompanha a fala e a pausa fica em repouso. Incluir um plano suficientemente próximo para avaliar a articulação e outro que permita ver gesto e conteúdo.

Conferir comparação entre preview e filme, ponto de entrada da voz, cortes/seek, pausas, encaixe das poses e leitura no player. Em seguida, corrigir uma palavra e uma peça de mão para medir o alcance e o tempo de revisão.

Depois, produzir os três pilotos completos da proposta: Computação Faísca, Educação financeira Arquiteto e Pensar também se treina. Acrescentar uma cartela Realizador para não confundir o estilo dos pais com todo o público adulto.

Não fixar um percentual de economia ou um prazo de lote antes dessa prova. Medir minutos aprovados, horas de autoria, retrabalho, render e uso de voz, separando o investimento no acervo do custo recorrente.

## 14. Onde encaixar as mudanças no código

Os locais abaixo são pontos de integração propostos sobre a base inspecionada, não arquivos novos já implementados.

O núcleo da ferramenta continua genérico: personagem falante, kit visual, narração e plano de cena. Os nomes das faixas, a família e as regras específicas do Sistema Zero entram nos kits e perfis importados, sem amarrar o editor inteiro a um único curso ou plataforma.

| Ponto atual | Intervenção proposta |
| --- | --- |
| `apps/edisvg/src/shared/designKit.ts` e `main/designKit.ts` | Manifesto de identidade, perfis, fontes e recursos versionados |
| `shared/pipelines.ts` e pipeline de aula | Receita de aula vetorial, perfil explícito e resolução do kit/elenco |
| `shared/rig.ts`, componentes e `packages/edi-motion/src/rig` | Semântica dos controles de ator e contratos de encaixe, reutilizando o rig |
| `packages/edi-speech` | Normalização reaproveitada e adaptador de análise/alinhamento fonético PT-BR, separado da geração de arte |
| `packages/edi-motion` | Avaliação determinística dos eventos de boca, compartilhada entre preview e render |
| `renderer/src/pipelines/narration.ts` e persistência de recursos | Narração portável e interface de edição temporal, preservando o uso atual de referência |
| `shared/presenterFraming.ts` e composição | Perfil de planos/alvos para personagens vetoriais |
| Comandos/transações e ferramentas de autoria existentes | Operações de cena e correção localizada, com relatório do que será afetado |
| Raster/exportação e `main/linkRender.ts` | Caminhos explícitos para cena narrada e vínculo com alfa, sem confundir seus contratos |
| Ligação com EdiAula e scripts de produção | Pacote de cena, áudio, tempos e origem neutra |
| Sistema Zero: exportador de tema e adaptador do roteiro | Exportar a identidade real e transformar o roteiro/contrato em comandos de autoria |

### Compatibilidade e verificação

Se os campos persistidos exigirem evolução do formato de projeto, acrescentar versão, migração e validação sem descartar as cenas existentes. Reutilizar o catálogo de recursos, a normalização e os comandos atuais. Um consumidor que não suporte uma nova capacidade precisa informar o limite, em vez de omitir boca ou voz silenciosamente.

As verificações devem cobrir tempo e poses de boca, preservação de ajustes manuais, reabertura, cortes de áudio, compilação/render e entrega ao EdiAula. Complementar com comparações visuais de temas, rostos e mãos e avaliação humana do áudio. Seguir a regra do repositório: verificações locais leves e gates pesados no CI, sem transformar a estação de trabalho em uma carga prolongada de testes.

## 15. O que nos permite igualar ou superar as referências

Os exemplos já oferecem bons mecanismos de destaque, comparação, reação e operação. Podemos igualá-los com um repertório relativamente pequeno, desde que a arte, a fala e o tempo sejam bem dirigidos.

O diferencial possível do Sistema Zero é conservar a identidade da família, combinar a aula com a plataforma da faixa, animar relações corretas a partir dos dados e deixar espaço para o aluno pensar. A eficiência vem de reaproveitar personagens e cenas sem transformar a aula numa sequência de modelos repetidos sem intenção.

O resultado superior deve ser demonstrado no piloto: compreensão, interesse, clareza, qualidade de atuação e custo de manutenção. A troca de ferramenta ou a quantidade de movimento não prova isso por si só.

## Fontes e limites da inspeção original

Fontes locais: checkout do Informach Apps `376ec6b1`, arquivos citados nas tabelas; identidade do Sistema Zero em `packages/ui` e `packages/community-kids/src/app`; proposta e roteiros revisados em 22/12/2026; análise dos onze vídeos da proposta original.

Fontes externas consultadas: [ElevenLabs — fala com timestamps](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps) e [alinhamento forçado](https://elevenlabs.io/docs/api-reference/forced-alignment/create). Esses contratos descrevem tempos de texto; a camada fonética/visual proposta precisa de implementação e ensaio próprios.

O diagnóstico inicial antecede a execução descrita no balanço da revisão 9. A análise visual dos onze exemplos continua sendo amostrada, conforme o método já documentado na proposta.
