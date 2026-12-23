param([int]$Limit=0)
$ErrorActionPreference='Stop'
$taskRoot=(Resolve-Path (Join-Path $PSScriptRoot '../../../..')).Path
$taskOutput=Join-Path $taskRoot 'tmp/matematica-olimpica/word-renderizado'
New-Item -ItemType Directory -Path $taskOutput -Force | Out-Null
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class MathFonts { [DllImport("gdi32.dll",CharSet=CharSet.Unicode)] public static extern int AddFontResourceEx(string p,int f,IntPtr z); [DllImport("gdi32.dll",CharSet=CharSet.Unicode)] public static extern bool RemoveFontResourceEx(string p,int f,IntPtr z); }'
$taskFonts=Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot '../assets/fontes') -Filter '*.ttf'
foreach($font in $taskFonts){[void][MathFonts]::AddFontResourceEx($font.FullName,0,[IntPtr]::Zero)}
$catalog=Get-Content -LiteralPath (Join-Path $PSScriptRoot '../catalogo-cursos.json') -Raw | ConvertFrom-Json
$taskFiles=@(foreach($course in $catalog){Get-ChildItem -LiteralPath (Join-Path $taskRoot $course.pasta) -Recurse -Filter '*.docx'})
if($Limit -gt 0){$taskFiles=@($taskFiles | Select-Object -First $Limit)}
$taskResults=@();$taskWord=$null
try {
 $taskWord=New-Object -ComObject Word.Application
 $taskWord.Visible=$false;$taskWord.DisplayAlerts=0;$taskWord.AutomationSecurity=3
 foreach($file in $taskFiles){
  $doc=$null
  try {
   $doc=$taskWord.Documents.Open($file.FullName,$false,$true,$false)
   $doc.Repaginate()
   $name=$file.FullName.Substring($taskRoot.Length+1).Replace('\','__').Replace('/','__').Replace('.docx','.pdf')
   $target=Join-Path $taskOutput $name
   $doc.ExportAsFixedFormat($target,17)
   $taskResults+=@{arquivo=$file.FullName.Substring($taskRoot.Length+1).Replace('\','/');render=$target.Substring($taskRoot.Length+1).Replace('\','/');paginas=$doc.ComputeStatistics(2);estado='renderizado-no-word'}
   Write-Output ($taskResults[-1] | ConvertTo-Json -Compress)
  } finally {if($null -ne $doc){$doc.Close(0);[void][Runtime.InteropServices.Marshal]::ReleaseComObject($doc)}}
 }
} finally {
 if($null -ne $taskWord){$taskWord.Quit();[void][Runtime.InteropServices.Marshal]::ReleaseComObject($taskWord)}
 foreach($font in $taskFonts){[void][MathFonts]::RemoveFontResourceEx($font.FullName,0,[IntPtr]::Zero)}
 $taskResults | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $PSScriptRoot '../pesquisa/renderizacao-word.json') -Encoding utf8
}
