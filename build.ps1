# Builds the installer, gives it a plain name, and writes latest.json for the in-app updater.
# Tauri always names it Sigilpad_<version>_x64-setup.exe, and that cannot be changed in the config,
# so this copies it to Sigilpad.exe next to the original. Run: .\build.ps1   (add -SkipBuild to only copy)
#
# The build signs the installer with the updater key, which stays on this PC at ~\.tauri\sigilpad.key (never commit it,
# and back it up: without it, installed copies can no longer update). To use another key set TAURI_SIGNING_PRIVATE_KEY.
# Upload BOTH Sigilpad.exe and latest.json to the GitHub release, or the updater finds nothing.
param([switch]$SkipBuild, [string]$Notes = '')
Set-Location $PSScriptRoot
if (-not $env:TAURI_SIGNING_PRIVATE_KEY) { $env:TAURI_SIGNING_PRIVATE_KEY = Join-Path $HOME '.tauri\sigilpad.key' }
if ($null -eq $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD) { $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = '' }
# Windows PowerShell 5.1 turns cargo's progress lines on stderr into errors, so they are not treated as fatal; the exit code is.
if (-not $SkipBuild) { cargo tauri build 2>&1 | Out-Host; if ($LASTEXITCODE -ne 0) { throw 'cargo tauri build failed' } }
$dir = Join-Path $PSScriptRoot 'src-tauri\target\release\bundle\nsis'
$setup = Get-ChildItem $dir -Filter 'Sigilpad_*_x64-setup.exe' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $setup) { throw "No installer found in $dir" }
$exe = Join-Path $dir 'Sigilpad.exe'
Copy-Item $setup.FullName $exe -Force
Write-Host "Installer: $exe  (from $($setup.Name))"

# latest.json: the updater reads it from the latest release. The signature belongs to the installer's bytes, and the copy is identical.
$sig = "$($setup.FullName).sig"
if (-not (Test-Path $sig)) { throw "No $($setup.Name).sig next to the installer: is createUpdaterArtifacts on and the key readable?" }
$version = (Get-Content (Join-Path $PSScriptRoot 'src-tauri\tauri.conf.json') -Raw | ConvertFrom-Json).version
$latest = [ordered]@{
    version  = $version
    notes    = $Notes
    pub_date = (Get-Date).ToUniversalTime().ToString("yyyy-MM-dd'T'HH:mm:ss'Z'")
    platforms = [ordered]@{
        'windows-x86_64' = [ordered]@{
            signature = (Get-Content $sig -Raw).Trim()
            url       = "https://github.com/smanindokhan/sigilpad/releases/download/v$version/Sigilpad.exe"
        }
    }
}
$json = Join-Path $dir 'latest.json'
[IO.File]::WriteAllText($json, ($latest | ConvertTo-Json -Depth 5), (New-Object Text.UTF8Encoding($false)))
Write-Host "Updater file: $json  (version $version)"
