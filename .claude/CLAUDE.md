# Archery 项目说明

## 项目概述
Archery **1.14.0** — 开源 SQL 审核查询平台（hhyo/Archery）。基于 Django 的 SQL 审核、查询、执行、归档、脱敏、慢日志平台，支持 MySQL/MariaDB/Oracle/MongoDB/PgSQL 等多数据库。本仓库为 Archery 源码本体（非基于 Archery 的派生项目）。

## 技术栈
- **后端**：Python 3.10+ / Django 4.2 / **django-q2（异步队列，非 Celery）** / MySQL 8（元数据）/ Redis / DRF（REST API 在 `sql_api/`）
- **前端（现状）**：Django Template + **Bootstrap 3.4.1** + SB Admin 2 + jQuery + bootstrap-table + bootstrap-select + metisMenu + Ace Editor + sql-formatter
- **前端（迁移中）**：BS3 → Bootstrap 5.3 升级改造进行中，见下方"前端迁移"与 `ARCHERY_BOOTSTRAP5_ASSESSMENT.html`

## 关键目录
| 路径 | 用途 |
|---|---|
| `sql/` | 工单/查询/审核/引擎/脱敏/归档核心；`models.py`、`sql_workflow.py`、`sqlquery_service.py`、`engines/`、`utils/data_masking.py`、`archiver.py` |
| `common/` | 认证/中间件/配置/全局模板与静态资源；`templates/base.html`（38 页继承）、`static/`（vendor + `dist/js/` 业务 JS） |
| `sql_api/` | DRF REST API；工单提交在 `serializers.py`、执行在 `api_workflow.py` |
| `src/docker/` | 部署编排（docker-compose、nginx、supervisord） |
| `archery/settings.py` | Django 配置；`CURRENT_AUDITOR`（审批器替换缝）在 L83 |

## 已确认的架构约束（避免重复造轮子）
- **脱敏已内置**：`DataMaskingColumns`/`DataMaskingRules` + `sql/utils/data_masking.py` + 各引擎 `query_masking()`，在线查询已应用。缺：导出脱敏、白名单、hash/truncate/null 策略、失败默认严格。
- **审批链可配置**：`WorkflowAuditSetting`（资源组×工单类型，节点=Django Group）；`CURRENT_AUDITOR` 可整类替换审批器。
- **免审机制已有**：`auto_review`（按 `InstanceTag`+db类型+影响行数自动通过）。
- **实例无 `env` 字段**：生产/预发用 `InstanceTag` 区分。
- **异步队列是 django-q2**，不是 Celery。
- **查询接口已迁 REST**：`/api/v1/sqlquery/*`，`sql/query.py` 旧视图是死代码。
- **前端**：`base.html` 只有 `title/content/js` 三个 block，**无 `extra_css`**；BS3 无 CSS 变量体系；列表已 bootstrap-table AJAX；详情审批是传统表单。

## 前端迁移（当前主线工作）
- **方案**：`.claude/Archery前端升级改造方案.md`（用户拟，BS3→BS5.3 + jQuery 3.7 + 组件升级）
- **评估**：`.claude/ARCHERY_BOOTSTRAP5_ASSESSMENT.html`（Phase 0 盘点：44 模板/13,485 行内联 JS/970+ BS5 移除类名/bootstrap-table 144 次/selectpicker 205 次）
- **PoC 已通过**：`.claude/PoC_bootstrap5_验证.html`——bootstrap-table×BS5 兼容、selectpicker×BS5 兼容；`.tab('show')`/动态 modal/`data-bs-*` 需改 API；`.button('loading')` 需自研替代
- **两个前置结论**：① Tabler 替 SB Admin 2 可行（省 3-5 人日 + 原生暗色）；② config.html 248 处旧类名是**手写 HTML**（非 Django form 渲染），直接改模板即可，不动 form 定义
- **修正后工作量**：正常 45-55 人日 / 保守 70-85
- **拆解清单**：`.claude/前端迁移子任务清单.md`（完全独立子任务，每个完成后 `/clear` 再启动下一个）
- **Release 归属**：前端迁移（P0+P6+P7）整体归属 **Release 1**（前端主线），后端 P2–P5 降 Release 2；详见 `.claude/Archery二次开发修正方案.md`「优先级重排」
- **进度追踪**：`.claude/实施进度.md`（当前状态快照 + 阶段/ST 进度表 + 倒序日志，每完成一个 ST/阶段更新）

## .claude 文件索引
| 文件 | 用途 |
|---|---|
| `CLAUDE.md` | 本文件——项目说明与文件索引，新会话首先读此 |
| `Archery二次开发修正方案.html` | 修正后方案（grilling 压力测试 + 前端 P6 升级为 BS5.3 全迁移 + Release 1/2 划分，token 95–157 万） |
| `Archery二次开发修正方案.md` | 修正方案纯文本版（与 .html 内容一致，含 Release 1/2 划分，供跨智能体同步） |
| `Archery前端升级改造方案.md` | 前端 BS3→BS5.3 迁移方案（用户拟） |
| `ARCHERY_BOOTSTRAP5_ASSESSMENT.html` | 前端迁移评估报告（Phase 0 盘点 + 工作量校准 + 替代路径） |
| `PoC_bootstrap5_验证.html` | BS5 兼容 PoC（验证核心组件在 BS5 下可迁） |
| `前端迁移子任务清单.md` | 迁移子任务拆解（独立可执行，配合 /clear 流程） |
| `实施进度.md` | 二开实施进度追踪（当前状态快照 + R1/R2 进度表 + 倒序日志）；/clear 后首读此 + CLAUDE.md 恢复上下文 |
| `settings.local.json` | Claude Code 本地权限设置 |

## 约定
- 前端迁移**不改 Django 后端业务逻辑**（纯前端基础设施升级）。
- **渐进迁移、阶段性提交、始终保持可回滚**；每子任务一个 commit。
- 真实迁移**必须逐页跑 JS 验证**（无构建系统、13,485 行内联 JS，改类名后易脚本中断）。
- 动工前校验落点行号（上游更新会漂移）。
