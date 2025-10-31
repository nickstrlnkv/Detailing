@echo off
REM Batch скрипт для создания .env файла
REM Использование: create-env.bat

echo.
echo ====================================
echo   Создание .env файла для Docker
echo ====================================
echo.

REM Проверяем, существует ли уже .env
if exist .env (
    echo ВНИМАНИЕ: Файл .env уже существует!
    set /p overwrite="Перезаписать? (y/N): "
    if /i not "%overwrite%"=="y" (
        echo Отменено.
        pause
        exit /b
    )
)

REM Проверяем, существует ли .env.example
if exist .env.example (
    echo Найден .env.example, копирую...
    copy /Y .env.example .env >nul
    echo Файл .env создан из .env.example
) else (
    echo .env.example не найден, создаю .env с дефолтными значениями...
    (
        echo # PostgreSQL Configuration
        echo POSTGRES_PASSWORD=bmwtop123
        echo.
        echo # JWT Configuration
        echo JWT_SECRET_KEY=SuperSecretKey12345SuperSecretKey12345SuperSecretKey12345
        echo.
        echo # Activation Key
        echo ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
    ) > .env
    echo Файл .env создан с дефолтными значениями
)

echo.
echo ====================================
echo   Содержимое .env файла:
echo ====================================
type .env
echo ====================================
echo.
echo ВАЖНО ДЛЯ PRODUCTION:
echo Измените все значения на безопасные!
echo.
echo Готово! Теперь запустите:
echo   docker-compose up -d
echo.
pause
