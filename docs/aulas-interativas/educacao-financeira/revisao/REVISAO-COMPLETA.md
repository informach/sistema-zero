# Revisão completa: educação financeira

12 de dezembro de 2026. Referência interna: OLITEF. O nome apresentado ao aluno é educação financeira. Este relatório separa a autoria, as verificações dos arquivos e o estado real da plataforma.

A [revisão posterior da linguagem](REVISAO-LINGUAGEM.md) incorpora a orientação da titular sobre tom de conversa e ausência de travessões. A nova geração foi aprovada com 28 documentos e 777 páginas; os anexos e nomes em staging foram atualizados e conferidos.

## Correções

| Problema encontrado | Correção e evidência |
| --- | --- |
| Texto e representação pouco adequados aos menores | Apostilas próprias por perfil, com cenas e diagramas; Faísca usa imagens dominantes, perguntas curtas e resposta por gesto ou fala. Os limites de texto são conferidos por parte, sem reduzir apenas a fonte. |
| Conteúdo próximo ao rodapé no HTML | Paginação espera fontes e imagens, reserva a área do rodapé e mantém o resultado estável na recarga. A impressão usa a mesma paginação. Nove arquivos abertos diretamente em Chromium. |
| Cabeçalho dos Word da equipe próximo ao corpo | Margens superiores e posição do cabeçalho corrigidas. A conferência passou a incluir os nove documentos da equipe, além das apostilas PDF e Word. |
| Exemplo insuficiente antes de descontos sucessivos no Construtor | Roteiro mostra as etiquetas 100 → 90 → 81, explica a mudança da base e compara os valores retirados. |
| Pouca prática de aplicação das regras da poupança e dos limites do FGC | Mais 24 atividades com 48 passos nos quatro perfis maiores, distribuídos nas três dificuldades. Incluem a condição da Selic, o período da taxa, conglomerado e janela global. Valores são fictícios e as regras estão contextualizadas. |
| Enunciados com espaços ausentes, pontuação duplicada ou voz desatualizada | Normalização de prosa protege a sigla B3, corrige a separação de valores em reais e sincroniza instrução, roteiro de voz e texto exibido. |
| Caso dependente de situação ausente | O contexto necessário acompanha perguntas de retomada; situações novas conservam seus próprios dados e figuras. O caso de prazo da Faísca ficou explícito. |
| Figuras incompletas ou ligadas ao caso anterior | Representações distinguem entradas, saídas, contribuições, preço e entrega. Não usam quantidades fictícias nem marcam a resposta correta. As alternativas de bicicleta e de proteção têm cenas correspondentes. |
| Alternativas sem utilidade didática | Distratores passaram a representar confusões financeiras pertinentes ao conceito. As questões abertas conservam rubrica e não recebem nota automática. |
| Duas perguntas iguais no mesmo exercício | 18 repetições substituídas por justificativa ou transferência a outro caso. A conferência exige enunciados distintos dentro de cada par. |
| Figuras usavam valores diferentes da fala | Corrigidos pagamento, orçamento, poupança, preço, desconto e poder de compra. Sessenta verificações cruzam fala, objeto, quantidade e regra. No Explorador, o crescimento é mostrado com fichas contáveis antes de fórmulas. |
| Experiências do Explorador ainda usavam capital e porcentagem | Três experiências usam grupos de duas ou três fichas e duas rodadas. Básico observa a base; intermediário compara regras; avançado transfere os combinados a outro começo. Protótipo e representação nativa usam as mesmas cores e quantidades. |
| Opções e títulos do Admin excediam a largura no celular | Botões passam a quebrar linha e as aulas ficam em coluna nas telas pequenas. A confirmação visual da versão implantada fica no recibo de staging. |
| Arquivos sem contrato de importação | Manifestos V1 de bibliotecas e V5 de aulas validados com os schemas e avaliadores reais. Importação usa prévia, fingerprint e identidades estáveis. Gabaritos não entram na projeção do aluno. |
| Experiências locais sem equivalência nativa | 72 investigações usam os motores nativos L16/L17 e seus limites certificados; 48 propostas para os menores usam dois casos visuais. Os seis motores locais continuam disponíveis como protótipos adicionais. Isso não representa 120 motores novos. |
| Trilhas não podiam ser planejadas antes da revisão das bibliotecas | Rascunhos aceitam o planejamento. A publicação revalida biblioteca disponível, faixa e suporte do aplicativo, inclusive quando o pedido não troca os itens. Atividades individuais continuam fora do aplicativo adulto. |
| Construção dependia de Downloads | Fontes canônicas ficam no repositório; caminhos de construção são explícitos. Chromium e LibreOffice rodam em workflow remoto com fontes da identidade instaladas. |

As ilustrações humanas usam Dedé e Debinha; nas faixas maiores, suas evoluções adolescentes e André e Débora. Os briefings, referências e regras de identidade estão em [Ilustrações](../ilustracoes/IDENTIDADE-E-PRODUCAO.md).

## Estrutura revisada

- Nove cursos: sete perfis de alunos, responsáveis e educadores em pastas próprias.
- 99 aulas e 198 partes originais. O reaproveitamento explícito das 14 aulas financeiras adultas nos dois cursos de formação resulta em 127 posições de aula e 254 posições de vídeo.
- 21 bibliotecas de treino: 762 atividades em pares, com 1.524 passos escritos. Uma justificativa vinculada ao passo anterior não é contada como questão independente.
- 120 experiências com 240 casos; 72 casos de formação para responsáveis e educadores.
- Cinco simulados originais de prova, um desafio sem nota para Faísca e encaminhamento único do Realizador ao conteúdo do Ensino Médio, sem seletor de série.
- Integração nativa: 34 bibliotecas, 52 lotes de manifesto, 961 atividades e 1.880 passos. Inclui seis conjuntos de revisão final: o N3 também vinculado ao Realizador: e o desafio da Faísca. Esses conjuntos nativos não se apresentam como prova oficial cronometrada.

