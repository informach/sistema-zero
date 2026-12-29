$ErrorActionPreference = 'Stop'
$olitefBase = 'C:\Users\tocha\Downloads\Preparatorio OLITEF - Sistema Zero'
$olitefPdfDir = Join-Path $olitefBase 'pdf'
New-Item -ItemType Directory -Path $olitefPdfDir -Force | Out-Null
$olitefWord = New-Object -ComObject Word.Application
$olitefWord.Visible = $false
$olitefWord.DisplayAlerts = 0
$olitefWord.AutomationSecurity = 3
try {
    foreach ($olitefFile in (Get-ChildItem -LiteralPath (Join-Path $olitefBase 'documentos') -Filter '*.docx' | Sort-Object Name)) {
        $olitefDoc = $null
        try {
            $olitefDoc = $olitefWord.Documents.Open($olitefFile.FullName, $false, $true)
            $olitefDoc.Repaginate()
            $olitefOut = Join-Path $olitefPdfDir ($olitefFile.BaseName + '.pdf')
            $olitefDoc.ExportAsFixedFormat($olitefOut, 17)
            Write-Output $olitefFile.Name
        } finally {
            if ($null -ne $olitefDoc) {
                $olitefDoc.Close(0)
                [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($olitefDoc)
            }
        }
    }
} finally {
    $olitefWord.Quit()
    [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($olitefWord)
}
