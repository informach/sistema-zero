# Arquiteto de Mundos · roteiro de validação das atividades

O ponto de partida para produção é o [mapa das aulas](../REVISAO.md). Cada linha leva ao manifesto integrado, ao caderno com a voz e ao planejamento das cenas. Para regenerar, use o [procedimento de produção](README.md). Os arquivos da pasta de cada disciplina continuam como fontes dos dois primeiros desafios.

| Curso | Aulas | Partes planejadas | Práticas originais | Missões de computador | Total de desafios |
| --- | ---: | ---: | ---: | ---: | ---: |
| Computação | 15 | 30 | 30 | 19 | 49 |
| Educação Financeira | 14 | 28 | 28 | 18 | 46 |
| Matemática Olímpica | 38 | 98 | 76 | 37 | 113 |
| Total | 67 | 156 | 134 | 74 | 208 |

As contagens identificam atividades e partes planejadas. A produção dos MP4 e a publicação são etapas posteriores. As classificações das matrizes de auditoria descrevem o material antes da intervenção. A existência de um exercício por si só não demonstra domínio de uma habilidade.

## Percurso de conferência

| Onde testar | Ação observável | O que conferir |
| --- | --- | --- |
| Computação 1 a 3 | Filtrar os saldos, verificar prazo e lucro, acompanhar uma função que chama a si mesma | A lista conserva a ordem e as repetições. O limite exato muda a decisão. A pilha se esvazia ao voltar. |
| Computação 4 a 6 | Alterar conexões, testar a catraca após expirar e simular duas retiradas | Um segundo trajeto continua disponível. O tempo esgotado fecha a catraca. A segunda retirada deve ler o saldo atualizado. |
| Computação 9, 11 e 12 | Revisar proteção das cópias, ampliar a amostra e conferir duas fontes antes de escrever | O editor preserva o aviso original. A divulgação no mural é fictícia. A revisão pode usar trechos editáveis. |
| Computação 13 a 15 | Retomar o aviso, comparar regiões, planejar o uso de energia e modificar a rota | Abra a 13 sem ter feito a 12. Há um aviso de apoio. Com o mesmo perfil e armazenamento local disponível, aparece a correção salva naquele navegador. |
| Educação Financeira 3 e 6 | Produzir lotes de 48 e 72 cadernos | Um pedido pode dar lucro e atrasar. Confira também o caixa antes de receber. Os lotes da biblioteca continuam em 40, 60 e 80. |
| Educação Financeira 5, 9 a 13 | Comparar bases, datas, limites e cenários fictícios | No primeiro mês os dois regimes coincidem. Mude só a distribuição da carteira. Na aula 13 use a linha do tempo. |
| Matemática 1 e 36 a 38 | Depois da previsão, escolher solução direta ou quadro guiado | Uma resposta direta correta ainda exige revisão do raciocínio. O aluno pode optar pelo quadro se precisar. |
| Matemática 3, 9 a 12 e 37 | Gerar termos, fatorar, interpretar a variação de uma reta, comparar margens e tempo de equipes | Distinguir raízes e medidas válidas. No lote maior, separar lucro absoluto e margem relativa. |
| Matemática 14 a 18, 30 e 31 | Arrastar pontos ou alterar coordenadas, comparar medidas e investigar vistas | Na mediatriz as distâncias se igualam. Na circunferência verifique o arco comum. Use a Oficina de peças da aula 18 sem sair da atividade. |
| Matemática 23 a 26 e 33 | Investigar potências, raiz aproximada, dados da feira, fração geratriz e densidade | A mudança de uma célula altera as frequências. Trocar o eixo mantém os dados. A amostra inclui apenas as linhas indicadas. |

A feira conecta a regra da encomenda em Computação 2, os pedidos da Oficina de Ideias em Finanças 3 e 6 e a margem em Matemática 11. Cada atividade explicita seus próprios dados. Para dar continuidade à pesquisa, a planilha de Computação 11 e Matemática 24 e 25 parte dos mesmos doze tempos fictícios.

## Autoria e revisão

- As [missões de investigação](missoes/investigacoes.ts) definem o ambiente, a meta, os testes de referência, a justificativa e a pergunta final. O motor recalcula os resultados a partir das ações registradas. Compare uma solução alternativa que respeite as mesmas condições e outra que altere duas variáveis indevidamente.
- Em **Minhas versões**, selecione duas execuções. Recuperar uma versão aplica os dados ao editor. No fluxograma, rode novamente os casos após editar ou recuperar. As versões fazem parte do registro da tentativa. A interface não é um repositório permanente de todos os envios anteriores.
- A explicação aceita seleção ou escrita. A conferência automática verifica os dados, a presença da justificativa e a escolha conceitual. A qualidade de um argumento em texto livre pede leitura pedagógica. A segunda fase da OBMEP mantém a autoavaliação por rubrica e aceita outro caminho válido.
- Os [treinos de estratégia](missoes/estrategias.ts) oferecem exemplos de transferência para os pontos levantados na [triagem dos simulados](../auditoria-pedagogica/olimpiadas.csv). O rascunho de treino é local à tela. O treino de teclado nas aulas de Computação 1, 5 e 14, Finanças 3 e Matemática 12 e 33 é opcional e não mede a nota da disciplina.
- O Admin recebe os 81 modelos das bibliotecas e as 74 missões de aulas. Preserve o identificador do bloco original ao atualizar. Não importe os novos manifestos sobre uma versão do player que ainda não reconheça os campos e comandos novos.

## Fontes a rever antes de gravar

- Computação 13 usa a variação em pontos percentuais da proporção de usuários de internet de 2019 a 2024 nas regiões Norte e Nordeste. O dado é regional e não permite inferir a cobertura de cada município. [IBGE, PNAD Contínua TIC 2024](https://agenciadenoticias.ibge.gov.br/media/com_mediaibge/arquivos/7552c746f69b9cb9b436b44bdce6b60a.pdf#page=27).
- Educação Financeira 10 distingue o exemplo do dia 15 da [regra de aniversário dos depósitos feitos no fim do mês](https://www.bcb.gov.br/meubc/faqs/p/posso-abrir-caderneta-de-poupanca-nos-dias-29-30-e-31-qual-a-diferenca). Os valores da simulação são hipotéticos. Na aula 11, confira os [limites da garantia ordinária no Banco Central](https://www.bcb.gov.br/estabilidadefinanceira/fundosgarantidores) na data de gravar.
- Na biblioteca de Matemática, os exercícios sobre o terceiro ângulo, a fração de representação decimal finita e a mediana tiveram os metadados corrigidos nos pacotes de importação. Os dois primeiros são retomadas. Verifique essas associações novamente se for reconstruir o banco a partir de uma fonte anterior.
