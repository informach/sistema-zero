# Plano Telas Aliadas

[Fundamentação e protocolo de avaliação](../../../aulas-interativas/pais/transformando-o-vilao-em-aliado/pesquisa.md) · [Curso local](../../../aulas-interativas/pais/transformando-o-vilao-em-aliado/index.html#plano) · [Onde, quando e como usar cada ferramenta](FERRAMENTAS.md)

## O que muda com a proposta

**O plano é só ferramenta** (decisão de 31/12/2026). Ele sai das aulas, fica na página do curso, abre quando a pessoa conclui a aula 10 e continua depois que o curso acaba. A semana já vem montada na própria ferramenta, com o que a pessoa disse nas aulas 1, 2 e 3. A atividade da aula 10 passa a ser “Antes de ir”. As telas estão na [proposta](../../../propostas/vilao-em-aliado-2026-12-30/README.md).

**A semana já vem pronta** (decisão de 01/01/2027). A pessoa marca os dias em que quer usar o plano, de um a sete, e diz como vai estar em cada um: com tempo, corrido ou sem poder parar. Os tipos podem se repetir, e uma semana com quatro dias corridos vale tanto quanto outra. O tipo do dia já diz de que jeito ela ajuda: fazer junto, dar uma pista ou deixar uma atividade que orienta. Os interesses e as habilidades que ela marcou nas aulas entram todos. O plano reveza os interesses, passa pelos cinco usos da tela (assistir, jogar, conversar, pesquisar e criar) e coloca primeiro as ideias que treinam o que ela marcou. Cada dia chega com uma frase pronta, e tudo se troca com um toque.

No dia, o plano abre direto em “Hoje”, com a frase grande, o que reparar e um “Como fazer” curto. Se o dia mudou ou o filho tá em outra coisa, ela toca e a frase muda. Depois, um toque conta como foi e a semana seguinte já vem ajustada. Não há nota nem ordem de importância entre os usos.

As 425 ideias do curso têm três idades. `interesses.txt` (dia com tempo) e `pistas.txt` (dia corrido) valem dos 8 aos 11 anos. `idades.txt` traz as mesmas para até 7 anos e para 12 ou mais. `plano-geral.txt` guarda as frases que servem pra qualquer coisa, o que deixar pronto no dia sem poder parar e as dicas de cada idade e de cada habilidade.

O texto abaixo descreve **o que existe hoje**: um registro em cada aula e o plano dentro da aula 10. Os manifestos só mudam quando a ferramenta estiver programada. Até lá, não publicar esta edição, porque a fala já manda abrir o plano na página do curso.

## Decisões de implementação

Cada manifesto traz um registro opcional `plano-aN`. Na segunda aula, a prática de identificação continua no fim da primeira parte e o registro aparece depois da parte sobre raciocínio. Na décima, o plano vem antes do ensaio opcional. Os critérios de conclusão de vídeo e certificado permanecem independentes. O Mapa de Interesses vai contar para concluir a aula 1, porque o “Criar um jogo” usa essas respostas (decisão de 31/12/2026). Isso entra junto com a liberação das ferramentas: hoje a plataforma recusa uma atividade deste formato como condição da aula.

`plano.py` monta o mesmo conteúdo para a sala e a prévia, com fontes e SVG incorporados. A prévia abre um registro por vez. `plano-dados.js` contém perguntas e orientações. `plano-motor.js` combina temas e usos com situações da família. `plano.js` apresenta uma pergunta por vez, exporta uma página estática independente e prepara a impressão. O mapa fornece 84 assuntos e cinco linhas por assunto. O fluxo não chama um serviço externo de IA, não depende de uma chave e não tem custo de inferência. A escolha é reproduzível e as falas são editáveis na fonte.

O primeiro critério é respeitar os usos que a família excluiu. Uma preferência de início vem antes das alternativas. O motor favorece hábitos, formatos escolhidos e relações entre a habilidade desejada e a ação que o exemplo pede. Quando a ficha indica esporte e também futebol, há uma razão para relacionar os dois. O plano não afirma que aquele é o jogo do filho. As três opções procuram variar temas, habilidades e usos. Havendo uma só combinação, variam a ocasião e a participação da criança. Os pesos servem à ordenação editorial. Não são medidas de desenvolvimento.

As respostas observadas depois da tentativa pertencem à combinação de uso, habilidade e interesse. O histórico é limitado às últimas dez por ficha. A avaliação de uma cena durante a aula não preenche esse histórico. Quem só quer consultar o guia também pode abrir o Banco de ideias.

## Onde as escolhas ficam

A primeira identificação ocorre ao guardar o mapa. O responsável escolhe um símbolo livre e confirma a idade. Não há símbolo automático. Até a confirmação, a escolha é provisória. Os registros anteriores continuam identificados pelos mesmos índices numéricos. Se o mapa mudar, a aula 1 pede a confirmação do destino antes de atualizar. Ao adicionar outro filho pelo menu, as respostas começam vazias.

Na sala, o título interno e o marcador de HTML identificam o bloco. O cabeçalho mostra “Guardar meu mapa” na aula 1, “Respostas da família” nas intermediárias e “Plano Telas Aliadas” na aula 10. A revisão mostra as aulas já percorridas e as respostas existentes. Na aula 10, a partir de sete anos, a família pode simular outra participação sem gravar por cima da resposta da aula 3. O histórico da tentativa e a exportação usam a forma experimentada.

Os símbolos não correspondem a perfis cadastrados de crianças. Datas das tentativas guardam o dia local sem horário. A exportação contém sugestões e pode incluir o último retorno relevante. Não há texto livre do mapa nem conteúdo de mensagens.

Na prévia local, `localStorage` é separado por caminho. Não há sincronização entre navegadores ou arquivos extraídos em lugares diferentes. Se o navegador bloquear esse mecanismo, a memória da página só dura até a navegação que a descarregar. A exportação é de leitura. Mapa, fichas e anotações da apostila são registros distintos.

Na sala, a ficha usa o fluxo de progresso do titular adulto. A leitura filtra conta, curso, aulas publicadas, blocos e revisões vigentes. O banco recebe só os índices do mapa. A ficha marcada recebe também o caderno mais recente. Abrir uma aula antiga não deve sobrescrever o progresso. Ocorre gravação em resposta a uma ação do adulto. A prévia de relatórios históricos não carrega o contexto cruzado.

Cada atualização salva um retrato das fichas no bloco em que o adulto está. A limpeza remove os dados daquela ficha no retrato atual. Versões anteriores do progresso podem permanecer no servidor. A limpeza não é uma rotina de eliminação de dados da conta. Não há mesclagem de edições concorrentes em dois dispositivos. Antes da publicação, testar a troca real de aparelhos, a retenção nas revisões, o tratamento de acessos compartilhados e a exclusão de conta. A minimização se orienta pelo [melhor interesse da criança e do adolescente](https://bibliotecadigital.mj.gov.br/bitstream/1/10215/2/Enunciado_ANPD_2023_1.html). É preciso avaliar esses fluxos no ambiente de publicação.

## Regressão

Na raiz, use o escopo do curso. As verificações abaixo pressupõem os manifestos e a prévia já gerados.

```powershell
$curso = 'transformando-o-vilao-em-aliado'
$env:EDISVG_CURSO_PAIS = $curso
$recursos = "docs/aulas-interativas-tecnico/recursos/$curso"
python -B "$recursos/testar_combinacoes.py"
python -B "$recursos/testar_plano.py"
python -B "$recursos/testar_ensaio.py"
python -B "docs/aulas-interativas/pais/$curso/producao-flat2d/conferir.py"
bun test ./packages/members/tests/unit/family-interest-map.test.ts ./packages/members/tests/integration/learning.test.ts
bun test ./docs/aulas-interativas-tecnico/qa/curso-para-pais.test.ts
```

O teste do motor percorre os 84 assuntos, os cinco usos, oito objetivos e três formas de participação. Examina regras estruturais, exclusões e respostas de recusa. Passar nos 10.080 casos não demonstra que cada fala soa natural. Faça leitura editorial por amostragem, com atenção a assuntos que não parecem combinar. O teste do navegador passa pelas dez aulas, revisita a ficha, baixa o plano e verifica dois filhos. O teste com famílias descrito na seção 8 da pesquisa continua necessário.
