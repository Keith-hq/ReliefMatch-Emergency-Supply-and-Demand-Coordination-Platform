# 正式契约、故障恢复与专项边界测试记录

日期：2026-12-18

## 正式契约

新增 `reliefmatch/openapi.yaml`，版本为 OpenAPI 3.0.3，覆盖健康检查、认证、需求、物资、推荐、分配和通知资源。契约记录当前 bearer session、统一错误体、角色范围、状态枚举、当前列表行为和通知最多 200 条的限制。新增 `OpenApiContractTest` 检查契约文件存在并包含全部实现资源和共享认证错误定义。

契约按当前实现定稿。分页、过滤、真实身份认证、未知投递状态和后续兼容版本仍需团队确认。

## 故障恢复配套

新增 `reliefmatch/scripts/outbox-recovery.ps1` 和 [消息恢复运行手册](../第二阶段消息恢复运行手册.md)。脚本支持列出 `FAILED` 事件，并要求 `-Acknowledge` 后才允许按事件标识重放单个失败事件。重放将状态改为 `PENDING`，清除租约并重置尝试次数。脚本不会修改分配、库存或通知数据。

新增 Outbox 集成测试验证失败事件重放 SQL，并在本地 Compose PostgreSQL 中执行了 `-ListFailed` 查询。现有 owner fencing、通知唯一约束和至少一次投递限制保留。死信、未知投递状态、自动告警和批量重放没有被未经确认地加入。

## 专项边界测试

- 推荐单元测试从 6 项增加到 10 项，新增到期日 0/49/50/51 天边界、距离 0/10/11 边界、超大整数汇总和重复标识/冲突对称距离输入。
- 推荐汇总数量改用 `long`，避免多个最大整数需求汇总时发生 `int` 溢出。
- Artemis 集成测试新增事务回滚后持久消息重投，并验证 `JMSRedelivered`。
- Outbox 集成测试从 2 项增加到 3 项，覆盖失败事件显式重放。
- 新增 WebApplicationException 错误映射，使 readiness 失败保持统一 JSON 错误体。

## 验证过程

第一次完整脚本运行在 Docker Desktop 拉取 `moby/buildkit:buildx-stable-1` 时因 HTTPS 连接失败而停止。随后使用 Docker classic builder 重试，新增参数为 `verify.ps1 -DockerBuildKit 0`。最终干净构建、Compose readiness 和完整 Maven 验证成功。

最终结果为 12 项单元测试和 8 项集成测试全部通过，零失败、零错误、零跳过。集成项包括 API 端到端 1 项、Artemis JMS 2 项、Outbox 3 项和 PostgreSQL 2 项。完整日志见 [contract-recovery-boundary-verify.log](2026-12-18-contract-recovery-boundary-verify.log)。

本轮没有运行真实慢发送者与 JMS/数据库跨资源进程崩溃时序测试，也没有实现死信、未知投递状态或自动租约续期。这些仍属于团队后续决策和专项环境测试范围。
