@echo off
echo ==============================================
echo  Pushing KEYRUSH Frontend...
echo ==============================================
cd /d "%~dp0frontend"
git push origin main

echo.
echo ==============================================
echo  Pushing KEYRUSH Backend...
echo ==============================================
cd /d "%~dp0backend"
git push origin main

echo.
echo ==============================================
echo  [DONE] Both Frontend and Backend pushed!
echo ==============================================
pause
