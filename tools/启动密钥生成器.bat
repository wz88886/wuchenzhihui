@echo off
chcp 65001 >nul
title 无尘智绘密钥生成器

echo 正在启动密钥生成器...
echo.

REM 检查Python是否安装
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到Python，请先安装Python 3.6或更高版本
    echo 下载地址: https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)

REM 检查requests库是否安装
python -c "import requests" >nul 2>&1
if errorlevel 1 (
    echo [提示] 正在安装必要的依赖库...
    pip install requests
    if errorlevel 1 (
        echo [错误] 依赖库安装失败
        echo 请手动执行: pip install requests
        echo.
        pause
        exit /b 1
    )
)

REM 运行生成器
python key_generator.py

if errorlevel 1 (
    echo.
    echo [错误] 程序运行失败
    pause
)
