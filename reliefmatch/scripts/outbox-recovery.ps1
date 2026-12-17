param(
    [switch] $ListFailed,
    [string] $EventId,
    [switch] $Acknowledge
)
$ErrorActionPreference = 'Stop'

if ($ListFailed -and $EventId) { throw 'Use -ListFailed or -EventId, not both.' }
if (-not $ListFailed -and -not $EventId) { throw 'Specify -ListFailed or -EventId.' }
if ($EventId -and $EventId -notmatch '^[A-Za-z0-9_-]{1,80}$') { throw 'EventId contains unsupported characters.' }
if ($EventId -and -not $Acknowledge) {
    throw 'Replaying a failed event changes its retry budget. Repeat with -Acknowledge.'
}

$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location $projectRoot
try {
    if ($ListFailed) {
        & docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U reliefmatch -d reliefmatch -c @'
SELECT event_id,event_type,allocation_id,attempt_count,next_attempt_at,created_at
FROM outbox_event
WHERE status = 'FAILED'
ORDER BY created_at,event_id;
'@
        if ($LASTEXITCODE -ne 0) { throw 'Could not query failed Outbox events.' }
        return
    }

    $sql = @"
WITH updated AS (
    UPDATE outbox_event
       SET status = 'PENDING', attempt_count = 0,
           next_attempt_at = clock_timestamp(), lease_owner = NULL, lease_until = NULL
     WHERE event_id = :'event_id' AND status = 'FAILED'
     RETURNING event_id
)
SELECT COALESCE((SELECT event_id FROM updated), 'NOT_FOUND_OR_NOT_FAILED') AS result;
"@
    $result = & docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U reliefmatch -d reliefmatch -v event_id=$EventId -tA -c $sql
    if ($LASTEXITCODE -ne 0) { throw 'Could not replay the failed Outbox event.' }
    if (($result -join '').Trim() -ne $EventId) {
        throw "Event '$EventId' was not FAILED or does not exist."
    }
    Write-Host "Requeued failed Outbox event $EventId with a fresh retry budget."
}
finally {
    Pop-Location
}
