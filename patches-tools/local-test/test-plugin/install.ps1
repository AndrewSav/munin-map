<#
.SYNOPSIS
  Put the test helper plugin on the local test server, choose its kit, or take it off again.

.DESCRIPTION
  Builds TestPlugin.csproj (against the assemblies in the repo's libs/, which deploy.ps1 fills),
  copies MuninTestHelper.dll into the test server's plugins and the chosen kit to
  data/config/bepinex/test-kit.txt, then restarts the test server. deploy.ps1 leaves the plugin
  in place. A kit can be changed without a restart (-Kit with -NoRestart): it is read when given.

.EXAMPLE
  .\install.ps1                      # the portals kit
  .\install.ps1 -Kit combat          # kits\combat.txt
  .\install.ps1 -Kit combat -NoRestart
  .\install.ps1 -Remove              # plugin and kit off, then restart
#>
param([string]$Kit = "portals", [switch]$Remove, [switch]$NoRestart)
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$config = Join-Path $here "..\data\config\bepinex"
$plugins = Join-Path $config "plugins"

if ($Remove) {
  Remove-Item (Join-Path $plugins "MuninTestHelper.dll"), (Join-Path $config "test-kit.txt") -ErrorAction SilentlyContinue
  # the server copies plugins in as it starts but never deletes one, so take it out of the container too
  docker exec munin-test rm -f /opt/valheim/bepinex/BepInEx/plugins/MuninTestHelper.dll 2>$null
} else {
  $kitFile = Join-Path $here "kits\$Kit.txt"
  if (-not (Test-Path $kitFile)) { throw "no kit '$Kit' (kits: $((Get-ChildItem (Join-Path $here 'kits') -Filter *.txt).BaseName -join ', '))" }
  if (-not $NoRestart -or -not (Test-Path (Join-Path $plugins "MuninTestHelper.dll"))) {
    $log = dotnet build (Join-Path $here "TestPlugin.csproj") -c Release -v q 2>&1 | Out-String
    if ($LASTEXITCODE -ne 0) { Write-Host $log; throw "build failed (run deploy.ps1 once first: it fills libs/)" }
    New-Item -ItemType Directory -Force $plugins | Out-Null
    Copy-Item (Join-Path $here "bin\Release\net48\MuninTestHelper.dll") $plugins -Force
  }
  Copy-Item $kitFile (Join-Path $config "test-kit.txt") -Force
  Write-Host "kit: $Kit"
}
if (-not $NoRestart) {
  docker restart munin-test | Out-Null
  Write-Host "restarting the test server; it takes about a minute to accept players"
}
