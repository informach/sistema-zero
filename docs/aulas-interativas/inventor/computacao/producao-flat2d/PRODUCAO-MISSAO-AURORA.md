# Missão Aurora • Computação do Inventor

O curso tem 15 aulas, com dois clipes por aula. Em cada vídeo há uma demonstração da ferramenta e uma passagem para o Faça você. Para conferir a correspondência, abra o [caderno integrado](../../simuladores/producao/computacao/) e o [manifesto da mesma aula](../../simuladores/cursos/computacao/). A demonstração usa um exemplo vizinho e preserva a decisão que cabe ao aluno.

## Para a edição

Abra `Projetos/computacao-inventor/index.html` em **Vídeos → Sistema Zero - Estudio SVG**. A página funciona localmente. Escolha a aula e ouça as trocas de voz e a transição. Os enunciados da atividade vêm do manifesto que acompanhou a geração do índice.

- Em `Inventor/Computação` ficam o MP4 e a legenda pt-BR de cada aula. Preserve os nomes relativos se transportar a pasta inteira.
- Em `Editaveis/computacao-inventor` cada ZIP contém o projeto EdiAula e os dois EdiSVG vinculados. Leve o pacote completo ao outro computador. Edite na cópia de trabalho e guarde o original.
- A planilha `Cortes - Computacao do Inventor.csv` em `Projetos/computacao-inventor` traz o primeiro quadro da segunda parte, com contagem a partir de zero. Corte nesse ponto. Há cerca de 1,5 s de margem sonora de cada lado. O tempo mostrado no botão da parte 2 é arredondado para exibição. Para editar, use o quadro indicado.
- O MP4 é para edição. As vinhetas e a trilha ficam para a finalização. Preserve a relação entre a fala, o gesto, o controle e o resultado ao ajustar planos.

## O que testar ao revisar cada aula

| Aula | O que observar no exemplo e na prática |
| --- | --- |
| 1 | O mesmo 5 pode identificar, medir ou participar de uma pergunta. Teste entradas e saídas diferentes. |
| 2 | Simule o percurso e confira a coleta em cada casa. Andar e recolher são ações distintas. |
| 3 | Conte ocorrências em vez de somar valores. Inclua o próprio limite na bateria de testes. |
| 4 | Mude o número de trechos e mantenha a regra. Confira o saldo em mais de uma rota. |
| 5 | Compare ficha a ficha. Confira tanto a carga atualizada quanto a que deve ficar igual. |
| 6 | Troque os dados da rotina e teste a ordem das operações. |
| 7 | Interrompa uma ligação e observe quais caminhos continuam disponíveis. |
| 8 | Compare a ordem de chegada com a numeração e confira uma retransmissão sem duplicata. |
| 9 | Reabra a cópia editada. Verifique se a versão aprovada ainda está na nuvem simulada. |
| 10 | Teste com o acesso negado, permita só o necessário e retire a permissão depois. |
| 11 | Compare acolhimento em particular e exposição pública no mural fictício. |
| 12 | Compare tempo de uso, conserto e descarte no mesmo intervalo de tempo. |
| 13 | Confira as duas fontes no navegador e a soma dos períodos na planilha. Há duas práticas no computador. |
| 14 | Rode antes e depois da correção. Veja se a corrida alcança a meta e se encerra. |
| 15 | Use a meta da corrida no manual. Confira o rascunho, as autorizações e os créditos. |

## Para reproduzir uma aula

Prepare o computador conforme o [manual do Estúdio](../../../../../scripts/cursos/estudio/README.md). Se mudou a base editorial, siga o [gerador](gerador/README.md) e recomponha as [missões](../../simuladores/README.md). Gravar a partir da base sem essa composição perde a prática final.

Na raiz do repositório, em PowerShell, selecione uma aula de 1 a 15.

```powershell
$s = 'scripts/cursos/estudio'
$n = 1
python -B docs/aulas-interativas/inventor/conferir-revisao-editorial.py
bun docs/aulas-interativas-tecnico/computador/gerar.ts inventor --conferir
bun docs/aulas-interativas-tecnico/computador/validar.ts inventor
$env:EDISVG_SOMENTE_INVENTOR = '1'
python -B $s/revisar.py
python -B $s/missao_aurora.py $n
bun $s/unidade.ts ensaio computacao-inventor $n
```

Confira o ensaio antes de gravar. Use o catálogo do Inventor, com HelenaPro, AndrePro para Dedé, DeboraPro para Debinha e a voz do Zappy. Aproveite tomadas existentes. Consulte os pedidos já abertos e a estimativa no MCP do ElevenLabs antes de uma nova gravação. Faça o alinhamento de uma tomada por vez. A voz de quem intervém ocupa o intervalo correspondente da guia. Escute a entrada e a saída, inclusive em palavras curtas. Os reparos de falsos inícios nas aulas 3 e 12, as trocas de voz nas aulas 7, 13 e 14 e o ajuste do fim de “aponte” na aula 8 ficam associados ao SHA-256 da gravação em `aurora.py`. Uma tomada diferente exige nova conferência.

Com as vozes alinhadas, aguarde o sucesso de cada comando antes de seguir.

```powershell
bun $s/unidade.ts lote computacao-inventor $n
bun $s/conferir-dialogos.ts computacao-inventor $n
bun $s/unidade.ts unir computacao-inventor $n
python -B $s/entrega_aurora.py $n
python -B $s/revisao_aurora.py
Remove-Item Env:EDISVG_SOMENTE_INVENTOR
```

O último script gera o índice local das aulas entregues. Se trocar algum arquivo na edição, confira de novo a duração, o corte, as legendas e as falas antes de usar a planilha. O processo acima só grava arquivos locais.
