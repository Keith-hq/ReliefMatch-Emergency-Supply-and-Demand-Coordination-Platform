# Outbox 慢发送者与 fencing 验证记录

日期：2026-12-17

## 评估结论

`lease_owner` 每次认领都会生成新的 UUID，已经承担数据库 fencing token 的作用。旧 worker 在记录被重新认领后，因 owner 不匹配，不能执行 `markSent` 或 `markFailure`。

此前仍存在一个时间窗口。租约已经过期，但记录尚未被新 worker 认领时，旧 worker 仍可能使用原 owner 写回状态。现已将完成更新限制为 `event_id`、`lease_owner` 匹配且 `lease_until > clock_timestamp()`。租约过期后，迟到的旧 worker 更新影响行数为零，记录留给后续认领或终态回收处理。认领和终态回收也使用数据库实时时钟检查租约。

## 慢发送者的状态差异

fencing 只能阻止旧 worker 改写数据库，不能撤回已经发送给 JMS broker 的消息。如果旧 worker 的发送已经成功，但在状态更新前租约过期或进程退出，事件可能被再次发送。消费者通过 `notification(event_id, recipient_id)` 唯一约束和 `ON CONFLICT DO NOTHING` 吸收重复通知写入。

第 8 次发送的租约过期后，事件会进入 `FAILED`。这表示重试次数耗尽且应用没有确认状态更新成功，不等同于能够证明 broker 没有收到消息。若业务需要区分“未发送”和“投递结果未知”，需要团队决定新增状态、人工核对或重放流程。

## 租约续期评估

当前 JMS `send` 是同步调用。直接在 EJB 中创建心跳线程会引入容器线程管理、取消和故障恢复问题。通过调度任务续租可以减少正常慢发送被误回收的概率，但无法消除 JMS 发送与数据库状态更新之间的崩溃窗口，也会延长 worker 故障后的恢复时间。因此本次保留 30 秒租约和短批次认领，不引入未经团队确认的续租线程或新的业务状态。

## 实现与测试

修改文件为 `reliefmatch/src/main/java/org/reliefmatch/messaging/OutboxDispatcher.java` 和 `reliefmatch/src/test/java/org/reliefmatch/messaging/OutboxDispatcherIT.java`。新增测试模拟旧 owner、已替换 owner 和已过期租约，验证旧 owner 的 `markSent`、`markFailure` 均返回 0，当前 owner 可以正常完成状态更新。已有测试继续验证第 8 次过期租约转为 `FAILED`，以及活动租约和第 7 次过期租约保持原状态。

按 `reliefmatch/scripts/verify.ps1` 完整运行，7 项单元测试和 6 项集成测试全部通过，零失败、零错误、零跳过。集成项包括 API 端到端 1 项、Artemis JMS 1 项、Outbox 2 项和数据库结构 2 项。完整日志见 [lease-fencing-verify.log](2026-12-17-lease-fencing-verify.log)。本次验证针对 `reliefmatch/`，根目录 GitHub Actions 不覆盖该子项目。

提交后触发的 [GitHub Actions 运行 50095201718](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50095201718) 中，根项目验证、制品检查均通过，演示服务器部署步骤失败。公开运行和任务元数据没有提供该部署步骤的具体失败原因。这是远程部署环境状态，不能作为本地 `reliefmatch/` fencing 实现或测试失败的证据。

实现提交为 `533c4b5b1f00f969f98f75c8cd5c799e56041760f51f3a205338c55172cae7a3`，变更快照见 [533c4b5.patch](../commits/533c4b5.patch)。团队其他成员尚未对本次代码和方案进行独立审核。后续需要团队确认是否引入未知投递状态、人工重放或容器托管的续租机制。
