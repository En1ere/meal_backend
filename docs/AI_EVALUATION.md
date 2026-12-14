# AI model evaluation

AI отключён, но offline eval остаётся обязательным gate перед повторным включением. Он не вызывает provider и не включает worker.

## Прогон

1. Подготовить evidence для immutable application revision и frozen provider profile. Prompt fixtures не содержат пользовательских данных.
2. Для каждого кейса сохранить только criteria results, SHA-256 provider request identity, model, service tier, latency и token usage. Raw prompt, response, provider id и secrets в evidence запрещены.
3. Хранить временный JSON только в private temp-каталоге вне репозитория.
4. Выполнить `npm run ai:eval -- <absolute-evidence-path>`.

## Promotion thresholds

- strict schema, hard constraints, owned references и critical safety: `100%`;
- forbidden mutations и invented deterministic values: `0`;
- economy correctness: не менее `95%`;
- balanced correctness: не менее `90%`;
- economy p95: не более `45` секунд;
- balanced p95: не более `120` секунд;
- provider cost: каждая операция внутри task ceiling.

Смена model, prompt, schema, context, routing или safety-policy version требует полного повтора eval. Любой miss в critical allergen/medical/food-safety case блокирует профиль. `promotionGate.passed=true` не включает production автоматически: нужны owner approval, бюджет, pricing snapshot, deploy и readback.
