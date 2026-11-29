# O Jogo do Meu Jeito

Extra do posto Construtor(a), em oito aulas, reescrito em 29/11/2026 no padrão dos Poderes: tudo dentro da aula, com blocos de Pinta para desenhar e um bloco de Estúdio para o jogo. O jogo é a Nave Contra Asteroides pronta da trilha, levada de aula em aula (cadeia `o-jogo-do-meu-jeito`). Autoria local; mídia, importação e publicação pendentes.

| Material | Arquivo |
| --- | --- |
| Título, descrições, módulos e aulas | [Módulos](modulos.md) |
| Passo a passo do projeto (texto do caderno) | [Passo a passo](passo-a-passo.md) |
| Passo a passo do projeto (caderno visual, anexado na Aula 1) | [PDF](passo-a-passo-do-projeto.pdf) |
| Paleta do Estúdio | [blocos.json](blocos.json) |
| Falas do Zappy nas experiências | [zappy-etapas.json](zappy-etapas.json) |
| Jogo inicial e jogo final, para importar no Estúdio | [Início](meu-jeito-inicio.szproject.json) · [Final](meu-jeito.szproject.json) |

| Aula | Ferramenta | Conteúdo | Roteiro | Manifesto | Fala ElevenLabs |
| --- | --- | --- | --- | --- | --- |
| 1. Um jogo do seu jeito | Estúdio | [Abrir](meu-jeito-aula-01.md) | [Abrir](meu-jeito-aula-01.roteiro.md) | [JSON](meu-jeito-aula-01.manifesto.json) | [TXT](meu-jeito-aula-01.elevenlabs.txt) |
| 2. A sua nave em pixel art | Pinta | [Abrir](meu-jeito-aula-02.md) | [Abrir](meu-jeito-aula-02.roteiro.md) | [JSON](meu-jeito-aula-02.manifesto.json) | [TXT](meu-jeito-aula-02.elevenlabs.txt) |
| 3. O motor que pulsa | Pinta | [Abrir](meu-jeito-aula-03.md) | [Abrir](meu-jeito-aula-03.roteiro.md) | [JSON](meu-jeito-aula-03.manifesto.json) | [TXT](meu-jeito-aula-03.elevenlabs.txt) |
| 4. Um asteroide com formas | Pinta | [Abrir](meu-jeito-aula-04.md) | [Abrir](meu-jeito-aula-04.roteiro.md) | [JSON](meu-jeito-aula-04.manifesto.json) | [TXT](meu-jeito-aula-04.elevenlabs.txt) |
| 5. Chamas atrás, crateras que mudam | Pinta | [Abrir](meu-jeito-aula-05.md) | [Abrir](meu-jeito-aula-05.roteiro.md) | [JSON](meu-jeito-aula-05.manifesto.json) | [TXT](meu-jeito-aula-05.elevenlabs.txt) |
| 6. A sua nave no jogo | Estúdio | [Abrir](meu-jeito-aula-06.md) | [Abrir](meu-jeito-aula-06.roteiro.md) | [JSON](meu-jeito-aula-06.manifesto.json) | [TXT](meu-jeito-aula-06.elevenlabs.txt) |
| 7. As suas pedras nascem animadas | Estúdio | [Abrir](meu-jeito-aula-07.md) | [Abrir](meu-jeito-aula-07.roteiro.md) | [JSON](meu-jeito-aula-07.manifesto.json) | [TXT](meu-jeito-aula-07.elevenlabs.txt) |
| 8. Teste e compartilhe | Estúdio | [Abrir](meu-jeito-aula-08.md) | [Abrir](meu-jeito-aula-08.roteiro.md) | [JSON](meu-jeito-aula-08.manifesto.json) | [TXT](meu-jeito-aula-08.elevenlabs.txt) |

## O curso

- **Aula 1:** cenário e título trocados (a aparência muda, as regras ficam).
- **Aulas 2 e 3** (Pinta, pixel 32, cadeia `meu-jeito-nave`): a nave com o espelho, o balde e a luz; o fogo do motor em dois quadros, na animação `voando`. A Aula 3 preenche a vaga `minha-nave`.
- **Aulas 4 e 5** (Pinta, vetor 64, cadeia `meu-jeito-pedra`): a pedra com a Caneta e as curvas; as chamas atrás (Camadas) e as crateras em dois quadros, na animação `girando`. A Aula 5 preenche a vaga `minha-pedra`.
- **Aula 6:** a imagem da nave, a folha de quadros de 32 por 32 e a animação; a caixa de 75% fica.
- **Aula 7:** a folha da pedra de 64 por 64, a pedra com nome e imagem, a animação ao nascer e a caixa de 100%.
- **Aula 8:** a descrição do jogo, a partida inteira (com as regressões completas) e o compartilhar opcional.

Cada aula tem a abertura com o jogo pronto, uma experiência com cena nova (exploração livre com o Zappy), as montagens, uma entrega e o quiz de previsão (três perguntas com cena e uma sem). Debinha nas aulas ímpares, Dedé nas pares.

## Gravação

O palco não desenha no Pinta: as partes do Pinta são gravadas à mão, com o Na tela em prosa. Escrever no campo vazio do nome (Aula 7, `pedra` depois de chamado) e jogar até um resultado (Aula 8) também vão em captura manual. Envie de verdade os desenhos das Aulas 3 e 5 antes de gravar as Aulas 6 a 8.

## Regerar

```sh
bun docs/aulas-interativas-tecnico/qa/gerar-meu-jeito.ts
bun test docs/aulas-interativas-tecnico/qa/meu-jeito.test.ts docs/aulas-interativas-tecnico/qa/meu-jeito-projeto.test.ts
SZ_CHECK_CHROMIUM=<chromium> bun docs/aulas-interativas-tecnico/qa/meu-jeito-objetivos-navegador.ts
```

## Importar e publicar

⚠️ **Antes de importar:** o members, o Kids e o Admin precisam estar com as oito cenas de experiência e as 24 cenas de previsão `jeito-*` no ar.

Importar cada manifesto na sua aula (`aula-01` a `aula-08`), no modo preservar, e publicar em ordem, da 1 à 8: a conferência das vagas de arte lê as aulas publicadas, e publicar a Aula 6 antes da 3 é recusado. Quem estava no meio do curso antigo perde as entregas da galeria como requisito (avisar). Anexar o PDF do caderno na Parte 2 da Aula 1.
