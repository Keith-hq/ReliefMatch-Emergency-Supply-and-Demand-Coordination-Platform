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

### 2026-12-14｜推进黄奇负责的第一阶段需求与规划

- **目标**：用户原话为“我是黄奇，分阶段推进我负责的部分，先推进第一阶段任务，完成后向我详细汇报完成内容”。依据分工整理角色、范围、关键规则、验收标准和共享问题清单。
- **工具或模型**：Codex，具体模型标识未独立核实。
- **关键交互**：用户指定负责人和阶段；AI 阅读 `AGNET.md`、项目指导方案、三人任务分工及既有 AI4SE 记录，检查仓库状态和提交历史；随后整理需求、验收场景、待确认事项及交接状态。
- **AI 贡献与产出**：新增 [第一阶段需求与验收.md](第一阶段需求与验收.md) 和 [问题清单.md](问题清单.md)，并更新本记录。文档以现有基线为依据，将未定义的权限、状态转换等列为问题，未替团队作决定。
- **团队决定及原因**：用户要求先推进黄奇第一阶段任务。其余成员是否认可需求和问题清单尚未确认，不能视为三人已完成评审。
- **审查与验证**：AI 对照项目指导方案和分工文档检查范围、验收场景及阶段完成条件，并核对仓库状态与现有提交。用 PowerShell 检查 F01–F10、Q01–Q10、文档引用文件存在，以及评分示例 88 和 94；均通过。`git diff --check` 对已跟踪变更未报告空白错误，并提示 Git 之后可能将 LF 转换为 CRLF。新增未跟踪文件不在该命令的检查范围内。需求场景是待执行标准，项目尚无实现或自动化测试结果；人工审查及三人确认尚未提供。
- **证据与提交**：现有需求阶段提交为 `b8e137c0894f5a3053853859a5a362f834710c44960d3c7e0f6d581c2723dc8f`，变更见 [b8e137c.patch](docs/ai4se/commits/b8e137c.patch)。本次新增文档尚未提交，本次提交 ID 和变更证据待补充。
- **待办**：三人评审并确认范围、权限与规则，逐项处理问题清单；实际提交本次成果后登记提交 ID 并保存变更证据。

### 2026-12-14｜记录第一阶段成员审核反馈

- **目标**：记录用户提供的第一阶段审核情况并同步阶段文档。
- **工具或模型**：Codex，具体模型标识未独立核实。
- **关键交互**：用户原话为“刘鸿铭与李胤龙已审核确认”。AI 据此更新阶段检查和问题清单。
- **AI 贡献与产出**：更新 [第一阶段需求与验收.md](第一阶段需求与验收.md) 和 [问题清单.md](问题清单.md) 的审核状态，并追加本条记录。
- **团队决定及原因**：据黄奇转述，刘鸿铭与李胤龙已审核确认。用户未提供审核时间、意见细节或两位成员的直接记录；黄奇本人是否已确认也未明确。此信息不构成对 Q01–Q06 具体待定事项的选择。
- **审查与验证**：审核情况以用户当前对话陈述为依据，AI 未独立核验审核过程。需求尚未实现，验收测试尚未执行。
- **证据与提交**：证据为当前对话及上述文件；本次变更尚未提交，提交 ID 和变更证据待补充。
- **待办**：记录黄奇本人确认状态，逐项明确待定事项，并在实际提交后补充提交和变更证据。

### 2026-12-14｜记录黄奇本人审核确认

- **目标**：更新第一阶段审核状态。
- **工具或模型**：Codex，具体模型标识未独立核实。
- **关键交互**：黄奇原话为“我本人也已审核确认”。此前黄奇已转述刘鸿铭与李胤龙审核确认。
- **AI 贡献与产出**：在 [第一阶段需求与验收.md](第一阶段需求与验收.md) 和 [问题清单.md](问题清单.md) 更新审核记录，并追加本条记录。
- **团队决定及原因**：黄奇确认本人已审核；两位成员的确认依据黄奇的转述。审核意见细节和审核时间未提供，Q01–Q06 的具体决定仍待明确。
- **审查与验证**：审核情况依据当前对话，AI 未独立核验各成员的审核过程。需求尚未实现，验收测试尚未执行。
- **证据与提交**：当前对话及上述文件；本次变更尚未提交，提交 ID 和变更证据待补充。
- **待办**：逐项明确待定事项；实际提交后补充提交 ID 和变更证据。

### 2026-12-14｜明确第一阶段六项业务问题

- **目标**：根据黄奇的回复补充业务决定，保持需求、验收和问题清单一致。
- **工具或模型**：Codex，具体模型标识未独立核实。
- **关键交互**：黄奇确认协调者代建需求、提供者查看相关需求、顺序流转、北京时间与可固定日期、全部开放需求统一预览、三类角色接收通知以及分离追踪 ID 和幂等键；授权 AI 确定受助点批次可见范围。
- **AI 贡献与产出**：更新 [项目指导方案.md](项目指导方案.md) 至 v1.3、[第一阶段需求与验收.md](第一阶段需求与验收.md)、[问题清单.md](问题清单.md) 和本记录。AI 选择受助点只读查看与本组织需求存在分配记录的批次，包含已取消记录；为使接收人可实现，细化为相关组织对应角色的所有账号与所有协调者账号。
- **团队决定及原因**：以上六项由黄奇在当前对话确认；批次范围由黄奇授权 AI 决定，选择按分配关联限制可见范围。通知账号范围是 AI 为实现所作的细化。刘鸿铭和李胤龙对本次补充决定的复审尚无记录。
- **审查与验证**：对照现有基线同步权限、流程、算法预览与验收场景；检查 Q01–Q06 均标为已解决，并检查时区、两个标识、状态顺序和通知账号等关键内容存在。`git diff --check` 对已跟踪变更通过，Git 提示可能转换行尾；未跟踪文件不在该命令检查范围内。实现与自动化测试尚未进行。
- **证据与提交**：当前对话及上述文件；变更尚未提交，提交 ID 和变更证据待补充。
- **待办**：将决定同步相关成员，完成具体接口契约及实现测试；Q08–Q10 仍按问题清单处理。

## 设计与规划

### 2026-12-14｜推进黄奇负责的第二阶段设计

- **目标**：用户原话为“继续推进我的任务”。依据既有阶段安排，推进黄奇负责的数据模型、事务、推荐和通知设计，准备接口交接。
- **工具或模型**：Codex，具体模型标识未独立核实。使用并行子任务分别整理数据事务、推荐算法和消息设计，由主任务汇总并核对。
- **关键交互**：AI 读取项目规约、v1.3 基线和分工，检查工作区；形成各项设计及业务接口草案，再对照先前确认的业务规则检查一致性。
- **AI 贡献与产出**：[第二阶段设计与交接](docs/第二阶段设计与交接.md)、[数据模型与事务设计](docs/第二阶段数据与事务设计.md)、[推荐算法设计](docs/第二阶段推荐算法设计.md)、[消息与通知设计](docs/第二阶段消息与通知设计.md)、[业务接口草案](docs/第二阶段业务接口草案.md)。
- **团队决定及原因**：用户要求继续个人任务，第二阶段设计采用既有 v1.3 业务基线。精确排序与显示精度、持久化幂等结果、事件接收人快照时点、Outbox 租约和接口字段等为 AI 提议的实现细化，团队尚未确认；不代表实际实现。
- **审查与验证**：AI 检查设计之间的锁顺序、幂等重试、通知接收人与比较快照。使用 Python 检查五份设计文件的相对链接、接口 JSON 语法和推荐算例的分数，均通过；`git diff --check` 对已跟踪变更通过，新文件不在此命令检查范围内。实现、数据库连接和真实 PostgreSQL/JMS 集成验证均尚未执行；相关成员对本阶段设计的评审尚无记录。
- **证据与提交**：截至本条记录生成时，本阶段尚无相关提交。随后已产生设计成果提交 `f88dc2389c76d3c6799112f2dfa8f08d96fcb15625fac44c1b8818d3152e1271`，其变更见 [f88dc23.patch](docs/ai4se/commits/f88dc23.patch)。已有需求阶段提交不能作为本阶段设计提交。
- **待办**：团队对齐接口和设计，建立应用、数据库及消息环境，实施并验证；记录真实结果及第二阶段提交证据。

### 2026-12-14｜记录第二阶段设计草案审核通过

- **目标**：记录用户提供的第二阶段设计审核结果，并同步设计文档状态。
- **工具或模型**：Codex，具体模型标识未独立核实。
- **关键交互**：用户原话为“三位成员对设计草案均审核通过”。AI 据此更新第二阶段设计与交接、数据事务、推荐算法、消息通知和业务接口草案的状态。
- **AI 贡献与产出**：将五份第二阶段文档标为三位成员已审核通过，并保留尚未实施、运行验证和集成测试的事实边界。
- **团队决定及原因**：据用户陈述，黄奇、刘鸿铭和李胤龙均已审核通过设计草案。用户未提供审核时间、逐人意见或会议记录，AI 未补造这些细节。
- **审查与验证**：审核结论依据当前对话，AI 未独立核验成员审核过程。文档链接、JSON 示例、推荐算例和 `git diff --check` 的既有静态检查结果仍有效；应用、数据库和 JMS 尚未运行验证。
- **证据与提交**：当前对话及五份设计文档；设计成果提交为 `f88dc2389c76d3c6799112f2dfa8f08d96fcb15625fac44c1b8818d3152e1271`，变更见 [f88dc23.patch](docs/ai4se/commits/f88dc23.patch)。
- **待办**：依据已审核设计进入应用骨架、接口契约、数据库和 JMS 实施；记录技术调整、真实测试结果及本阶段提交证据。


### 2026-12-15｜平台环境与物资接口设计

- **目标与交互**　用户提供课程仓库并确认自己对应的分工，随后指示“推进这个任务”。Codex（GPT-6）读取作业任务书、项目指导方案、分工表与 AI4SE 规约，提出先打通应用、数据库、消息环境和物资接口。
- **设计与决定**　依据团队的 Jakarta EE 技术方案选择 WildFly 完整配置，使用内置 Artemis 和独立 PostgreSQL。应用从服务端会话读取组织归属。演示账号、区域与单位编码由 AI 提议，待团队评审。
- **验证与证据**　核对 F03、F10 和接口约定，记录于 [平台设计](docs/platform.md)。工程骨架见 [94832923a235ddec3a1d167a35a5bda7bcc0a34d79fba621cdc76b6121aeadb5](docs/ai4se/commits/9483292.patch)，消息卷、健康检查和 OpenAPI 配置见 [f647ed9b9614cbf46c7ca325df19e0adbfea2dffb5d89cd3c76c1db6b7d519f4](docs/ai4se/commits/f647ed9.patch)。

