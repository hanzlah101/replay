# Installs Replay on Windows, from PowerShell:
#   irm __SITE__/install.ps1 | iex
#
# Served by src/routes/install[.]ps1.ts, which fills in the site address. The
# installer comes from the site's /download/windows route, which redirects to
# the latest GitHub Release.
#
# The installer isn't code-signed, so one downloaded in a browser gets
# SmartScreen's "Windows protected your PC". SmartScreen only checks files
# marked as downloaded from the internet; this one is unmarked, so it runs
# straight away.

$ErrorActionPreference = 'Stop'
# Windows PowerShell 5.1 downloads far slower while it draws progress.
$ProgressPreference = 'SilentlyContinue'

# throw, not exit: run through iex, exit would close the user's window.
if (-not [Environment]::Is64BitOperatingSystem) {
  throw 'Replay needs 64-bit Windows 10 or 11.'
}

$installer = Join-Path $env:TEMP 'Replay-setup.exe'

Write-Host 'Downloading Replay...'
try {
  Invoke-WebRequest -Uri '__SITE__/download/windows' -OutFile $installer -UseBasicParsing
} catch {
  throw "Couldn't download Replay. Check your connection and try again."
}
Unblock-File -Path $installer

Write-Host 'Opening the installer...'
Start-Process -FilePath $installer -Wait
Remove-Item -Path $installer -Force -ErrorAction SilentlyContinue
Write-Host 'Done. Open Replay from the Start menu.'
