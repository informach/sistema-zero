# Criação de Jogos da Faísca

Criar os primeiros jogos com blocos de figura, sem precisar ler: o personagem anda, reage ao toque, repete, acende a luz e junta estrelas, no palco e na mesa 3D.

Os cursos, na ordem da trilha:

| Curso | Roteiro dos vídeos |
| --- | --- |
| [Oi, Gato!](oi-gato/README.md) | [Abrir](roteiros/oi-gato.md) |
| [Toca que eu pulo](toca-que-eu-pulo/README.md) | [Abrir](roteiros/toca-que-eu-pulo.md) |
| [O caminho da estrela](o-caminho-da-estrela/README.md) | [Abrir](roteiros/o-caminho-da-estrela.md) |
| [De novo, de novo!](de-novo-de-novo/README.md) | [Abrir](roteiros/de-novo-de-novo.md) |
| [Acende e apaga](acende-e-apaga/README.md) | [Abrir](roteiros/acende-e-apaga.md) |
| [Pega três estrelas!](pega-tres-estrelas/README.md) | [Abrir](roteiros/pega-tres-estrelas.md) |
| [Meu jogo na mesa 3D](meu-jogo-na-mesa-3d/README.md) | [Abrir](roteiros/meu-jogo-na-mesa-3d.md) |

- Na pasta de cada curso: o manifesto da aula, os módulos e o projeto do Estúdio.
- [producao-flat2d/](producao-flat2d/README.md): storyboards, câmera e o que falta para gravar.
- [vozes/](vozes/): as falas para o ElevenLabs.
- [trilha.json](trilha.json): a ordem dos cursos no Admin.

## Capas

Abra a [galeria das 43 capas](capas/index.html) no navegador. Cada pasta em `capas/` tem o nome do curso no Admin. A imagem do curso é `capa-do-curso.jpg` (1920 × 1152, sem texto). Cada vídeo usa `aula-NN-parte-NN.png` (1920 × 1080, só o título). Os arquivos editáveis ficam em `svg/`.

Para associar as imagens aos vídeos finais, confira o curso, a aula e o título da parte no manifesto. A numeração das partes recomeça em cada aula. Por exemplo, “O som da estrela” é a quarta parte do roteiro do curso e usa [aula-02-parte-01.png](capas/o-caminho-da-estrela/aula-02-parte-01.png).

Para ajustar uma cena, edite [o gerador das capas](../../../../scripts/cursos/estudio/capas-jogos-faisca.ts). Na raiz do repositório, execute `node scripts/cursos/estudio/capas-jogos-faisca.ts` para conferir os títulos contra os roteiros e manifestos e gerar as imagens e a galeria. Para redesenhar apenas um curso, acrescente o identificador dele ao comando, por exemplo `oi-gato`. A geração é local e sobrescreve os SVGs exportados.

[Voltar para a Faísca](../README.md)
