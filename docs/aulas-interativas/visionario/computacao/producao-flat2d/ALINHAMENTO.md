# Pulso Verde · alinhamento com o Guia e a BNCC

Vale para o curso de Computação do Visionário (15 a 17 anos, Ensino Médio). Atualizado em 22/12/2026. O contrato de cena é o [STORYBOARD-EDISVG.md](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); o modelo deste documento é a seção Computação do [alinhamento da Faísca](../../../faisca/ALINHAMENTO.md).

A faixa usa as 26 habilidades de Computação do Ensino Médio (EM13CO01 a EM13CO26, do anexo ao Parecer CNE/CEB nº 2/2022, páginas 62 a 70). Os códigos e os textos são os do catálogo do repositório (`packages/core/src/bncc/catalog.generated.ts`), conferidos pelo teste `packages/core/tests/aulas-visionario-computacao.test.ts`, e os da [matriz do curso](../roteiros/BNCC.md), que liga cada código à aula em que ele é trabalhado por inteiro. **Principal** é o que o estudante faz no vídeo (responde, justifica, propõe um teste) e no Faça você. **Em parte** quer dizer que a aula trabalha um pedaço da habilidade; o resto está escrito ao lado. Não há olimpíada ligada a este curso.

## Computação · BNCC Computação do Ensino Médio

