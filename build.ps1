# Builds the installer and gives it a plain name.
# Tauri always names it Sigilpad_<version>_x64-setup.exe, and that cannot be changed in the config,
# so this copies it to Sigilpad.exe next to the original. Run: .\build.ps1   (add -SkipBuild to only copy)
param([switch]$SkipBuild)
Set-Location $PSScriptRoot
# Windows PowerShell 5.1 turns cargo's progress lines on stderr into errors, so they are not treated as fatal; the exit code is.
if (-not $SkipBuild) { cargo tauri build 2>&1 | Out-Host; if ($LASTEXITCODE -ne 0) { throw 'cargo tauri build failed' } }
$dir = Join-Path $PSScriptRoot 'src-tauri\target\release\bundle\nsis'
$setup = Get-ChildItem $dir -Filter 'Sigilpad_*_x64-setup.exe' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $setup) { throw "No installer found in $dir" }
Copy-Item $setup.FullName (Join-Path $dir 'Sigilpad.exe') -Force
Write-Host "Installer: $(Join-Path $dir 'Sigilpad.exe')  (from $($setup.Name))"
