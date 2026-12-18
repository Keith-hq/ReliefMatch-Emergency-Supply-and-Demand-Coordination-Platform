# 刘鸿铭控制台终端联调记录

## 范围

按黄奇的指示，将刘鸿铭的双语控制台作为唯一维护的前端，接入 `reliefmatch/` 的真实 API。用户要求通过终端打开应用并进行使用测试，因此验证只使用 PowerShell HTTP 请求和 Maven，没有使用浏览器或桌面操作。

本记录包含页面资源可访问性、三个演示角色的 API 操作流程、登出问题修复及构建测试结果。它不覆盖浏览器中的视觉布局、响应式排版或真实点击与键盘操作。

## 发现与修复

协调员、站点和供应商流程均能通过 bearer token 调用对应 API。联调时发现前端登出请求不带正文和 Content-Type，而 `AuthResource` 类级别仅消费 JSON。服务端因此返回 415。前端捕获了错误并清除了本地会话，服务端令牌仍有效。

`AuthResource.logout` 现在覆盖类级别的消费类型限制，允许无正文请求。`ApplicationEndToEndIT` 增加了无 Content-Type 登出及后续令牌失效断言。验证结果为登出返回 204，使用原令牌访问 `/auth/me` 返回 401。

第一次命令行探测还曾错误要求需求列表包含 `gap` 字段。接口 DTO 返回 `quantity` 和 `allocated`，前端从这两个字段计算缺口。这是探测脚本的错误断言，不是接口阻塞。按真实契约调整后，后续流程通过。

## 验证结果

本机 Compose 应用保持运行，入口为 `http://localhost:8080/reliefmatch/`。页面、`app.css`、`app.js`、`i18n.js` 和 `/api/health/ready` 均返回 HTTP 200。

PowerShell HTTP 联调用 `coord-demo`、`shelter-demo` 和 `supplier-demo` 完成了以下步骤。

- 三类账号登录、`/auth/me` 会话恢复及四类列表请求。
- 供应商不能创建需求，站点不能登记物资，两项均返回 403。
- 站点创建需求，供应商创建批次。
- 协调员读取 balanced 与 urgency-first 两种推荐结果，并选中本次新增的匹配对。
- 创建分配，状态从 `PENDING_DELIVERY` 依次更新为 `IN_TRANSIT` 和 `DELIVERED`。
- 核对站点看到需求已满足、供应商库存扣减、各角色看到分配状态更新。
- 三个角色收到 JMS 通知并将通知标为已读。
- 三个角色分别登出，登出后旧令牌均返回 401。

一次成功的手动流程创建了需求 `d5022c72-9a5d-4ee8-a86e-2d5286aaaf6e`、批次 `59f6c437-f7d0-44e5-9f7b-cad678a07568` 和分配 `08ce3614-73cd-47c5-9171-3a649df6fb97`。这些记录保留在本地演示数据库中。此前失败探测创建的未分配需求也被本次成功流程复用。Maven 集成流程在同一持久卷中追加了随机测试数据，未删除数据库卷。

运行 `node --check reliefmatch/src/main/webapp/app.js` 和 `node --test scripts/check-i18n.mjs`，脚本语法通过，三项中英文词条检查通过。

运行 `reliefmatch/scripts/verify.ps1 -DockerBuildKit 0`，12 项单元测试和 8 项集成测试全部通过，零失败、零错误、零跳过。集成测试包括 API 端到端 1 项、Artemis 2 项、Outbox 3 项和 PostgreSQL 2 项。定向复核 `ApplicationEndToEndIT` 也通过，包含新加的登出令牌撤销断言。

首次强制构建尝试拉取 `moby/buildkit:buildx-stable-1` 时，Docker Desktop 无法连接 Docker Hub。使用项目验证脚本的 `-DockerBuildKit 0` classic builder 后，镜像构建和完整测试通过。

## 阻塞项与范围限制

当前本地演示用户流程没有发现未解决的接口阻塞。协调员需求表单的目标组织仍固定为 `shelter-01`，适用于当前只有一个演示站点的数据集。

此次按用户要求使用终端验证，没有进行浏览器渲染检查。视觉布局、窄屏表现、真实表单提交交互及键盘可访问性仍未由本次验证确认。

根目录 GitHub Actions 仍构建并发布第一阶段 WAR。整合后的页面和 API 位于第二阶段 `reliefmatch/` WAR。将本地改动直接推到触发自动发布的 `master` 前，需要先完成发布目标切换，否则公开演示仍会发布没有控制台页面的根目录 WAR。

## 证据

- 实际改动见 `reliefmatch/src/main/webapp/`、`reliefmatch/src/main/java/org/reliefmatch/api/AuthResource.java` 和 `reliefmatch/src/test/java/org/reliefmatch/api/ApplicationEndToEndIT.java`。
- 构建测试报告由 `reliefmatch/target/surefire-reports/` 和 `reliefmatch/target/failsafe-reports/` 生成，目录受 Git 忽略规则排除。
- 当前记录将与实现一起提交。提交 ID 和 `git show` 变更快照随后补入根目录 `AI4SE.md`。
