# A Tartaruga

**Extra do Construtor. Autoria implementada localmente em 29/11/2026.** O primeiro contato da
criança com Python, opcional e ensinado do começo: uma tartaruga que anda, vira e deixa uma linha
por onde passa (a extensão Turtle do Estúdio). A criança trabalha nos blocos, com o código Python junto
(o modo Ponte): cada bloco de comando é uma linha do programa. Inspirado nos exemplos Spinner, Céu Estrelado e
Corrida das Tartarugas da galeria do Estúdio. Manifestos, projetos, roteiros, derivados de voz e
caderno disponíveis. Gravação, escuta de voz e publicação ainda são etapas de produção.

- [Proposta completa](proposta.md): aulas, ambiente Python, objetivos e decisões.

Extra opcional, não conta para subir de posto. Sem certificado e sem publicação obrigatória.

## As aulas

1. **[A estrela da tartaruga](tartaruga-aula-1.md)** (ler, prever e mudar): o vídeo lê o programa
   da estrela, o quiz pede para adivinhar o que cada ajuste faz, e na entrega a criança muda as
   pontas e acrescenta um ponto no fim.
2. **[O meu spinner](tartaruga-aula-2.md)** (criar): a partir de uma tartaruga sozinha, a criança
   monta o repetir, o braço e a virada de 360 ÷ REPETICOES; o quiz fecha a aula.

## Arquivos de produção

- Aula 1: [manifesto](tartaruga-aula-1.manifesto.json) · [roteiro](tartaruga-aula-1.roteiro.md) · [fala](tartaruga-aula-1.elevenlabs.txt) · [Debinha](tartaruga-aula-1.debinha.elevenlabs.txt) · [edição](tartaruga-aula-1.edicao.json).
- Aula 2: [manifesto](tartaruga-aula-2.manifesto.json) · [roteiro](tartaruga-aula-2.roteiro.md) · [fala](tartaruga-aula-2.elevenlabs.txt) · [Dedé](tartaruga-aula-2.dede.elevenlabs.txt) · [edição](tartaruga-aula-2.edicao.json).
- [Passo a passo em PDF](passo-a-passo-do-projeto.pdf) · [versão textual](passo-a-passo.md).
- Projetos portáteis: Aula 1 [entrada](tartaruga-aula-1-inicio.szproject.json) e [referência](tartaruga-aula-1.szproject.json); Aula 2 [entrada](tartaruga-aula-2-inicio.szproject.json), [referência](tartaruga-aula-2.szproject.json) e [demonstração](tartaruga-aula-2-demonstracao.szproject.json) (o spinner sem a função `braco`, em que a abertura da Aula 2 é gravada; fica fora do manifesto).
- [Organização do curso](modulos.md) · [paleta de cada aula](blocos.json).

Os nomes dos arquivos têm o prefixo `tartaruga-` porque os validadores acham cada aula pelo
prefixo (`qa/caminhos.ts`); o identificador da aula no manifesto continua `aula-1` e `aula-2`.

## Importação e publicação

Curso do seed: `jornada-construtor-extra-2` (adulto: `-adulto`). O seed reserva só a `aula-1`.
**Antes de importar a Aula 2, crie a `aula-2` no Admin**, no mesmo módulo e logo depois da
`aula-1`; depois importe cada manifesto na sua aula, no modo preservar. Para a oferta adulta,
projete o vínculo com `manifestoParaDestino` (o curso está em `COMMON_COURSE_SLUGS`); a fonte, a
ajuda e a gravação são comuns.

⚠️ **O ambiente Python.** Os projetos apontam para a release Python ativa em staging e produção,
`2026-10-25-integrated-games-2` (catálogo do Estúdio `022e5b54…`, o
`STUDIO_AUTHORING_POLICY_SHA256` dos dois ambientes), a mesma dos desafios Python do Arquipélago
(`docs/desafios-do-jogo/ambiente-python.ts`). Essa release tem a extensão Turtle e o recurso
`project-missions-v1`, que liga os objetivos de projeto Python. Quando a release ativa mudar, troque
os valores lá, regenere e rode os testes de novo. O teste de importação do Members usa a política
desse catálogo publicado e aceita a release, a Turtle, o nível 1, os modos e a paleta.

⚠️ **Os objetivos que rodam o programa** (PONTAS maior que 5 na Aula 1, REPETICOES maior que 2
na Aula 2) precisam do executor do Estúdio: antes de publicar, use **Testar agora** no Admin com a
referência de cada aula (os exemplos do bloco). O teste local roda o `main.py` com uma tartaruga de
mentira, não com o executor.

Os vídeos estão como `plannedVideo`: grave e anexe a mídia real antes de publicar. O palco de
gravação ainda não monta blocos Python: as partes com o Estúdio são gravadas à mão (o Na tela é
prosa, com as deixas da fala), como a parte do desenho do "Meu primeiro desenho no Pinta". Grave
com o Estúdio expandido numa janela de 1400 px ou mais (abaixo disso o seletor de modo perde o
nome Ponte; abaixo de 1024 px, os blocos e o código viram abas). A abertura da Aula 2 é gravada no
projeto de demonstração, não na referência (que tem a função do desafio extra). Anexe o
PDF ao bloco de materiais da Parte 2 da Aula 1. Gere a voz do Zappy no Admin depois de importar.

**Pendências de produção:** gerar a voz da professora (`.elevenlabs.txt`) e a de cada personagem
(`.debinha.elevenlabs.txt`, `.dede.elevenlabs.txt`); gravar à mão as partes do Estúdio; criar a
`aula-2` no Admin e importar as duas aulas; conferir os objetivos com **Testar agora**; anexar o PDF.

## Regenerar e conferir

Na raiz do repositório:

```bash
bun docs/aulas-interativas-tecnico/qa/gerar-tartaruga.ts
bun docs/aulas-interativas-tecnico/recursos/a-tartaruga/gerar-caderno.ts
node docs/aulas-interativas-tecnico/recursos/a-tartaruga/renderizar-caderno.mjs
bun test docs/aulas-interativas-tecnico/qa/tartaruga.test.ts
bun test packages/members/tests/integration/tartaruga-extra-import.test.ts
bun docs/aulas-interativas-tecnico/qa/validar-manifestos.ts
python3 docs/aulas-interativas-tecnico/validar-roteiros.py
```

O render do caderno usa um Chrome local (`SZ_CHECK_CHROMIUM` dá o caminho). O `tartaruga.test.ts`
usa o CPython 3.13+ do PATH para a ida e a volta pelos blocos Python, os fatos de estrutura e a
execução local; sem ele, esses casos pulam com aviso.

[Posto Construtor](../README.md) · [Regras da jornada](../../../jornada-do-criador.md)
