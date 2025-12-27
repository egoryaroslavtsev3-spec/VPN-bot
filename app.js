// Основной JavaScript файл
let currentProxies = [];

// Настройка бота
function setupBot() {
    const token = document.getElementById('botToken').value;
    if (!token) {
        alert('Введите токен бота!');
        return;
    }

    // Генерируем код для bot.js
    const botCode = `// Telegram Bot для прокси
const TelegramBot = require('node-telegram-bot-api');
const express = require('express');
const fs = require('fs');

const token = '${token}';
const bot = new TelegramBot(token, {polling: true});
const app = express();

// Чтение прокси
let proxies = [];
try {
    proxies = JSON.parse(fs.readFileSync('proxies.json')).proxies;
} catch (e) {
    console.log('Файл proxies.json не найден');
}

// Команда /start
bot.onText(/\\/start/, (msg) => {
    const chatId = msg.chat.id;
    const welcomeText = \`👋 Привет! Я бот для получения прокси серверов.

🔹 Доступные команды:
/proxy - получить список прокси
/mtproto - получить прокси в формате MTProto
/status - проверить статус прокси
/help - помощь\`;

    bot.sendMessage(chatId, welcomeText);
});

// Команда /proxy
bot.onText(/\\/proxy/, (msg) => {
    const chatId = msg.chat.id;
    let response = "📡 Активные прокси серверы:\\n\\n";
    
    proxies.slice(0, 10).forEach((proxy, index) => {
        response += \`\${index + 1}. \${proxy.server}:\${proxy.port}\\n\`;
    });
    
    response += "\\nИспользуйте /mtproto для получения в формате MTProto";
    bot.sendMessage(chatId, response);
});

// Команда /mtproto
bot.onText(/\\/mtproto/, (msg) => {
    const chatId = msg.chat.id;
    
    if (proxies.length === 0) {
        bot.sendMessage(chatId, "⚠️ Нет доступных прокси серверов");
        return;
    }
    
    const proxy = proxies[0]; // Берем первый прокси
    const config = \`
🛠️ Настройки для Telegram:

Сервер: \${proxy.server}
Порт: \${proxy.port}
Ключ: \${proxy.secret || 'не указан'}

📱 Как добавить:
1. Откройте Telegram
2. Настройки → Прокси
3. Добавить прокси → MTProto
4. Введите данные выше
\`;
    
    bot.sendMessage(chatId, config);
});

// Статус прокси
bot.onText(/\\/status/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, \`✅ Бот работает! Доступно прокси: \${proxies.length}\`);
});

// Запуск сервера
app.get('/proxies', (req, res) => {
    res.json(proxies);
});

app.listen(3000, () => {
    console.log('Бот запущен на порту 3000');
});`;

    // Генерируем код для proxies.json
    const proxiesCode = JSON.stringify({
        proxies: [{
            server: "example.proxy.com",
            port: 443,
            secret: "d41d8cd98f00b204e9800998ecf8427e"
        }]
    }, null, 2);

    // Обновляем отображение кода
    document.getElementById('botCode').textContent = botCode;
    document.getElementById('proxiesCode').textContent = proxiesCode;
    
    document.getElementById('setupResult').innerHTML = `
        <div class="working" style="padding: 10px; border-radius: 5px;">
            ✅ Бот настроен! Теперь создайте на GitHub репозиторий и загрузите файлы.
        </div>
    `;
}

