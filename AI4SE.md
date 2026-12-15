# AI4SE 项目过程记录

本文件记录 AI 在本项目各阶段的实际贡献、关键交互、团队决定、验证情况和证据。统一记录要求见 [AGNET.md](AGNET.md)。项目结束时，团队将依据本文件和实际证据整理英文项目报告中的 AI4SE 章节。

## 需求分析

### 2026-12-14｜阅读作业要求并确定项目选题

- **目标**：根据课程作业要求提出有创新性、可以不限于校园场景的项目候选，标明各候选所涉及的工程亮点，并确定项目方向。
- **工具或模型**：Codex。具体模型标识未在本次记录中确认。
- **关键交互，按时间顺序**：
  1. 用户要求阅读任务要求，给出具有创新性的项目候选，并注明文档中提及的工程亮点。
  2. AI 阅读工作区中的作业说明 PDF，提取 Jakarta EE 多层应用、至少三项工程亮点、全项目 AI4SE 记录及展示和提交要求，提出五个候选。回复摘要包括食物临期分配、维修与备件协作、家庭照护交接、灾害应急物资匹配、知识可信度追踪。
  3. 用户明确选择第 4 个候选，即灾害应急物资与需求匹配平台，并要求生成后续合作使用的项目指导方案。
  4. AI 据此整理项目定位、模拟场景边界、功能、架构、工程亮点、测试和交付方案，并生成项目指导文档。
- **AI 贡献与产出**：归纳作业要求、构思并比较候选、整理所选项目的初始方案。现有产出为 [项目指导方案.md](项目指导方案.md)。
- **决定及原因**：用户明确选择第 4 个候选。用户未说明选择原因，不能据此推断团队已经认可某些评价或完成集体讨论。指导文档中的具体业务规则、技术方案和推荐权重是 AI 提出的初始设计，后续仍需在实施中验证和按需调整。
- **审查与验证**：AI 实际读取了工作区中的作业说明，并根据提取文本核对了基础要求；用户通过后续指示明确选定项目。尚无记录表明团队已完成对全部需求、架构或推荐规则的正式评审，也尚无项目实现或测试结果可供验证。
- **证据与提交**：作业原文为 [AY202627S1-CST3492-Assignment-B_translated.pdf](AY202627S1-CST3492-Assignment-B_translated.pdf)；方案见 [项目指导方案.md](项目指导方案.md)；本条所依据的关键交互记录于当前对话。包含选题方案的首次提交为 `b8e137c0894f5a3053853859a5a362f834710c44960d3c7e0f6d581c2723dc8f`，提交变更见 [b8e137c.patch](docs/ai4se/commits/b8e137c.patch)。
- **待办**：团队审查选题对应的需求和验收标准。

## 设计与规划

### 2026-12-15｜平台环境与物资接口设计

- **目标与交互**　用户提供课程仓库并确认自己对应的分工，随后指示“推进这个任务”。Codex（GPT-6）读取作业任务书、项目指导方案、分工表与 AI4SE 规约，提出先打通应用、数据库、消息环境和物资接口。
- **设计与决定**　依据团队的 Jakarta EE 技术方案选择 WildFly 完整配置，使用内置 Artemis 和独立 PostgreSQL。应用从服务端会话读取组织归属。演示账号、区域与单位编码由 AI 提议，待团队评审。
- **验证与证据**　核对 F03、F10 和接口约定，记录于 [平台设计](docs/platform.md)。工程骨架见 [94832923a235ddec3a1d167a35a5bda7bcc0a34d79fba621cdc76b6121aeadb5](docs/ai4se/commits/9483292.patch)，消息卷、健康检查和 OpenAPI 配置见 [f647ed9b9614cbf46c7ca325df19e0adbfea2dffb5d89cd3c76c1db6b7d519f4](docs/ai4se/commits/f647ed9.patch)。

## 实施

### 2026-12-15｜物资登记、库存查询与演示会话

- **目标与交互**　延续平台设计阶段的任务。Codex（GPT-6）实现受组织范围约束的批次登记与查询，提供供方、协调者、受助点角色的演示会话，生成 OpenAPI 接口说明。
- **产出与验证**　[物资模块](src/main/java/org/reliefmatch/supply)、[会话模块](src/main/java/org/reliefmatch/auth)、[数据库定义](deploy/init.sql)与 [README](README.md)。首次启动发现消息卷目录权限与资源注入问题，调整后两个容器均通过健康检查。对空请求、错误 JSON 和数组的实测发现 500 响应，统一解析后复测为 400。
- **决定与证据**　用户要求使用独立分支并提交一个 PR 供队友评审。模块实现见 [6c8a54d562ab0954c9fc44f989131cb0b1f6e85f8b61f44a8fdd6ec6ad3f17a1](docs/ai4se/commits/6c8a54d.patch)。正式认证接入、接口编码和实现细节待团队评审。

