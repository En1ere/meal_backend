# Внешние ресурсы для production-запуска

Это единый актуальный перечень внешних ресурсов и организационных подтверждений, которые нельзя закрыть изменениями в репозиториях `meal_backend`, `meal_admin` и `meal_frontend`. При планировании запуска используйте этот файл вместо восстановления списка по журналам работ.

Актуальность: 22 декабря 2026 года. Source baseline: backend `0.0.314`, OpenAPI `0.0.73`, database schema `v45`, admin `0.0.171`, frontend workspace/application `0.0.58`/`0.0.275`.

## Обязательные подключения

1. **Транзакционная почта.** Выбрать SMTP-провайдера; выдать отдельные production credentials; подтвердить sender domain; настроить SPF, DKIM и DMARC; выдать signing secret для bounce/complaint webhook; утвердить suppression policy. Marketing-рассылки остаются default-off до отдельного согласования.
2. **Платежи и чеки.** Утвердить юрлицо, валюту, налоги, acquiring provider и ККТ; выдать sandbox/live merchant credentials и webhook signing keys; принять checkout, pending/decline/unknown, replay/out-of-order webhook, renewal, upgrade/downgrade, partial/full refund, receipt delivery и ledger reconciliation.
3. **Private object storage и CDN.** Выбрать S3-compatible provider, private buckets, регионы и retention; выдать runtime credentials; настроить KMS/key custody и CDN только для разрешённых derived/public объектов.
4. **Malware scanner.** Предоставить production endpoint/token, механизм обновления сигнатур и подтверждённую capacity; обеспечить доступ только к target-bound private objects. Timeout/unknown result обязан оставаться fail-closed.
5. **Web Push.** Создать production VAPID keys, определить key custody, TTL/urgency/topic policy и правила очистки revoked/expired endpoints; привязать ключи к точным HTTPS origins.
6. **Домены и edge.** Настроить DNS, TLS, CDN/reverse proxy, точные frontend/admin/API origins, CORS, security headers, CSP report endpoint и внешний production header/TLS probe.
7. **Secrets и deployment.** Подключить production secret manager или GitHub Environments, container registry и deployment target; secrets должны передаваться только file/root-owned boundaries и не попадать в Git, логи или клиентские bundles.
8. **Scheduler и workers.** Предоставить внешний scheduler/one-shot runner; по одному включить scheduled news, incidents, sanctions, email changes, exports, diary portions и retention tasks. Для каждого нужны shared lease/fencing, bounded concurrency, kill/restart и alert evidence.
9. **Offsite backup и recovery.** Выбрать внешнее зашифрованное хранилище, KMS/key custody и retention; утвердить RPO/RTO; предоставить пустую изолированную restore-площадку и принять полный restore drill schema v45.
10. **Production monitoring.** Подключить uptime probes и внешнюю доставку alerts для TLS, DB, disk, containers, queues, workers, provider budgets и webhook failures. Внутренние sanitized logs/metrics и admin projection уже реализованы.
11. **Юридические документы.** Утвердить оператора и merchant-реквизиты, юрисдикции и аудитории, consent rules, версии и даты действия документов, subprocessors, регионы/трансграничную передачу, retention, refund, deletion и legal-hold policies; принять live consent binding.
12. **Физическая приёмка.** Утвердить release browser matrix; выполнить проверки на физических iOS/Android устройствах и assistive technologies; провести production capacity/OOM/load drill и финальный сквозной ручной цикл.
13. **OCR — только если выбирается внешний provider.** Утвердить provider/region, лимиты файлов и стоимости, data minimization и retention. Локальная обработка также требует выделенной production capacity и scanner/storage gates.

## Намеренно отложено

- **AI provider.** Функционал ИИ остаётся выключенным и fail-closed. Production key, бюджет, регион/data controls и model evidence не требуются для запуска остального сервиса и оформляются отдельным решением.

## Правила ведения списка

- Новый внешний blocker добавляется только сюда и получает владельца/evidence во внешнем release-плане; копии списка в других спецификациях не создаются.
- Пункт удаляется только после provider/legal/operations evidence, а не после добавления конфигурационного флага или mock-ответа.
- Секреты, реальные endpoint-токены, provider payloads и персональные данные в этот файл не записываются.
- Машинный текущий статус сверяется командами `npm run ops:readiness` и `npm run legal:readiness` в backend, а также `npm run ops:readiness` во frontend.