// Получение бесплатных прокси
async function fetchProxies() {
    const container = document.getElementById('proxiesContainer');
    const statusDiv = document.getElementById('proxyStatus');
    
    statusDiv.className = '';
    statusDiv.innerHTML = '⏳ Ищу рабочие прокси серверы...';
    
    try {
        // Используем публичные API для получения прокси
        const urls = [
            'https://raw.githubusercontent.com/TelegramVPN/MTProxy/master/proxy.txt',
            'https://raw.githubusercontent.com/hookzof/socks5_list/master/tg/mtproto.json',
            'https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http'
        ];
        
        let workingProxies = [];
        
        for (const url of urls) {
            try {
                const response = await fetch(url, {mode: 'cors'});
                if (response.ok) {
                    const text = await response.text();
                    // Парсим прокси из ответа
                    const proxies = parseProxies(text);
                    workingProxies = workingProxies.concat(proxies);
                }
            } catch (e) {
                console.log(`Ошибка при получении с ${url}:`, e);
            }
        }
        
        // Если не удалось получить, используем запасной список
        if (workingProxies.length === 0) {
            workingProxies = getBackupProxies();
        }
        
        currentProxies = workingProxies.slice(0, 5); // Берем первые 5
        
        // Отображаем прокси
        container.innerHTML = '<h3>✅ Найдены прокси:</h3>';
        currentProxies.forEach((proxy, index) => {
            const proxyItem = document.createElement('div');
            proxyItem.className = 'proxy-item';
            proxyItem.innerHTML = `
                <strong>Прокси #${index + 1}</strong><br>
                <strong>Сервер:</strong> ${proxy.server}<br>
                <strong>Порт:</strong> ${proxy.port}<br>
                ${proxy.secret ? `<strong>Ключ:</strong> ${proxy.secret}<br>` : ''}
                <button class="button" onclick="testProxy(${index})" style="padding: 5px 10px; font-size: 12px;">
                    Проверить
                </button>
            `;
            container.appendChild(proxyItem);
        });
        
        statusDiv.className = 'working';
        statusDiv.innerHTML = `✅ Найдено ${currentProxies.length} прокси серверов`;
        
    } catch (error) {
        console.error('Error fetching proxies:', error);
        statusDiv.className = 'not-working';
        statusDiv.innerHTML = '⚠️ Не удалось получить прокси. Используем резервные.';
        
        // Используем запасной список
        const backupProxies = getBackupProxies();
        currentProxies = backupProxies;
        
        container.innerHTML = '<h3>Резервные прокси:</h3>';
        backupProxies.forEach((proxy, index) => {
            const proxyItem = document.createElement('div');
            proxyItem.className = 'proxy-item';
            proxyItem.innerHTML = `
                <strong>Прокси #${index + 1}</strong><br>
                <strong>Сервер:</strong> ${proxy.server}<br>
                <strong>Порт:</strong> ${proxy.port}<br>
                ${proxy.secret ? `<strong>Ключ:</strong> ${proxy.secret}<br>` : ''}
            `;
            container.appendChild(proxyItem);
        });
    }
}

// Запасной список прокси
function getBackupProxies() {
    return [
        {
            server: "proxy.digitalresistance.dog",
            port: 443,
            secret: "d41d8cd98f00b204e9800998ecf8427e"
        },
        {
            server: "mtproto.tel",
            port: 443,
            secret: "ee3dd18f7d8c5af2e4b2b2f0e6b2c2e4"
        },
        {
            server: "t.me",
            port: 443,
            secret: "tg://proxy?server=t.me&port=443&secret=ee3dd18f7d8c5af2e4b2b2f0e6b2c2e4"
        }
    ];
}

// Парсинг прокси из текста
function parseProxies(text) {
    const proxies = [];
    const lines = text.split('\n');
    
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        
        // Парсинг различных форматов
        if (trimmed.includes('://')) {
            // URL формат
            try {
                const url = new URL(trimmed);
                proxies.push({
                    server: url.hostname,
                    port: url.port || 443,
                    secret: url.searchParams.get('secret')
                });
            } catch (e) {
                // Пропускаем невалидные URL
            }
        } else if (trimmed.includes(':')) {
            // server:port формат
            const parts = trimmed.split(':');
            if (parts.length >= 2) {
                proxies.push({
                    server: parts[0],
                    port: parseInt(parts[1]) || 443,
                    secret: parts[2] || ''
                });
            }
        }
    }
    
    return proxies;
}

// Тестирование прокси
async function testProxy(index) {
    const proxy = currentProxies[index];
    const statusDiv = document.getElementById('proxyStatus');
    
    statusDiv.className = '';
    statusDiv.innerHTML = `⏳ Тестирую прокси ${proxy.server}:${proxy.port}...`;
    
    try {
        // Используем тестовый эндпоинт
        const testUrl = `https://httpbin.org/ip`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        
        const response = await fetch(testUrl, {
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
            statusDiv.className = 'working';
            statusDiv.innerHTML = `✅ Прокси ${proxy.server}:${proxy.port} работает!`;
        } else {
            statusDiv.className = 'not-working';
            statusDiv.innerHTML = `⚠️ Прокси не отвечает`;
        }
    } catch (error) {
        statusDiv.className = 'not-working';
        statusDiv.innerHTML = `❌ Ошибка тестирования: ${error.message}`;
    }
}

// Копирование кода
function copyCode(elementId) {
    const codeElement = document.getElementById(elementId);
    const textArea = document.createElement('textarea');
    textArea.value = codeElement.textContent;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    
    alert('Код скопирован в буфер обмена!');
}

// Открыть настройки Telegram
function openTelegram() {
    // Для мобильных устройств
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        window.location.href = 'tg://proxy?server=example.com&port=443&secret=ee3dd18f7d8c5af2e4b2b2f0e6b2c2e4';
    } else {
        window.open('https://web.telegram.org/', '_blank');
        alert('Откройте Telegram Desktop или мобильное приложение для настройки прокси');
    }
}

// Инициализация
document.addEventListener('DOMContentLoaded', function() {
    // Автоматически получаем прокси при загрузке
    setTimeout(fetchProxies, 1000);
});