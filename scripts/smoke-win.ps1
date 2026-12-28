# Installs the Windows installer silently, starts the installed app off-screen in a throwaway
# home folder, checks it saved its first board, then uninstalls it.
# Usage: pwsh scripts/smoke-win.ps1 release\Corkboard-Setup.exe
param([string]$Setup = 'release\Corkboard-Setup.exe')
$ErrorActionPreference = 'Stop'
function Fail($msg) { Write-Host "FAIL: $msg"; exit 1 }

$old = Join-Path $env:RUNNER_TEMP 'Corkboard-Setup-1.2.0.exe' # most people come from an earlier version
Invoke-WebRequest 'https://github.com/Kabramba/corkboard/releases/download/v1.2.0/Corkboard-Setup.exe' -OutFile $old
Start-Process -Wait -FilePath $old -ArgumentList '/S'
$app = "$env:LOCALAPPDATA\Programs\corkboard\Corkboard.exe"
if (-not (Test-Path $app)) { $app = (Get-ChildItem "$env:LOCALAPPDATA\Programs" -Recurse -Filter 'Corkboard.exe' | Select-Object -First 1).FullName }
if (-not $app -or (Get-Item $app).VersionInfo.ProductVersion -notlike '1.2.0*') { Fail '1.2.0 was not installed' }
Start-Process -Wait -FilePath $Setup -ArgumentList '/S'
$want = (Get-Content package.json -Raw | ConvertFrom-Json).version
$found = @(Get-ChildItem "$env:LOCALAPPDATA\Programs" -Recurse -Filter 'Corkboard.exe')
if ($found.Count -ne 1 -or $found[0].VersionInfo.ProductVersion -notlike "$want*") { Fail "updating from 1.2.0 left $($found.Count) copies, version $($found[0].VersionInfo.ProductVersion)" }
Write-Host "ok: updated from 1.2.0 to $want"
$exe = Get-ChildItem "$env:LOCALAPPDATA\Programs" -Recurse -Filter 'Corkboard.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $exe) { Fail 'Corkboard.exe was not installed' }
$dir = $exe.DirectoryName
Write-Host "installed to $dir"
$menu = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Corkboard.lnk"
if (-not (Test-Path $menu)) { Fail 'no Start menu shortcut' }
if (-not (Test-Path ([Environment]::GetFolderPath('Desktop') + '\Corkboard.lnk'))) { Fail 'no desktop shortcut' }
if (-not (Get-ChildItem 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall' | Where-Object { (Get-ItemProperty $_.PSPath).DisplayName -like 'Corkboard*' })) { Fail 'not listed in Installed apps' }

$realHome = $env:USERPROFILE
$home2 = Join-Path $env:RUNNER_TEMP ('cork-' + [guid]::NewGuid())
New-Item -ItemType Directory $home2 | Out-Null
$env:USERPROFILE = $home2; $env:CORK_USERDATA = "$home2\userdata"; $env:CORK_TEST = '1'
$board = "$home2\Corkboards\My Corkboard"
$p = Start-Process -FilePath $exe.FullName -PassThru -RedirectStandardOutput "$home2\out.log" -RedirectStandardError "$home2\err.log"
for ($i = 0; $i -lt 60 -and -not (Test-Path "$board\board.json"); $i++) { Start-Sleep 1 }
Start-Sleep 3
Get-Process Corkboard -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep 2
if (-not (Test-Path "$board\board.json")) { Get-Content "$home2\err.log" -Tail 30; Fail 'the app never saved a board' }
$n = (Get-Content "$board\board.json" -Raw | ConvertFrom-Json).S.items.Count
if ($n -ne 5 -or -not (Test-Path "$board\board.json.bak")) { Fail "unexpected board ($n pieces)" }
Write-Host "ok: installed app started and saved a board with $n pieces"

$env:CORK_BIN = $exe.FullName # diagrams, butter paper and presenting, in the app just installed
foreach ($c in 'v2', 'looks', 'trouble') { Write-Host "check-$c"; node "scripts/check-$c.mjs"; if ($LASTEXITCODE -ne 0) { Fail "check-$c" } }

$un = Get-ChildItem $dir -Filter 'Uninstall*.exe' | Select-Object -First 1
if (-not $un) { Fail 'no uninstaller' }
$env:USERPROFILE = $realHome
Start-Process -Wait -FilePath $un.FullName -ArgumentList '/S'
for ($i = 0; $i -lt 90 -and ((Test-Path $exe.FullName) -or (Test-Path $menu)); $i++) { Start-Sleep 1 } # the uninstaller finishes from a copy of itself
if (Test-Path $exe.FullName) { Fail 'uninstall left the app behind' }
if (Test-Path $menu) { Fail 'uninstall left the Start menu shortcut' }
if (-not (Test-Path "$board\board.json")) { Fail 'uninstall removed the board' }
Write-Host 'ok: uninstalled cleanly and the board was kept'
