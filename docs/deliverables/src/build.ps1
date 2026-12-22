# Rebuilds the diagram, report and contribution form. Needs Microsoft Edge and Word.
$src = $PSScriptRoot
$out = Split-Path $src
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
Start-Process $edge -Wait -ArgumentList '--headless','--disable-gpu','--hide-scrollbars',"--user-data-dir=$env:TEMP\nb-edge-shot",'--window-size=1200,400',"--screenshot=`"$src\diagram.png`"","`"file:///$($src -replace '\\','/')/diagram.html`""

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
    foreach ($pair in @(@('report', 'D4-technical-report'), @('contribution', 'D7-contribution-and-peer-evaluation'))) {
        $doc = $word.Documents.Open("$src\$($pair[0]).html", $false, $true)
        foreach ($s in @($doc.InlineShapes)) {
            if ($s.LinkFormat) { $s.LinkFormat.SavePictureWithDocument = $true; $s.LinkFormat.BreakLink() }
        }
        foreach ($s in @($doc.InlineShapes)) { $s.ScaleHeight = $s.ScaleWidth }   # keep proportions
        $doc.ActiveWindow.View.Type = 3            # print layout
        $doc.PageSetup.PaperSize = 7               # A4
        foreach ($m in 'TopMargin','BottomMargin','LeftMargin','RightMargin') { $doc.PageSetup.$m = 54 }
        if ($pair[0] -eq 'contribution') { $doc.PageSetup.Orientation = 1 }
        $doc.SaveAs2([string]"$out\$($pair[1]).docx", 16)
        $doc.ExportAsFixedFormat("$out\$($pair[1]).pdf", 17)
        "{0}: {1} pages" -f $pair[1], $doc.ComputeStatistics(2)
        $doc.Close($false)
    }
}
finally { $word.Quit() }
