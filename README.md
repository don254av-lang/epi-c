# Бэкенд для игры «Не урони!» (epi-c)

Небольшой FastAPI + SQLite сервер, который работает рядом с Telegram-ботом:
- фиксирует каждого игрока по `tg_id` (с проверкой подписи `Telegram.WebApp.initData`);
- хранит игровой прогресс (`best_score`, `coins`, `skin`, `color`, `state_json`);
- записывает каждую игровую сессию в таблицу `sessions`;
- формирует таблицу лидеров за `day`, `week`, `month`, `year`.

## 1. Запуск рядом с ботом

```bash
pip install -r requirements.txt
export BOT_TOKEN="ТОКЕН_ВАШЕГО_БОТА"
export ALLOWED_ORIGINS="https://don254av-lang.github.io"
uvicorn server:app --host 0.0.0.0 --port 8080
```

Разместите сервер за HTTPS (Nginx / Caddy / Railway / Render) — Telegram Mini App требует `https://`.

## 2. Подключение в `index.html`

В объекте `CONFIG` укажите адрес вашего сервера:

```js
apiUrl: 'https://api.ваш-домен.ru',
```

После этого отправляйте:
- при старте игры / изменении магазина: `POST /api/game/sync`
- в конце каждой партии: `POST /api/game/score`
- для вкладки рейтинга: `GET /api/leaderboard?period=day|week|month|year&limit=20` (можно передать заголовок `X-Init-Data`, чтобы получить своё место в `me`).

## 3. Автоматические итоги в боте

Бот может раз в день/неделю/месяц/год запрашивать:
- `GET http://127.0.0.1:8080/api/leaderboard?period=day&limit=10`
- `period=week`, `period=month`, `period=year`

и публиковать итоги в чат/канал или рассылать игрокам.
