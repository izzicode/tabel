# Tabel — панель управления умным домом

MVP веб-панели в стиле дашбордов @leo.automize: 3D-план дома с подсветкой,
сцены освещения, свет по комнатам, климат, шторы, охрана, камеры.

## Что использует оригинал

Судя по видео, это **не отдельное приложение**, а кастомный дашборд
**Home Assistant** (open source, бэкенд на Python, фронтенд на TypeScript/Lit):

- статусы «Indisponível» = стандартное `unavailable` из HA в португальской локализации;
- карточки и попапы — кастомные карточки HA (Bubble Card / Mushroom + card-mod),
  план — `picture-elements` с 3D-рендером дома и слоями подсветки поверх;
- на планшете открыт в киоск-режиме (Android-таблет, Fully Kiosk Browser или
  HA Companion App).

## Наш подход

Своё фронтенд-приложение (React + TypeScript + Vite), а бэкенд и железо —
**Home Assistant** через официальный WebSocket API (`home-assistant-js-websocket`).
Так мы получаем поддержку тысяч устройств (Zigbee, Wi-Fi реле, кондиционеры,
камеры) без своей интеграции с каждым, а UI полностью свой.

```
src/
  config/home.ts            — описание дома: комнаты, светильники (entity_id + точка на плане), сцены
  core/providers/demo.ts     — демо-бэкенд в памяти (работает без железа)
  core/providers/homeassistant.ts — подключение к реальному HA
  core/store.tsx             — состояние сущностей и вызов сервисов
  components/                — план дома, панели, камеры, комнаты, настройки
```

## Запуск

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # статическая сборка в dist/
```

По умолчанию — демо-режим. Для реального дома: шестерёнка → Home Assistant →
адрес сервера + long-lived token (HA: Профиль → Безопасность). Либо `.env.local`
по образцу `.env.example`. В `src/config/home.ts` замените `entity_id` на свои.

Если панель открыта не с того же адреса, что HA, добавьте её origin в
`http.cors_allowed_origins` в `configuration.yaml` Home Assistant.

## Дальше (планшет)

- PWA уже настроен (fullscreen, landscape) — можно «Добавить на экран» на iPad/Android.
- Следующий шаг: обернуть в Capacitor (Android/iPad), киоск-режим, автозапуск,
  wake-on-motion, локальное хранение токена.
- Заменить векторный план на 3D-рендер дома (`<image>` в SVG), глоу-слои остаются.
