# Simulados finais das formações de responsáveis e educadores

As seis avaliações são aulas finais dos cursos correspondentes. O quiz nativo do player permite executar e concluir a prova no aplicativo adulto. Cada prova tem dez situações inéditas, quatro alternativas e a opção de deixar a questão em branco. O servidor devolve a nota e os comentários após a entrega. Sete acertos permitem concluir a aula. A nota é um critério da formação no Sistema Zero.

| Formação | O que a prova avalia |
| --- | --- |
| Matemática para responsáveis | Diagnóstico do raciocínio, mediação, escolha de representação, retomada e preparação de prova. |
| Matemática para educadores | Evidência de aprendizagem, representações, experimentação, pistas, argumentação, acessibilidade e transferência. |
| Educação financeira para responsáveis | Escolhas no orçamento, preços, crédito, risco, privacidade, segurança e acompanhamento da aprendizagem. |
| Educação financeira para educadores | Diagnóstico didático, progressão dos problemas, justificativa de decisões e interpretação de resultados. |
| Computação para responsáveis | Apoios graduais, autonomia, privacidade, verificação de fontes e transferência. |
| Computação para educadores | Planejamento, rastreamento, inclusão, avaliação e adaptação à EJA. |

As fontes estão nos seis arquivos de texto desta pasta. Cada linha registra tema, enunciado, resposta correta, três distratores e devolutiva, com campos separados por `|`. Edite a fonte e gere os manifestos na raiz do repositório.

```sh
bun docs/aulas-interativas-tecnico/avaliacoes-adultas/gerar.ts
bun docs/aulas-interativas-tecnico/avaliacoes-adultas/gerar.ts --check
bun test docs/aulas-interativas-tecnico/avaliacoes-adultas/simulados.test.ts
```

Os catálogos de Matemática, Educação Financeira e Computação incluem o manifesto como última aula do último módulo. Em cursos já cadastrados, importe o manifesto na última posição do módulo correspondente. Na prévia, confira o bloco de orientação, as dez questões e o critério de conclusão. O simulado é uma aula sem vídeo e deve ser publicado a partir de seu próprio rascunho, fora da rotina de avisos para vídeos em preparação.


Para os dois cursos de Matemática já registrados em staging, a ação `final-lessons` importa os simulados com recibos próprios e conserva os lotes existentes.

```sh
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/cadastrar-staging.ts final-lessons
```

Em Educação Financeira, use a importação do manifesto na aula de encerramento pelo Admin em cursos já registrados. A ação `courses` do cadastro original pula cursos com recibo local.

Em staging, o operador de Matemática encaminha o lote de encerramento pela ação `final-lessons`. Ela confere o curso, o último módulo, a posição da aula e o formato do simulado mesmo em um curso já publicado. O cadastro comum continua restrito a cursos em rascunho. Se já houver um rascunho divergente ou uma aula publicada, confira no Admin antes de prosseguir. O cadastro não publica a aula.

Nas formações de Matemática e Educação financeira para responsáveis, o certificado fica em uma seção própria após o simulado. Para liberar essa seção, é preciso concluir as aulas anteriores e acertar pelo menos sete das dez questões. A aula anterior mantém as duas práticas obrigatórias. Na atualização, confira a retirada da chave antiga na prévia e preserve as emissões anteriores. A organização das demais formações permanece a mesma.

Em staging, os dois cursos usam dados provisórios de homologação, com uma hora de carga horária e sem ministrante. Confirme os dados institucionais antes de qualquer publicação em produção.
