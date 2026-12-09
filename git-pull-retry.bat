@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul

REM ============================================
REM  git pull 自动重试脚本
REM  成功 -> 退出；失败 -> 一直重试
REM ============================================

:RETRY
echo.
echo [%date% %time%] 正在执行 git pull ...
git pull

if %errorlevel% equ 0 (
    echo [%date% %time%] git pull 成功，脚本退出。
    exit /b 0
)

echo [%date% %time%] git pull 失败（错误码 %errorlevel%），5 秒后重试...
timeout /t 5 /nobreak >nul
goto RETRY