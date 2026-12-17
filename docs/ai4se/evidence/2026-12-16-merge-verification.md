# 2026-12-16 合并与 CI 验证

## 环境

- Windows 11 工作区，Java 21，Docker Desktop 4.99.0，Docker Engine 29.9.3。
- 容器镜像使用 Maven 3.9.9 / Temurin 21、WildFly 38.0.1、PostgreSQL 16。
- 远端默认分支为 `master`，`origin/master` 指向 `6cd07db`。仓库没有 `main` 分支。

## 构建与测试

- 根项目执行 `mvn -B clean verify`，结果为 `BUILD SUCCESS`。
- `reliefmatch` 项目执行 `mvn -B -Pintegration-tests -Dit.test=PostgresSchemaIT,ArtemisJmsIT verify`，7 项单元测试、1 项 Artemis 测试和 2 项 PostgreSQL 测试通过，零跳过。
- Linux Python 3.13 容器执行 `python -m unittest discover -s . -v`，4 项部署测试全部通过。使用容器是因为 Windows 当前账号无法创建符号链接，CI 的 `test_rollback_then_success` 需要该能力。

## Docker Compose 集成验证

首次执行在镜像构建、PostgreSQL 和 WildFly readiness 检查后退出，原因是 Windows Git Bash 环境没有 `python3` 命令。第二次通过临时 shell 函数映射本机 Python 后，5 组 HTTP 检查通过，但容器内 JMS 探测脚本因工作区 CRLF 行尾使 Bash 将 `pipefail` 解析为非法选项而退出。两次失败日志分别见 `2026-12-16-integration-rerun.log` 和 `2026-12-16-integration-windows-rerun.log`。

修复是在 `.gitattributes` 中声明 `*.sh text eol=lf`，并将现有 shell 脚本工作区行尾转换为 LF。随后用同一临时 Python 兼容函数重跑 `./scripts/integration.sh`，完整通过。证据日志见 `2026-12-16-integration-lf-rerun.log`。验证覆盖应用镜像的 Maven 构建与 25 项单元测试、PostgreSQL readiness、WildFly readiness、5 组 API 行为、AllocationEvents JMS 发收、容器重建及重启后库存持久化。脚本退出时已删除本轮专用容器、网络、测试卷和镜像。

临时 Python 兼容函数仅用于在 Windows Git Bash 触发本机已安装的 Python 3.13，不属于仓库代码。CI 使用 Ubuntu，自带 `python3`，不需要该兼容函数。

## 合并检查

- `origin/master` 已合并到本地 `master`。唯一冲突为 `AI4SE.md`，两侧记录均予保留。
- `git diff --cached --check` 和 `git diff --check` 均无空白错误。
- `.env` 含本地测试凭据，已由合并进来的根 `.gitignore` 忽略，未列入提交。
- 合并提交为 `d30488be7d7e696cda61cee5300a8b9d565a5918390af22ec8e18a8dc29e556b`，相对合并前本地分支的变更快照为 `../commits/d30488b.patch`。首次推送从 `6cd07db` 更新到 `3eef61d7538316cc09cc4d2000c1f1fd6987baedccd8e9dfac3fee0fc9c29e75`，并通过 `git ls-remote` 核验。

## 首次远端 Actions 结果与 WAR 导出修复

- 首次推送触发的 [Actions 运行 49742515679](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49742515679) 已完成，部署规则测试通过，`Build, run unit tests and exercise the Compose stack` 步骤退出码为 1。公开日志归档接口要求仓库管理员权限，未能取得步骤完整日志。
- 在 Windows 工作区先前执行过 Maven 构建，因此本地已有被忽略的 `target/`。GitHub 新检出工作区没有该目录。独立复现表明，`docker cp <container>:/etc/hosts <temp>/target/ROOT.war` 在父目录缺失时返回退出码 1 和 `directory .../target does not exist`。这与工作流仅在 `EXPORT_WAR=true` 时执行的 WAR 导出路径相符。
- `scripts/integration.sh` 已在导出前执行 `mkdir -p target`。在一份 `git archive HEAD` 干净源码副本中，确认开始时 `target/` 不存在，再运行 `EXPORT_WAR=true ./scripts/integration.sh`。所有 API、JMS 和持久化检查通过，Compose 成功重建容器，WAR 复制到 `target/ROOT.war`，且文件非空。完整输出见 `2026-12-16-integration-export-clean-rerun.log`。
- WAR 导出修复提交为 `92b41b675dba7e3894dc53fdd04413e5eb8489ef6ebc11419f59b2325722c585`，变更快照见 `../commits/92b41b6.patch`。提交 `38b3d2cbe0ae378463ca224322886da1ea08023c0682c17d03522a8609ae3d40` 已推送并通过 `git ls-remote` 核验为远端 `master`。
- 修复后的 [GitHub Actions 运行 49746278813](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49746278813) 全部通过。部署规则和回滚测试、Compose 构建及集成验证、WAR 制品保存、解压校验与自动部署步骤均为成功。
