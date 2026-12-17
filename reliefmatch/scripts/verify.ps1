param(
    [ValidateSet('0', '1')]
    [string] $DockerBuildKit
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$mavenCandidates = @(
    (Get-Command mvn.cmd -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1),
    (Join-Path $env:USERPROFILE '.m2\wrapper\dists\apache-maven-3.9.9\3477a4f1\bin\mvn.cmd')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
if (-not $mavenCandidates) { throw 'Maven 3.9.9 or later is required.' }
$maven = $mavenCandidates | Select-Object -First 1
$previousDockerHost = $env:DOCKER_HOST
$previousDockerBuildKit = $env:DOCKER_BUILDKIT
Push-Location $projectRoot
try {
    if ($DockerBuildKit) { $env:DOCKER_BUILDKIT = $DockerBuildKit }
    & $maven -B clean verify
    if ($LASTEXITCODE -ne 0) { throw 'Maven build or unit tests failed.' }
    docker compose up -d --build --wait
    if ($LASTEXITCODE -ne 0) { throw 'Docker Compose could not start PostgreSQL and WildFly.' }
    $dockerHost = & docker context inspect --format '{{.Endpoints.docker.Host}}'
    if ($LASTEXITCODE -ne 0 -or -not $dockerHost) { throw 'Could not resolve the active Docker endpoint.' }
    if ($env:OS -eq 'Windows_NT' -and $dockerHost.StartsWith('npipe://')) {
        $dockerHost = 'npipe:////./pipe/docker_engine'
    }
    $env:DOCKER_HOST = $dockerHost
    & $maven -B -Pintegration-tests verify
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL/JMS/API integration tests failed.' }
    $reports = Get-ChildItem (Join-Path $projectRoot 'target\failsafe-reports') -Filter 'TEST-*.xml'
    if (-not $reports) { throw 'No integration test reports were generated.' }
    $skippedTests = 0
    foreach ($report in $reports) {
        [xml]$testSuite = Get-Content -LiteralPath $report.FullName
        $skippedTests += [int]$testSuite.testsuite.skipped
    }
    if ($skippedTests -eq 0) {
        Write-Host 'Build, unit tests, and all integration tests passed.'
    }
    else {
        Write-Warning "Build and executed tests passed. $skippedTests integration test(s) were skipped. Review target\failsafe-reports."
    }
}
finally {
    docker compose down --remove-orphans
    if ($null -eq $previousDockerHost) { Remove-Item Env:DOCKER_HOST -ErrorAction SilentlyContinue }
    else { $env:DOCKER_HOST = $previousDockerHost }
    if ($null -eq $previousDockerBuildKit) { Remove-Item Env:DOCKER_BUILDKIT -ErrorAction SilentlyContinue }
    else { $env:DOCKER_BUILDKIT = $previousDockerBuildKit }
    Pop-Location
}
