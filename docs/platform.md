# 平台与物资接口设计

双语工作台在演示服务器使用 `/api`，本地 Compose 使用 `/reliefmatch/api`。第一阶段库存服务在仓库根目录独立启动，使用自己的数据库。下文的四账号、分页和库存规则适用于本地第一阶段服务。业务流程见[业务接口契约](../reliefmatch/openapi.yaml)。

```mermaid
flowchart LR
    Browser[双语工作台] -->|Bearer| Business[业务 API]
    Business -->|JDBC 事务| Coordination[(coordination)]
    Coordination --> Outbox[Outbox 轮询]
    Outbox --> Queue[Artemis ReliefMatchEvents]
    Queue --> Consumer[通知消费者]
    Consumer --> Coordination
    Client[库存接口客户端] -->|JSESSIONID| Inventory[库存 API]
    Inventory -->|JPA / JTA| Stock[(reliefmatch)]
    Inventory -->|健康检查| Probe[Artemis AllocationEvents]
```

## 接口协作

| 操作 | 输入 | 结果 |
| --- | --- | --- |
| `POST /api/auth/login` | `username`, `password` | 会话和 `username`, `role`, `organizationId` |
| `POST /api/auth/logout` | 当前会话 | 204，服务端销毁会话 |
| `POST /api/supplies` | `category`, `unit`, `quantity`, `region`, `expiryDate` | 201，批次详情，初始量与剩余量相同 |
| `GET /api/supplies` | `availableOnly`, `limit`, `offset` | 按 ID 升序的批次数组，默认 50 条，上限 100 条 |

演示账号由数据库预置。供方只能登记、查询本组织的库存，协调者可查看所有组织，受助点无库存访问权限。登录模块的交接点为服务端会话中的身份对象，物资服务只使用其中的角色和组织 ID。表 `organization` 与 `supply_batch` 通过 `organization_id` 关联。批次的类别和单位固定为 `WATER/BOX`、`FOOD/PACK`、`BLANKET/PIECE`，区域为 `NORTH`、`SOUTH`、`EAST`、`WEST`、`CENTRAL`。这些演示编码供团队评审。

登记时拒绝已过期日期。查询包含历史批次，`availableOnly=true` 仅返回到期日在当天及以后且有余量的记录。推荐服务还需按需求的类别、单位和区域距离筛选。确认分配时按需求、批次的顺序加行锁，重新核对余量和日期，在同一事务中处理库存、需求和 Outbox。批次版本字段为 `version`，由 JPA 管理。数据库限制剩余量在零与初始量之间。
