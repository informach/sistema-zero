# Pulso Verde • Computação do Visionário

## Arquivos de edição

A pasta base é `Videos/Sistema Zero - Estudio SVG` no perfil de usuário da estação de produção. Os arquivos de mídia ficam fora do repositório do site.

| Pasta relativa | Conteúdo |
| --- | --- |
| `Visionário/Computação` | Um MP4 por aula com as duas partes, legendas em português e `index.html` para navegar por aula e parte |
| `Editaveis/computacao-visionario` | Um ZIP por aula. Abra o projeto EdiAula com a pasta de mídias preservada. As duas partes continuam editáveis no EdiSVG. |
| `Projetos/computacao-visionario` | Histórico técnico e planilha de cortes em quadros e segundos |

O MP4 tem 1,5 s de margem de cada lado da emenda. Corte no quadro indicado em **Quadro parte 2** do CSV, na base de 30 fps. A última dupla de dígitos no índice é o quadro dentro do segundo. Não use a maior pausa do áudio para localizar a emenda. Há intervalos maiores para reflexão no interior dos vídeos. Vinheta e música ficam para a edição.

## Fonte e conferência

Para reabrir um ZIP, não é preciso gerar vozes. Para remontar a partir das fontes, use os cadernos integrados em `../../simuladores/producao/computacao`. Eles contêm as demonstrações que ligam o exemplo do vídeo à prática. Não grave novamente o texto concatenado dos roteiros. As falas de Zappy, Dedé e Debinha entram em tomadas próprias, substituindo os intervalos correspondentes da narração.

Na raiz do projeto, com as dependências do Estúdio instaladas e as tomadas da revisão restauradas do acervo privado, use PowerShell. Ative somente a faixa Visionário.

```powershell
$env:PYTHONUTF8 = "1"
$env:EDISVG_SOMENTE_VISIONARIO = "1"
$s = "scripts/cursos/estudio"
python -B docs/aulas-interativas/visionario/simuladores/compor.py --check
python -B docs/aulas-interativas/visionario/computacao/producao-flat2d/conferir.py
python -B "$s/revisar.py"
$aula = 1
python -B "$s/pulso_verde.py" $aula
bun "$s/unidade.ts" ensaio computacao-visionario $aula
```

Confira o ensaio contra a atividade e o texto antes de finalizar. Se alguma fala mudar, confira o novo áudio e seu alinhamento. A chave da tomada inclui o texto. Reutilize as tomadas compatíveis.

```powershell
bun "$s/unidade.ts" lote computacao-visionario $aula
bun "$s/unidade.ts" unir computacao-visionario $aula
python -B "$s/entrega_aurora.py" $aula
python -B "$s/conferir_visionario.py" --decodificar $aula
python -B "$s/indice_visionario.py"
```

Execute cada comando após o sucesso do anterior. O último recompõe o índice das aulas entregues. Sem número, `conferir_visionario.py` espera as 15 aulas. Ele confere os arquivos contra a montagem, verifica as revisões do EdiSVG dentro dos ZIPs e compara o silêncio medido com as pausas previstas nos planos. Com `--decodificar`, também percorre os vídeos procurando erros de decodificação, quadros ausentes e telas pretas.

## Pontos de atenção ao revisar

- **Aulas 1 a 5.** Mostre a igualdade na comparação de notas, a ordem do foco ao usar Tab e a diferença entre gerar instruções e executá-las. No robô, o terceiro comando da primeira tentativa encontra a caixa. Na previsão, deixe visíveis as hipóteses.
- **Aulas 6 a 10.** Diferencie conexão de disponibilidade do servidor e finalidade de coleta. A fórmula do exemplo troca a ausência por zero. Compare a média com a de notas válidas. Preserve os denominadores ao comparar grupos. No gráfico da tarifa, o eixo começa em 4,70 de propósito e o aluno escolhe como reconstruí-lo.
- **Aulas 11 a 15.** Mantenha a conferência humana no cálculo do tempo. Mostre a mudança de permissão apenas para a equipe. Preserve a privacidade no exemplo de exposição. Confira a legibilidade sem som, o prazo menor e a reserva da bateria antes de apresentar o painel.
- Nas duas partes, escute as mudanças de voz e os números antes e depois de cada pergunta. Reveja qualquer silêncio inesperado antes de encaminhar à edição. A validação automática não avalia o sentido da explicação.
