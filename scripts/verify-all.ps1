$ErrorActionPreference = "Stop"

Write-Host "=== 1. Blood Core (WSL2 Ubuntu-24.04) ==="
wsl -d Ubuntu-24.04 -u root -- bash -lc "cd /mnt/d/AgentTrace/crates/agenttrace-core && blood check && blood lint && blood test"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "=== 2. Dashboard (React + TypeScript) ==="
Push-Location "d:\AgentTrace\apps\dashboard"
npm run typecheck
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
npm test
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
Pop-Location

Write-Host "=== 3. Python SDK & OTLP Mapper ==="
python -m unittest discover -s "d:\AgentTrace\sdks\python\tests"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python -m unittest discover -s "d:\AgentTrace\integrations\opentelemetry"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "=== 4. Node SDK & CLI ==="
Push-Location "d:\AgentTrace\sdks\node"
npm test
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
Pop-Location

Push-Location "d:\AgentTrace\apps\cli"
npm test
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
Pop-Location

Write-Host "=== 5. API Contract Check ==="
node "d:\AgentTrace\scripts\check-api-contract.mjs"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "=== 6. HTTP Ingestion Boundary (WSL2 Ubuntu-24.04) ==="
wsl -d Ubuntu-24.04 -u root -- bash -lc "cd /mnt/d/AgentTrace && bash scripts/test-http-boundary.sh"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "ALL VERIFICATION SUITES PASSED."
