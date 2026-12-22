# Windows. Executar a partir do checkout de sistema-zero.
[CmdletBinding()]
param([switch]$SemInstalar, [switch]$SemAcervo, [switch]$ComAlinhador)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../..')).Path
$parent = Split-Path -Parent $root
function Invoke-EstudioCommand {
  param([string]$Program, [string[]]$Arguments)
  & $Program @Arguments
  if ($LASTEXITCODE -ne 0) { throw "Falha em $Program $Arguments" }
}
function Initialize-EstudioRepository {
  param([string]$Name)
  $path = Join-Path $parent $Name
  if (-not (Test-Path -LiteralPath $path)) {
    Invoke-EstudioCommand git @('clone','--branch','main','--single-branch',"git@github.com:informach/$Name.git",$path)
  }
  if (-not (Test-Path -LiteralPath (Join-Path $path '.git'))) { throw "Confira a pasta $path" }
  Write-Host "$Name em $(git -C $path rev-parse --short HEAD)"
}
Push-Location -LiteralPath $root
try {
  foreach ($program in 'python','git','bun','ffmpeg','ffprobe','tar.exe') {
    Get-Command $program -ErrorAction Stop | Out-Null
  }
  Invoke-EstudioCommand python @('-c','import sys; assert sys.version_info >= (3,11), "Use Python 3.11+"')
  Initialize-EstudioRepository 'informach-apps'
  $apps = Join-Path $parent 'informach-apps'
  if (-not $SemInstalar) {
    Invoke-EstudioCommand bun @('install','--frozen-lockfile')
    Invoke-EstudioCommand pnpm @('--dir',$apps,'install','--frozen-lockfile')
    Invoke-EstudioCommand python @('-m','pip','install','fonttools')
  }
  if (-not $SemAcervo) {
    Initialize-EstudioRepository 'sistema-zero-aulas-producao'
    Invoke-EstudioCommand python @('-B','scripts/cursos/estudio/insumos.py')
  }
  if ($ComAlinhador) {
    if ($SemAcervo) { throw 'Os modelos de alinhamento ficam no acervo.' }
    if (-not $env:MAMBA_ROOT_PREFIX) { $env:MAMBA_ROOT_PREFIX = Join-Path $HOME 'mfa-edi' }
    $mamba = Join-Path $root '.cache/estudio-aulas/Library/bin/micromamba.exe'
    if (-not (Test-Path -LiteralPath $mamba)) {
      $source = (Get-Command micromamba.exe).Source
      New-Item -ItemType Directory -Path (Split-Path -Parent $mamba) -Force | Out-Null
      Copy-Item -LiteralPath $source -Destination $mamba
    }
    if (-not (Test-Path -LiteralPath (Join-Path $env:MAMBA_ROOT_PREFIX 'envs/pt'))) {
      Invoke-EstudioCommand $mamba @('create','-y','-n','pt','-c','conda-forge','montreal-forced-aligner=3.3.7')
    }
    $python = Join-Path $env:MAMBA_ROOT_PREFIX 'envs/pt/python.exe'
    $version = & $python -c "from importlib.metadata import version;print(version('montreal-forced-aligner'))"
    if ($LASTEXITCODE -ne 0 -or $version -ne '3.3.7') { throw 'Confira o ambiente pt e o MFA 3.3.7.' }
    Write-Host "Montreal Forced Aligner $version"
  }
  Invoke-EstudioCommand bun @('scripts/cursos/estudio/producao.ts','fila')
  Write-Host 'Para iniciar, execute .\scripts\cursos\estudio\abrir.ps1'
} finally {
  Pop-Location
}
