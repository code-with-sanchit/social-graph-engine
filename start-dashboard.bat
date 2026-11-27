@echo off
title Social Graph Engine - Dashboard Launcher
echo ===================================================
echo     SOCIAL GRAPH ENGINE - DASHBOARD LAUNCHER
echo ===================================================
echo.

echo [1/3] Compiling Java backend and API server...
javac ApiServer.java SocialGraph.java NetworkAlgorithms.java
if %errorlevel% neq 0 (
    echo [WARNING] Java compilation failed. Opening standalone dashboard in browser...
    start "" "%~dp0dashboard\index.html"
    pause
    exit /b
)

echo [2/3] Starting lightweight Java SE REST API Server (Port 8088)...
start "Social Graph Engine API Server" java ApiServer 8088

echo [3/3] Opening Professional Web Dashboard in your browser...
timeout /t 2 /nobreak >nul
start "" "http://localhost:8088/index.html"

echo.
echo ===================================================
echo   Dashboard running at: http://localhost:8088
echo   To stop the server, close the API Server window.
echo ===================================================
echo.
pause
