<#
.SYNOPSIS
  Securely configure GitHub Actions Repository Variables & Secrets for
  manacommunityapp/mana-community-automation without writing passwords or JWTs
  to disk or terminal history.

.DESCRIPTION
  Because dev access tokens expire after 15 minutes, this script saves
  email/password credentials as Repository Secrets so playwright-nightly.yml
  logs in fresh on every run. It also verifies each login and checks the
  user's communityId and role via /api/users/me before uploading secrets.

.EXAMPLE
  pwsh -File playwright/scripts/setup-qa-secrets.ps1
  powershell -ExecutionPolicy Bypass -File playwright\scripts\setup-qa-secrets.ps1 -TriggerNightly
#>
param(
  [string]$Repo = "manacommunityapp/mana-community-automation",
  [string]$ApiBase = "https://resident.dev.manacommunityhub.com",
  [switch]$TriggerNightly,
  [switch]$AlsoUploadTokens
)

$ErrorActionPreference = "Stop"
$ApiBase = $ApiBase.TrimEnd("/")

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  throw "GitHub CLI (gh) is required. Install it and run 'gh auth login' first."
}

function Read-PlainPassword {
  param([string]$Prompt)
  $sec = Read-Host -Prompt $Prompt -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

function Set-GhSecretStdin {
  param([string]$Name, [string]$Value)
  $Value | gh secret set $Name --repo $Repo
  if ($LASTEXITCODE -ne 0) { throw "Failed to set secret $Name" }
}

function Login-And-Verify {
  param([string]$Label, [string]$EmailSecret, [string]$PasswordSecret, [string]$TokenSecret)
  Write-Host ""
  Write-Host "=== $Label ===" -ForegroundColor Cyan
  $email = (Read-Host "Email for $Label").Trim()
  if (-not $email) { throw "Email is required for $Label" }
  $password = Read-PlainPassword "Password for $Label"
  if (-not $password) { throw "Password is required for $Label" }

  $body = @{ identifier = $email; password = $password } | ConvertTo-Json
  $res = Invoke-RestMethod -Method Post -Uri "$ApiBase/api/auth/login" -ContentType "application/json" -Body $body
  $data = if ($res.data) { $res.data } else { $res }
  $token = if ($data.token) { $data.token } else { $data.accessToken }
  if (-not $token) { throw "Login succeeded but no JWT was returned for $email" }

  $me = Invoke-RestMethod -Uri "$ApiBase/api/users/me" -Headers @{ Authorization = "Bearer $token" }
  $cid = $me.communityId
  $role = $me.role
  Write-Host "Verified: email=$($me.email) | role=$role | communityId=$cid | communityName=$($me.communityName)" -ForegroundColor Green

  Set-GhSecretStdin -Name $EmailSecret -Value $email
  Set-GhSecretStdin -Name $PasswordSecret -Value $password
  if ($AlsoUploadTokens -and $TokenSecret) {
    Set-GhSecretStdin -Name $TokenSecret -Value $token
  }
  return $cid
}

Write-Host "Configuring GitHub Actions settings on $Repo (API: $ApiBase)" -ForegroundColor Yellow

# 1. Verify and save the 3 QA accounts (credentials are piped directly to gh CLI)
$cidA = Login-And-Verify -Label "Community A test user" -EmailSecret "E2E_USER_A_EMAIL" -PasswordSecret "E2E_USER_A_PASSWORD" -TokenSecret "E2E_TOKEN_A"
$cidB = Login-And-Verify -Label "Community B test user" -EmailSecret "E2E_USER_B_EMAIL" -PasswordSecret "E2E_USER_B_PASSWORD" -TokenSecret "E2E_TOKEN_B"

if ($cidA -eq $cidB) {
  Write-Warning "Community A ($cidA) and Community B ($cidB) are identical! Isolation tests require two different communities."
}

$useAAsResident = (Read-Host "`nIs Community A test user a plain non-admin resident? (y/N)").Trim().ToLower()
if ($useAAsResident -eq "y") {
  Write-Host "Reusing Community A credentials? Please re-enter once to store E2E_RESIDENT_EMAIL/PASSWORD separately (keeps rotation clean)." -ForegroundColor DarkYellow
}
$null = Login-And-Verify -Label "Non-admin Resident user (must get 403 on admin endpoints)" -EmailSecret "E2E_RESIDENT_EMAIL" -PasswordSecret "E2E_RESIDENT_PASSWORD" -TokenSecret "E2E_RESIDENT_TOKEN"

# 2. Save non-secret Repository Variables
gh variable set E2E_LIVE_API_URL --repo $Repo --body $ApiBase
if ($cidA) { gh variable set E2E_COMMUNITY_A_ID --repo $Repo --body ([string]$cidA) }
if ($cidB) { gh variable set E2E_COMMUNITY_B_ID --repo $Repo --body ([string]$cidB) }

gh variable set SYNTHETIC_API_URL --repo $Repo --body $ApiBase
gh variable set SYNTHETIC_WEB_URL --repo $Repo --body $ApiBase
$extraPortals = @(
  "https://community-admin.dev.manacommunityhub.com",
  "https://platform.dev.manacommunityhub.com",
  "https://vendor.dev.manacommunityhub.com",
  "https://sports.dev.manacommunityhub.com",
  "https://health.dev.manacommunityhub.com",
  "https://partners.dev.manacommunityhub.com",
  "https://ops.dev.manacommunityhub.com",
  "https://workforce.dev.manacommunityhub.com",
  "https://education.dev.manacommunityhub.com"
) -join ","
gh variable set SYNTHETIC_EXTRA_URLS --repo $Repo --body $extraPortals

Write-Host "`nDone! All Repository Variables and Secrets updated." -ForegroundColor Green

if ($TriggerNightly) {
  Write-Host "Triggering Playwright Nightly Regression with require_live_api=true..." -ForegroundColor Cyan
  gh workflow run playwright-nightly.yml --repo $Repo -f require_live_api=true
}