## 实施

### 2026-12-15｜核对黄奇当前实施进度

- **目标**：回应黄奇关于当前任务进度、未完成部分和下一阶段任务的询问，并核实已审核设计之后的实际工作区状态。
- **工具或模型**：Codex；会话中未提供可核实的具体模型标识。
- **关键交互**：用户原话为“我是黄奇，总结我当前的任务进度，列出未完成部分以及下一阶段任务”。AI 按项目规约阅读需求、分工、设计、问题清单和现有应用文件，并查看 Git 状态及已有构建测试报告。
- **AI 贡献与产出**：形成当前进度摘要。工作区中存在 `reliefmatch/` 应用源码，覆盖认证、需求与物资、推荐、分配、通知、数据库迁移、浏览器界面、Docker Compose 和测试源码；该目录在核查时整体未跟踪。AI 本次未实现或修改应用代码。
- **团队决定及原因**：本次未作出新的团队业务决定。应用代码来源及团队对该实现的评审状态没有记录，不能据目录存在推定为已审核或已验收。
- **审查与验证**：本次仅进行文件、Git 状态和既有报告的只读核查，没有重新运行构建或测试。工作区已有 Surefire 报告记录推荐算法 6 项、密码处理 1 项测试通过，报告时间为 2026-12-14 23:32；该结果来自既有本地构建产物。未找到 PostgreSQL、JMS、API 端到端集成测试报告或 Docker 实际运行证据。`master` 比 `origin/master` 超前 3 个提交，应用目录仍未跟踪。
- **证据与提交**：应用清单见 `reliefmatch/src/main/java/`、`reliefmatch/src/main/resources/db/migration/`、`reliefmatch/src/test/java/` 及 `reliefmatch/docker-compose.yml`；既有单元测试报告见 `reliefmatch/target/surefire-reports/`。上述应用文件没有关联提交，当前核查无新增提交。现有第二阶段交接文档仍称工作区没有应用骨架，需后续按实际状态同步。
- **待办**：按团队分工审查和验证业务授权、分配幂等与并发、取消状态流转、推荐比较、Outbox/JMS；与李胤龙完成真实数据库及 JMS 集成，与刘鸿铭对齐前端接口；记录审查、测试、集成和部署结果，补充提交及变更证据。同步第二阶段交接文档；问题清单 Q09、Q10 仍待确认。

### 2026-12-15｜审查并提交首版应用实现

- **目标**：用户要求对齐交接文档、补充 Git 忽略规则、审查应用源码，并提交实现和 AI4SE 证据。
- **工具或模型**：Codex；具体模型标识未核实。并行使用子任务只读审查业务与权限、推荐算法、消息与部署代码。
- **关键交互**：用户授权更新交接状态、整理忽略规则、审查代码并提交。AI 按该授权检查现有源码和工作区，完成静态审查及少量与已审核设计对齐的修正。
- **AI 贡献与产出**：新增 `reliefmatch/.gitignore` 忽略 Maven `target/`；调整推荐快照在读取开始时捕获北京时间业务日期，并将紧急度显示分值保留两位小数；将 PostgreSQL 顺序条件更新测试名称改为准确描述其覆盖范围。提交 70 个应用、配置、测试及说明文件，交接文档同步至实际实现状态。
- **团队决定及原因**：用户明确授权提交实现。没有新增业务规则决定。团队对首版代码的独立审核或验收状态尚未提供。
- **审查与验证**：静态审查未发现所检查核心业务和权限路径的阻断问题。`git diff --cached --check` 未报告空白错误，Git 显示 LF 后续可能转换为 CRLF。本次未运行构建或测试。既有 7 项单元测试报告早于本次改动；集成和部署仍未验证。并发分配由 API 端到端测试源码覆盖，PostgreSQL 测试中的条件更新示例仅为顺序操作。
- **证据与提交**：实现提交 `3355d8ef50f5c2e5af3fb083ecc90d7a5cde2b75fa5e7a76818f2183263a4dea`；变更证据见 [3355d8e.patch](docs/ai4se/commits/3355d8e.patch)。为遵守凭据记录要求，补丁证据中的本地演示和测试默认密码已脱敏。交接文档见 [第二阶段设计与交接](docs/第二阶段设计与交接.md)。
- **待办**：运行并保存与此提交对应的测试结果；完成真实 PostgreSQL、JMS、API 端到端及 Docker 部署验证；补充正式 OpenAPI 和人工团队审核记录。


### 2026-12-15｜物资登记、库存查询与演示会话

- **目标与交互**　延续平台设计阶段的任务。Codex（GPT-6）实现受组织范围约束的批次登记与查询，提供供方、协调者、受助点角色的演示会话，生成 OpenAPI 接口说明。
- **产出与验证**　[物资模块](src/main/java/org/reliefmatch/supply)、[会话模块](src/main/java/org/reliefmatch/auth)、[数据库定义](deploy/init.sql)与 [README](README.md)。首次启动发现消息卷目录权限与资源注入问题，调整后两个容器均通过健康检查。对空请求、错误 JSON 和数组的实测发现 500 响应，统一解析后复测为 400。
- **决定与证据**　用户要求使用独立分支并提交一个 PR 供队友评审。模块实现见 [6c8a54d562ab0954c9fc44f989131cb0b1f6e85f8b61f44a8fdd6ec6ad3f17a1](docs/ai4se/commits/6c8a54d.patch)。正式认证接入、接口编码和实现细节待团队评审。

## 测试与评审

### 2026-12-15｜核实现有测试证据

- **目标**：区分当前应用测试源码、已有单元测试结果与尚未验证的集成环境。
- **工具或模型**：Codex；具体模型标识未核实。
- **关键交互**：依据黄奇的进度查询，检查应用测试文件、Surefire 报告和验证脚本；本次未执行测试命令。
- **AI 贡献与产出**：确认测试源码包含推荐算法和密码单元测试，以及 PostgreSQL 架构、Artemis JMS、API 端到端集成测试；提供已存在结果与未验证事项的状态摘要。
- **团队决定及原因**：未收到新的测试评审或团队验收决定。
- **审查与验证**：已有报告显示 7 项单元测试通过，时间为 2026-12-14 23:32。本次没有重跑这些测试。未发现集成测试报告；Docker、真实数据库连接、JMS 消息投递、并发与端到端闭环尚无本次可核验的运行证据。
- **证据与提交**：`reliefmatch/src/test/java/`、`reliefmatch/scripts/verify.ps1` 和 `reliefmatch/target/surefire-reports/`；实现目录未跟踪，尚无对应测试或实现提交。
- **待办**：运行并保存单元及集成验证报告，重点覆盖权限、库存并发、幂等重试、取消恢复、消息重复与失败恢复、三角色闭环及干净环境部署；记录人工评审和实际结论。

### 2026-12-15｜完成实现源码静态审查并登记验证状态

- **目标**：检查首版代码与业务基线、已审核设计和现有测试源码的一致性，并记录可以核验的测试边界。
- **工具或模型**：Codex，具体模型标识未核实；并行子任务分别审查分配与认证权限、推荐算法、消息部署和前端。
- **关键交互**：用户要求审查源码后提交。审查发现推荐业务日期捕获时点与显示精度细节，以及 PostgreSQL 顺序更新测试名称超出实际覆盖范围，已在提交前修正。
- **AI 贡献与产出**：完成源码静态复核，修正上述两项设计细节并调整测试方法名。静态审查没有发现所检查核心业务和权限路径中的阻断问题。
- **团队决定及原因**：用户授权完成代码提交；尚无团队成员对审查结论或首版代码的独立确认。
- **审查与验证**：已检查需求与供应接口授权、需求和分配数据范围、分配锁和状态转换、幂等记录、推荐排序与统计、Outbox 和 JMS 消费、部署文件、端到端测试源码。既有 Surefire 报告显示推荐 6 项、密码 1 项通过，报告时间为 2026-12-14 23:32，早于本次代码修正；本次没有运行测试。未找到 Failsafe 集成测试报告。`PostgresSchemaIT` 中库存条件更新为同一连接顺序操作；`ApplicationEndToEndIT` 含 8 个并发请求竞争同一库存的场景，但其运行结果待补充。
- **证据与提交**：实现及部署源码见 `reliefmatch/src/`、`reliefmatch/docker/`、`reliefmatch/scripts/`；测试源码见 `reliefmatch/src/test/java/`；首版实现提交及脱敏变更证据见 `3355d8ef50f5c2e5af3fb083ecc90d7a5cde2b75fa5e7a76818f2183263a4dea` 和 [3355d8e.patch](docs/ai4se/commits/3355d8e.patch)。
- **待办**：运行单元和 PostgreSQL/JMS/API 集成测试，核对运行日志和失败恢复行为；保存结果并记录团队审核。

### 2026-12-15｜修复验证中发现的运行问题

- **目标**：根据黄奇要求运行构建与测试，修复实际启动和集成验证中发现的阻断问题。
- **工具或模型**：Codex；具体模型标识未核实。使用 Maven、PowerShell、Docker Compose 及 Docker Desktop。
- **关键交互**：初次直接调用 `mvn` 时发现 Maven 未加入 PATH，随后使用项目配置的 Maven 3.9.9 路径运行。完整验证先后暴露 WildFly 文件权限、PostgreSQL 驱动模块依赖、匿名健康检查路径、端到端响应解析以及 JMS 会话事务错误；继续修复并重跑验证。端到端通知断言也改为只匹配本轮随机类别，覆盖并发分配的通知。
- **AI 贡献与产出**：修正 [Dockerfile](reliefmatch/Dockerfile)、PostgreSQL 模块配置、验证脚本、认证过滤器、Outbox/JMS 处理和应用端到端测试。验证脚本现报告 Testcontainers 跳过数量，端到端测试逐项检查本轮通知。
- **团队决定及原因**：用户要求运行验证并授权修复执行过程中发现的问题；未作出新的业务规则决定，团队成员审查状态未提供。
- **审查与验证**：最终运行 `reliefmatch/scripts/verify.ps1` 退出码为 0。Maven 编译 47 个应用源码文件和 5 个测试文件，7 项单元测试全部通过。Docker 构建成功，PostgreSQL readiness 与应用 readiness 通过。`ApplicationEndToEndIT` 的 1 项测试通过，实际验证 Compose PostgreSQL、WildFly Artemis 通知、并发分配及本轮 4 条业务通知。独立 `ArtemisJmsIT` 1 项和 `PostgresSchemaIT` 2 项被跳过，Failsafe 原因是 `disabledWithoutDocker is true and Docker is not available`。验证摘要保存于 [2026-12-15 验证记录](docs/ai4se/evidence/2026-12-15-verification.md)。
- **证据与提交**：代码修复提交 `a559fbd5363e39c5f2c27b3272f20cad702e5946ea6f8ffe7835f9dff5645ed4`；变更见 [a559fbd.patch](docs/ai4se/commits/a559fbd.patch)。构建和集成测试摘要见 [2026-12-15-verification.md](docs/ai4se/evidence/2026-12-15-verification.md)。
- **待办**：查明 Testcontainers 在当前 Docker Desktop 环境中无法识别 Docker 的原因，并补跑独立 Artemis 与 PostgreSQL 容器测试；记录团队对代码和运行结果的评审。

