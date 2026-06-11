@echo off
echo ========================================
echo SERVER RESTART REQUIRED (Supabase Removal)
echo ========================================
echo.
echo I have updated the server code to handle file uploads locally.
echo To remove Supabase completely, we need to restart the server
echo so it picks up the new 'multer' configuration.
echo.
cd /d "%~dp0"
echo Killing existing Node.js processes...
taskkill /F /IM node.exe 2>nul
timeout /t 2 /nobreak >nul
echo.
echo Starting updated server...
start "GMB Post Schedule Server" cmd /k "node index.js"
echo.
echo ========================================
echo SERVER RESTARTED!
echo ========================================
echo.
echo Now:
echo  1. Backend serves /api/upload
echo  2. Frontend sends images to /api/upload
echo  3. Supabase is no longer needed!
echo.
pause
