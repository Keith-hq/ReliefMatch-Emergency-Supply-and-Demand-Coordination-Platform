# 平台与物资接口设计

浏览器通过同源 HTTP 调用 `/api`。WildFly 运行一个 Jakarta EE 应用，JAX-RS 负责请求与响应，CDI 服务校验角色和组织归属，JPA 在 JTA 事务内读写 PostgreSQL。ActiveMQ Artemis 随 WildFly 启动，持久队列供分配事件的发送方和通知消费者接入。

```mermaid
flowchart LR
    Browser -->|JSON + JSESSIONID| API[JAX-RS]
    API --> Service[CDI services]
    Service -->|JPA / JTA| DB[(PostgreSQL)]
    Sender[Outbox sender] -.->|read committed events| DB
    Sender -.-> Queue[Artemis AllocationEvents]
    Queue -.-> Consumer[Notification consumer]
    Consumer -.-> DB
```

虚线标出由分配与通知模块接入的路径。数据库和消息日志分别使用独立卷。健康检查只读库存表并解析队列绑定，消息的实际收发另行验证。

## 接口协作

| 操作 | 输入 | 结果 |
| --- | --- | --- |
| `POST /api/auth/login` | `username`, `password` | 会话和 `username`, `role`, `organizationId` |
| `POST /api/auth/logout` | 当前会话 | 204，服务端销毁会话 |
| `POST /api/supplies` | `category`, `unit`, `quantity`, `region`, `expiryDate` | 201，批次详情，初始量与剩余量相同 |
| `GET /api/supplies` | `availableOnly`, `limit`, `offset` | 按 ID 升序的批次数组，默认 50 条，上限 100 条 |

演示账号由数据库预置。供方只能登记、查询本组织的库存，协调者可查看所有组织，受助点无库存访问权限。登录模块的交接点为服务端会话中的身份对象，物资服务只使用其中的角色和组织 ID。表 `organization` 与 `supply_batch` 通过 `organization_id` 关联。批次的类别和单位固定为 `WATER/BOX`、`FOOD/PACK`、`BLANKET/PIECE`，区域为 `NORTH`、`SOUTH`、`EAST`、`WEST`、`CENTRAL`。这些演示编码供团队评审。

登记时拒绝已过期日期。查询包含历史批次，`availableOnly=true` 仅返回到期日在当天及以后且有余量的记录。推荐服务还需按需求的类别、单位和区域距离筛选。确认分配时按需求、批次的顺序加行锁，重新核对余量和日期，在同一事务中处理库存、需求和 Outbox。批次版本字段为 `version`，由 JPA 管理。数据库限制剩余量在零与初始量之间。
