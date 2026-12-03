Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
Write-Host "Auto push aktif. Tekan Ctrl+C untuk berhenti."

while ($true) {
    Start-Sleep -Seconds 5
    $awal = (git status --porcelain) -join "`n"

    if ($awal) {
        # Tunggu sampai file tidak berubah lagi
        Start-Sleep -Seconds 5
        $akhir = (git status --porcelain) -join "`n"
        if ($awal -ne $akhir) { continue }

        git add -A
        $files = git diff --cached --name-only --diff-filter=AMR
        $bahaya = $files | Where-Object {
            ($_ -match '(^|/)\.env($|\.)' -and $_ -notmatch '\.env\.example$') -or
            ($_ -match '\.(pem|key|pfx|sql|dump|bak|tar|zip)$') -or
            ((Test-Path -LiteralPath $_) -and (Get-Item -LiteralPath $_ -Force).Length -gt 50MB)
        }
        if ($bahaya) {
            git reset -q
            Write-Host "DIBATALKAN, file berisiko: $($bahaya -join ', ')" -ForegroundColor Red
            Start-Sleep -Seconds 30
            continue
        }
        git commit -m "Auto sync $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    }

    # Kirim commit yang belum terkirim (termasuk saat internet sempat putus)
    if ([int](git rev-list --count origin/main..HEAD) -gt 0) {
        git push origin main
        if ($LASTEXITCODE -ne 0) {
            Write-Host "Push gagal, dicoba lagi." -ForegroundColor Yellow
            Start-Sleep -Seconds 20
        }
    }
}