### 2026-12-15｜诊断 Testcontainers Docker 探测失败

- **目标**：回答黄奇关于 3 项 Testcontainers 测试为何跳过、是否为 Docker 路径缺失的问题。
- **工具或模型**：Codex；具体模型标识未核实。检查 Docker Desktop 命名管道、本地 Docker CLI、Testcontainers 1.20.6 和 docker-java 3.4.1。
- **关键交互**：用户询问独立 Testcontainers 用例跳过原因及 Docker 路径。AI 检查 Failsafe 报告、当前 Docker context 和命名管道，并临时强制运行 PostgreSQL 容器测试、打开 Testcontainers 日志。
- **AI 贡献与产出**：确认各 Docker 命名管道均存在，且 Docker CLI 可通过它们读取 Docker 信息。Java 探测策略连接后收到 HTTP 400 和空的 Docker `Info` 数据，响应标签指向 Docker Desktop `docker_cli` 代理。该证据排除了路径不存在，具体代理与 docker-java 互操作原因仍未确认。
- **团队决定及原因**：本次未作出团队实现决定。临时强制测试和日志依赖已撤销，没有保留应用源码改动。
- **审查与验证**：Failsafe 原报告的跳过原因是 `disabledWithoutDocker is true and Docker is not available`。强制运行进一步显示 `EnvironmentAndSystemPropertyClientProviderStrategy` 和 `NpipeSocketClientProviderStrategy` 均在 Docker `/info` 探测中收到 HTTP 400。Docker CLI 可通过当前 Desktop Linux context 和 `docker_engine` 管道成功访问 Docker。诊断没有确认 HTTP 400 的更深层来源。
- **证据与提交**：诊断摘要见 [Testcontainers 诊断记录](docs/ai4se/evidence/2026-12-15-testcontainers-diagnosis.md)，先前构建和应用端到端验证见 [验证记录](docs/ai4se/evidence/2026-12-15-verification.md)。相关应用代码提交为 `a559fbd5363e39c5f2c27b3272f20cad702e5946ea6f8ffe7835f9dff5645ed4`；本次诊断未产生应用代码提交。
- **待办**：核对 Docker Desktop 与 Testcontainers/docker-java 的命名管道兼容性，找到能为 Java Docker 客户端返回有效 Engine API 响应的端点后重跑 3 个用例。

### 2026-12-15｜数据库、消息与 HTTP 集成验证

- **目标与交互**　用户要求减少本机负载，并指定可用的外部服务器。Codex（GPT-6）停止本次本地容器，在远端隔离目录中使用独立凭据运行 Java 21、WildFly 与 PostgreSQL。远端采用原生进程，Compose 流水线另行验证。
- **结果与证据**　25 个单元测试通过。实测角色与组织隔离、库存约束、并发登记、JMS 收发、重启持久化和数据库恢复。见 [验证记录](docs/ai4se/evidence/platform-checks.md)、[集成脚本](scripts/integration.sh) 和 [9e062b9769f353154fed6138fe91e0b0b835584f8a3a90f35aadd6b94012279f](docs/ai4se/commits/9e062b9.patch)。
- **决定与待办**　用户授权发起评审，尚待队友审查代码及测试。分配并发控制、Outbox 重试、通知幂等及完整界面联调由相关模块接入后验证。

### 2026-12-16｜验证并修复 Testcontainers Engine API 兼容性

- **目标**：同步仓库主分支并重跑 Java 客户端对 Docker Desktop 命名管道的探测，确认 3 项独立容器测试的跳过原因。
- **工具或模型**：Codex；具体模型标识未核实。使用 Git、Maven、Docker Desktop 4.99.0、Docker Engine 29.9.3、Testcontainers 和 docker-java。
- **关键交互**：黄奇先要求“同步仓库main分支，再跑一次Java 客户端与 Docker Desktop 管道的探测交互”。AI 获取远端后发现没有 `main`，默认分支为 `master`。当时远端 `master` 为 `6cd07db`，本地分支领先 9 个提交、落后 12 个提交。首次合并操作被自动审批器拒绝，原因是工作区有未提交的依赖试验且远端包含大量源码变更。黄奇随后明确授权“合并master后推送到远程仓库”。已建立 `codex/pre-sync-master-20261216` 作为操作前本地备份，并按授权继续同步。合并前审查确认仅 `AI4SE.md` 有文本冲突，保留了两侧记录并合并内容。
- **AI 贡献与产出**：对照 Testcontainers 1.20.6 和 1.21.4 的 Java 探测请求，确认原版本的 docker-java 3.4.1 请求 Engine API v1.32，而本机 Engine 最低支持 v1.40；HTTP 400 由 API 版本低于服务端下限导致。Testcontainers 1.21.4 使用 docker-java 3.4.2 并请求 v1.44，探测成功。将 `reliefmatch/pom.xml` 的 Testcontainers 版本更新到 1.21.4，并修正 `PostgresSchemaIT` 在 JDBC autocommit 开启时调用 rollback 的测试缺陷。更新 [第二阶段设计与交接](docs/第二阶段设计与交接.md)，新增 [兼容性验证记录](docs/ai4se/evidence/2026-12-16-testcontainers-compatibility.md)。
- **团队决定及原因**：本次没有新的业务规则决定。版本更新和测试代码修正来自实测结果，尚无团队其他成员的复审记录。黄奇已明确授权将本地 `master` 与远端默认分支合并并推送。
- **审查与验证**：本地 Docker Engine 为 29.9.3，报告 API 1.56、最低 1.40。Docker Desktop 当时未运行，启动后受限进程无法访问命名管道，故 Docker CLI 与 Maven 容器测试在提升权限下执行。在相同 Docker Desktop endpoint 下，Testcontainers 1.20.6 请求 `/v1.32/info` 并收到 HTTP 400；1.21.4 请求 `/v1.44/_ping` 和 `/v1.44/info` 并收到 HTTP 200，且成功启动 PostgreSQL。运行 `mvn -B -Pintegration-tests -Dit.test=PostgresSchemaIT,ArtemisJmsIT verify` 成功，7 项单元测试、1 项 Artemis 测试和 2 项 PostgreSQL 测试全部通过，零跳过。使用验证脚本的 `docker_engine` 别名复跑 PostgreSQL 测试也通过。合并后 `mvn -B clean verify` 成功。Linux Python 3.13 容器中 4 项交付测试全部通过。Docker Compose 集成脚本先因 Windows 主机缺少 `python3` 命令未进入 HTTP 检查，添加临时兼容函数后发现 shell 内脚本 CRLF 导致 JMS `set -o pipefail` 解析失败；仓库增加 `*.sh text eol=lf` 后完整重跑通过，覆盖 5 组 HTTP 检查、JMS 收发、容器重建与重启后库存持久化。合并和证据提交已推送，远端 `master` 已核实为 `3eef61d`。该提交的 GitHub Actions 部署规则测试通过，但 Compose 验证步骤失败。新检出环境没有 `target/`，导致 WAR 导出目标父目录不存在；临时 `docker cp` 复现退出码 1。脚本已增加 `mkdir -p target`，在无 `target/` 的干净源码归档中以 `EXPORT_WAR=true` 完整重跑并成功导出 WAR；修复提交为 `92b41b675dba7e3894dc53fdd04413e5eb8489ef6ebc11419f59b2325722c585`，变更见 [92b41b6.patch](docs/ai4se/commits/92b41b6.patch)；[GitHub Actions 运行 49746278813](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49746278813) 在提交 `38b3d2c` 上通过，verify、制品检查与自动部署步骤均成功。
- **证据与提交**：Testcontainers 修复提交为 `77aaef3`，脱敏变更见 [77aaef3.patch](docs/ai4se/commits/77aaef3.patch)。合并提交为 `d30488be7d7e696cda61cee5300a8b9d565a5918390af22ec8e18a8dc29e556b`，相对合并前本地分支的变更见 [d30488b.patch](docs/ai4se/commits/d30488b.patch)。诊断摘要见 [2026-12-16 Testcontainers 兼容性记录](docs/ai4se/evidence/2026-12-16-testcontainers-compatibility.md)。集成验证日志见 [首次重跑](docs/ai4se/evidence/2026-12-16-integration-rerun.log)、[Windows 命令适配重跑](docs/ai4se/evidence/2026-12-16-integration-windows-rerun.log)、[LF 修正后通过的重跑](docs/ai4se/evidence/2026-12-16-integration-lf-rerun.log) 和 [干净目录 WAR 导出重跑](docs/ai4se/evidence/2026-12-16-integration-export-clean-rerun.log)。验证摘要见 [合并验证记录](docs/ai4se/evidence/2026-12-16-merge-verification.md)。初次推送触发的 [GitHub Actions 运行](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49742515679)失败；修复后提交 `38b3d2c` 的 [Actions 运行](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49746278813)全流程通过。
- **待办**：后续由团队继续审查实现并完成正式接口契约和 OpenAPI 文档。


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

### 2026-12-16｜修复语言切换按钮

- **目标与交互**　用户在本地演示中发现「中文」按钮点击无反应，要求协助排查。Codex（GPT-6）确认设置页生成了语言按钮，页面却没有监听其点击事件。
- **实施**　在 [app.js](src/main/webapp/app.js) 中接上英语和中文的点击处理，保存语言偏好，更新登录页、工作台导航和标签页标题，并标记当前选中项。
- **验证与取舍**　在本地浏览器依次切换中文、英文、中文，确认设置页、选中状态和侧栏实时更新，刷新后中文登录页正常显示。此次验证使用演示数据，未验证线上部署。全站翻译仍有待补齐的日期、弹窗和动态业务文案。
- **证据与提交**　正式复核待团队确认，改动留在本地工作区。

### 2026-12-16｜补齐界面中英文文案

