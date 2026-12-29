$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../..')).Path
$address = 'http://127.0.0.1:48726/'
function Test-EstudioLocalAtivo {
  try {
    $page = Invoke-WebRequest -Uri $address -UseBasicParsing -TimeoutSec 2
    return $page.Content.Contains('id="stage"') -and $page.Content.Contains('id="kicker"')
  } catch { return $false }
}
$arguments = @('scripts/cursos/estudio/painel.ts')
$suffix = ''
# Uma sessão aberta antes da atualização pode estar com uma edição em curso.
# Mantenha-a viva e abra o painel compatível sem reutilizar os logs antigos.
if (Test-EstudioLocalAtivo) {
  $camera = 0
  try { $camera = (Invoke-RestMethod -Uri ($address + 'versao') -TimeoutSec 2).camera } catch {}
  if ($camera -ne 2) {
    $address = 'http://127.0.0.1:48727/'
    $arguments += '--porta-alternativa'
    $suffix = '-48727'
  }
}
if (-not (Test-EstudioLocalAtivo)) {
  $bun = (Get-Command bun.exe).Source
  $logs = Join-Path $root '.cache/estudio-aulas'
  New-Item -ItemType Directory -Path $logs -Force | Out-Null
  Start-Process -FilePath $bun -ArgumentList $arguments -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs "painel$suffix.log") -RedirectStandardError (Join-Path $logs "painel-erro$suffix.log")
  for ($i=0; $i -lt 12; $i++) {
    Start-Sleep -Milliseconds 500
    if (Test-EstudioLocalAtivo) { break }
  }
}
if (Test-EstudioLocalAtivo) {
  if ($env:ESTUDIO_SEM_NAVEGADOR -ne '1') { Start-Process -FilePath $address }
} else { throw "Consulte .cache/estudio-aulas/painel-erro$suffix.log." }
