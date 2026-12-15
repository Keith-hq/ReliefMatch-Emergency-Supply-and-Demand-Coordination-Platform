$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$mavenCandidates = @(
    (Get-Command mvn.cmd -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1),
    (Join-Path $env:USERPROFILE '.m2\wrapper\dists\apache-maven-3.9.9\3477a4f1\bin\mvn.cmd')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
if (-not $mavenCandidates) { throw 'Maven 3.9.9 or later is required.' }
$maven = $mavenCandidates[0]
Push-Location $projectRoot
try {
    & $maven -B clean verify
    if ($LASTEXITCODE -ne 0) { throw 'Maven build or unit tests failed.' }
    docker compose up -d --build --wait
    if ($LASTEXITCODE -ne 0) { throw 'Docker Compose could not start PostgreSQL and WildFly.' }
    & $maven -B -Pintegration-tests verify
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL/JMS/API integration tests failed.' }
    Write-Host 'Build, unit tests, database/JMS container tests, and API end-to-end tests passed.'
}
finally {
    docker compose down --remove-orphans
    Pop-Location
}