- **目标与交互**　用户指出切换中文后仍有英文残留。Codex（GPT-6）核对了页面、弹窗、表单和动态数据的渲染路径。
- **实施**　将依赖英文片段的翻译方式换成 [双语词条](src/main/webapp/i18n.js)，日期与相对时间采用对应地区格式，地区和单位的业务代码保留原值。新增 [词条检查](scripts/check-i18n.mjs)，并将检查加入项目验证流程。
- **验证**　在本地演示浏览器核对三种角色、语言切换和刷新保留，检查需求与库存表单校验和登记、权重方案、分配详情、通知已读状态。验证采用演示数据，未验证线上部署。
- **证据与提交**　双语词条与检查脚本见上，改动留在当前工作区，团队复核待确认。

### 2026-12-16｜精简界面文案和布局

- **目标**　用户要求移除标语、提示文字和次要标签，借助布局表达操作和层级，同时照顾用户、开发者和智能体使用体验。由 Codex（GPT-6）实施。
- **改动**　登录收为单卡，工作台每页使用一个主标题，演示状态改为简短徽标。推荐页将评分方案、分项权重和确认操作放入同一区域。语言和评分方案使用原生单选组，详情使用原生对话框，表单错误关联到具体字段。界面保留双语和操作结果。
- **验证**　本地浏览器复测登录校验、需求和库存登记、评分切换、分配确认、Esc 关闭详情，以及中英切换。390 像素宽度下复测移动导航和推荐页布局。前端语法、双语词条检查和 Git 空白检查通过。
- **范围**　验证使用本地演示数据。未改动 Java 后端，未部署线上，改动留在工作区供复核。


### 2026-12-16｜前端代码交付至 GitHub

- **阶段**　交付与验证。
- **目标与交互**　用户要求将项目代码推送到 GitHub 仓库。Codex（GPT-6）核对了远端和待提交改动，选用 `frontend/bilingual-console` 交付分支，保留主分支和线上演示站现状。
- **产出与验证**　分支包含交互式工作台（基线实现提交 `a8ae48d`）、中英切换、精简布局及词条检查。此次交付前，两个前端脚本的语法检查、三项双语测试、四项发布逻辑测试均通过。完整容器集成与远端持续集成未在本次本地检查中运行。
- **证据与待办**　验证入口见 [双语测试](scripts/check-i18n.mjs)、[发布测试](deploy/demo/test_delivery.py) 与 [工作流](.github/workflows/verify.yml)。本条随界面改动一并提交。团队复核及上线待确认。

### 2026-12-17｜复核业务可靠性并修复 Outbox 租约终态

