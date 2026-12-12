$ErrorActionPreference = 'Stop'
$financeBase = 'C:\Users\tocha\Downloads\Preparatorio OLITEF - Sistema Zero'
$financeQaDir = Join-Path $financeBase 'autoria\word-render'
New-Item -ItemType Directory -Path $financeQaDir -Force | Out-Null
$financeWord = New-Object -ComObject Word.Application
$financeWord.Visible = $false
$financeWord.DisplayAlerts = 0
# Executar no PowerShell 7 do ambiente. A automação no Windows PowerShell 5.1
# ficou bloqueada ao abrir os arquivos; não é o executável usado nesta revisão.
$financeWord.AutomationSecurity = 3
try {
    foreach ($financeFile in (Get-ChildItem -LiteralPath (Join-Path $financeBase 'documentos') | Where-Object { $_.Name -like 'Apostila-*.docx' -or $_.Name -like 'Equipe-*.docx' })) {
        $financeDoc = $null
        try {
            Write-Output ('Abrindo ' + $financeFile.Name)
            $financeDoc = $financeWord.Documents.Open($financeFile.FullName, $false, $true)
            $financeDoc.Repaginate()
            $financeOut = Join-Path $financeQaDir ($financeFile.BaseName + '.pdf')
            $financeDoc.ExportAsFixedFormat($financeOut, 17)
            Write-Output $financeFile.Name
        } finally {
            if ($null -ne $financeDoc) {
                $financeDoc.Close(0)
                [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($financeDoc)
            }
        }
    }
} finally {
    $financeWord.Quit()
    [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($financeWord)
}
