# Abre os documentos no Word instalado, com as fontes dos cadernos, e grava o PDF que ele faz.
param([string]$Pedido, [string]$Fontes)
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class FontesDoCaderno { [DllImport("gdi32.dll",CharSet=CharSet.Unicode)] public static extern int AddFontResourceEx(string p,int f,IntPtr z); [DllImport("gdi32.dll",CharSet=CharSet.Unicode)] public static extern bool RemoveFontResourceEx(string p,int f,IntPtr z); }'
$lista = Get-ChildItem -LiteralPath $Fontes -Filter '*.ttf'
foreach ($f in $lista) { [void][FontesDoCaderno]::AddFontResourceEx($f.FullName, 0, [IntPtr]::Zero) }
$word = $null
try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false; $word.DisplayAlerts = 0; $word.AutomationSecurity = 3
  foreach ($par in (Get-Content -LiteralPath $Pedido -Raw -Encoding utf8 | ConvertFrom-Json)) {
    $doc = $null
    try {
      $doc = $word.Documents.Open($par[0], $false, $true, $false)
      $doc.Repaginate()
      $doc.ExportAsFixedFormat($par[1], 17)
    } finally { if ($null -ne $doc) { $doc.Close(0); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($doc) } }
  }
} finally {
  if ($null -ne $word) { $word.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word) }
  foreach ($f in $lista) { [void][FontesDoCaderno]::RemoveFontResourceEx($f.FullName, 0, [IntPtr]::Zero) }
}
