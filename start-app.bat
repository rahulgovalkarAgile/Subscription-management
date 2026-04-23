@echo off
title SaaS Subscription Tracker
color 0A

echo ============================================
echo   SaaS Subscription Tracker
echo   Starting servers...
echo ============================================
echo.

cd /d "%~dp0"

:: Check if node_modules exists
if not exist "node_modules" (
    echo [!] node_modules not found. Installing dependencies...
    echo.
    call npm install
    echo.
)

:: Check if Prisma client is generated
if not exist "node_modules\.prisma\client" (
    echo [!] Prisma client not generated. Running prisma generate...
    echo.
    call npx prisma generate
    echo.
)

echo [✓] Frontend:  http://localhost:5173
echo [✓] Backend:   http://localhost:3001
echo.
echo Press Ctrl+C to stop both servers.
echo ============================================
echo.

:: Open browser after 3 seconds
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:5173"

:: Start both servers
call npm run dev
