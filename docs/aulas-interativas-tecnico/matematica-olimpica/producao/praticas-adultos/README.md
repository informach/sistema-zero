# Faça você nos cursos de matemática para adultos

| Curso | Aulas revisadas | Práticas | Evidência buscada |
| --- | ---: | ---: | --- |
| Realizador | 68 | 136 | Resolver um problema com uma representação e aplicar o raciocínio a uma variação. |
| Pais e responsáveis | 8 | 16 | Ler o que a criança já mostrou e decidir como apoiar a próxima tentativa. |
| Professores e educadores | 10 | 20 | Analisar evidências e escolher uma intervenção, representação ou avaliação. |

As formações de responsáveis e educadores seguem o ciclo usado no Kids. Em cada aula, o participante registra uma hipótese sem nota, consulta o apoio do primeiro caso e responde no player. A segunda prática aplica a ideia a uma variação. O servidor corrige as duas respostas, e cada conclusão exige a consulta ao apoio e o acerto. O gabarito e a explicação da correção ficam fora do painel e da projeção inicial do aluno. Os apoios variam por aula, com representações, pistas de organização e evidências a comparar.

O Faça você entra antes do fechamento quando o roteiro tem essa parte, e após o último vídeo nos demais casos. Os 425 blocos de vídeo mantêm suas chaves e referências. Os roteiros substituem os planos antigos de verificação e prática por orientações de edição, casos e devolutivas. No Realizador, o [gerador do jogo](../faca-voce-realizador.ts) substitui os dois painéis HTML por um jogo com dois momentos obrigatórios por aula. Cada momento inclui previsão, resolução e aplicação em uma nova situação. A previsão não vale nota. O banco anterior em `realizador.txt` é uma referência histórica. O gerador indica a retirada dos dois painéis e, nas 58 aulas correspondentes, também da antiga pergunta. Confira a prévia do Admin antes de publicar.

## Regeneração e conferência

Para responsáveis e educadores, edite os bancos de casos nesta pasta. A primeira linha de dados de cada par explora a ideia e a segunda pede que ela seja aplicada. Os pares seguem a numeração das aulas. Cada linha tem seis campos separados por `|`: pergunta, apoio, resposta, duas alternativas e explicação.

Execute a partir da raiz depois de regenerar o material original dos cursos.

```sh
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-realizador.ts
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-realizador.ts --check
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/praticas-adultos/gerar.ts
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/praticas-adultos/gerar.ts --check
bun test docs/aulas-interativas-tecnico/qa/matematica-olimpica.test.ts
```