## Verificações executadas

O workflow de materiais em `c48d6d41c6b3040c252998a4b6e4402cbb7b1d4e` passou: [execução e artefatos](https://github.com/informach/sistema-zero/actions/runs/49010050052).

| Verificação | Resultado |
| --- | --- |
| Respostas fechadas e proteção da projeção do aluno | 3.466 verificações, zero erro |
| Autoria, pré-requisitos, alternativas, roteiros, rubricas e densidade | 7.827 verificações, zero erro |
| Cálculos refeitos a partir dos dados dos enunciados | 156 itens, zero divergência |
| Correspondência entre fala, modelos visuais e progressão das experiências | 79 verificações, zero erro |
| Experiências e portal | 544 verificações, zero falha |
| PDF, Word das apostilas e Word da equipe renderizados | 27 documentos, 776 páginas, zero conflito geométrico detectado |
| Distribuição e referências locais | 777 arquivos e 4.571 links conferidos, zero erro |
| HTML aberto diretamente e recarregado | Nove apostilas; imagens carregadas e rodapé preservado |

Os resultados e seus detalhes ficam em `../_producao/verificacao-final.json`, `verificacao-nativa.json`, `qa-documentos.json` e `qa-html-direto.json`. A evidência de revisão dos arquivos não substitui a validação do código integrado nem o teste autenticado na plataforma.

O [registro da integração](INTEGRACAO.md) identifica o código implantado e testado, o CI completo de aplicação e a falha de autenticação SSH que bloqueou a onda automática de deploy. Essa falha não foi convertida em sucesso nem contornada pela remoção da barreira.

## Plataforma e produção

Os nove cursos foram inicialmente cadastrados em rascunho no Admin de staging com 127 aulas. As nove capas e apostilas finais foram enviadas pelo adaptador oficial de mídia e anexadas aos cursos; as apostilas usam armazenamento privado com conferência dos bytes e SHA-256. Também foram cadastradas 34 bibliotecas, 961 atividades e nove trilhas. A geração de prévias, os testes autenticados e os estados atuais após a autorização de publicação têm resultados próprios no [recibo de staging](RECIBO-STAGING.md).

As 961 prévias técnicas estão prontas. O teste autenticado confirmou os nove cursos em 1440 e 390 pixels, 34 bibliotecas listadas com suas contagens e as nove trilhas com 43 vínculos. Treze atividades foram executadas na tela de teste da equipe: alternativas corretas e incorretas, número decimal com vírgula, explicação aberta, troca de variante e reinício. Oito investigações adicionais conferem os cinco momentos, controles, desfazer, reinício, novo caso e recusa de tentativa incompleta. O teste usa rascunhos reais, sem aprovação editorial, publicação ou progresso de aluno fabricado.

As nove apostilas HTML, PDF e Word da pasta Downloads originalmente consultada foram atualizadas. Abertura direta dos HTML, carregamento de imagens, recarga e área de rodapé foram conferidos novamente nos nove arquivos. As fontes mantidas ficam no repositório.

Todas as aulas permanecem em vídeo planejado. A escolha entre Helena e Júlio, a gravação e a escuta dos vídeos são etapas de produção pendentes. A apostila é consulta opcional. Nos componentes nativos, o botão Ouvir usa a infraestrutura de voz do Zappy da plataforma; os lotes editoriais de ElevenLabs não equivalem a MP3 já produzidos e escutados. Nos protótipos locais, a leitura usa a voz do navegador.

Uma instrução real de atividade da Faísca foi gerada pelo adaptador oficial do Zappy no ElevenLabs em staging; o MP3 de 42.256 bytes foi relido com resposta HTTP 200. A amostra está ligada no recibo. Esse teste de integração não substitui a produção e a escuta dos demais áudios.

Em produção, bibliotecas exigem revisão de outra pessoa real antes da publicação. Para staging, a titular posteriormente autorizou publicar sem manter os conteúdos em rascunho: a aprovação usa a própria conta autora real e registra essa condição, sem inventar outro revisor ou alegar revisão independente. A [política de homologação e sua execução](PUBLICACAO-STAGING.md) preservam prévias, versões e hashes. Contas adultas ainda não executam as bibliotecas do Kids; as trilhas completas de responsáveis e educadores permanecem impedidas até existir esse suporte. Os cursos adultos podem ter seus catálogos publicados separadamente.

## Limites pedagógicos e documentais

A estrutura oficial de Anos Iniciais está distinguida do detalhamento adaptado. As questões oficiais sem enunciado disponível não foram reconstruídas a partir do gabarito. O material fornecido em inglês foi estudado com adaptação ao Brasil; contas incorretas e generalizações sem base foram rejeitadas no estudo das fontes. Classificação editorial por faixa e tema não significa teste com estudantes. O objetivo é a preparação ampla, com retomadas; não há promessa de pontuação em uma prova futura.

## Correção posterior à conferência administrativa

O relato de bloqueio no Kids revelou que a revisão administrativa não comprovava o acesso do aluno. A [conferência de acesso](ACESSO-PELO-ALUNO.md) documenta a causa, a liberação do catálogo dos perfis administrativos de teste, os avisos de preparação das aulas e a abertura real dos players financeiro e de matemática. Os vídeos continuam aguardando produção.
