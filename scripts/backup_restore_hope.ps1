param (
  [Parameter(Mandatory = $true)]
  [ValidateSet("backup", "restore-local")]
  [string]$Mode,

  [string]$BackupDir = "./backups"
)

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"

if ($Mode -eq "backup") {
  $schemaFile = Join-Path $BackupDir "hope_schema_$timestamp.sql"
  $dataFile   = Join-Path $BackupDir "hope_data_$timestamp.sql"

  Write-Host "Exporting linked schema to $schemaFile..."
  supabase db dump --linked -f $schemaFile

  Write-Host "Exporting linked data to $dataFile..."
  supabase db dump --linked --data-only -f $dataFile

  Write-Host "Backup complete."
}
elseif ($Mode -eq "restore-local") {
  Write-Host "Resetting local database and applying all migrations..."
  supabase db reset
  Write-Host "Local restore verification complete."
}