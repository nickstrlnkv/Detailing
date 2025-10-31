# PowerShell скрипт для создания .env файла
# Использование: .\create-env.ps1

Write-Host "🔧 Создание .env файла для Docker..." -ForegroundColor Cyan
Write-Host ""

# Проверяем, существует ли уже .env
if (Test-Path ".env") {
    Write-Host "⚠️  Файл .env уже существует!" -ForegroundColor Yellow
    $response = Read-Host "Перезаписать? (y/N)"
    if ($response -ne "y" -and $response -ne "Y") {
        Write-Host "❌ Отменено." -ForegroundColor Red
        exit
    }
}

# Проверяем, существует ли .env.example
if (Test-Path ".env.example") {
    Write-Host "✅ Найден .env.example, копирую..." -ForegroundColor Green
    Copy-Item .env.example .env -Force
    Write-Host "✅ Файл .env создан из .env.example" -ForegroundColor Green
} else {
    Write-Host "⚠️  .env.example не найден, создаю .env с дефолтными значениями..." -ForegroundColor Yellow
    
    $envContent = @"
# PostgreSQL Configuration
POSTGRES_PASSWORD=bmwtop123

# JWT Configuration
JWT_SECRET_KEY=SuperSecretKey12345SuperSecretKey12345SuperSecretKey12345

# Activation Key
ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
"@
    
    $envContent | Out-File -FilePath .env -Encoding UTF8 -NoNewline
    Write-Host "✅ Файл .env создан с дефолтными значениями" -ForegroundColor Green
}

Write-Host ""
Write-Host "📝 Содержимое .env файла:" -ForegroundColor Cyan
Write-Host "─────────────────────────────────────────" -ForegroundColor Gray
Get-Content .env | ForEach-Object {
    if ($_ -match "^#") {
        Write-Host $_ -ForegroundColor Gray
    } elseif ($_ -match "=") {
        $parts = $_ -split "=", 2
        Write-Host "$($parts[0])=" -NoNewline -ForegroundColor Green
        Write-Host $parts[1] -ForegroundColor Yellow
    } else {
        Write-Host $_
    }
}
Write-Host "─────────────────────────────────────────" -ForegroundColor Gray
Write-Host ""

Write-Host "⚠️  ВАЖНО ДЛЯ PRODUCTION:" -ForegroundColor Red
Write-Host "   Измените все значения на безопасные!" -ForegroundColor Yellow
Write-Host ""
Write-Host "✅ Готово! Теперь запустите:" -ForegroundColor Green
Write-Host "   docker-compose up -d" -ForegroundColor Cyan
Write-Host ""
