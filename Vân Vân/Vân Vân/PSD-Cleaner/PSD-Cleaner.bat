@echo off
chcp 65001 >nul 2>&1
title PSD Cleaner - Drag and Drop
color 0A

echo.
echo  ========================================
echo       PSD CLEANER - DRAG ^& DROP
echo   Giam dung luong PSD khong mat chat luong
echo  ========================================
echo.

if "%~1"=="" (
    echo  [!] Hay keo tha file PSD vao icon nay de bat dau!
    echo.
    echo  Hoac chay: PSD-Cleaner.bat "duong/dan/file.psd"
    echo.
    pause
    exit /b
)

set "SCRIPT=%~dp0scripts\psd_cleaner_standalone.py"

:loop
if "%~1"=="" goto done
echo  Processing: %~nx1
python "%SCRIPT%" "%~1"
echo.
shift
goto loop

:done
echo.
echo  ========================================
echo   Hoan tat! Nhan phim bat ky de dong...
echo  ========================================
pause >nul
