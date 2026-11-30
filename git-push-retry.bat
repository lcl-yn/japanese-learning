@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

rem ===== 可修改参数 =====
set MAX_RETRY=0
set RETRY_DELAY=5
set REMOTE=origin
set BRANCH=
rem =====================

rem 未指定分支时自动获取当前分支
if "%BRANCH%"=="" (
    for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD 2^>nul') do set BRANCH=%%b
)
if "%BRANCH%"=="" (
    echo [ERROR] 无法获取当前分支，请手动设置 BRANCH 变量。
    exit /b 1
)

echo [INFO] 目标: %REMOTE%/%BRANCH%
echo [INFO] 开始尝试 git push ...

set /a COUNT=0

:RETRY
set /a COUNT+=1
echo.
echo ===== 第 !COUNT! 次尝试 =====

git push %REMOTE% %BRANCH%
if !errorlevel! equ 0 (
    echo.
    echo [SUCCESS] git push 成功，共尝试 !COUNT! 次。
    exit /b 0
)

echo [WARN] git push 失败，错误码: !errorlevel!

if %MAX_RETRY% gtr 0 if !COUNT! geq %MAX_RETRY% (
    echo [ERROR] 已达到最大重试次数 %MAX_RETRY%，退出。
    exit /b 1
)

echo [INFO] %RETRY_DELAY% 秒后重试...
timeout /t %RETRY_DELAY% /nobreak >nul
goto RETRY