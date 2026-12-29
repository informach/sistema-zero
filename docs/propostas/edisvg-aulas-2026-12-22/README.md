# Plano técnico do EdiSVG para aulas

Abra [index.html](index.html). O [texto-fonte](PLANO-TECNICO.md) documenta a base encontrada no checkout `376ec6b1` do Informach Apps e as mudanças propostas, com prioridades e critérios de verificação.

Este plano complementa a [proposta audiovisual revisada](../aulas-animadas-2026-12-21/index.html), sem modificar seus arquivos ou os desenhos.

Para regenerar a página: `python docs/propostas/edisvg-aulas-2026-12-22/gerar-html.py`, na raiz do Sistema Zero. Usa a biblioteca padrão de Python e incorpora o CSS local da proposta; fontes e marca são arquivos relativos do repositório.

## Implementação local em 22 de dezembro

O documento acima registra o diagnóstico inicial. O [guia do Estúdio](../../../scripts/cursos/estudio/README.md) descreve a implementação e o fluxo de montagem, revisão e exportação. As [receitas em uso](../../../art/aulas/receitas/) incluem dois diálogos do piloto para pais, gestos e eventos de som. As vozes usadas e os créditos retornados pelo MCP estão no [registro de tomadas](../../../art/aulas/estudio/tomadas.json).

Os projetos narrados usam a versão 29 do EdiSVG. O EdiAula recebe o MP4 com uma única faixa de áudio e caminho relativo ao projeto. A validação Windows específica dos aplicativos está no [GitHub Actions](https://github.com/informach/informach-apps/actions/runs/51051056383). A revisão local usa atalhos separados. Não houve publicação de instalador ou de aula.
