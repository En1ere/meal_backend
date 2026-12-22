# Meal Planner — master-навигатор

Этот файл не дублирует подробные требования. Действующая продуктовая спецификация разделена по темам в `docs/product/`, а фактическая реализация определяется кодом, схемой, OpenAPI и тестами.

## Общие правила

- Неизвестные данные не подменяются нулями, безопасностью или успешным эффектом.
- Права, тариф, family/private scope, consent и актуальность версии проверяются непосредственно перед действием.
- Повторяемые команды используют idempotency key; неопределённый результат требует readback/reconciliation.
- Provider-bound функции работают fail closed и явно объясняют пользователю, что недоступно и какой следующий шаг возможен.
- Отзыв обязательного согласия блокирует зависимую функцию. Интерфейс предлагает открыть документ и согласиться, но не принимает согласие автоматически.
- Sensitive/private данные не становятся публичными из-за роли владельца семьи, подписки или административного интерфейса.
- Loading, empty, partial, stale, validation, conflict, offline, timeout, provider failure и recovery являются обязательными состояниями.

## Темы

- [Обзор и аккаунт](product/overview.md)
- [Семья и области данных](product/family.md)
- [Тарифы и подписки](product/subscriptions.md)
- [Запасы и продукты](product/inventory.md)
- [Рецепты и готовка](product/recipes.md)
- [Планирование и главная](product/planning-home.md)
- [Покупки, чеки и финансы](product/shopping-finance.md)
- [Питание и дневник](product/nutrition.md)
- [AI](product/ai.md)
- [Сообщество и модерация](product/community.md)
- [Коммуникации и поддержка](product/communications.md)
- [Offline](product/offline.md)
- [Администрирование](product/administration.md)
- [Медиа](product/media.md)
- [Инфраструктура и качество](product/quality-infrastructure.md)
- [Глоссарий](product/glossary.md)
- [Внешние ресурсы для production-запуска — единый актуальный список](product/external-resources.md)
- [Открытые production-вопросы](product/open-questions.md)

Экранные нормы находятся в `docs/product/screens-*.md`. Полная ручная проверка всего реализованного функционала, ролей, тарифов, API и corner cases — в [TESTs.md](TESTs.md).

## Юридический статус

Документы в [docs/legal](legal/README.md) являются draft и показываются с соответствующей пометкой. Публикация и production-запуск заблокированы, пока не заполнены реальные реквизиты, инфраструктурные данные и не выполнено юридическое утверждение.

## Production readiness

Внешние release gates и production-контур описаны в [DEPLOYMENT.md](DEPLOYMENT.md). Моки, подготовленная миграция и локальный прогон не заменяют приёмку production-интеграции.
