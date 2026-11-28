# Writes the three winget manifest files for a Sigilpad release and checks them with `winget validate`.
#   .\winget\New-Manifest.ps1 -Version 0.2.3
# The installer must already be a public GitHub release asset named Sigilpad.exe on tag v<Version>.
# The output goes to winget\out\manifests\s\smanindokhan\Sigilpad\<Version>\, ready to copy into a
# fork of microsoft/winget-pkgs (or to submit with wingetcreate, see winget\README.md).
param(
    [Parameter(Mandatory)][string]$Version,
    [string]$Id = 'smanindokhan.Sigilpad',
    [string]$Repo = 'smanindokhan/sigilpad'
)
$ErrorActionPreference = 'Stop'
$publisher = $Id.Split('.')[0]
$name = $Id.Split('.')[1]
$tag = "v$Version"
$url = "https://github.com/$Repo/releases/download/$tag/Sigilpad.exe"
$tmp = Join-Path $env:TEMP "sigilpad-winget-$Version"
New-Item -ItemType Directory -Force $tmp | Out-Null
$exe = Join-Path $tmp 'Sigilpad.exe'

# Hash the file winget will download. A private repo cannot be fetched anonymously, so fall back to gh.
try { Invoke-WebRequest -Uri $url -OutFile $exe -UseBasicParsing }
catch {
    Write-Host "Public download failed ($($_.Exception.Message)); trying gh (needs access to the repo)."
    gh release download $tag --repo $Repo --pattern 'Sigilpad.exe' --dir $tmp --clobber
    if ($LASTEXITCODE -ne 0) { throw "Could not download $url" }
}
$sha = (Get-FileHash $exe -Algorithm SHA256).Hash.ToUpper()
$date = (gh release view $tag --repo $Repo --json publishedAt --jq '.publishedAt').Substring(0, 10)

$dir = Join-Path $PSScriptRoot "out\manifests\$($publisher.Substring(0,1).ToLower())\$publisher\$name\$Version"
New-Item -ItemType Directory -Force $dir | Out-Null
$schema = '1.6.0'

@"
# yaml-language-server: `$schema=https://aka.ms/winget-manifest.version.$schema.schema.json
PackageIdentifier: $Id
PackageVersion: $Version
DefaultLocale: en-US
ManifestType: version
ManifestVersion: $schema
"@ | Set-Content (Join-Path $dir "$Id.yaml") -Encoding utf8

@"
# yaml-language-server: `$schema=https://aka.ms/winget-manifest.installer.$schema.schema.json
PackageIdentifier: $Id
PackageVersion: $Version
InstallerType: nullsoft
Scope: user
InstallModes:
- interactive
- silent
- silentWithProgress
InstallerSwitches:
  Silent: /S
  SilentWithProgress: /S
UpgradeBehavior: install
ReleaseDate: $date
Installers:
- Architecture: x64
  InstallerUrl: $url
  InstallerSha256: $sha
  ProductCode: Sigilpad
  AppsAndFeaturesEntries:
  - DisplayName: Sigilpad
    Publisher: $publisher
    DisplayVersion: $Version
    ProductCode: Sigilpad
ManifestType: installer
ManifestVersion: $schema
"@ | Set-Content (Join-Path $dir "$Id.installer.yaml") -Encoding utf8

@"
# yaml-language-server: `$schema=https://aka.ms/winget-manifest.defaultLocale.$schema.schema.json
PackageIdentifier: $Id
PackageVersion: $Version
PackageLocale: en-US
Publisher: $publisher
PublisherUrl: https://github.com/smanindokhan
PublisherSupportUrl: https://github.com/$Repo/issues
PackageName: Sigilpad
PackageUrl: https://sigilpad.anindo.dev
License: MIT
LicenseUrl: https://github.com/$Repo/blob/main/LICENSE
Copyright: Copyright (c) 2026 smanindokhan
ShortDescription: A notes widget that lives on your desktop.
Description: Sigilpad is a small desktop notes widget for Windows, a dumping ground for rich text, code and checklists. It has tabs, tags, folders inside folders, a board, reminders and password-locked notes, and it keeps everything in one local file.
Moniker: sigilpad
Tags:
- desktop
- markdown
- notes
- sticky-notes
- widget
ReleaseNotesUrl: https://github.com/$Repo/releases/tag/$tag
ManifestType: defaultLocale
ManifestVersion: $schema
"@ | Set-Content (Join-Path $dir "$Id.locale.en-US.yaml") -Encoding utf8

Write-Host "Manifests written to $dir"
Write-Host "SHA256 $sha"
winget validate --manifest $dir
