@echo off
echo ========================================
echo RESTARTING NODE.JS SERVER FOR HASHTAGS
echo ========================================
echo.
echo This will restart the server with the updated code
echo that includes hashtags support.
echo.
cd /d "%~dp0"
echo Killing existing Node.js processes...
taskkill /F /IM node.exe 2>nul
timeout /t 2 /nobreak >nul
echo.
echo Starting server with hashtags support...
start "GMB Post Schedule Server" cmd /k "node index.js"
echo.
echo ========================================
echo SERVER RESTARTED!
echo ========================================
echo.
echo The server is now running with:
echo  - Hashtags column support (Column D)
echo  - Debug logging enabled
echo.
echo You can now:
echo  1. Refresh your browser (Ctrl+F5)
echo  2. Add/edit businesses with hashtags
echo  3. Hashtags will persist in Google Sheets!
echo.
pause
