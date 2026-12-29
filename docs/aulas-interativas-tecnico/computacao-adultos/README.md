# Gerar as formações de Computação para adultos

Execute na raiz do repositório com as dependências do monorepo disponíveis.

```sh
bun docs/aulas-interativas-tecnico/avaliacoes-adultas/gerar.ts
python3 docs/aulas-interativas/pais/computacao/producao-flat2d/gerador/gerar.py --escrever
python3 docs/aulas-interativas/professores/computacao/producao-flat2d/gerador/gerar.py --escrever
python3 docs/aulas-interativas-tecnico/computacao-adultos/gerar.py
node_modules/.bin/biome format --write docs/aulas-interativas/{pais,educadores}/computacao/nativo docs/aulas-interativas/pais/computacao/producao-flat2d/cenas.json docs/aulas-interativas/pais/computacao/producao-flat2d/familia.json docs/aulas-interativas/professores/computacao/producao-flat2d/cenas.json docs/aulas-interativas/professores/computacao/producao-flat2d/educadores.json docs/aulas-interativas-tecnico/computacao/_producao
bun docs/aulas-interativas-tecnico/avaliacoes-adultas/gerar.ts --check
bun test docs/aulas-interativas-tecnico/computacao-adultos docs/aulas-interativas-tecnico/avaliacoes-adultas packages/core/tests/aulas-realizador-computacao.test.ts packages/member-shell/tests/oficina-simulador.test.ts
```

As primeiras 15 aulas reutilizam o bloco nativo de dois momentos do Realizador. Em `oficinas.txt`, as seis linhas definem as experiências das aulas 16 a 21. A camada própria da formação de responsáveis (o texto Em família por idade, a situação para discutir, a pista, a proposta sem tela e os dois vídeos de cada aula) vem de [`pais/computacao/producao-flat2d/familia.json`](../../aulas-interativas/pais/computacao/producao-flat2d/README.md), gerado por `pais/computacao/producao-flat2d/gerador/gerar.py --escrever`, que deve rodar antes deste gerador. A camada própria da formação de educadores (o texto Na sala de aula por faixa da turma, com a habilidade da BNCC Computação da turma, a situação para discutir, a pista, a proposta sem tela e os dois vídeos de cada aula) vem do mesmo jeito de [`educadores/computacao/producao-flat2d/educadores.json`](../../aulas-interativas/professores/computacao/producao-flat2d/README.md), gerado por `educadores/computacao/producao-flat2d/gerador/gerar.py --escrever`. O caso de cada aula tem título, situação, três pares de intervenção e consequência, pergunta, resposta, dois distratores, explicação e ação sem tela. O gerador embaralha as opções com semente fixa.

O HTML do bloco registra as duas decisões mais recentes como strings e só sinaliza participação ao comparar duas decisões diferentes. A resposta de aplicação é um checkpoint nativo. Mantenha a correção do simulado no servidor. A prévia local contém gabaritos para estudo offline e nunca deve ser importada como bloco avaliativo.

O catálogo abrange apenas estas duas formações. O campo técnico de estudante dos educadores segue a convenção do catálogo de Educação Financeira. O canal Família usa a combinação técnica kids/parents. A formação de professores usa adult/child e destino Escola. A participação é sempre de uma conta adulta. Não altera preços, ofertas, bibliotecas ou matrículas.

A pista da questão de mediação de cada aula está em `familia.json` e em `educadores.json`; a última coluna de `oficinas.txt` é a pista da exploração. Nas duas formações, as entradas de `videoParts` das aulas 1 a 15 incluem os dois vídeos reaproveitados do Realizador (`reusedFrom`, na `parte-1`) e os dois vídeos próprios da `parte-2`; os roteiros de voz (`roteiros/falas.txt`) têm só os 42 vídeos próprios de cada formação, sem direções de voz, e a voz com as direções está em `pais/computacao/vozes/` (Helena) e em `educadores/computacao/vozes/` (Júlio). Os vídeos são material editorial pendente de gravação. Os manifestos são executáveis sem mídia provisória. Os testes de distribuição verificam a sessão adulta e o vínculo de equipe escolar.
