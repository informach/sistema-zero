# Produção das aulas do Inventor

[Mapa e demonstrações das 60 aulas](producao.md) · [Manifestos para importar](cursos/) · [Falas e cenas por aula](producao/)

Abra a disciplina em `producao` e escolha o JSON da aula. Em cada parte, use `voz` com as marcações originais e `cena` com os planos e as ações. O campo `manifesto` indica o arquivo correspondente a partir desta pasta. A gravação da parte 2 já inclui o exemplo no computador antes do convite à prática. Não acrescente a fala do guia novamente.

| Curso | Aulas | Partes | Desafios originais | Práticas adicionais |
| --- | ---: | ---: | ---: | ---: |
| [Computação](producao/computacao/) | 15 | 30 | 30 | 16 |
| [Educação financeira](producao/educacao-financeira/) | 13 | 26 | 26 | 21 |
| [Matemática](producao/matematica-olimpica/) | 32 | 82 | 64 | 40 |

## Onde verificar o que mudou

| Percurso | Experimento a observar |
| --- | --- |
| Computação 1 a 6 | Perguntar coisas diferentes à mesma ficha, prever um percurso, testar os limites de uma decisão e reutilizar a regra em outras entradas. |
| Computação 7 a 12 | Comparar rotas e protocolos, recuperar e reabrir uma cópia no gerenciador, ajustar permissões, testar respostas a uma agressão fictícia e comparar ciclos de uso. |
| Computação 13 a 15 | Conferir duas medições no acervo, montar uma planilha e testar se há estrelas suficientes. Publicar o manual só depois de testar o rascunho. |
| Matemática 1 a 9 | Relacionar as representações de um racional, testar a passagem pelo zero, investigar primos, comparar uma sequência crescente com uma periódica e construir a decisão de paridade. |
| Matemática 10 a 18 | Transformar coordenadas, medir aberturas, observar o efeito da diagonal, passar da planificação ao sólido e confrontar a chance com uma frequência simulada. |
| Matemática 19 a 29 | Testar a igualdade, alterar a amostra, gerar colunas e setores, comparar razões, construir triângulos e programar a operação inversa e a repetição. |
| Matemática 30 a 32 | Ajustar a graduação de um recipiente, comparar circunferência e diâmetro, atravessar a meia-noite e testar todos os pares inteiros de uma área. |
| Finanças 1 a 4 | Conferir o Pix fictício, a reserva e a recorrência. Testar o efeito do frete e outra data para alcançar a meta. |
| Finanças 5 a 8 | Variar a unidade da taxa, separar juros e amortização, comparar uma notícia com registros e testar a primeira data de saque. |
| Finanças 9 a 13 | Variar o indexador, a data da retirada e o emissor. Distinguir remuneração e preço, conferir a oferta no acervo e o total no carrinho. |

Nos [simulados de Matemática](../matematica-olimpica/simulados/), a aula de retomada direciona para o conceito da questão e a prática complementar é indicada separadamente. A questão 19 do [simulado de Finanças](../educacao-financeira/avaliacao/simulado.md) usa dados diferentes dos do vídeo.

## Antes de gravar

1. Leia a aula inteira, inclusive o primeiro desafio. Abra a missão no Admin em **Missões do computador**, filtre Inventor e use o título do [guia](producao.md). As falas, planos e exercícios da pasta da disciplina são fontes da montagem. Importar só o manifesto-base omite o computador.
2. Mostre a localização do programa na mesa. Aproxime o controle no momento da ação e volte ao resultado. Use um exemplo diferente dos dados que serão avaliados. Faça a pergunta antes da revelação e deixe a consequência visível. Uma pequena pausa cabe para observar ou prever. Preserve a cadência natural nas demais falas.
3. No Faça você, mantenha os dois momentos iniciais seguidos de uma ou duas missões. O aluno resolve tudo dentro da plataforma. A hipótese das experiências pode ser revista na conclusão e não vale nota. A opção **Ainda vou descobrir** permite explorar sem adivinhar. As buscas, o gravador, o mural, as compras e os contratos são fictícios.
4. Nas aulas de Matemática 1 a 18 a revisão vem depois da prática. Preserve o vínculo do EdiSVG no EdiAula e a separação de três segundos para corte se houver um MP4 único. Confira as transições, a boca de quem fala, as trocas de voz e o áudio final.

## Como testar o Fluxograma

No computador da atividade, abra **Programas → Fluxograma** a partir do Inventor. Fora de uma missão de programação, o rascunho livre termina ao fechar a janela e não altera a nota. Nas atividades de programação, o editor abre diretamente e o programa integra a tentativa.

- Em Computação 3, rode com a entrada 5. O contador defeituoso segue pelo ramo Não. Selecione o losango, altere o número de comparação, confirme com Enter ou saia do campo e use **Um passo**. Compare a saída com a primeira execução. Execute de novo para cada entrada.
- Para criar um programa, use **Adicionar bloco**, escolha a operação, defina o número e ligue as saídas. As decisões têm saídas Sim e Não. Escolha **Fim** para encerrar ou aponte para um bloco anterior para repetir.
- O servidor refaz as contas. Editar limpa os resultados válidos. É possível usar soluções diferentes que cumpram as regras. O editor admite dez blocos, até oito entradas por missão e oitenta passos por execução. Um ciclo sem progresso interrompe a execução com uma pista.
- A meta da corrida de Computação 14 fica na aba para o manual da 15. Ao voltar de outra aba ou dispositivo, selecione a meta no próprio editor. Só a meta de duas ou três estrelas é guardada na sessão. O texto do manual faz parte da resposta da aula.

## Atualizar uma missão

Edite os fontes em [missoes](missoes/). Os arquivos `aulas.ts`, `aulas-financas.ts` e `aulas-matematica.ts` contêm as demonstrações, programas, perguntas e critérios. As chaves combinam o número da aula e a posição da prática. Preserve os identificadores e a ordem das atividades já usadas. As novas posições são 3 e 4. A autoria de bibliotecas permanece separada.

Na raiz do repositório, confira as aulas e os cadernos de gravação sem reescrever os arquivos. A conferência cruza os manifestos, as demonstrações e a sequência dos clipes. Também verifica se a fala de cada parte contém os trechos usados para marcar os planos e eventos.

```powershell
bun docs/aulas-interativas-tecnico/computador/gerar.ts inventor --conferir
bun docs/aulas-interativas-tecnico/computador/validar.ts inventor
bun docs/aulas-interativas/inventor/matematica-olimpica/simulados/gerar-simulados-inventor.ts --check
python -B docs/aulas-interativas/inventor/conferir-producao.py
```

Os cadernos em `producao` têm ajustes editoriais de fala e de marcação que a montagem automática ainda não reproduz. O comando `compor.py --check` compara a montagem integral e aponta essas diferenças. Rodar `compor.py` sem argumentos sobrescreve os cadernos. Para revisar uma mudança, gere a proposta em uma pasta à parte e compare as partes afetadas antes de incorporar os ajustes.

```powershell
$rascunho = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
python -B docs/aulas-interativas/inventor/simuladores/compor.py --destino $rascunho
git diff --no-index --stat docs/aulas-interativas/inventor/simuladores/producao $rascunho
```

Para entrega, use os 60 arquivos em `cursos`. O gerador também aceita `--destino` apontando para uma pasta nova fora de docs. Confira as revisões no Admin antes de publicar e só ative a trava de vídeo com a mídia definitiva. Uma simulação individual de colaboração é treino de tomada de decisão. A participação real em grupo e a aprendizagem com crianças ainda precisam de observação própria.
