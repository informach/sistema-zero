# Estação Aberta · Computação do Arquiteto

São 15 aulas. Cada MP4 reúne duas partes. Para editar, extraia o ZIP mantendo a pasta `media` ao lado de `aula.ediaula`. Abra esse arquivo no EdAula e use o vínculo visual de cada parte para ajustar o respectivo projeto EdiSVG. O pacote inclui as vozes. A edição dispensa nova síntese.

## Conferência antes da entrega

1. Abra o caderno da aula em [producao/computacao](producao/computacao) e o [manifesto correspondente](cursos/computacao). Confira a pergunta, a demonstração, a previsão e o resultado com a atividade aberta. O exemplo prepara a tentativa individual com dados diferentes.
2. Confira as legendas e escute as trocas de personagem. A pergunta precisa terminar antes do tempo para pensar. Preserve a cadência da conversa nos demais trechos.
3. Ao gravar o Fluxograma, confira os nomes dos blocos, a entrada, o caminho de cada decisão e a saída. Mostre a mudança até o fim. Na aula 14, diferencie potência de energia. Na 15, pela tomada, a carga fica em 3 − 2 + 1 − 2 = 0 na secretaria. Ainda falta energia para o pódio.
4. No painel de revisão, use o ponto de corte indicado em quadros. São 1,5 s de margem em cada lado. O silêncio medido pode ser um pouco maior por causa da respiração natural.

## Reproduzir uma aula

Execute na raiz do Sistema Zero com o ambiente do [Estúdio](../../../../scripts/cursos/estudio) configurado. Se o computador for novo, sincronize antes o acervo privado `sistema-zero-aulas-producao` ao lado deste repositório e rode `python -B scripts/cursos/estudio/insumos.py` para restaurar as tomadas já alinhadas. Verifique se o acervo contém as 48 tomadas do curso antes de renderizar.

```powershell
$env:PYTHONUTF8 = '1'
$env:EDISVG_SOMENTE_ARQUITETO = '1'
$estudio = 'scripts/cursos/estudio'
$aula = 1
python -B docs/aulas-interativas/arquiteto/conferir-producao.py
python -B "$estudio/revisar.py"
python -B "$estudio/estacao_aberta.py" $aula
bun test --timeout 120000 "./$estudio/estacao-aberta.test.ts"
bun "$estudio/unidade.ts" ensaio computacao-arquiteto $aula
# Confira os quadros do ensaio antes de continuar.
bun "$estudio/unidade.ts" lote computacao-arquiteto $aula
bun "$estudio/unidade.ts" unir computacao-arquiteto $aula
python -B "$estudio/entrega_aurora.py" $aula
python -B "$estudio/revisao_aurora.py"
Remove-Item Env:EDISVG_SOMENTE_ARQUITETO
```

Interrompa se um comando falhar. Os ajustes de tempo das aulas 7 e 10 dependem da gravação específica. Se trocar a voz, refaça o alinhamento e confira as emendas. Edite as cenas em `estacao_aberta.py` antes de regenerar as receitas.

Em `Vídeos/Sistema Zero - Estudio SVG`, a pasta `Arquiteto/Computação` recebe os MP4 e VTT. Os pacotes ficam em `Editaveis/computacao-arquiteto`. Em `Projetos/computacao-arquiteto`, abra `index.html` para revisar ou consulte a planilha de cortes. A publicação na plataforma é uma etapa separada.
