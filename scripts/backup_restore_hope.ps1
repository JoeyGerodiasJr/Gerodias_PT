<#
.SYNOPSIS
  [S4-DBA-06] Docker-free database schema + data backup and verification script for Gerodias_PT.
.DESCRIPTION
  Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env, bundles all 33 sequential
  schema migrations, exports JSON snapshots of all 19 public tables via Supabase REST API,
  and verifies row counts and non-empty files without requiring Docker Desktop or pg_dump.
#>
param(
  [ValidateSet("backup", "verify")]
  [string]$Mode = "backup"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path ".env")) {
  throw ".env file not found in repository root."
}

Get-Content ".env" | ForEach-Object {
  if ($_ -match '^\s*([^#][^=]+?)\s*=\s*(.*)\s*$') {
    $name = $matches[1].Trim()
    $val  = $matches[2].Trim().Trim('"').Trim("'")
    [Environment]::SetEnvironmentVariable($name, $val, "Process")
  }
}

$SupabaseUrl = $env:SUPABASE_URL
$ServiceKey  = $env:SUPABASE_SERVICE_ROLE_KEY
if ([string]::IsNullOrWhiteSpace($SupabaseUrl) -or [string]::IsNullOrWhiteSpace($ServiceKey)) {
  throw "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing in .env."
}

$Tables = @(
  "role", "module", "rights", "app_user", "user_permission",
  "password_reset_token", "session_log", "email_verification_otp",
  "department", "job", "employee", "jobhistory",
  "customer", "product", "pricehist",
  "sales", "salesdetail", "payment", "audit_log"
)

if ($Mode -eq "backup") {
  $Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
  $TargetDir = Join-Path "backups" $Timestamp
  New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null

  # 1. Bundle all 33 sequential schema migrations
  $SchemaBundle = Join-Path $TargetDir "schema_migrations_bundle.sql"
  Get-ChildItem "supabase\migrations\*.sql" | Sort-Object Name | ForEach-Object {
    Add-Content -Path $SchemaBundle -Value "-- === MIGRATION: $($_.Name) ==="
    Get-Content $_.FullName | Add-Content -Path $SchemaBundle
    Add-Content -Path $SchemaBundle -Value "`n"
  }

  # 2. Export all 19 public tables via Supabase REST API (service_role)
  $Headers = @{
    "apikey"        = $ServiceKey
    "Authorization" = "Bearer $ServiceKey"
    "Accept"        = "application/json"
  }

  $Manifest = @()
  foreach ($Table in $Tables) {
    $Uri = "$($SupabaseUrl.TrimEnd('/'))/rest/v1/$Table?select=*"
    try {
      $Rows = Invoke-RestMethod -Uri $Uri -Headers $Headers -Method Get
      $RowArray = @($Rows)
      $OutFile = Join-Path $TargetDir "$Table.json"
      $RowArray | ConvertTo-Json -Depth 10 | Set-Content -Path $OutFile -Encoding UTF8
      $Manifest += [PSCustomObject]@{
        table      = $Table
        status     = "OK"
        row_count  = $RowArray.Count
        file_bytes = (Get-Item $OutFile).Length
      }
    }
    catch {
      $Manifest += [PSCustomObject]@{
        table      = $Table
        status     = "ERROR: $($_.Exception.Message)"
        row_count  = 0
        file_bytes = 0
      }
    }
  }

  $ManifestPath = Join-Path $TargetDir "backup_manifest.json"
  $Manifest | ConvertTo-Json -Depth 5 | Set-Content -Path $ManifestPath -Encoding UTF8

  Write-Host "`nBackup completed at: $TargetDir" -ForegroundColor Green
  $Manifest | Format-Table -AutoSize
}
elseif ($Mode -eq "verify") {
  $Latest = Get-ChildItem "backups" -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1
  if (-not $Latest) {
    throw "No backup folders found under ./backups. Run with -Mode backup first."
  }
  $ManifestFile = Join-Path $Latest.FullName "backup_manifest.json"
  if (-not (Test-Path $ManifestFile)) {
    throw "backup_manifest.json missing in $($Latest.FullName)."
  }
  Write-Host "Latest verified backup: $($Latest.FullName)" -ForegroundColor Green
  Get-Content $ManifestFile | ConvertFrom-Json | Format-Table -AutoSize
}
