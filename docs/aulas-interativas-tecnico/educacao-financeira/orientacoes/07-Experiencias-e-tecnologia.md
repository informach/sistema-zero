# Experiências, didática e tecnologia

## Onde cada experiência entra

Cada experiência é uma atividade da biblioteca da faixa, com identidade, objetivo, pré-requisito de vídeo, dificuldade, dois casos, devolutiva e evidência próprios. Não se cria uma ferramenta sem tarefa e se presume que manipular seja aprender. O curso mantém a base teórica completa em vídeo; dez pequenas experiências estão previstas junto das aulas quando tornam a primeira explicação compreensível.

O percurso da atividade experimental é **prever → experimentar → observar → explicar → novo caso → questão de transferência**. Nas faixas elegíveis, a questão final tem cinco alternativas e uma resposta, fazendo a ponte para o formato da prova. Faísca usa até três escolhas orais e visuais, sem simulado formal ou tempo de prova. Nos demais, a familiaridade com a prova é construída progressivamente.

## Os seis motores didáticos novos

| Experiência | O que a pessoa faz | Por que a representação ajuda | Transferência |
|---|---|---|---|
| O dinheiro tem um lugar | Distribui peças entre disponível, usado e guardado; pode devolver e corrigir | A mesma peça não cabe como recurso em dois destinos ao mesmo tempo | Saldo, compromisso e meta |
| Dois caminhos para o saldo | Avança períodos e compara duas regras na tabela e nas barras | A base do acréscimo fica ligada ao estado anterior | Simples, composto e hipóteses |
| Dinheiro e preços em movimento | Compara a mesma unidade antes e depois | Saldo em reais e quantidade comprável aparecem juntos | Poder de compra e retorno real |
| O recurso chega a tempo? | Confronta necessidade e data de liberação; muda o caso | Taxa e prazo não se substituem | Liquidez, adequação e limites |
| O preço que aparece e o total | Monta pacotes inteiros e adiciona entrega uma vez | Etiqueta, quantidade e desembolso ficam separados | Custo completo e consumo |
| Emprestar ou participar? | Compara contratos e observa trajetórias hipotéticas | Devedor, participante, preço e distribuição têm papéis visíveis | Renda fixa, ações e retorno |

Há **120 instâncias editoriais de atividade**, com **240 casos**, nos 21 recortes de biblioteca. São seis famílias de motor, não 120 tecnologias diferentes. Faísca usa quatro famílias concretas; juros e poder de compra sistemático ficam para os perfis seguintes. Os mesmos motores servem a outros conceitos quando a relação é pertinente, sem multiplicar tarefas idênticas artificialmente.

O protótipo local em `experiencias/laboratorio.html` permite selecionar faixa, dificuldade e família e experimentar os comportamentos. Os JSONs em `experiencias/atividades-experimentais.json` e as referências `experiences` dos bancos descrevem a autoria. **Não são manifestos nativos importáveis nem experiências publicadas.** O orçamento usa peças com relevo e perspectiva em CSS; não foi criado um novo motor geométrico WebGL. A demonstração não contém contas, pagamentos ou investimentos reais.

## Progressão por dificuldade

- Básico: observar uma relação e representá-la, com dados visíveis e acesso apoiado.
- Intermediário: prever um efeito e aplicar a regra em outro caso, explicando o movimento.
- Avançado: comparar uma condição nova, reconhecer limites e transferir para um enunciado. As diferenças de exigência constam também das questões e rubricas dos bancos; o protótipo demonstra o motor e não calibra dificuldade automaticamente.

Com crianças pequenas, fichas, poucas alternativas, leitura e apontar. Com Construtor, ligação com tabelas e porcentagens usuais. Com Inventor, tabela e fator ensinados. Arquiteto compara critérios; Visionário e adulto explicitam modelos e limites. Essas adaptações não garantem desempenho pela idade.

## O que já existe e o que precisa de desenvolvimento

O repositório tem laboratórios L16 (dinheiro, compras e orçamento), L17 (juros, aportes, inflação, custos, fluxos e liquidez) e manipulação de peças no plano e no espaço. Os laboratórios já distinguem previsão, montagem, explicação e novo caso, com avaliação privada. Os quebra-cabeças de peças validam geometria; encaixar corretamente não demonstra automaticamente compreensão financeira.

Para integrar: conferir o contrato nativo de cada formato, reaproveitar controles adequados, adaptar os novos motores quando necessário, preservar identidade e histórico, validar respostas no servidor e manter soluções fora do bundle público de avaliação. Os limites de taxa e período dos motores existentes não devem ser contornados enviando valores inválidos; o laboratório L17, por exemplo, limita a taxa em seu schema. O protótipo local é independente e precisa de mapeamento explícito.

## Ajudas e revisão inteligente

Ajuda 1: destacar o dado ou a pergunta. Ajuda 2: oferecer uma representação da relação. Ajuda 3: mostrar outro exemplo resolvido. Depois, oferecer uma variação para verificar transferência. Registrar o apoio usado e não contar uma resposta após solução revelada como tentativa independente.

A prática deve alternar exemplos e problemas, recuperar conceitos após intervalos e misturar assuntos já ensinados em revisões posteriores. A regra de escolha do próximo estudo usa tópicos e tipos de erro, não tempo de tela, velocidade ou aparência de confiança. Nenhum recomendador adaptativo foi instalado na plataforma nesta entrega.

## Evidência e limites

O [guia do What Works Clearinghouse / IES](https://ies.ed.gov/ncee/wwc/PracticeGuide/1) recomenda combinar representações concretas e abstratas, explicações verbais e gráficos, exemplos resolvidos e problemas, além de recuperação e explicações profundas. São fundamentos para estas escolhas, não validação direta destes protótipos ou de um efeito específico em OLITEF.

A [revisão da Education Endowment Foundation](https://educationendowmentfoundation.org.uk/education-evidence/evidence-reviews/cognitive-science-approaches-in-the-classroom) ressalta a importância da implementação e lacunas entre idades, matérias e contextos. Por isso, observar estudantes antes de gravar ou publicar em lote continua necessário. O efeito de 3D sobre aprendizagem financeira não foi demonstrado por esta autoria. Cada recurso deve ser mantido pelo que ajuda a compreender.

## Contrato de acesso e de evidência

Botões e teclado equivalem ao arrasto; o adulto pode operar segundo a decisão. Instrução, legenda, leitura oral na produção, contraste e alternativa com objetos devem acompanhar a integração. O protótipo preserva montagem e anotações ao alternar seus dois casos, apenas enquanto a página permanece aberta. Não envia nem persiste registros. Participação, estado correto do modelo, questão final e explicação são evidências diferentes; texto preenchido não é compreensão automaticamente avaliada.