| Aula | Habilidades | O que o estudante faz | Alcance |
| --- | --- | --- | --- |
| 1 Três canteiros, uma regra | EM13CO01, EM13CO02 | No vídeo, decide se a nota igual à meta dispara o alerta e explica por que esse é o primeiro teste; depois, diz onde validar uma nota impossível. Na atividade, adapta uma função existente (limite, comparação e função comum) e ordena as etapas de uma rotina com validação | EM13CO01 principal. EM13CO02 em parte: vai do objetivo às etapas e à validação do dado; a implementação em código fica para as bibliotecas de prática |
| 2 Uma versão que funciona para todos | EM13CO03, EM13CO06, EM13CO15 | Estima as consultas da busca binária em mil nomes e pesa o custo de ordenar; reconhece um teste injusto (aparelho e rede diferentes) e explica por que a abertura não mede a tarefa. Na atividade, conta as consultas e escolhe versão, teste e tarefa pelo critério | EM13CO03 e EM13CO06 principais. EM13CO15 em parte: analisa a qualidade de uso (o calendário mês a mês, o salvamento sem mouse) num caso descrito; observar uma pessoa real usando fica no Para observar |
| 3 Uma máquina de programas | EM13CO04, EM13CO01, EM13CO02 | Distingue a saída que é programa da que é dado (etiqueta), explica por que o programa gerado precisa de teste e propõe casos de teste; na atividade, gera o programa do robô e corrige o gerador pelo registro da execução | EM13CO04 principal. EM13CO01 e EM13CO02 em parte: reaproveitar e refinar o gerador |
| 4 Previsão não é promessa | EM13CO11, EM13CO05, EM13CO03 | Projeta o saldo de um modelo dia a dia e diz que hipótese tira a realidade da previsão; separa tempo esgotado de repetição infinita e explica por que aumentar o limite não resolve. Na atividade, monta o modelo do tanque e classifica o teste interrompido e o verificador universal | EM13CO11 e EM13CO05 principais (o problema da parada sem prova formal, como o Guia pede). EM13CO03 em parte: o tempo como recurso limitado de um teste |
| 5 Robô de inspeção | EM13CO16, EM13CO02, EM13CO11 | Conta a distância mínima numa grade, explica por que simular antes do robô real; aplica a regra sensor, decisão e ação a três leituras e propõe um teste para separar falha do sensor de obstáculo. Na atividade, programa duas rotas e a parada diante da caixa | EM13CO16 principal, em simulador (o Guia não exige kit). EM13CO02 e EM13CO11 em parte |
| 6 Quando todos se conectam | EM13CO07, EM13CO03, EM13CO06 | Segue um pedido do celular ao servidor pela rede de redes, diz o que o HTTPS protege e o que para sem a antena; soma o pico de uso e compara espalhar no tempo com ampliar a capacidade. Na atividade, monta o caminho da consulta e entrega os lotes dentro do limite e do custo | EM13CO07 principal. EM13CO03 e EM13CO06 em parte: capacidade e custo como critérios de escolha |
| 7 Dados sob cuidado | EM13CO08, EM13CO26, EM13CO17 | Escolhe o único campo necessário de um formulário, pensa no prazo de guarda e em quem acessa; reconhece um pedido de código como golpe e explica por que expor o print piora. Na atividade, conta visitas sem identificar pessoas, com prazo, e responde a uma extensão que pede contatos | EM13CO08 principal. EM13CO26 em parte: a LGPD (finalidade, necessidade e prazo), sem conhecimento jurídico especializado. EM13CO17 em parte: só a segurança e o canal oficial; o espaço de colaboração é a aula 12 |
| 8 O que a planilha esconde | EM13CO12, EM13CO13, EM13CO11 | Filtra as linhas de uma turma, calcula a média com e sem a ausência e explica por que dizer o denominador; ordena os meses no calendário, distingue tabela, série no tempo e fotografia e mede a variação em pontos percentuais. Na atividade, faz a consulta da manhã e a série da tarde | EM13CO12 e EM13CO13 principais. EM13CO11 em parte: interpretar o resultado de uma consulta |
| 9 Quando a IA erra | EM13CO10, EM13CO05, EM13CO12 | Compara uma regra escrita com um modelo de inteligência artificial treinado com exemplos, explica o erro do modelo pelo treino e diz o que fazer quando os dois discordam; calcula o acerto por grupo e explica por que testar com exemplos novos. Na atividade, reconstrói as duas saídas e acha o grupo com menor acerto | EM13CO10 principal (a comparação com a pessoa, que entende a gíria pelo contexto, está no vídeo). EM13CO05 e EM13CO12 em parte |
| 10 Da fonte à correção | EM13CO14, EM13CO20, EM13CO21 | Calcula o aumento real por trás de um eixo cortado, separa alcance de verdade e diz como refaria o gráfico; mede um erro publicado e explica por que a errata vai aonde o erro circulou. Na atividade, refaz o gráfico com origem em zero e fonte e publica a correção para a turma | EM13CO14 e EM13CO20 principais. EM13CO21 em parte: comunicar um dado com escala honesta |
| 11 Quem cuida de quem? | EM13CO09, EM13CO24, EM13CO05, EM13CO23 | Separa rotina de urgência nas mensagens da noite e desenha um acordo que protege o sono; soma o tempo da conferência humana e diz que decisão fica com a pessoa. Na atividade, organiza os alertas e redesenha o turno com revisão | EM13CO09 e EM13CO24 principais. EM13CO05 e EM13CO23 em parte: o que a automação não decide e o grupo da equipe como comunidade |
| 12 Uma equipe com voz | EM13CO17, EM13CO18, EM13CO23, EM13CO25 | Atribui papéis num documento compartilhado e propõe como revisar em horários diferentes; reconhece que repostar espalha e explica por que ouvir a pessoa atacada primeiro. Na atividade, configura o mural e acolhe e encaminha um caso de abuso | EM13CO25 principal. EM13CO17 principal na simulação; montar o espaço real depende da ferramenta autorizada pela escola (Para observar). EM13CO18 e EM13CO23 em parte |
| 13 Créditos de uma obra coletiva | EM13CO26, EM13CO20, EM13CO22 | Separa disponível de autorizado e crédito de permissão, e diz o que a ficha de uma obra adaptada precisa ter; explica como descrever um gráfico com dados e onde um vídeo com rostos pode ir. Na atividade, escolhe a trilha e o crédito e publica o boletim com transcrição, descrição e público combinado | EM13CO26 principal. EM13CO20 em parte: o público autorizado. EM13CO22 em parte: compõe a publicação numa simulação; produzir a peça de verdade fica no Para observar |
| 14 Uma proposta negociável | EM13CO18, EM13CO19, EM13CO21, EM13CO15 | Soma blocos contra um prazo, explica por que o teste não sai do plano e quem confere a entrega; reconhece o alcance de dois dias de dados e diz o que cada lado precisa ver medido num piloto. Na atividade, planeja a entrega e defende um piloto com indicadores dos dois lados | EM13CO18 principal. EM13CO19 em parte: argumenta e escolhe o acordo na tela; negociar com um colega que faz o papel do conselho fica no Para observar. EM13CO21 e EM13CO15 em parte |
| 15 Pulso Verde em funcionamento | EM13CO01, EM13CO02, EM13CO11, EM13CO12, EM13CO18, EM13CO19, EM13CO20, EM13CO21, EM13CO22, EM13CO26 | Integra regra, dose, saldo e reserva numa simulação e propõe como testar uma hipótese antes; explica por que cada condição precisa do próprio teste e por que o painel diz o que é simulação e o que foi reaproveitado. Na atividade, rega o dia quente e cria o painel viável nos dois dias, com fonte e ressalva | EM13CO21 principal (o painel para o conselho) e EM13CO11 principal. As outras oito em parte, como retomada: o curso já as trabalhou nas aulas 1, 8, 10, 13 e 14 |

