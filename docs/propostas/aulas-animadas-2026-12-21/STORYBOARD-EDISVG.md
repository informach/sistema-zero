# Storyboard para produção no EdiSVG

Formato único dos storyboards das aulas em flat 2D. Vale para todos os cursos da primeira onda e foi aplicado primeiro aos três cursos da Faísca (Computação, Matemática e Educação financeira). A direção visual está na [proposta](index.html); este arquivo é o contrato de produção.

## Onde fica

Cada curso tem a pasta `producao-flat2d/` ao lado dos roteiros:

```
docs/aulas-interativas/faisca/<curso>/producao-flat2d/
  README.md                 # elenco, cenários, objetos e diagramas do curso (o acervo a desenhar)
  REVIEW.md                 # review pedagógico do curso e o que foi corrigido
  aula-XX.storyboard.md     # um arquivo por aula, com todos os clipes dela
  cenas.json                # contrato de cena de todos os clipes, para montar no EdiSVG
```

A fala continua na fonte do curso (roteiro, `curso.json` ou gerador). O storyboard nunca reescreve a fala: ele cita a fala exata e ancora cada evento visual numa frase dela.

## Regras de cena

- Quadro 1920 × 1080, 30 FPS. Área segura: x 84–1836, y 92–1008. A faixa y 922–1022 fica livre para a legenda do player.
- Texto dentro da cena: no mínimo 56 px e até seis palavras por rótulo. Na Faísca, preferir números grandes, objetos e símbolos a palavras; a fala explica.
- Uma prioridade visual por momento. Quando algo muda, o resto fica parado.
- Professora: **Helena** em todos os cursos da Faísca. Entra no começo, sai quando o conteúdo precisa da tela, volta para o convite final.
- Crianças da cena: **Dedé** e **Debinha** na versão criança (`dede-crianca`, `debinha-crianca`). Atuam sem voz própria, a menos que o roteiro já tenha a substituição da edição kids.
- **Zappy** não fala nem aparece nos vídeos destes cursos: ele orienta na página e na atividade (Diretrizes, seção 6).
- O vídeo explica a ideia e passa a vez. A cena para numa pergunta, num lugar vazio ou numa escolha. Nunca mostrar a resposta do Faça você, os controles da atividade ou a ordem dos testes.
- Pausa de participação: quando a fala pede que a criança aponte, conte, faça um gesto ou responda, o storyboard marca **pausa de N s**. A imagem fica parada, a professora fica em escuta (boca em repouso) e nada se revela antes do fim da pausa.
- Analogias e “memes” são desenhados em vetor, no mesmo traço. Nada de imagem gerada.
- Cor nunca é a única pista: forma, posição e rótulo acompanham.

## Vocabulário

**Planos:** conjunto, médio da professora, próximo, detalhe, comparação, superior (vista desenhada para isso).

**Transições:** corte, fusão (0,5–1 s), deslocamento, íris (só para mudar de ambiente com tom lúdico).

**Poses do elenco** (nomes usados em `cenas.json`): `repouso`, `apontar-e`, `apontar-d`, `apresentar`, `palma`, `maos-ao-alto`, `escuta`, `pensar`, `contar-dedos`, `surpresa`, `comemorar`. As que ainda não existem no acervo entram na lista do `README.md` do curso.

**Expressões:** `neutra`, `curiosa`, `duvida`, `descoberta`, `atencao`, `satisfeita`.

**Mecanismos:** aparecer, contorno progressivo, contar (cada item acende quando o número é falado), mover (origem e chegada visíveis), copiar (o original fica), separar e juntar, comparar lado a lado, barra em escala fixa, trajeto, troca de estado, lugar vazio pulsando.

## Formato do `aula-XX.storyboard.md`

```markdown
# Aula 1 · Quem vem depois?

Objetivo observável · BNCC · Faça você desta aula (resumo em uma linha)

## Clipe computacao-faisca-a01-p01 · Duas figuras, um ritmo
Duração estimada: 24 s (pela fala) · Elenco: Helena, Debinha criança · Cenário: jardim com cordão

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Debinha enfeitou o jardim.” | conjunto | … | Helena `apresentar`, olha o cordão | cordão | situar |
| 2 | “Percebeu o pedacinho que volta?” | detalhe | … **pausa de 2 s** | Helena `escuta` | fila inteira | observar |

**Acervo usado:** …
```

A âncora é o trecho exato da fala em que o evento começa. O tempo vem do áudio gerado.

## Formato do `cenas.json`

```json
{
  "curso": "computacao-faisca",
  "versao": 1,
  "clipes": [
    {
      "clipe": "computacao-faisca-a01-p01",
      "aula": 1,
      "duracaoEstimadaS": 24,
      "elenco": ["helena", "debinha-crianca"],
      "cenario": "jardim-cordao",
      "objetos": ["flor", "abelha", "lugar-vazio"],
      "planos": [
        {"ancora": "Debinha enfeitou o jardim.", "plano": "conjunto"},
        {"ancora": "Uma flor, uma abelha.", "plano": "detalhe", "alvo": "fila"}
      ],
      "eventos": [
        {"ancora": "Uma flor, uma abelha.", "alvo": "fila", "mecanismo": "aparecer", "detalhe": "flor e abelha entram no cordão quando nomeadas"},
        {"ancora": "Percebeu o pedacinho que volta?", "alvo": "helena", "pose": "escuta", "pausaS": 2}
      ],
      "terminaEm": "dois lugares vazios no cordão"
    }
  ]
}
```

`ancora` precisa existir literalmente na fala do clipe. `pausaS` marca a pausa de participação. `terminaEm` descreve o último quadro, que precisa deixar a vez com a criança.
