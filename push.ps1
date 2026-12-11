Write-Host "==============================================" -ForegroundColor Cyan
Write-Host " Pushing KEYRUSH Frontend to GitHub..." -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Push-Location "$PSScriptRoot\frontend"
git push -u origin main
Pop-Location

Write-Host "`n==============================================" -ForegroundColor Green
Write-Host " Pushing KEYRUSH Backend to GitHub..." -ForegroundColor Green
Write-Host "==============================================" -ForegroundColor Green
Push-Location "$PSScriptRoot\backend"
git push -u origin main
Pop-Location

Write-Host "`n==============================================" -ForegroundColor Yellow
Write-Host " [DONE] Both Frontend & Backend pushed successfully!" -ForegroundColor Yellow
Write-Host "==============================================" -ForegroundColor Yellow

