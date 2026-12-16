# 이 컴퓨터에서 하루 한 번 협회 공지를 모아 GitHub에 올린다.
# 윈도우 작업 스케줄러의 "청호FC 협회 공지 수집" 작업이 실행한다(수집 전용 폴더 C:\청호FC\assoc-bot 에서).
# 기록: 같은 폴더의 tools\assoc-local.log (최근 300줄만 유지)
$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8   # node가 내는 한글 기록이 깨지지 않게
$repo = Split-Path -Parent $PSScriptRoot
$log = Join-Path $PSScriptRoot 'assoc-local.log'
function Write-Log($m) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $m" | Out-File -Append -Encoding utf8 $log }
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
Set-Location $repo

$pull = git pull -q --rebase origin main 2>&1
if ($LASTEXITCODE -ne 0) { Write-Log "GitHub에서 최신본을 받지 못함: $pull"; exit 1 }

$out = & 'C:\Program Files\nodejs\node.exe' tools/assoc-feed.mjs 2>&1
$code = $LASTEXITCODE
Write-Log "수집: $(($out | Out-String).Trim())"
if ($code -ne 0) { exit 1 }

git diff --quiet -- assoc.json
if ($LASTEXITCODE -ne 0) {
  git add assoc.json
  git commit -q -m "협회 공지 목록 갱신"
  $push = git push -q origin main 2>&1
  if ($LASTEXITCODE -eq 0) { Write-Log "GitHub에 올림" } else { Write-Log "올리기 실패: $push"; exit 1 }
}

$lines = Get-Content $log -Encoding utf8
if ($lines.Count -gt 300) { $lines | Select-Object -Last 300 | Set-Content $log -Encoding utf8 }
