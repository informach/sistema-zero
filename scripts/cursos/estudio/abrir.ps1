$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../..')).Path
$address = 'http://127.0.0.1:48726/'
function Test-EstudioLocalAtivo {
  try {
    $page = Invoke-WebRequest -Uri $address -UseBasicParsing -TimeoutSec 2
    return $page.Content.Contains('id="stage"') -and $page.Content.Contains('id="kicker"')
  } catch { return $false }
}
if (-not (Test-EstudioLocalAtivo)) {
  $bun = (Get-Command bun.exe).Source
  $logs = Join-Path $root '.cache/estudio-aulas'
  New-Item -ItemType Directory -Path $logs -Force | Out-Null
  Start-Process -FilePath $bun -ArgumentList 'scripts/cursos/estudio/painel.ts' -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'painel.log') -RedirectStandardError (Join-Path $logs 'painel-erro.log')
  for ($i=0; $i -lt 12; $i++) {
    Start-Sleep -Milliseconds 500
    if (Test-EstudioLocalAtivo) { break }
  }
}
if (Test-EstudioLocalAtivo) {
  if ($env:ESTUDIO_SEM_NAVEGADOR -ne '1') { Start-Process -FilePath $address }
} else { throw 'Consulte .cache/estudio-aulas/painel-erro.log.' }
