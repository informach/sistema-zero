# Minha primeira peça

**Extra do Construtor. Autoria implementada localmente em 29/11/2026.** O primeiro contato da
criança com o Molda, a oficina 3D: ela conhece as ferramentas, monta a sua primeira peça num bloco
de Molda dentro da aula e, na aula seguinte, coloca essa peça num jogo 3D preparado (a cena do
exemplo "Meu herói do Molda" do Estúdio, com uma base dourada no chão). É o par 3D do "Meu
primeiro desenho no Pinta" do Faísca: a peça chega ao jogo por uma vaga de arte. Manifestos,
projetos, modelo de exemplo, roteiros, derivados de voz e caderno disponíveis. Gravação, escuta de
voz e publicação ainda são etapas de produção.

- [Proposta completa](proposta.md): aulas, o bloco de Molda, a vaga de arte, objetivos e decisões.

Extra opcional, não conta para subir de posto. Sem certificado e sem publicação obrigatória.

## As aulas

1. **[Conhecer o Molda e fazer a peça](minha-peca-aula-1.md)** (3D): o vídeo apresenta o Molda e
   as ferramentas no foguete pronto, o quiz pede para adivinhar o que cada ferramenta faz, e na
   entrega a criança monta a sua peça no bloco de Molda (começa vazio, faixa básica, até 2000
   triângulos) e envia o modelo.
2. **[A peça no jogo](minha-peca-aula-2.md)** (3D): na cena do herói, a criança cria o objeto
   `peca` com o modelo `minha-peca`, o põe acima da base dourada e o faz cair nela com a
   gravidade (qualquer forma pousa na base, na altura do herói); o desafio extra muda a
   mensagem quando o herói encosta na peça; o quiz fecha a aula.

## Arquivos de produção

- Aula 1: [manifesto](minha-peca-aula-1.manifesto.json) · [roteiro](minha-peca-aula-1.roteiro.md) · [fala](minha-peca-aula-1.elevenlabs.txt) · [Debinha](minha-peca-aula-1.debinha.elevenlabs.txt) · [edição](minha-peca-aula-1.edicao.json).
- Aula 2: [manifesto](minha-peca-aula-2.manifesto.json) · [roteiro](minha-peca-aula-2.roteiro.md) · [fala](minha-peca-aula-2.elevenlabs.txt) · [Dedé](minha-peca-aula-2.dede.elevenlabs.txt) · [edição](minha-peca-aula-2.edicao.json).
- [Passo a passo em PDF](passo-a-passo-do-projeto.pdf) · [versão textual](passo-a-passo.md).
- Projetos portáteis da Aula 2: [entrada](minha-peca-aula-2-inicio.szproject.json) e [referência](minha-peca-aula-2.szproject.json) (com o GLB do foguete nos materiais, como a vaga de arte o põe).
- [Modelo de exemplo do Molda](minha-peca-referencia.molda.json) (o foguete, no formato que o bloco envia: `sceneToJson`, geração 2).
- [Organização do curso](modulos.md) · [paleta da Aula 2](blocos.json).

Os nomes dos arquivos têm o prefixo `minha-peca-` porque os validadores acham cada aula pelo
prefixo (`qa/caminhos.ts`); o identificador da aula no manifesto continua `aula-1` e `aula-2`.

## Importação e publicação

Curso do seed: `jornada-construtor-extra-3` (adulto: `-adulto`). O seed reserva só a `aula-1`.
**Antes de importar a Aula 2, crie a `aula-2` no Admin**, no mesmo módulo e logo depois da
`aula-1`; depois importe cada manifesto na sua aula, no modo preservar. Para a oferta adulta,
projete o vínculo com `manifestoParaDestino` (o curso está em `COMMON_COURSE_SLUGS`); a fonte, a
ajuda e a gravação são comuns.

⚠️ **A vaga de arte.** O bloco de Molda da Aula 1 preenche a vaga `minha-peca`, e o Estúdio da Aula
2 a importa com `add` (o jogo só tem o modelo `heroi-do-molda`, então não há colisão). A conferência
das vagas do curso exige um bloco de Molda **publicado** que preencha a vaga: **publique a Aula 1
antes da Aula 2**. Na aula da criança, o modelo enviado chega aos materiais do jogo como `model3d`
com `source: 'lesson-art'` (o GLB nasce no navegador, no member-shell).

⚠️ **Os objetivos que rodam o jogo** (a peça carregada com o modelo da vaga, ainda acima do chão
pouco mais de um segundo depois, e o extra do herói)
precisam do executor do Estúdio, com WebGL: antes de publicar, use **Testar agora** no Admin com a
referência da Aula 2 (os exemplos do bloco). Localmente, o mesmo executor roda num Chromium com
`minha-peca-browser.ts` (abaixo).

Os vídeos estão como `plannedVideo`: grave e anexe a mídia real antes de publicar. O palco de
gravação não monta no Molda: as partes com o Molda (as três da Aula 1) são gravadas à mão, com o Na
tela em prosa e as deixas da fala, como a parte do desenho do "Meu primeiro desenho no Pinta". A
montagem no Estúdio da Aula 2 segue os verbos do palco; a abertura dela, que mostra o jogo da
referência, é gravada à mão. Anexe o PDF ao bloco de materiais da Parte 2 da Aula 1. Gere a voz do
Zappy no Admin depois de importar.

**Pendências de produção:** gerar a voz da professora (`.elevenlabs.txt`) e a de cada personagem
(`.debinha.elevenlabs.txt`, `.dede.elevenlabs.txt`); gravar à mão as partes do Molda (com o perfil
de ensaio enviando o modelo antes de gravar a Aula 2); criar a `aula-2` no Admin, importar e
publicar a Aula 1 antes da Aula 2; conferir os objetivos com **Testar agora**; anexar o PDF.

## Regenerar e conferir

Na raiz do repositório:

```bash
bun docs/aulas-interativas-tecnico/qa/gerar-minha-peca.ts
bun docs/aulas-interativas-tecnico/recursos/minha-primeira-peca/gerar-caderno.ts
node docs/aulas-interativas-tecnico/recursos/minha-primeira-peca/renderizar-caderno.mjs
bun test docs/aulas-interativas-tecnico/qa/minha-peca.test.ts
bun docs/aulas-interativas-tecnico/qa/minha-peca-browser.ts correto   # e peca-larga, sem-peca, outro-modelo, sem-extra, z-sem-menos
bun test packages/members/tests/integration/minha-peca-extra-import.test.ts
bun docs/aulas-interativas-tecnico/qa/validar-manifestos.ts
python3 docs/aulas-interativas-tecnico/validar-roteiros.py
```

O render do caderno e o `minha-peca-browser.ts` usam um Chromium local (`SZ_CHECK_CHROMIUM` dá o
caminho; sem ele, o do Playwright instalado). O GLB do foguete sai do mesmo codificador que o Molda
usa para mandar modelos ao Estúdio (`encodeSceneFile`), em Bun, sem navegador; ids e datas fixos
fazem o arquivo sair igual a cada geração.

[Posto Construtor](../README.md) · [Regras da jornada](../../../jornada-do-criador.md)
