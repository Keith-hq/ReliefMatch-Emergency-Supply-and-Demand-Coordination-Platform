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
$previousComposeProject = $env:COMPOSE_PROJECT_NAME
$previousReliefmatchHttpPort = $env:RELIEFMATCH_HTTP_PORT
$previousReliefmatchPostgresPort = $env:RELIEFMATCH_POSTGRES_PORT
$previousWarSource = $env:RELIEFMATCH_WAR_SOURCE
$previousDeploymentName = $env:RELIEFMATCH_DEPLOYMENT_NAME
$previousContextPath = $env:RELIEFMATCH_CONTEXT_PATH
Push-Location $projectRoot
try {
    if ($DockerBuildKit) { $env:DOCKER_BUILDKIT = $DockerBuildKit }
    $env:COMPOSE_PROJECT_NAME = "reliefmatch-verify-$PID-$(Get-Random)"
    $env:RELIEFMATCH_HTTP_PORT = '0'
    $env:RELIEFMATCH_POSTGRES_PORT = '0'
    & $maven -B clean verify
    if ($LASTEXITCODE -ne 0) { throw 'Maven build or unit tests failed.' }
    docker compose up -d --build --wait
    if ($LASTEXITCODE -ne 0) { throw 'Docker Compose could not start PostgreSQL and WildFly.' }
    $publishedAddress = (& docker compose port app 8080 | Select-Object -First 1)
    if ($LASTEXITCODE -ne 0) { throw 'Could not resolve the published WildFly port.' }
    $portMatch = [regex]::Match([string]$publishedAddress, ':(\d+)$')
    if (-not $portMatch.Success) { throw "Unexpected published WildFly address: $publishedAddress" }
    $appPort = $portMatch.Groups[1].Value
    $dockerHost = & docker context inspect --format '{{.Endpoints.docker.Host}}'
    if ($LASTEXITCODE -ne 0 -or -not $dockerHost) { throw 'Could not resolve the active Docker endpoint.' }
    if ($env:OS -eq 'Windows_NT' -and $dockerHost.StartsWith('npipe://')) {
        $dockerHost = 'npipe:////./pipe/docker_engine'
    }
    $env:DOCKER_HOST = $dockerHost
    & $maven -B "-Dreliefmatch.baseUrl=http://127.0.0.1:$appPort" -Pintegration-tests verify
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL/JMS/API integration tests failed.' }
    $reports = Get-ChildItem (Join-Path $projectRoot 'target\failsafe-reports') -Filter 'TEST-*.xml'
    if (-not $reports) { throw 'No integration test reports were generated.' }
    $skippedTests = 0
    foreach ($report in $reports) {
        [xml]$testSuite = Get-Content -LiteralPath $report.FullName
        $skippedTests += [int]$testSuite.testsuite.skipped
    }
    if ($skippedTests -ne 0) { throw "$skippedTests integration test(s) were skipped. Review target\failsafe-reports." }
    Write-Host 'Build, unit tests, and all integration tests passed with no skips.'
    $repositoryRoot = Split-Path -Parent $projectRoot
    $artifactDirectory = Join-Path $repositoryRoot 'target'
    New-Item -ItemType Directory -Path $artifactDirectory -Force | Out-Null
    $rootWar = Join-Path $projectRoot 'target\ROOT.war'
    Copy-Item -LiteralPath (Join-Path $projectRoot 'target\reliefmatch.war') -Destination $rootWar -Force
    Copy-Item -LiteralPath $rootWar -Destination (Join-Path $artifactDirectory 'ROOT.war') -Force
    $env:RELIEFMATCH_WAR_SOURCE = 'target/ROOT.war'
    $env:RELIEFMATCH_DEPLOYMENT_NAME = 'ROOT.war'
    $env:RELIEFMATCH_CONTEXT_PATH = ''
    docker compose up -d --build --force-recreate --wait app
    if ($LASTEXITCODE -ne 0) { throw 'WildFly could not deploy the verified artifact as ROOT.war.' }
    $publishedAddress = (& docker compose port app 8080 | Select-Object -First 1)
    if ($LASTEXITCODE -ne 0) { throw 'Could not resolve the root-context WildFly port.' }
    $portMatch = [regex]::Match([string]$publishedAddress, ':(\d+)$')
    if (-not $portMatch.Success) { throw "Unexpected root-context WildFly address: $publishedAddress" }
    $appPort = $portMatch.Groups[1].Value
    $rootHealth = Invoke-RestMethod -Uri "http://127.0.0.1:$appPort/api/health/ready" -TimeoutSec 10
    if ($rootHealth.status -ne 'UP') { throw 'The root-context deployment health check failed.' }
    Write-Host 'Verified the exact ROOT.war artifact at the demo root context.'
}
finally {
    docker compose down -v --remove-orphans
    if ($null -eq $previousDockerHost) { Remove-Item Env:DOCKER_HOST -ErrorAction SilentlyContinue }
    else { $env:DOCKER_HOST = $previousDockerHost }
    if ($null -eq $previousDockerBuildKit) { Remove-Item Env:DOCKER_BUILDKIT -ErrorAction SilentlyContinue }
    else { $env:DOCKER_BUILDKIT = $previousDockerBuildKit }
    if ($null -eq $previousComposeProject) { Remove-Item Env:COMPOSE_PROJECT_NAME -ErrorAction SilentlyContinue }
    else { $env:COMPOSE_PROJECT_NAME = $previousComposeProject }
    if ($null -eq $previousReliefmatchHttpPort) { Remove-Item Env:RELIEFMATCH_HTTP_PORT -ErrorAction SilentlyContinue }
    else { $env:RELIEFMATCH_HTTP_PORT = $previousReliefmatchHttpPort }
    if ($null -eq $previousReliefmatchPostgresPort) { Remove-Item Env:RELIEFMATCH_POSTGRES_PORT -ErrorAction SilentlyContinue }
    else { $env:RELIEFMATCH_POSTGRES_PORT = $previousReliefmatchPostgresPort }
    if ($null -eq $previousWarSource) { Remove-Item Env:RELIEFMATCH_WAR_SOURCE -ErrorAction SilentlyContinue }
    else { $env:RELIEFMATCH_WAR_SOURCE = $previousWarSource }
    if ($null -eq $previousDeploymentName) { Remove-Item Env:RELIEFMATCH_DEPLOYMENT_NAME -ErrorAction SilentlyContinue }
    else { $env:RELIEFMATCH_DEPLOYMENT_NAME = $previousDeploymentName }
    if ($null -eq $previousContextPath) { Remove-Item Env:RELIEFMATCH_CONTEXT_PATH -ErrorAction SilentlyContinue }
    else { $env:RELIEFMATCH_CONTEXT_PATH = $previousContextPath }
    Pop-Location
}