## 测试与评审

### 2026-12-15｜数据库、消息与 HTTP 集成验证

- **目标与交互**　用户要求减少本机负载，并指定可用的外部服务器。Codex（GPT-6）停止本次本地容器，在远端隔离目录中使用独立凭据运行 Java 21、WildFly 与 PostgreSQL。远端采用原生进程，Compose 流水线另行验证。
- **结果与证据**　25 个单元测试通过。实测角色与组织隔离、库存约束、并发登记、JMS 收发、重启持久化和数据库恢复。见 [验证记录](docs/ai4se/evidence/platform-checks.md)、[集成脚本](scripts/integration.sh) 和 [9e062b9769f353154fed6138fe91e0b0b835584f8a3a90f35aadd6b94012279f](docs/ai4se/commits/9e062b9.patch)。
- **决定与待办**　用户授权发起评审，尚待队友审查代码及测试。分配并发控制、Outbox 重试、通知幂等及完整界面联调由相关模块接入后验证。

## 交付

### 2026-12-14｜关联项目 GitHub 仓库

- **目标**：将当前项目工作区与用户指定的 GitHub 仓库关联并同步。
- **工具或模型**：Codex。具体模型标识未在本次记录中确认。
- **关键交互**：用户提供 GitHub 仓库地址并要求关联当前工作区。AI 检查后发现当前工作区尚未初始化为 Git 仓库，远端仓库公开且尚无提交，随后准备初始化仓库并同步文件。
- **AI 贡献与产出**：检查本地 Git 状态与远程引用，初始化仓库并处理首次同步中发现的对象格式不一致。远程使用 SHA-256，最初建立的 SHA-1 Git 历史保留在本地备份中。
- **团队决定及原因**：用户指定远程仓库；仓库地址为 https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform 。
- **审查与验证**：通过 `git status` 确认操作前当前目录尚未初始化 Git，通过远程引用和仓库信息检查确认远端原为空且公开。首次 SHA-256 提交已通过 SSH 推送，Git 显示本地 `master` 跟踪 `origin/master`。
- **证据与提交**：首次提交 `b8e137c0894f5a3053853859a5a362f834710c44960d3c7e0f6d581c2723dc8f`；提交变更见 [b8e137c.patch](docs/ai4se/commits/b8e137c.patch)。
- **待办**：后续阶段继续补充对应的提交及验证证据。

### 2026-12-15｜平台联调交付与演示准备

