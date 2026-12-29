# Como produzir uma aula do Arquiteto

[Mapa das 67 aulas](../REVISAO.md) · [Cadernos por disciplina](producao/) · [Manifestos completos](cursos/) · [Passos das missões](producao.md)

1. Abra o JSON da aula em `producao/<disciplina>`. O campo `manifesto` aponta para o arquivo de importação relativo a esta pasta. Use esse arquivo no Admin para incluir os laboratórios. Os originais de cada disciplina alimentam os geradores.
2. Use a fala marcada em `partes[].voz` e as ações de `partes[].cena`. Quando há demonstração, ela já faz parte da segunda fala. Os planos e eventos apontam para o mesmo identificador de missão. Faça a demonstração no aplicativo indicado usando um exemplo de apoio e preserve a escolha final para o aluno.
3. Mantenha a identidade do Arquiteto, o elenco previsto e a aula limpa. Na saudação, enquadre quem fala. Mostre os controles na posição real e acompanhe o resultado até o fim. Confira legendas, contraste de gráficos e se o Zappy cobre alguém ou encobre um dado. Evite pausas automáticas entre frases. Reserve silêncio para prever, comparar ou ler algo que acabou de mudar.
4. Grave cada voz separadamente. Verifique que a narração principal sai por inteiro durante cada diálogo e que apenas o personagem em cena articula a fala. Confira volume, início e fim das frases e o sincronismo da boca no áudio montado.
5. Mantenha a animação editável no EdiSVG referenciada pelo EdiAula. Ao entregar um MP4 de revisão, deixe três segundos de margem entre partes e preserve a ordem indicada no manifesto. A prática vem após a segunda parte. Em Matemática, o terceiro vídeo das aulas 1 a 22 entra após a prática no player.
6. Antes de publicar, faça uma tentativa incompleta, erre de propósito e conclua a atividade. Confira a retomada, os blocos opcionais e o progresso da próxima seção com perfil de aluno. A trava de vídeo continua para a fase dos vídeos finais.

## Regeneração e controle

Na raiz do repositório, depois de atualizar as fontes da disciplina e seus derivados, execute em ordem.

```powershell
bun docs/aulas-interativas-tecnico/computador/gerar.ts arquiteto
python -B docs/aulas-interativas/arquiteto/simuladores/compor.py
python -B docs/aulas-interativas/arquiteto/conferir-producao.py --mapa
```

Para conferir sem reescrever arquivos de produção, use os comandos abaixo.

```powershell
bun docs/aulas-interativas-tecnico/computador/gerar.ts arquiteto --conferir
bun docs/aulas-interativas-tecnico/computador/validar.ts arquiteto
python -B docs/aulas-interativas/arquiteto/conferir-producao.py
bun test docs/aulas-interativas-tecnico/qa/arquiteto-producao.test.ts docs/aulas-interativas-tecnico/qa/arquiteto-laboratorios.test.ts packages/admin/tests/missoes-do-computador.test.ts
bun test (Get-ChildItem packages/core/tests/*arquiteto*.test.ts).FullName
```

As novas práticas ficam nos arquivos [aulas.ts](missoes/aulas.ts), [aulas-financas.ts](missoes/aulas-financas.ts) e [aulas-matematica.ts](missoes/aulas-matematica.ts). A chave combina o número da aula com a posição no Faça você. O gerador preserva os casos iniciais, inclui as sondagens e os treinos de Matemática e acrescenta até duas missões. Consulte a [implementação por aula](IMPLEMENTACAO.md), as [investigações](missoes/investigacoes.ts) e as [tarefas de escrita](missoes/redacao.ts). Os arquivos de importação contêm as soluções para o servidor. O aluno recebe a versão pública sem o gabarito.
