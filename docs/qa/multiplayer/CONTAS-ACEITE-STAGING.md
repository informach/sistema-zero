# Contas para testar o Multiplayer em staging

Desde a separação entre a administração do Família e a prévia do Estúdio no Kids,
o teste precisa de uma conta de equipe própria. O roteiro histórico da MP-22 usava o perfil
infantil da conta administrativa. Esse perfil hoje segue a progressão normal.

## Preparação no GitHub Actions

Mantenha `SZ_STAGE_TEST_ACCOUNTS` para a família convidada e o Admin.
No segredo separado `SZ_STAGE_TEST_STAFF`, use uma conta fictícia ativa de staging com papel
`staff` e um perfil Kids da própria conta. O perfil precisa poder entrar pelo código do aparelho.
O formato esperado é

```json
{
  "email": "equipe@teste.invalid",
  "password": "<senha da conta fictícia>",
  "userId": "<id da conta de equipe>",
  "perfil": { "name": "<apelido fictício>", "profileId": "<id do perfil de equipe>" }
}
```

Os valores reais ficam somente nos segredos do repositório. A conta e o perfil devem ser
distintos dos de administração e da família convidada. O preparador com `--multiplayer`
rejeita configuração ausente, incompleta ou duplicada antes de iniciar o navegador.

## Conferência

O workflow `aceite-staging-multiplayer.yml` abre a sessão de staff, pede o código do próprio
perfil para o dia e confere `teamPreview` no servidor antes de usar o editor. A convidada
continua entrando por outra família. A conta admin consulta as aulas publicadas.
O teste de custo de publicações do Família continua usando a configuração anterior.

Para conferir a preparação sem conectar contas, execute
`node --test scripts/qa/aceite-staging-contas.test.mjs`.