- **阶段**：测试与评审、实施。
- **目标**：黄奇要求“继续推进我的任务”。根据其核心业务主责，继续检查 `reliefmatch/` 子项目的授权、库存事务、推荐、幂等、JMS 与 Outbox 失败路径，并推进可独立修复事项。
- **工具或模型**：Codex；具体模型标识未核实。使用 Git、Maven、Docker Desktop 4.99.0、Docker Engine 29.9.3、PostgreSQL Testcontainers。
- **关键交互**：独立静态审查指出消费者缺少显式 JMS commit 及 Outbox 最终租约可能滞留两项候选问题。核对 Jakarta Messaging 3.1 规范后，确认前一项在当前代码中不是缺陷：`JmsNotificationPoller.poll()` 的 `@TransactionAttribute(REQUIRED)` 使新建 JMS session 加入活动 JTA 事务，session mode 参数被忽略，成功返回时由容器提交；失败时回滚。未向消费者添加不适用的显式 `commit()`。规范见 [Jakarta Messaging 3.1 §12.3](https://jakarta.ee/specifications/messaging/3.1/jakarta-messaging-spec-3.1.html)。
- **AI 贡献与产出**：`OutboxDispatcher` 在事务内回收租约过期且 `attempt_count >= 8` 的 `SENDING` 记录，将其标记为 `FAILED` 并释放租约。这样恢复进程不会一直遗漏最终尝试后崩溃的记录。新增 `OutboxDispatcherIT`，覆盖最终尝试过期后转为 `FAILED`，并验证有效租约和仍可重试的过期租约保持原状态。更新第二阶段交接记录与本业务接口草案的实现状态说明。
- **团队决定及原因**：修复只落实代码已声明的最多 8 次投递策略，不改变业务规则。独立代码复核确认实现与重试逻辑和 schema 一致，同时指出租约超时本身不能证明旧 worker 已停止。第 8 次慢发送可能在记录被标为 `FAILED` 后才完成，租约续期或 fencing 仍待评估。消费者使用 `(event_id, recipient_id)` 唯一约束保持通知写入幂等。未收到团队成员对实现或接口契约的独立评审。
- **审查与验证**：复核需求组织隔离、需求与批次访问范围、分配仅限协调者、创建事务中的需求和批次锁顺序、幂等重放、取消回补、比较使用同一快照和稳定排序。完整运行 `mvn -B -Pintegration-tests verify` 前，曾单独运行 Maven 而未先启动 Compose，导致 `ApplicationEndToEndIT` 在连接 `localhost:8080` 时失败；按 `reliefmatch/scripts/verify.ps1` 的先启动 Compose 步骤重跑后构建成功。7 项单元测试和 5 项集成测试全部通过，零失败、零错误、零跳过。集成项包括 API 端到端 1 项、Artemis 1 项、Outbox PostgreSQL 1 项及数据库结构 2 项。根目录 GitHub Actions 只验证根 Maven 项目，不覆盖此次 `reliefmatch/` 改动。JTA/JMS 与租约验证说明见[业务可靠性记录](docs/ai4se/evidence/2026-12-17-outbox-recovery.md)。
- **证据与提交**：实现与集成测试提交为 `a6e3e7d6de150acdb3513aa891bbc9d7d9a09cee74b65762373602ce1f853ad8`，变更快照见 [a6e3e7d.patch](docs/ai4se/commits/a6e3e7d.patch)。文档校正提交为 `007be7c81389c5b44b1275d22a8cbfdcfc24cf5ab1d28426e1cc396fce6cc16d`，后续记录与租约说明提交为 `51a1912` 和 `b05980c`。这些提交已推送至 `origin/master`。GitHub Actions 运行 [49986302936](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49986302936) 在 `007be7c` 上通过；运行 [49986807212](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49986807212) 在 `51a1912` 上于根项目 Compose 验证步骤失败，日志下载接口返回需要仓库管理员权限，具体原因未核实；运行 [49987081919](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49987081919) 在 `b05980c` 上全流程通过，包括 `ROOT.war` 制品检查和演示服务器自动部署。以上工作流只构建和部署根目录 WAR，不验证或部署 `reliefmatch/`。测试和复核摘要见[业务可靠性记录](docs/ai4se/evidence/2026-12-17-outbox-recovery.md)。
- **待办**：由队友评审 Outbox 恢复及测试，并评估租约续期或 fencing，处理过期后仍活动的慢发送者。团队还需确认根目录应用与 `reliefmatch/` 应用的长期关系、正式 API 契约及 OpenAPI；Q09 环境/成员计划仍待李胤龙确认，Q10 成员官方英文姓名和学号等仍待核实。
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

### 2026-12-16｜合并远端 master 并推送

- **目标**：按黄奇授权将本地 `master` 合并到远端 `origin/master` 并推送。
- **工具或模型**：Codex；具体模型标识未核实。使用 Git、Docker Desktop、GitHub Actions 和 Maven。
- **关键交互**：仓库默认分支为 `master`，远端初始提交为 `6cd07db`。用户明确授权“合并master后推送到远程仓库”。在 `AI4SE.md` 合并两侧记录后创建合并提交，并将合并及验证证据推送。
- **AI 贡献与产出**：将远端平台、物资服务、部署和 CI 源码与本地 Testcontainers 修复合并。修复 Windows 检出后 shell 脚本 CRLF 导致 JMS 探测失败的问题。首次远端验证发现干净 runner 没有 `target/`，WAR 导出会因目标目录不存在失败；`scripts/integration.sh` 现于导出前创建该目录。
- **团队决定及原因**：合并与推送依照黄奇明确授权执行；没有新增业务规则决定。
- **审查与验证**：合并前根项目 Maven 构建、4 项 Linux Python 测试及 Docker Compose HTTP/JMS/持久化集成通过。首次推送触发的 Actions 运行中部署规则测试通过、Compose 步骤失败；通过公开工作流元数据及本地 `docker cp` 复现定位为缺少导出父目录。修改后在没有 `target/` 的干净源码归档中以 `EXPORT_WAR=true` 全流程通过并导出 WAR。修复提交 `92b41b6` 推送后，Actions 的验证、制品检查和自动部署步骤全部成功。
- **证据与提交**：合并提交 `d30488be7d7e696cda61cee5300a8b9d565a5918390af22ec8e18a8dc29e556b`，变更快照为 [d30488b.patch](docs/ai4se/commits/d30488b.patch)。AI4SE 证据提交 `3eef61d` 已推送，远端 `master` 核验为 `3eef61d7538316cc09cc4d2000c1f1fd6987baedccd8e9dfac3fee0fc9c29e75`。失败的 [首次 GitHub Actions 运行](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49742515679)、通过的 [修复后运行](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49746278813)、WAR 导出复测及修复提交 [92b41b6.patch](docs/ai4se/commits/92b41b6.patch) 见 [合并验证记录](docs/ai4se/evidence/2026-12-16-merge-verification.md) 及相关日志。`origin/master` 最终核验为 `38b3d2cbe0ae378463ca224322886da1ea08023c0682c17d03522a8609ae3d40`。
- **待办**：后续由团队审查实现，完成正式接口契约与 OpenAPI 文档，并跟进部署后环境健康状态。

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

### 2026-12-17｜评估慢发送者并补充 Outbox fencing

- **阶段**：测试与评审、实施。
- **目标**：黄奇要求评估慢发送者在租约过期后完成发送造成的状态差异，并继续完成后续工作。目标是确认当前 owner fencing 是否有效，处理租约过期窗口，并验证不会由旧 worker 迟到写回覆盖新状态。
- **工具或模型**：Codex；具体模型标识未核实。使用 Git、Maven、Docker Desktop、Docker Engine 29.9.3、PostgreSQL Testcontainers 和 GitHub Actions。
- **关键交互**：代码复核确认 `lease_owner` 的 UUID 已是数据库 fencing token，但原有完成更新只校验 owner，租约过期后到重新认领前仍存在迟到写回窗口。评估了租约续期、lease generation 和有效租约条件。决定先在 `markSent`、`markFailure` 中同时校验 owner 与 `lease_until > clock_timestamp()`，并将认领和终态回收的时间比较改为数据库实时时钟。未在 EJB 中创建自建心跳线程，因为同步 JMS 发送期间无法安全续租，续租也不能消除 JMS 与数据库之间的崩溃窗口。
- **AI 贡献与产出**：保留现有 UUID owner fencing，补充有效租约 fencing 条件和 package-private SQL helper。新增集成测试，模拟旧 owner、被重新认领的记录和已过期记录。更新慢发送者状态差异、至少一次投递、消费者幂等、租约续期取舍和后续未知投递状态决策的证据记录。
- **团队决定及原因**：用户已授权继续推进实现和验证。本次没有新增业务状态或租约续期机制，避免在未确认 API、界面和运维流程前扩大业务范围。独立代码审查认为现有 owner token 可作为 fencing，重复 JMS 仍可能发生，通知唯一约束可以吸收重复写入。团队其他成员尚未提供独立评审结论。
- **审查与验证**：新增 Outbox fencing 测试通过。按 `reliefmatch/scripts/verify.ps1` 完整运行，7 项单元测试和 6 项集成测试全部通过，零失败、零错误、零跳过。集成项包括 API 端到端 1 项、Artemis JMS 1 项、Outbox 2 项和数据库结构 2 项。根目录 Actions 不覆盖 `reliefmatch/`，本次嵌套项目结果以本地日志为准。
- **证据与提交**：实现提交为 `533c4b5b1f00f969f98f75c8cd5c799e56041760f51f3a205338c55172cae7a3`，变更快照见 [533c4b5.patch](docs/ai4se/commits/533c4b5.patch)。验证日志见 [lease-fencing-verify.log](docs/ai4se/evidence/2026-12-17-lease-fencing-verify.log)，评估与测试说明见 [慢发送者 fencing 验证记录](docs/ai4se/evidence/2026-12-17-lease-fencing.md)。推送后 [GitHub Actions 运行 50095201718](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50095201718) 的根项目验证和制品检查通过，演示服务器部署步骤失败。公开元数据未提供部署失败原因，本次 `reliefmatch/` 本地验证不受该步骤影响。
- **待办**：团队评估是否需要 `DELIVERY_UNKNOWN`、人工核对与重放，或容器托管的租约续期。继续确认根目录应用和 `reliefmatch/` 的长期关系、正式 API/OpenAPI、Q09 和 Q10 信息。

### 2026-12-18｜汇报整体进展与未覆盖范围

- **阶段**：测试与评审、交付规划。
- **目标**：黄奇要求汇报项目整体进展，并列出尚未实现的功能和未运行的测试。盘点两个独立 Maven WAR 项目，区分已实现且有证据、实现但未充分覆盖、设计待定和环境未覆盖事项。
- **工具或模型**：Codex；具体模型标识未核实。使用 Git、PowerShell、源码检索、Maven 报告和既有 GitHub Actions 元数据。
- **AI 贡献与产出**：核对根项目 README、`reliefmatch/README.md`、API 源码、设计文档、问题清单、测试报告和 CI 配置。形成 [项目整体进展与未完成项](docs/ai4se/evidence/2026-12-18-project-progress.md)。确认 `reliefmatch/` 核心业务已实现并通过 7 项单元测试和 6 项集成测试，根目录 CI 不覆盖该子项目。
- **团队决定及原因**：用户要求继续推进并获取整体状态。本次没有改变业务规则。正式 OpenAPI、两个应用长期关系、未知投递处理、人工重放、租约续期、Q09 和 Q10 仍待团队确认。
- **审查与验证**：当前 `master` 与 `origin/master` 一致且工作区干净。最近 `reliefmatch/scripts/verify.ps1` 报告 7 项单元测试、6 项集成测试全部通过，零失败、零错误、零跳过。未重新运行测试，本次结果依据现有报告和已核对的源码、配置及 CI 元数据。
- **证据与提交**：盘点报告见 [2026-12-18-project-progress.md](docs/ai4se/evidence/2026-12-18-project-progress.md)。本次记录提交为 `1976d8ebf6a6b322ff39d1773f591589a8e108694b0733d12fd85141d0139ad4`，已推送至 `origin/master`。
- **待办**：确认正式 API/OpenAPI 和应用关系，补充 `reliefmatch/` 独立 CI，实施消息故障恢复、推荐边界、跨行不变量和稳定性专项测试。

### 2026-12-18｜补齐正式契约、故障恢复与专项边界测试

- **阶段**：实施、测试与评审、交付准备。
- **目标**：黄奇要求补齐正式契约、故障恢复配套和专项边界测试。工作范围限定为当前 `reliefmatch/` 实现，保留尚未确认的分页、未知投递状态和租约续期决策。
- **工具或模型**：Codex；具体模型标识未核实。使用 Git、Maven、PowerShell、Docker Desktop 4.99.0、Docker Engine 29.9.3、PostgreSQL Testcontainers 和 Artemis Testcontainers。
- **关键交互**：代码审查确认现有 API 资源和 record 响应结构后，生成 OpenAPI 3.0.3 文件。恢复方案采用失败事件查询和显式确认的单事件重放脚本，不新增业务状态。边界审查发现推荐汇总使用 `int` 可能溢出，改为 `long`。Artemis 回滚测试首次使用匿名事务上下文并被 broker 拒绝，随后改为认证事务上下文并通过。Docker BuildKit helper 镜像因本机 HTTPS 连接失败，验证脚本增加可选 `-DockerBuildKit 0` 参数后用 classic builder 完整通过。
- **AI 贡献与产出**：新增 [`reliefmatch/openapi.yaml`](reliefmatch/openapi.yaml)、[消息恢复运行手册](docs/第二阶段消息恢复运行手册.md)、`outbox-recovery.ps1`、统一 WebApplicationException 错误映射、OpenAPI 契约存在性测试、JMS 回滚重投测试、Outbox 失败事件重放测试和推荐边界测试。更新 API、推荐、消息和交接文档。
- **团队决定及原因**：用户授权继续实施和验证。本次不引入死信、`DELIVERY_UNKNOWN`、自动租约续期或批量重放，避免在未确认业务状态和运维流程前扩大接口与数据库范围。人工重放要求事件标识和 `-Acknowledge`，并保留通知唯一键幂等。
- **审查与验证**：`mvn -B clean test` 通过 12 项单元测试。`reliefmatch/scripts/verify.ps1 -DockerBuildKit 0` 完整通过 12 项单元测试和 8 项集成测试，零失败、零错误、零跳过。集成项包括 API 端到端 1 项、Artemis JMS 2 项、Outbox 3 项和 PostgreSQL 2 项。另在 Compose 中执行 `outbox-recovery.ps1 -ListFailed` 查询成功。首次 BuildKit 构建失败的原因是 Docker Desktop 无法连接 Docker Hub helper 镜像，classic builder 重试成功。
- **证据与提交**：详细记录见 [契约与恢复验证记录](docs/ai4se/evidence/2026-12-18-contract-recovery-boundary.md) 和 [完整验证日志](docs/ai4se/evidence/2026-12-18-contract-recovery-boundary-verify.log)。实现提交为 `d412e20fa1d490ad94b87b274e095533b59be3bcefa5f08971cec47cd8a5f3b4`，变更快照见 [d412e20.patch](docs/ai4se/commits/d412e20.patch)。
- **待办**：团队确认正式契约的分页、过滤和版本策略，决定死信、未知投递、人工重放和租约续期方案。继续补充真实跨资源崩溃时序、压力和长时间稳定性测试，并建立 `reliefmatch/` 独立 CI。

### 2026-12-18｜澄清应用目录与前端分工

- **阶段**：项目交接与职责核对。
- **目标**：黄奇询问仓库为何看起来有两套前端，并指出自己不负责前端实现。
- **工具或模型**：Codex；具体模型标识未核实。检查当前 Git 树、提交历史、项目 README、第二阶段交接文档及三人分工表。
- **AI 贡献与产出**：确认仓库保留根目录第一阶段 WAR 和 `reliefmatch/` 第二阶段 WAR。初次检查本地 `master` 时，根项目只有 `WEB-INF/web.xml`；本轮工作期间远端 `master` 合入 PR #2 `79235ed` 后，根项目加入双语控制台页面。当前两个 WAR 各自包含浏览器界面。已修改第二阶段交接文档，明确刘鸿铭主责页面与交互，黄奇负责后端算法和接口并参与评审、联调。
- **团队决定及原因**：三人分工表既有职责为刘鸿铭主责前端、黄奇评审。两个 WAR 项目的长期整合仍未有团队决定，本次没有新增前端实现任务。
- **审查与验证**：通过 `git ls-tree`、提交历史和分工文档进行只读核对。未修改或验证前端代码，也未运行构建或测试。
- **证据与提交**：职责依据见 [三人任务分工](三人任务分工.md)，项目布局说明见 [第二阶段设计与交接](docs/第二阶段设计与交接.md)。本次交接文字修订随本 AI4SE 记录提交。
- **待办**：由团队决定根项目和 `reliefmatch/` 两个应用是否合并或保留为独立项目。

### 2026-12-18｜联调刘鸿铭前端并完成终端用户流程测试

- **阶段**：实施、测试与评审、交付准备。
- **目标**：黄奇确认“当然需要合并，以刘鸿铭的前端为准”，并要求完成前后端联调和用户使用测试。随后明确通过终端命令行打开应用，不操作计算机。
- **工具或模型**：Codex GPT-6、PowerShell、Maven、Docker Desktop 4.99.0、Docker Engine、Node.js。并行只读审查对照前端调用与 Java API/OpenAPI 契约。
- **AI 贡献与产出**：将刘鸿铭的双语控制台移入 `reliefmatch/src/main/webapp/`，接入 bearer 登录、角色数据、需求和物资创建、双方案推荐、分配状态、通知与语言切换，移除根目录重复维护的页面。联调发现登出请求没有 Content-Type 时被 `AuthResource` 的类级 `@Consumes` 拒绝，导致令牌仍有效。为登出资源单独接受通配消费类型，并在 `ApplicationEndToEndIT` 加入无 Content-Type 登出及令牌撤销断言。其余 API 路径、方法和主要字段经只读审查未见不匹配。
- **团队决定及原因**：以前端归并使用刘鸿铭主界面为依据。按黄奇的后续指示只用终端 HTTP 请求，没有操作浏览器或桌面。手动测试及 Maven 集成测试数据保留在本地演示数据库。没有收到队友独立运行或评审结果。
- **审查与验证**：本地 Compose 应用运行在 `http://localhost:8080/reliefmatch/`。HTML、CSS、主脚本、翻译脚本及 readiness 均返回 HTTP 200。终端流程覆盖协调员、站点、供应商登录和四类列表、两项角色拒绝、需求和批次创建、双权重推荐、分配创建与两个状态流转、库存和需求汇总刷新、JMS 通知已读、登出后旧 token 返回 401。另运行 `node --check reliefmatch/src/main/webapp/app.js` 及 `node --test scripts/check-i18n.mjs`，后三项词条测试全部通过。`reliefmatch/scripts/verify.ps1 -DockerBuildKit 0` 完整通过，12 项单元测试和 8 项集成测试零失败、零错误、零跳过。BuildKit helper 镜像拉取失败后使用 classic builder，构建和验证成功。终端验证没有检查浏览器渲染、窄屏布局或真实点击与键盘操作。首次探测中测试脚本错误要求 API 提供 `gap` 字段，核对后确认接口返回 `quantity` 和 `allocated`，前端按此计算缺口，修正断言后流程通过。
- **证据与提交**：流程及剩余范围见 [终端联调记录](docs/ai4se/evidence/2026-12-18-liu-console-cli-integration.md)。手动新增测试需求、批次和分配 ID 及持久化状态记于该证据文件。实现与证据提交为 `6a36b259105b7e86c26b19b2e45fa36d6fb06686124f8956db2acbde760ea8b2`，变更快照见 [6a36b25.patch](docs/ai4se/commits/6a36b25.patch)。本条记录和快照索引随后追加到 AI4SE 提交。改动尚未推送。根目录 GitHub Actions 仍自动部署第一阶段 WAR，直接推送本次删去根页面的改动会部署没有控制台的 `ROOT.war`。部署目标切换未在此任务中完成。
- **待办**：如需发布整合后的应用，先由团队协调 `reliefmatch/` 的 CI、WAR 目标和演示主机运行环境，再推送到触发部署的分支。浏览器视觉与响应式验收仍待执行。当前协调员需求表单目标组织固定为唯一演示站点 `shelter-01`。

### 2026-12-18｜检查 PR #2 发布失败并衔接双语前端 API

- **阶段**：实施、测试与评审、交付诊断。
- **目标与交互**：刘鸿铭指出 PR #2 合并后的 GitHub Actions 部署步骤报 `ConnectionRefusedError`，并继续推进此前讨论的双语前端与 `reliefmatch` API 联调。
- **AI 贡献与产出**：核对 Actions 运行 [50106234836](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50106234836/job/154491826359) 和 `.github/workflows/verify.yml`、`deploy/demo/delivery.py`。错误出现在 SSH 远程 relay 连接演示主机回环端口 `127.0.0.1:28764`，该端口当时没有接收服务监听。前序构建、集成验证、制品下载与 WAR 校验通过；失败发生在服务器交付步骤。
- **实施改动**：在 `src/main/webapp/app.js` 将登录、需求、库存、推荐、分配和通知读取/写入接到 `/reliefmatch/api`，保存并恢复 Bearer 会话，映射服务端角色、字段和状态，处理会话过期和刷新失败；移除登录后的演示数据回退，使用实时数据展示总览统计；补齐双语接口状态文案、演示账号名和分配状态操作。为通知量补足单位时按后端既有类别与单位约定映射，没有改动后端 API。更新 `src/main/webapp/index.html`、`app.css` 和 `i18n.js`。针对接收进程未常驻的问题，新增 `deploy/demo/reliefmatch-receiver.service` 并在 `README.md` 记录安装、开机启用、端口和日志检查步骤。该服务单元尚未安装到演示主机。
- **团队决定及范围**：用户要求沿用双语前端并探讨前后端联调，随后明确要求推送。此次只推送 `integration/bilingual-reliefmatch-api` 分支，不创建新 PR 或合并到 `master`。部署失败的直接原因属于服务器运行状态，工作流没有启动远端接收服务的权限。当前 CI 只发布根项目 `ROOT.war`，不会构建或部署 `reliefmatch/` WAR；两个项目的数据表结构和数据源配置也不同，因此尚未证明其可在现有演示环境同源运行。
- **审查与验证**：`node --check` 检查两个前端脚本通过；`node --test scripts/check-i18n.mjs` 的 3 项双语测试通过；使用 Python 3 执行 `python -m unittest discover -s deploy/demo -v` 的 4 项发布测试通过；`git diff --check` 通过。首次误用系统 Python 2.7 执行发布测试失败，随后用 Python 3 重跑通过。尝试构建 `reliefmatch/` 时发现本机仅有 Java 17 且未安装 Maven；该项目要求 Java 21，故 Java 编译与端到端联调未验证。工作区未运行容器集成，也未重跑 Actions。
- **证据与提交**：联调界面和接收服务配置提交为 `eb3f4cf2505aef3577747adfc27f8257fd1ec7e625ffda276a12b483b32756ed`，变更快照见 [eb3f4cf.patch](docs/ai4se/commits/eb3f4cf.patch)。随后文档提交 `99eeaae668ee64debb27fba5f4db97058e13fa8b630e7203798ff600f917963c` 更新证据并与前一提交一并成功推送至 `origin/integration/bilingual-reliefmatch-api`。远端新分支已创建，本次未创建 PR。
- **待办**：由演示主机运维恢复并持续运行 `delivery.py receive` 服务，确认回环端口 `28764` 已监听后再重跑失败任务。另需团队确认两套应用的发布和数据库隔离方案，再验证真实浏览器登录及业务写入。

### 2026-12-18｜双语控制台、业务服务与演示环境联调

- **阶段与目标**　实施、测试与评审、交付。恢复演示访问和主分支发布，确保双语页面在同一地址调用真实业务接口。
- **用户指导**　先询问项目进度，再要求解决已发现的问题。用户指定应用运行在实验室环境，云服务器负责入口，授权通过一个独立分支发起评审，并暂缓报告及成员资料整理。
- **工具与产出**　Codex 检查了启动过程、进程锁、数据库目录、反向连接、GitHub Actions 和前端调用。采用同一 WildFly 的两个独立 WAR 和隔离数据库。根 Compose、浏览器业务测试与交付接收端共用这组应用，保留原有库存接口。
- **验证与决定**　发现运行环境重建后应用、接收器和连接会话均已退出。备份后恢复服务，主分支 [50129879240](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50129879240) 重跑成功。远端 25 项平台单元测试、12 项业务单元测试，以及 6 项发布测试、3 项双语测试通过。两个 WAR 已在演示环境通过就绪检查。团队评审待完成。
- **证据**　`deploy/business.cli`、`scripts/integration.sh`、`scripts/browser/flow.cjs`、`deploy/demo/test_delivery.py`。浏览器演练、CI 结果及提交快照待补充。

### 2026-12-18｜浏览器业务闭环验证

- **目标与工具**　用户要求解决联调问题。Codex 用 Chromium 按角色操作双语页面，并核对服务器状态和 GitHub Actions。
- **检查与产出**　登录返回 200 后，概览把已翻译的类别再次作为翻译键，导致工作台停止渲染。[首次 CI](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50231564105) 通过 8 项业务集成测试后也在浏览器步骤超时。修复概览渲染、推荐统计分母、取消状态显示和相同按钮重试的幂等键，并通过就绪接口提供演示业务日期。
- **验证与决定**　远端重新打包后，两套 WAR 在同一 WildFly 部署成功。公网 Chromium 实测三角色登录、登记需求及物资、语言切换与刷新、权重切换、分配确认、运输、交付、通知已读和退出通过。用户要求暂缓报告，评审与合并由团队负责。实现及快照见下方联调证据索引。

### 2026-12-18｜用户态服务恢复与库存对账

- **阶段与目标**　测试与评审、交付。按用户指定的主机分工，在受限环境中恢复进程并核实数据持久性。
- **检查与产出**　Codex 在原数据库进程的文件描述符中确认了继承的运行锁。已在启动 PostgreSQL 和 WildFly 时关闭父进程的锁描述符，检查进程身份，为应用、连接和发布接收器建立专用 tmux 监护会话，并配置用户 Bash 启动检查。`scripts/check-coordination.sql` 按有效分配核对批次消耗和需求分配量。
- **验证与决定**　关闭接收器会话后 7 秒自动恢复。停止项目的全部会话、Java 服务和数据库后，用户 Bash 启动触发恢复，7 秒后公网就绪。3 条需求、3 个批次、2 笔交付和 6 条通知均保留，库存、需求差异各为零。关闭和重启仅限项目服务。平台休眠后仍依赖环境唤醒及启动钩子执行。团队评审待完成。
- **证据**　`deploy/demo/*.sh`、`scripts/check-coordination.sql`、`scripts/integration.sh`，提交和验证记录见联调证据索引。

### 2026-12-18｜联调证据索引

- **阶段与目标**　测试与评审、交付。用户要求采用独立分支交给团队评审，暂缓课程报告。Codex 汇总运行证据并核对账号和部署说明。
- **实施与提交**　[双 WAR、CI 与浏览器测试 `e8de491`](docs/ai4se/commits/e8de491.patch)、[登录后渲染与业务日期 `1cbcc69`](docs/ai4se/commits/1cbcc69.patch)、[用户态服务恢复与对账 `3477017`](docs/ai4se/commits/3477017.patch)。快照省略作者信息，移除的界面人名做了脱敏。
- **验证**　[CI 50232030128](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50232030128) 验证及制品检查通过。手动校验并安装该 PR 制品，在真实 WildFly 上模拟激活后校验失败，两个 WAR 均恢复到原校验值。公网 Swagger、重启和对账结果见[联调验证](docs/ai4se/evidence/integrated-demo.md)。
- **决定与待办**　[PR #4](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/pull/4) 交由团队评审，合并后核对首次成对自动发布。应用环境休眠时由实验平台唤醒。成员时间、个人资料和课程报告待团队安排。

### 2026-12-18｜切换 ReliefMatch CI 与协调员组织选择

- **阶段**：实施、测试与评审、交付准备。
- **目标**：黄奇要求把 CI 和演示部署目标切换到 `reliefmatch/`，并消除协调员创建需求时把目标组织固定为 `shelter-01` 的限制。
- **工具或模型**：Codex GPT-6；PowerShell、Git、Maven 3.9.9、Docker Desktop、WildFly 38、PostgreSQL、Artemis、Node.js 和 Python 3.13 容器。
- **关键交互**：部署审查确认现有接收器继续要求 `ROOT.war`，而第二阶段 WAR 需要独立 `reliefmatch_v2` schema、两个数据源和 `ReliefMatchEvents` 队列。保留包名兼容性，改为验证并上传 `reliefmatch/` 的同一 WAR 字节。合并最新 `origin/master` 时发现远端把刘鸿铭控制台放回根项目，按团队决定保留 `reliefmatch/` 中已联调的控制台并删除根项目重复前端。第一次集成验证暴露 `/api/health` 兼容路由被认证过滤器拦成 401，修正公开健康白名单后通过。根上下文冒烟测试又发现容器重建后端口变化，验证脚本改为重新读取实际发布端口。
- **AI 贡献与产出**：新增协调员专用 `GET /api/organizations/shelters` 及 OpenAPI 契约，加入第二个演示站点和账号。前端登录后加载组织列表，安全转义显示名称和区域，校验提交的组织 ID，并将所选组织写入需求请求。CI 使用 Java 21 和 `scripts/verify-reliefmatch.sh`，验证隔离 Compose 项目、临时端口、完整测试、`ROOT.war` 根上下文和 readiness。部署文档加入独立 schema、WildFly 数据源/JMS 前置配置和 `RELIEFMATCH_HOST_PREPARED` 门槛。更新接收器健康探测和 Linux 回滚测试。
- **团队决定及原因**：以刘鸿铭的 `reliefmatch/` 控制台为唯一前端，根目录不再作为演示界面。继续使用 `ROOT.war` 只为兼容现有接收器协议。远端主机配置尚未实际执行，故自动发布由 `RELIEFMATCH_HOST_PREPARED=true` 门槛保护，避免未经 schema 和 WildFly 配置验证就切换线上版本。
- **审查与验证**：`reliefmatch/scripts/verify.ps1 -DockerBuildKit 0` 通过 12 项单元测试和 8 项集成测试，零失败、零错误、零跳过，并通过同一 `ROOT.war` 根上下文 readiness 检查。集成测试包括两个 shelter 列表、权限、选择 `shelter-02` 创建需求及目标站点可见性。Linux Python 3.13 容器中 5 项部署测试通过。两个前端脚本语法检查、3 项双语词条测试、Bash 语法检查和 `git diff --check` 通过。三处 WAR 文件 SHA-256 均为 `FD7D9840A6AD35F87F433847F48C174320A6B3EE5E8FD4F6983E3A5C78B5DADF`。终端 smoke 检查本地页面 HTTP 200、北区账号入口存在、readiness 为 UP。推送后的 GitHub Actions 运行 `50283931098` 在 ReliefMatch Compose 步骤失败，公开接口未提供该步骤日志。Git Bash 复现先通过全部测试，随后暴露 Windows 缺少 `python3`，脚本已加入 `python3`/`python` 回退并在 CI 使用固定隔离端口。修复后的本地 Bash 脚本通过 8 项集成测试且无跳过，并通过根上下文 readiness。未进行浏览器视觉检查，也未在远端主机执行 schema 或 WildFly 前置配置。
- **证据与提交**：实现提交为 `b644a8b`，合并最新远端 `master` 的提交为 `857f667`，证据提交为 `612032b`、`26b323f` 和 `e30458c`。修复后的 GitHub Actions 运行 [50305545077](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50305545077) 的 verify、制品检查和 delivery 作业成功，部署步骤因 `RELIEFMATCH_HOST_PREPARED` 未启用而跳过。详细证据见 [2026-12-18-ci-reliefmatch-org-selector.md](docs/ai4se/evidence/2026-12-18-ci-reliefmatch-org-selector.md)，实现快照见 [b644a8b.patch](docs/ai4se/commits/b644a8b.patch)。
- **待办**：由主机运维执行 `deploy/prepare-reliefmatch.sql` 和 `deploy/reliefmatch-online.cli`，确认 `/api/health/ready` 后设置 `RELIEFMATCH_HOST_PREPARED=true`。之后再让 GitHub Actions 执行一次受保护的演示部署，并核对公开演示入口。浏览器渲染、窄屏和键盘可用性仍待人工验收。

### 2026-12-18｜将线上预配置纳入受保护发布流程

- **阶段**：实施、测试与评审、交付。
- **目标**：黄奇要求不跳过部署步骤，执行 `reliefmatch_v2` schema、WildFly 数据源和 `ReliefMatchEvents` 队列预配置，并完成线上版本切换。
- **工具或模型**：Codex GPT-6、PowerShell、Git、GitHub Actions、OpenSSH；具体线上主机凭据不写入记录。
- **关键交互**：检查发现仓库变量 `RELIEFMATCH_DEPLOY_ENABLED=true`，`RELIEFMATCH_HOST_PREPARED` 尚未设置，因此原 delivery 步骤会跳过。历史本地 SSH 地址 `192.168.15.129` 当前连接超时。最初计划在验证通过后用现有部署 key 执行预配置；实际 Actions 验证证明该 key 限制为制品 relay，因此已按后续诊断改为要求独立主机管理 key。
- **AI 贡献与产出**：新增 [deploy/prepare-online.sh](deploy/prepare-online.sh)，幂等创建 `reliefmatch_v2` schema，检查或添加 `ReliefMatchV2DS`、`ReliefMatchJpaDS` 和 `ReliefMatchEvents`，必要时 reload WildFly，并等待 root/context readiness。更新 [.github/workflows/verify.yml](.github/workflows/verify.yml)，让 `preconfigure` 在 `verify` 成功后运行，delivery 依赖其成功结果，移除未设置 `RELIEFMATCH_HOST_PREPARED` 导致的静默跳过。更新 [README.md](README.md) 说明新的发布门槛。
- **团队决定及原因**：保留 `RELIEFMATCH_DEPLOY_ENABLED` 作为人工发布开关。预配置失败时继续阻断版本切换，避免把未验证的 schema 或 WildFly 配置带入线上。脚本不打印数据库密码、部署密钥或其他凭据。
- **审查与验证**：PowerShell 中用 Git Bash `bash -n deploy/prepare-online.sh` 通过，`git diff --check` 通过，Python YAML 解析通过。线上 schema、数据源、队列及新 WAR 尚未由 Actions 执行，待本次推送后的工作流结果确认。
- **证据与提交**：待提交并推送；运行链接、主机预配置输出、部署摘要和线上 readiness 待补充。当前工作区没有可公开记录的线上凭据。
- **待办**：推送后检查 `verify`、`preconfigure` 和 `delivery` 作业。若预配置报告远端账户无 shell、数据库权限或 WildFly CLI 权限，需由主机运维提供相应权限后重跑。

### 2026-12-18｜线上预配置访问路径诊断

- **阶段**：交付、测试与评审。
- **目标**：黄奇要求执行线上 schema、WildFly 数据源和队列预配置，且不跳过版本发布步骤。
- **工具或模型**：Codex GPT-6、PowerShell、Git、GitHub Actions REST API、OpenSSH。读取了李胤龙提供的课程组联调指南，并只检查演示账号文件的字段名。指南作为环境背景材料核对，账号密码未输出或使用。
- **关键交互**：指南说明当前公网健康接口为 `/api/health`，队列名为 `AllocationEvents`。本地只读 GET 返回旧版健康状态，不能证明第二阶段 ReliefMatch 已上线。仓库中 `RELIEFMATCH_DEPLOY_ENABLED=true`；现有部署 key 名为 `RELIEFMATCH_DEPLOY_KEY`，用于受限的 artifact relay。用户要求完成部署，因此推送了在成功验证后执行预配置并依赖其成功结果的工作流改动。
- **AI 贡献与产出**：新增 [deploy/prepare-online.sh](deploy/prepare-online.sh) 以幂等准备 `reliefmatch_v2` schema、两个数据源和 `ReliefMatchEvents` 队列，并等待 root readiness。Actions 运行 [50313021384](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50313021384) 中 `verify` 成功；预配置通过现有 key 返回 `Deployment rejected`，delivery 因依赖失败而跳过。复核后发现该 key 对应 `delivery.py relay` 强制命令，不能用于 shell。修正工作流为要求单独的 `RELIEFMATCH_PRECONFIGURE_KEY`。后续运行 [50316209381](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50316209381) 的 `verify` 成功，预配置因未设置该独立 key 明确失败，delivery 继续阻止切换。详细证据见[线上预配置诊断](docs/ai4se/evidence/2026-12-18-online-preconfigure-blocked.md)。
- **团队决定及原因**：遵循黄奇“不要跳过部署步骤”的要求，保留预配置成功作为 WAR 切换前置条件。李胤龙指南中的演示账号只用于应用联调，不视为主机授权或数据库管理员凭据。
- **审查与验证**：终端只读探测指南提供的公网健康 URL，得到 HTTP 200 和 `{"queue":"AllocationEvents","status":"UP"}`。历史 SSH 地址 `192.168.15.129` 超时；另一个旧 `known_hosts` 地址存在主机密钥变更并拒绝现有本地 key。没有对指南中的公网 HTTPS 地址尝试 SSH，因为没有该地址的已核实 SSH 主机密钥。GitHub 仓库 secret 名称列表确认无 `RELIEFMATCH_PRECONFIGURE_KEY`。`deploy/prepare-online.sh` 的 Bash 语法、工作流 YAML 解析和 `git diff --check` 通过。Actions run `50316209381` 的完整 `verify` 成功，随后预配置按缺少管理员 key 的原因失败，delivery 未运行。线上 schema、WildFly 资源及 WAR 均未切换。
- **证据与提交**：工作流与幂等脚本提交 `7f750c2` 已推送。修正提交为 `988bea0ee927fcbb54c63dd0db4eea091421fca1e8ca80e910c60c5c34d3cf51`，变更快照见 [988bea0.patch](docs/ai4se/commits/988bea0.patch)。后续诊断记录提交为 `c84e9b7a88ef71f73374412ac541fba961d94486a0ee96a427e624c31e12dff2`，变更快照见 [c84e9b7.patch](docs/ai4se/commits/c84e9b7.patch)。没有保存任何密钥、密码或演示账号内容。
- **待办**：需要由有主机管理权限的一方为仓库配置独立 `RELIEFMATCH_PRECONFIGURE_KEY`，或提供可用且获授权的主机维护通道。之后重跑完整 `master` 流程，核验预配置、WAR 健康切换及公开健康接口的队列/版本状态。

### 主分支单 WAR 自动发布与应用机检查

- **阶段与目标**　实施、测试与评审、交付。用户询问预配置密钥的用途，并要求“请开始调整”。目标是保留环境检查，让已有受限密钥继续负责交付。
- **决策与产出**　Codex 核对 `master` 的单 WAR 构建、网关转发、应用机的本地连接池、消息队列与进程监护。按成员确认的主机分工，将检查放在应用机接收器内，沿用独立业务库。保留团队的双语控制台和动态受助点选择，增加根路径浏览器测试和重启对账。仓库合并由团队评审决定。
- **审查与验证**　主分支运行 `50317102039` 的验证通过，发布在预配置步骤中断。远端实测两个数据源连接正常、队列已绑定且未暂停，原业务数据对账通过。Java 21 的 12 项单元测试、7 项发布测试和 3 项双语测试通过。完整 CI、线上切换和合并后首次推送的结果待验证。
- **证据**　`.github/workflows/verify.yml`、`deploy/demo/`、`scripts/verify-reliefmatch.sh`、`scripts/browser/flow.cjs`。提交与快照见后续验证记录。

### 单 WAR 发布验证与交付证据

- **阶段与工具**　实施、测试与评审、交付。用户要求调整自动发布，并询问开发调试所需的权限。Codex 使用 GitHub Actions、隔离的 WildFly 和 PostgreSQL 实例以及演示站验证发布链路。团队可直接在本地启动 Compose 和运行测试。
- **实现与提交**　[394d5dc](docs/ai4se/commits/394d5dc.patch) 对齐 `ee5bf30`，快照保存合并相对该主分支的流水线、接收器、应用和测试变更。运行和回退约定见[主机运维](deploy/demo/README.md)。
- **CI 证据**　[50323846924](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50323846924) 完成 12 项单元测试、8 项集成测试、7 项发布测试、3 项双语测试、Chromium 业务流程、重建对账和单 WAR 下载校验。PR 事件的 SSH 部署步骤按条件跳过。
- **演示站验证**　隔离环境注入激活后失败，确认回退到原始 WAR 并成功重试。维护端核对 PR 事件、提交与制品摘要，完成数据库和消息日志备份后安装 `ROOT.war`，SHA-256 为 `ec4921e6932d14c38557c113b2201c243212ed9d00c120818b36ea042ed8d539`。公网四账号登录、权限、退出、双受助点列表和 Swagger 就绪调用均通过。3 条需求、3 个批次、2 笔交付、12 条通知保留，对账差异为零。网关兼容 `/reliefmatch/api`，新工作台使用 `/api`。
- **发布权限与团队决定**　真实网关中继拒绝 PR 事件，当前制品保持一致。应用机单独核验 `master` 运行 `50317102039` 的原始 WAR 来源和摘要通过，未执行该历史制品的切换。沿用用户授权的独立分支和 [PR #4](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/pull/4)，团队评审、合并及合并后首次真实 SSH 自动发布待完成。

### 2026-12-18｜同步部署策略并完成线上切换

- **阶段**：实施、测试与评审、交付。
- **目标与交互**：黄奇要求在李胤龙更新部署策略后同步远端仓库，并再次执行线上切换。
- **同步与设计**：工作区在 `ee5bf30` 干净，`git fetch origin` 获取 PR #4 合并后的 `d97bf72`，随后 fast-forward 同步。新策略由应用主机上的接收器执行只读 WildFly 预检，再通过现有受限 relay 收取并校验测试制品。Java/WildFly 与 HTTPS 网关分工；业务功能使用独立 `coordination` 数据库，库存数据库保持分开。预检覆盖两个数据源的 JNDI、JTA、JDBC URL 和连接池、持久且未暂停的 `ReliefMatchEvents` 队列，以及已有发布版本的一致性。应用 readiness 检查依赖业务数据库迁移完成。
- **旧方案更正**：此前提出的 `reliefmatch_v2` 共享 schema 和 `RELIEFMATCH_PRECONFIGURE_KEY` 不适用于合并后的课堂主机策略。此主机使用单独 `coordination` 数据库和本机 WildFly 预检；工作流不再要求预配置私钥，也不通过部署 relay 执行任意 shell。
- **验证与结果**：主分支 GitHub Actions 运行 [50328799484](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50328799484) 对提交 `d97bf7206cb8376d55aaa821d8940ac55d68e298255fedd826ecaebcdb81493b` 完成 `verify`、浏览器与恢复检查、制品核验及线上部署，结论 `success`。发布日志为 `Verified deployment healthy`，部署 WAR 的 SHA-256 为 `8ab0659bdd0f328c47db3d641bb2a8b76d7eea8745ddee514250485cbff58e49`。终端请求公网根页面、JS、CSS、翻译脚本、Swagger、OpenAPI 和 readiness 均返回 HTTP 200。readiness 确认业务数据库连接正常。公网 health 不显示队列详情，队列状态由接收器通过本机 WildFly 管理端在发布前核验。
- **证据与提交**：具体配置及验证摘要见[线上切换证据](docs/ai4se/evidence/2026-12-18-online-cutover-success.md)、[主机运行说明](deploy/demo/README.md)和 [CI 工作流](.github/workflows/verify.yml)。本次记录与证据提交为 `e6eb24dda6aec86fcbf718016d6f09dc0bc5536fa2479bf56d61214b2250fe5d`，变更快照见 [e6eb24d.patch](docs/ai4se/commits/e6eb24d.patch)。GitHub `master` 已快进同步至 `d97bf72`。
- **待办**：无需再配置 `RELIEFMATCH_PRECONFIGURE_KEY`。本次仅执行 CI 中的 Chromium 流程和命令行线上 GET 检查，未进行新的线上人工登录会话；后续如果要验收真实账号用户流程，按课程组指南使用授权的演示账号。

### 2026-12-19｜核对线上演示数据

- **阶段**：实施核查、测试与评审、交付。
- **目标与交互**：黄奇先要求将旧 inventory 库迁入线上 `coordination` 并保留源库，随后将范围收窄为只确保演示所需数据进入线上库。
- **AI 贡献与产出**：检查 `reliefmatch` 的 V1 至 V3 版本迁移和 `SchemaInitializer`。V2 包含 `shelter-01`、`supplier-01`、区域距离、示例库存批次和示例需求；V3 增加 `shelter-02`。应用启动时会按版本执行迁移，并幂等创建四个演示账号。部署文档说明 inventory 数据库与 `coordination` 分离。
- **团队决定及原因**：按黄奇收窄后的范围，只保留业务演示数据需求，不导入旧 inventory 的完整历史，不清理线上既有演练记录。当前已部署代码包含这些种子迁移，因此本次没有额外写入线上数据库。
- **审查与验证**：此前线上切换记录显示提交 `d97bf72` 的发布运行 [50328799484](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50328799484) 成功，应用 readiness 为 HTTP 200；随后包含证据更新的主分支运行 `50331206196` 也成功。依据应用启动迁移与成功 readiness 判断演示种子已由线上应用初始化。此次未直接查询线上表行数，因此精确当前计数仍未核验；未执行重复导入，也未运行测试。
- **证据与提交**：种子定义见 `reliefmatch/src/main/resources/db/migration/V2__seed_demo_data.sql`、`V3__seed_second_shelter.sql` 和 `reliefmatch/src/main/java/org/reliefmatch/persistence/SchemaInitializer.java`；部署边界与线上 readiness 证据见 `deploy/demo/README.md` 和 `docs/ai4se/evidence/2026-12-18-online-cutover-success.md`。本次 AI4SE 记录提交为 `31b1c9b`，快照见 [31b1c9b.patch](docs/ai4se/commits/31b1c9b.patch)。
- **待办**：若需要逐表数量证明，可由有主机数据库读取权限的运维人员对线上 `coordination` 执行只读计数核对。旧 inventory 库仍保持独立。

### 2026-12-21｜修复供应库存输入校验

- **阶段**：实施、测试与评审、交付。
- **目标与交互**：黄奇报告供应库存登记允许小数数量，且允许到期日期早于供应日期，并要求修复后推送。
- **AI 贡献与产出**：供应登记 API 改为以 `BigDecimal` 接收数量并用 `intValueExact()` 检查整数与范围，使用 `BusinessClock.today()` 拒绝早于业务供应日的到期日期。现有页面已有对应客户端检查。端到端测试增加小数数量和过期日期两个 400 响应场景。
- **团队决定及原因**：供应日期采用应用既有业务日定义，时区为 Asia/Shanghai，演示环境可由 `BUSINESS_DATE` 固定。
- **审查与验证**：Java 21 下 Maven `clean verify` 构建成功，12 项单元测试全通过，OpenAPI 契约测试通过。端到端回归用例已加入，但本机 Docker API 未运行，无法执行 Docker Compose 集成测试。`git diff --check` 通过。
- **证据与提交**：实现和回归用例提交为 `6b0ceb5`，变更快照见 [6b0ceb5.patch](docs/ai4se/commits/6b0ceb5.patch)。
- **待办**：推送 `master` 后检查 GitHub Actions 的集成测试和线上部署结果。

### 分配幂等冲突与供应登记边界验证

- **阶段与目标**　测试与评审。成员反馈供货数量 `1.5`、早于供应日的到期日曾被接受，以及同键把分配数量从 1 改成 2 时收到库存不足。用户提供了响应截图，原始请求体尚未提供。
- **工具与核查**　Codex 对照 `AllocationService`、`SupplyResource`、迁移及事务逻辑和 [主分支运行 50661255277](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50661255277)。演示服务器的 WAR 摘要与 `31f7105` 的制品一致，包含供应校验提交 [6b0ceb5](docs/ai4se/commits/6b0ceb5.patch)。
- **线上验证**　业务日为 `2026-12-14`。小数数量和 `2026-12-13` 到期的登记请求均返回 400 `INVALID_SUPPLY`。只读核对两笔已耗尽批次的分配及其幂等记录，用原始业务键重试数量 1 均返回 200 和原分配 ID。仅修改数量为 2 均得到 409 `IDEMPOTENCY_KEY_REUSED`。复测前后分配、库存、需求和通知一致，对账通过。
- **隔离验证**　在独立 WildFly、PostgreSQL 环境运行相同线上 WAR。库存 1、需求 5 时首次分配 1 返回 201，同键重试返回 200，同键改为 2 报幂等冲突。使用新键或在键尾附加空格再申请 2 均返回 409 `INSUFFICIENT_STOCK`。截图中原始 409 的触发条件仍需对照实际发出的请求体。到期日等于业务日的批次登记成功。
- **产出与决定**　保留现有业务判断次序。`ApplicationEndToEndIT` 校验具体错误码和目标批次、需求计数，`reliefmatch/openapi.yaml` 说明业务日、重试与冲突语义。Java 21 下 12 项单元测试、3 项应用端到端测试全部通过，零跳过。团队评审待完成。实现提交 [4891fce](docs/ai4se/commits/4891fce.patch)。
