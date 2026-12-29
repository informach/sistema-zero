# Oficina do Bairro · Computação do Realizador

## Entrega para edição

Na pasta `Vídeos/Sistema Zero - Estudio SVG` da estação de produção, abra `Realizador/Computação/index.html`. Cada aula tem um MP4, duas partes e uma legenda externa em português. O índice permite saltar para a segunda parte e baixar o ZIP do projeto.

- **Vídeos** · `Realizador/Computação`. Preserve o VTT ao transferir a mídia.
- **Fontes editáveis** · `Editaveis/computacao-realizador`. Extraia cada ZIP por inteiro. Abra o EdiAula com a pasta de mídia ao lado. Cada parte mantém seu próprio EdiSVG.
- **Cortes** · `Projetos/computacao-realizador/Cortes - Computacao do Realizador.csv`. Use o quadro da parte 2 a 30 fps. Há 1,5 segundo de margem de cada lado. As pausas para reflexão dentro de cada parte podem ser mais longas.
- **Acervo de voz** · preserve os arquivos privados das tomadas originais para reproduzir a montagem em outra máquina. Os ZIPs já têm áudio para editar. Abrir o pacote dispensa uma nova geração.

## Fonte de gravação

Use [o caderno integrado](../../simuladores/leitura/computacao.md) e os JSON em `../../simuladores/producao/computacao`. A versão integrada tem as intervenções dos laboratórios e as correções de leitura da produção. O storyboard base não inclui essas intervenções.

Helena apresenta. André e Débora usam os desenhos adultos e as vozes AndrePro e DeboraPro. A mudança de idade é visual. Use as gravações originais dos três convidados, inclusive a do Zappy, sem alterar o tom ou o timbre. As falas próprias substituem integralmente as citações e têm sincronização labial individual.

## Remontagem local

Na raiz do Sistema Zero, siga o [preparo do Estúdio](../../../../../scripts/cursos/estudio/README.md). Ative somente o perfil Realizador e escolha o número da aula.

```powershell
$env:PYTHONUTF8 = '1'
$env:EDISVG_SOMENTE_REALIZADOR = '1'
$s = 'scripts/cursos/estudio'
$d = 'docs/aulas-interativas/realizador'
$n = 1
python -B "$d/simuladores/compor.py" --check
python -B "$d/computacao/producao-flat2d/conferir.py"
bun docs/aulas-interativas-tecnico/computador/validar.ts realizador
bun test ./docs/aulas-interativas-tecnico/qa/realizador-producao.test.ts ./packages/core/tests/aulas-realizador-computacao.test.ts
python -B "$s/revisar.py"
python -B "$s/oficina_bairro.py" $n
bun test ./scripts/cursos/estudio/efeitos-de-voz.test.ts
bun "$s/unidade.ts" ensaio computacao-realizador $n
```

Confira as cenas com a fala e a atividade antes de renderizar. Para regenerar a receita a partir de gravações novas, refaça o alinhamento e reveja as marcações de tempo ligadas ao áudio original. O Estúdio recusa uma correção aplicada a outra gravação.

```powershell
bun "$s/unidade.ts" lote computacao-realizador $n
bun "$s/unidade.ts" unir computacao-realizador $n
python -B "$s/entrega_aurora.py" $n
python -B "$s/conferir_visionario.py" --decodificar $n
python -B "$s/indice_visionario.py"
```

Execute o comando seguinte somente após o sucesso do anterior. Os dois últimos utilitários usam a faixa indicada na variável de ambiente. Sem número de aula, a conferência espera as quinze aulas.

### Notas para reproduzir a montagem original

- **Aula 12, parte 2** · No Windows, o Bun 1.3.11 encerrou durante a montagem desta parte. Se ocorrer novamente, use uma sessão temporária do PowerShell com as variáveis acima, defina `$env:BUN_JSC_useJIT = 'false'` e repita o ensaio e a montagem da parte. A sessão normal pode retomar o lote com a montagem em cache. Preserve as tomadas existentes.
- **Aula 15, parte 2** · Para refazer o alinhamento da tomada original da Helena em outra estação, use `python -B "$s/alinha.py" voz-bf8ccbc1eb559e583592fd6f 21.91:57 --soltar` no ambiente do MFA. Essa divisão coincide com a pausa após a palavra 57 e só se aplica a essa gravação. O áudio permanece contínuo.

## Pontos a conferir na edição

1. A cópia local precisa abrir sem rede e o arquivo original precisa permanecer na nuvem. O aluno procura o horário aprovado no próprio exercício.
2. Mostre por que uma intenção vaga gera respostas diferentes e por que a ordem do atendimento importa.
3. Na lotação, separe o erro de permitir mais uma inscrição no limite do erro de salvar duas retiradas sobre o mesmo saldo. O Estúdio é opcional.
4. Depois de ordenar, destaque o código, que acompanha o registro mesmo quando muda a linha.
5. A comparação completa percorre inclusive a própria posição e ignora essa posição ao identificar duplicatas. A lista já ordenada tem 19 pares vizinhos para 20 nomes. No teclado, acompanhe o foco.
6. Um sinal de Wi-Fi forte não comprova que a agenda do posto responde.
7. Separe a necessidade de coletar um campo da autorização para vê-lo.
8. A sala começa vazia. O pico de 27 ocorre antes das 20 saídas. No teste do classificador, mantenha os mesmos exemplos de avaliação.
9. Dois repasses podem ter uma fonte só. Confirme o vencimento na conta e os relatos no registro original.
10. Mostre o intervalo de emissão antes da execução dos comandos. Um teste interrompido pelo relógio não comprova que o programa nunca terminaria.
11. O aspirador desvia do sofá. A margem de 10 cm é do exemplo e a atividade pede 15 cm.
12. Compare a revisão com a reserva da sala e confira o tamanho da equipe separadamente.
13. Preserve a privacidade da pessoa exposta. Mostre como combinar um retorno sem exigir disponibilidade permanente.
14. Mantenha a distinção entre autorização e crédito. Releia o comunicado sem depender da imagem.
15. Mostre a diferença entre o total de vagas e a distribuição por turno. Aguarde a resposta da equipe simulada antes de revisar a proposta.