- **目标与交互**　用户选择“推送独立分支，开一个 PR 供队友评审”。Codex（GPT-6）将平台、物资模块与验证脚本提交至 `platform/supply-batches`，发起 [PR #1](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/pull/1)，并准备[英文演示提纲](docs/platform-demo.md)。
- **交付与验证**　[运行说明和演示检查清单](README.md)、[CI 配置](.github/workflows/verify.yml)及集成脚本对应提交 [9e062b9769f353154fed6138fe91e0b0b835584f8a3a90f35aadd6b94012279f](docs/ai4se/commits/9e062b9.patch)。[GitHub Actions 验证](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49471789269/job/152293692486)通过。日志确认 25 个单元测试通过、容器健康、权限与物资测试通过、JMS 消息收发成功、容器重建后库存一致，退出时已清理测试卷。
- **团队决定**　已按用户授权提交评审，团队验收与现场排练待完成。

### 2026-12-15｜课程演示服务与自动发布

- **目标与交互**　用户认可合并到 `master` 后自动测试、构建镜像和发布的方案。最初选择独立域名，解析生效后遇到备案拦截，改用公网 IP。用户确认“用 cannlab 跑应用，阿里云只做入口”。Codex（GPT-6）核对主机权限、网络和应用生命周期，按这一分工配置 HTTPS 入口、受限 SSH 转发和应用发布。
- **设计与实施**　GitHub Actions 构建镜像，完成集成测试和容器重建后提取同一份 WAR。演示机以普通用户运行 Java 21、WildFly 和 PostgreSQL。接收程序核对工作流来源、测试结果、产物摘要与当前 `master` 提交，健康检查通过后切换版本。见 [发布流程](.github/workflows/verify.yml)、[接收程序与测试](deploy/demo) 和 [运行说明](README.md)。
- **验证与取舍**　单机预览期间出现持续的内存和磁盘等待，已有站点请求超时。停止该预览并保留数据卷后，原站点在服务器内恢复响应。[272 MiB 容器试验](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49475055328)在启动时终止。采用独立应用主机后，[标准配置复测](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49476285407)通过。公网验证覆盖证书、接口文档、四种账号的会话与访问权限。浏览器实测登录、查库存和退出。受限 SSH 入口拒绝了 PR 包，手动切换已验证的预览包后健康检查通过。失败回滚已通过模拟测试。
- **证据与提交**　[5eced1b5d59327abc8b9dfe641e24058f85b11822c6f3dbbd13da269ba941fd6](docs/ai4se/commits/5eced1b.patch) 包含制品交付流程，[80c5e26fe9d977d1c5746f7ac13584b58711f630f5a44a51f57227873a8efcab](docs/ai4se/commits/80c5e26.patch) 包含发布来源校验和回滚测试。[GitHub Actions](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49477156066) 的 25 个 Java 测试、4 个发布测试、Compose 集成测试和 WAR 校验通过。
- **团队决定与待办**　用户授权开放演示入口和自动发布。PR 由队友评审，首次 `master` 推送触发的完整发布与团队验收待验证。实验容器重建后需要恢复服务进程。

### 2026-12-15｜项目定位与个人分工说明

- **阶段**：需求分析与规划。
- **目标与交互**：刘鸿铭提供 GitHub 仓库，要求将本次项目内容放在 `D:\CodexData\Java项目`，并先说明项目用途与本人负责的部分。Codex（GPT-6）克隆仓库并阅读项目指导方案、三人任务分工、README 和平台接口说明，依据现有文档概括项目和职责。
- **产出与验证**：本地仓库及本条记录；通过阅读现有文件核对分工与已列出的接口，未运行应用或测试。项目当前实现情况仅依据仓库文件判断。
- **团队决定**：用户要求先了解项目，未确认新的分工或实施方案；现有分工仍待团队确认。
- **证据与提交**：见 [项目指导方案.md](项目指导方案.md)、[三人任务分工.md](三人任务分工.md)、[README.md](README.md)；本次记录尚未提交。
- **待办**：由用户确认后续具体工作范围，团队审查接口及页面需求。

### 2026-12-15｜刘鸿铭前端与用户体验终版实现

- **阶段**：实施与测试准备。
- **目标**：按《三人任务分工.md》中刘鸿铭的职责，交付可交互、响应式的浏览器端终版，包括三种角色页面、表单、错误反馈、推荐解释、权重比较、统计展示和演示数据。
- **工具或模型**：Codex（GPT-6）。
- **AI 贡献与产出**：新增 `src/main/webapp/index.html`、`src/main/webapp/app.css` 和 `src/main/webapp/app.js`；更新 `src/main/webapp/WEB-INF/web.xml` 将 `index.html` 设为欢迎页。实现深色应急协调控制台视觉系统、登录与会话入口、角色导航、Overview、Needs & requests、Inventory network、Smart recommendations、Allocations 和 Notifications 页面；实现推荐分项解释、Balanced/Urgency-first 切换、需求登记、库存登记、详情弹窗、分配状态展示、通知标记和移动端侧栏。
- **团队决定及原因**：为保持前后端可并行开发，页面先调用现有 `/api/auth/login` 与 `/api/auth/logout`。业务接口尚未全部存在时，页面自动切换到本地演示数据并显式显示 Demo mode 提示，避免伪装成已持久化的服务端结果。
- **审查与验证**：`node --check src/main/webapp/app.js` 通过；`git diff --check` 未发现空白错误；静态核对确认 HTML 引用了 `app.css` 与 `app.js`。当前环境未找到 Maven 命令，WAR 构建尚未执行，浏览器截图复核待应用服务器或可用静态服务器环境提供后完成。
- **证据与提交**：文件路径见上述产出；本条记录尚未提交。
- **待办**：与黄奇确认需求、推荐和分配接口的最终字段后移除对应 Demo fallback，并补做 WildFly 部署和真实接口联调。
