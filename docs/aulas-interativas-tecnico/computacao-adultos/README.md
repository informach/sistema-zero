# Gerar as formações de Computação para adultos

Execute na raiz do repositório com as dependências do monorepo disponíveis.

```sh
bun docs/aulas-interativas-tecnico/avaliacoes-adultas/gerar.ts
python3 docs/aulas-interativas-tecnico/computacao-adultos/gerar.py
node_modules/.bin/biome format --write docs/aulas-interativas/{pais,educadores}/computacao/nativo docs/aulas-interativas/computacao/_producao
bun docs/aulas-interativas-tecnico/avaliacoes-adultas/gerar.ts --check
bun test docs/aulas-interativas-tecnico/computacao-adultos docs/aulas-interativas-tecnico/avaliacoes-adultas packages/core/tests/aulas-realizador-computacao.test.ts packages/member-shell/tests/oficina-simulador.test.ts
```

As primeiras 15 aulas reutilizam o bloco nativo de dois momentos do Realizador. Em `mediacao.txt`, cada linha traz a orientação para a família e para a escola. Em `oficinas.txt`, as seis linhas definem as experiências das aulas 16 a 21. Cada linha de `pais.txt` e `educadores.txt` contém título, situação, três pares de intervenção e consequência, pergunta, resposta, dois distratores, explicação e ação sem tela. O gerador embaralha as opções com semente fixa.

O HTML do bloco registra as duas decisões mais recentes como strings e só sinaliza participação ao comparar duas decisões diferentes. A resposta de aplicação é um checkpoint nativo. Mantenha a correção do simulado no servidor. A prévia local contém gabaritos para estudo offline e nunca deve ser importada como bloco avaliativo.

O catálogo abrange apenas estas duas formações. O campo técnico de estudante dos educadores segue a convenção do catálogo de Educação Financeira. Ambos têm audiência adulta. Não altera preços, ofertas, bibliotecas ou matrículas.
