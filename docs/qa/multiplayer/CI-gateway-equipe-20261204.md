# CI: tarefas pedagógicas e distribuição da equipe

O CI `47251263358`, no SHA `3f6f6a71c`, concluiu com falha no passo de testes dos serviços. O teste institucional procurava a substring `/assignments` em todas as rotas do gateway. As rotas novas `/helpdesk/team/assignments*`, de distribuição da equipe, satisfaziam essa busca, sem pertencerem ao serviço Institutions.

A falha foi reproduzida localmente com o mesmo caso. A asserção agora combina o serviço `institutions` e o caminho, preservando seu gate por ambiente. As rotas, os papéis, o acesso infantil e os limites não foram alterados. A suíte completa do gateway passou: 484 casos aprovados, dois casos Redis pulados, zero falhas e 6.022 asserções, em 77 arquivos. Os casos pulados não qualificam Redis.

Nesse checkpoint, passaram os quatro grupos globais de tipos, os três shards Chromium, Firefox, WebKit, Community Kids, Molda Cenários, kernel, imagem Members, Windows, persistência macOS e extensões Python. O job principal parou no gateway antes das baterias seguintes; o resultado geral não é verde e não qualifica a composição nova.

Logs locais: `.cache/ci-3f6-main.log`, `.cache/gateway-institutions-team-red.log` e `.cache/gateway-family-integration-full.log`. A nova composição continua exigindo CI próprio; não houve deploy.