As 26 habilidades do Ensino Médio aparecem no curso; cada uma é principal em pelo menos uma aula, como a [matriz](../roteiros/BNCC.md) registra.

## O que mudou nesta revisão

A revisão de 22/12/2026 corrigiu aulas que declaravam uma habilidade sem que o estudante fizesse o que o verbo dela pede:

- **EM13CO15 (aula 2)**: o vídeo anterior só falava do teclado como parte do critério; agora mostra uma dificuldade de uso concreta (o calendário mês a mês) e pede a justificativa do critério.
- **EM13CO26 (aula 7)**: a aula falava de coleta sem nomear o direito digital; agora o vídeo diz o que a LGPD pede (finalidade, necessidade e prazo), sem exigir conhecimento jurídico.
- **EM13CO13 (aula 8)**: a aula comparava gráficos sem dizer o que cada representação mostra; agora o vídeo separa tabela, série no tempo e fotografia e a diferença entre pontos percentuais e porcentagem.
- **EM13CO10 (aula 9)**: o vídeo anterior comparava uma regra e um "sistema que aprende" sem dizer inteligência artificial, treino ou classificador; agora os termos chegam depois da situação, com a comparação com o que uma pessoa entende.
- **EM13CO24 (aula 11)**: o vídeo anterior falava de alertas sem o efeito; agora o sono e a atenção aparecem como consequência, sem diagnosticar ninguém.
- **EM13CO25 (aula 12)**: o vídeo anterior descrevia "comentários ofensivos" sem nomear nem distinguir o abuso; agora diz cyberbullying (alvo, repetição e exposição) e o caminho de denúncia.
- **EM13CO22 (aula 13)**: o vídeo anterior listava alternativas; agora mostra por que a descrição precisa dos dados e a legenda e a transcrição como parte da publicação.
- **EM13CO05 (aula 4)**: mantém o problema da parada, agora com a pergunta de por que aumentar o limite não resolve, como o Guia pede ("dificuldade prática e impossibilidade de uma solução geral são questões diferentes").

## Guia de Perfis Pedagógicos

