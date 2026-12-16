# 2026-12-16 合并前验证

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
- 合并提交为 `d30488be7d7e696cda61cee5300a8b9d565a5918390af22ec8e18a8dc29e556b`，相对合并前本地分支的变更快照为 `../commits/d30488b.patch`。本记录更新时，推送仍待完成。
