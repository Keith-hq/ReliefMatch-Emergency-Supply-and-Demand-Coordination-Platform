# Outbox 恢复与验证记录

日期：2026-12-17

## 审查结论

审查 `reliefmatch/src/main/java/org/reliefmatch/messaging/OutboxDispatcher.java` 时发现，认领逻辑只处理 `attempt_count < 8` 的事件。如果进程在第 8 次发送期间退出，租约过期后，该记录仍为 `SENDING`，却无法再次认领或转为终态。

修改后，`claim()` 在同一数据库事务中先将 `attempt_count >= 8` 且租约已过期或缺失的 `SENDING` 记录设为 `FAILED`，并清空租约字段。活动中的第 8 次发送仍保留租约。第 8 次之前过期的事件仍可按原逻辑重新认领。

新增 `OutboxDispatcherIT` 使用 PostgreSQL 16.6 Testcontainers 验证三个状态。已过期的第 8 次租约转为 `FAILED` 且租约字段清空；仍活动的第 8 次租约保持 `SENDING`；已过期的第 7 次租约保持可重试状态。

租约过期不能证明旧发送进程已经停止。若第 8 次发送超时而旧 worker 仍存活，记录可能先被标记为 `FAILED`，旧 worker 随后仍可能完成 JMS 发送。更早次数的过期租约被重新认领时，也可能出现两个 worker 并行发送。接收端通知表以 `(event_id, recipient_id)` 唯一约束防止重复写入，消费者使用 `ON CONFLICT DO NOTHING`。这不能自动修复旧 worker 晚到成功时 Outbox 状态仍为 `FAILED` 的情况，租约续期或 fencing 方案仍需评估。

## JMS 事务复核

另一个静态审查意见认为 `JmsNotificationPoller.poll()` 缺少显式 JMS `commit()`。检查代码中的 `@TransactionAttribute(REQUIRED)` 和 Jakarta Messaging 3.1 规范第 12.3 节后，确认其创建的 JMS session 参与活动 JTA 事务，传入的 session 模式参数被忽略。方法成功返回时由容器提交，异常时回滚。因此没有添加显式 `commit()`。规范来源为 [Jakarta Messaging 3.1 规范第 12.3 节](https://jakarta.ee/specifications/messaging/3.1/jakarta-messaging-spec-3.1.html)。

## 验证结果

运行前曾在未启动 Compose 应用时单独执行 Maven，`ApplicationEndToEndIT` 因连接 `localhost:8080` 失败。随后按 `reliefmatch/scripts/verify.ps1` 的顺序启动 Compose，再执行完整集成配置验证。

执行命令为 `mvn -B -Pintegration-tests verify`。本次成功运行共 7 项单元测试和 5 项集成测试，零失败、零错误、零跳过。集成测试包括 API 端到端 1 项、Artemis JMS 1 项、Outbox PostgreSQL 1 项和数据库结构 2 项。Maven 报告位于被 Git 忽略的 `reliefmatch/target/surefire-reports/` 与 `reliefmatch/target/failsafe-reports/`。

本次验证针对嵌套的 `reliefmatch/` 项目。仓库根目录 GitHub Actions 当前只构建和部署根项目 `ROOT.war`，因此该工作流不覆盖本次改动。

团队其他成员尚未对修复或测试进行独立审核。对应实现提交和脱敏变更快照将在提交后补入根目录 `AI4SE.md`。
