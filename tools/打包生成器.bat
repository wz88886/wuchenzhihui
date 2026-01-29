@echo off
chcp 65001 >nul
title 打包密钥生成器

echo ========================================
echo   无尘智绘密钥生成器 - 打包工具
echo ========================================
echo.

REM 检查Python是否安装
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到Python，请先安装Python 3.7或更高版本
    echo 下载地址: https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)

echo [1/4] 检查并安装依赖...
pip install -r requirements.txt -q

if errorlevel 1 (
    echo [错误] 依赖安装失败
    pause
    exit /b 1
)

echo [2/4] 清理旧的打包文件...
if exist build rmdir /s /q build
if exist dist rmdir /s /q dist
if exist *.spec del /q *.spec

echo [3/4] 开始打包（这可能需要几分钟）...
pyinstaller --onefile --windowed --name "无尘智绘密钥生成器" key_generator.py

if errorlevel 1 (
    echo [错误] 打包失败
    pause
    exit /b 1
)

echo [4/4] 清理临时文件...
if exist build rmdir /s /q build
if exist *.spec del /q *.spec

echo.
echo ========================================
echo   打包成功！
echo ========================================
echo.
echo 可执行文件位置: dist\无尘智绘密钥生成器.exe
echo.
echo 提示:
echo   1. 可执行文件在 dist 文件夹中
echo   2. 可以直接双击运行，不需要安装Python
echo   3. 可以复制到其他电脑使用
echo.
pause