| O que o Guia pede no Visionário | Como está nas aulas |
| --- | --- |
| Projetos com propósito, escopo viável, escolhas justificadas e comunicação para um público | O curso inteiro é um projeto: o painel da horta para o conselho escolar. Cada vídeo termina numa pergunta de porquê ou de teste, e as aulas 14 e 15 tratam de escopo, piloto e comunicação com ressalva |
| Entrada para iniciantes e aprofundamento | Toda palavra técnica chega depois da situação que a explica (função, busca binária, metaprogramação, modelo, problema da parada, rede de redes, protocolo, LGPD, consulta, denominador, série no tempo, classificador, errata, cyberbullying, Creative Commons); o aprofundamento está nas perguntas de 6 s e no Para observar |
| Não presumir metaprogramação, IA, redes ou segurança como já dominadas | As aulas 3, 6, 7 e 9 partem de situações do dia a dia (o treino do vôlei, o resultado do vestibular no 4G, a vaga falsa, o filtro de comentários) antes do conceito |
| Não exigir prova formal na entrada (limites da computação) | A aula 4 apresenta o problema da parada como resultado conhecido e pergunta por que aumentar o limite não resolve, sem prova |
| Não exigir equipamento, serviço pago, publicação aberta ou exposição pessoal | Robô em simulador, dados fictícios, publicação só em espaço autorizado da escola; o vídeo 13.2 mostra por que um vídeo com rostos vai só aonde os voluntários autorizaram |
| Não confundir resposta de IA, popularidade ou aparência com prova | Aula 9 (o modelo que aprendeu monstro como xingamento) e aula 10 (as 50 mil curtidas, o contraponto do Zappy) |
| Reconhecer o que construiu, reutilizou e recebeu de apoio | Aula 1 (reaproveitar a função), aula 13 (crédito e licença) e aula 15 (o crédito da calculadora de outra turma no painel) |
| Bem-estar sem diagnosticar | Aula 11 fala do preço no sono e na atenção, sem rotular ninguém |
| Segurança com um adulto ou canal oficial | Aulas 7 e 12: o caminho passa pelo canal oficial, pela moderação da escola ou por um adulto de confiança |

## Onde o Zappy entra

| Clipe | O que ele faz | Por que a cena precisa |
| --- | --- | --- |
| 4.2 | "E se eu esperar para sempre? Uma hora eu descubro, não?" | O engano comum do problema da parada; a Helena mostra que esperar só responde quando o programa termina |
| 5.2 | "E se o sensor estiver sujo e ler vermelho sem motivo?" | Parceiro de teste: a dúvida vira a pergunta de 6 s sobre como separar falha do sensor de obstáculo |
| 7.2 | "E se a vaga for de verdade e eu perder a chance?" | A pressa que o golpe explora; a Helena responde que a vaga real continua real depois da conferência |
| 9.1 | "Esse modelo é inteligente ou só viu muito comentário?" | O contraponto sobre IA que o Guia pede (fluência não é compreensão) |
| 10.1 | "Mas o post tem 50 mil curtidas. Isso não prova nada?" | Popularidade como prova, cuidado explícito do Guia |
| 12.1 | "Quanto mais gente editando, melhor, não?" | O engano que a cena desfaz em seguida (a introdução some) |
| 13.1 | "Achei na internet, então é de todo mundo, certo?" | O engano mais comum sobre direito autoral |
| 14.2 | "E se o grêmio prometer que vai dar certo?" | O atalho que a proposta verificável substitui |

São 8 dos 30 clipes, no máximo um por aula. As aulas 1, 2, 3, 6, 8, 11 e 15 ficaram sem ele porque a cena não precisava de contraponto. Ele nunca dá a resposta, fica num canto longe do esquema e do resultado, não atua nas pausas e não aparece no convite final; as regras que dá para conferir por programa estão em [zappy_no_video.py](../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py), usado pelo [conferir.py](conferir.py).

## Fontes

- BNCC Computação, anexo ao Parecer CNE/CEB nº 2/2022, Ensino Médio, páginas 62 a 70 ([texto no repositório](../../../../familias-e-escolas/especificacao/bncc-computacao-anexo-parecer-cne-ceb-2-2022.txt)).
- Guia de Perfis Pedagógicos Sistema Zero, edição de 6 de dezembro de 2026, seção Visionário (Computação, competências cognitivas e "O que não exigir como ponto de partida") e parte comum.
- Lei nº 13.709/2018 (LGPD), artigo 6º (finalidade, adequação e necessidade) e artigos 15 e 16 (término do tratamento), citada na aula 7 só no que a fala diz.
