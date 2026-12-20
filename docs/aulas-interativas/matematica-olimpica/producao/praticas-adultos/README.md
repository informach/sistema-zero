# Faça você nos cursos de matemática para adultos

| Curso | Aulas revisadas | Práticas | Evidência buscada |
| --- | ---: | ---: | --- |
| Realizador | 68 | 136 | Resolver um problema com uma representação e aplicar o raciocínio a uma variação. |
| Pais e responsáveis | 8 | 16 | Ler o que a criança já mostrou e decidir como apoiar a próxima tentativa. |
| Professores e educadores | 10 | 20 | Analisar evidências e escolher uma intervenção, representação ou avaliação. |

A seção segue o ciclo usado no Kids. Em cada aula, o participante registra uma hipótese sem nota, consulta o apoio do primeiro caso e responde no player. A segunda prática aplica a ideia a uma variação. O servidor corrige as duas respostas, e cada conclusão exige a consulta ao apoio e o acerto. O gabarito e a explicação da correção ficam fora do painel e da projeção inicial do aluno. Os apoios variam por aula, com representações, pistas de organização e evidências a comparar.

O Faça você entra antes do fechamento quando o roteiro tem essa parte, e após o último vídeo nos demais casos. Os 425 blocos de vídeo mantêm suas chaves e referências. Os roteiros substituem os planos antigos de verificação e prática por orientações de edição, casos e devolutivas. Os 58 quizzes opcionais do Realizador saem por aposentadoria explícita na importação. Na prévia do Admin, conferir a seção nova, as duas práticas exigidas e as aposentadorias indicadas.

## Regeneração e conferência

Edite os bancos de casos nesta pasta. A primeira linha de dados de cada par explora a ideia e a segunda pede que ela seja aplicada. Os pares seguem a numeração das aulas. Cada linha tem seis campos separados por `|`: pergunta, apoio, resposta, duas alternativas e explicação.

Execute a partir da raiz depois de regenerar o material original dos cursos.

```sh
bun docs/aulas-interativas/matematica-olimpica/producao/praticas-adultos/gerar.ts
bun docs/aulas-interativas/matematica-olimpica/producao/praticas-adultos/gerar.ts --check
bun test docs/aulas-interativas-tecnico/qa/matematica-olimpica.test.ts
```
