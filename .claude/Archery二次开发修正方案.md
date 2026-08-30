# Archery 二次开发修正方案

> 基于 Archery 1.14.0 真实架构 · 已通过 grilling 压力测试

原方案把 Archery 当空白底座设计，实际它已内置脱敏、查询/导出工单、可配置审批链、通知、认证、对象存储。本方案按真实代码标注每个改造点的复用与自研落点，纠正技术栈偏差，并重排优先级。

本版已经过 grilling 压力测试：**16 项决策落定、10 处修正回写**。后因前端路线升级（P6 换肤→BS3→BS5.3 全迁移），token 估算更新为 **95–157 万**（中位 ~120 万）。

| 指标 | 值 |
|---|---|
| 版本 | 1.14.0 |
| 阶段 | 0–8 |
| Token | 95万–157万 |
| 前端 | BS3→5.3 升级中 |
| 状态 | 已压力测试 |

---

## 修正总览

原方案可行，但不修正就照做会返工。四处认知偏差影响最大——它们决定了 P4 要砍半、P3 落点要改、P5 技术栈要换、P6 前端路线升级。

**① 脱敏已内置，不要自建中间件**
Archery 已有 `DataMaskingColumns/DataMaskingRules` 模型 + `sql/utils/data_masking.py`(310 行) + 各引擎 `query_masking()` 钩子，在线查询已应用。P4 从"自建规则引擎"收敛为 5 项增量。

**② 查询/导出工单分类已存在**
`QueryPrivilegesApply` 是查询权限审批工单，`SqlWorkflow.is_offline_export` 是离线导出工单。P2 无需新建分类体系，复用即可。

**③ 异步队列是 django-q2，不是 Celery**
全项目用 `async_task()`（django-q2），无 Celery。P5 凡"Celery 定时任务"一律改为 django-q 的 `async_task` + Beat schedule。

**④ P6 前端路线升级（换肤 → BS5 全迁移）**
换肤预览（`P6换肤预览.html`）后，P6 从"BS3 换肤"升级为 **BS3→BS5.3 全迁移 + Tabler 替 SB2**——换肤只换皮不换骨，BS5 连组件骨架都现代化。PoC 已过（`PoC_bootstrap5_验证.html`），拆成 ST0–ST9 子任务推进（`前端迁移子任务清单.md`）。

> 另：`sql/query.py` 查询主接口已迁 `/api/v1/sqlquery/*`（提交 `09b96768`），但**非纯死代码**——经代码核实，`sql/urls.py:139–141` 仍引用其 `querylog_audit` / `generate_sql` / `check_openai` 三个活视图，清理时只删已迁移的查询视图、保留这三个；**实例无 `env` 字段**，生产/预发用 `InstanceTag` 区分；**base.html 无 `extra_css` block**，BS3 无 CSS 变量体系——这些都会在对应阶段处理。

---

## P0 · 修正与零行为变更重构（前置必做）

- **目标**：本方案评审通过 + 为 P6/P7 铺路的前置重构，不改任何运行时行为。
- **Token**：11万–20万（含调研 ~5.7万 + Playwright 基线 +1–2万）

**[自研]** base.html 片段化重构：在 `common/templates/base.html` 的 `L21` 后新增 `{% block extra_css %}`、`{% block extra_js %}`；把内联的导航(`L35–91`)、侧边栏(`L93–287`)、2FA 模态(`L291–390`)拆成 `{% include %}` 片段。纯结构调整，渲染结果逐像素不变。降低后续与上游合并的冲突面。

> **Grilling 修正 · Q7**："零行为变更"靠 **Playwright 基线快照**保证：重构前对登录/列表/详情/审批/2FA 五类关键页面录 DOM 快照 + 截图，重构后逐项对比再动 P6/P7。这份基线可被 P8 的 E2E 复用。基线快照成本已计入 P0 token。

**[修正]** 逐 Phase 动工前，针对该 Phase 做一次定向代码核实（落点行号可能随上游更新漂移），再下刀。

---

## P1 · 部署（可行·轻改）

- **现状**：当前目录即 Archery 源码本体（非外部依赖）。`src/docker/` 已含编排、`nginx.conf`、`supervisord.conf`。
- **Token**：1.5万–3万

**[复用]** 现有 `src/docker/` 编排基线，在其上扩展而非另起。

**[自研]** 调整 docker-compose（archery/mysql/redis/nginx）、`.env.example`、Makefile（dev/migrate/createsuperuser/deploy/logs）、`scripts/init_db.sh`、`scripts/seed_instances.py`。

**验收**：`docker compose up -d` 后 80 端口返回登录页；实例连接测试成功。

---

## P2 · 工单流程与审批链（高度可行·多配置）

- **现状**：审批本就是"资源组 × 工单类型"维度可配置的多节点链，节点是 Django `Group`。
- **Token**：4万–7万

| | |
|---|---|
| 原方案 | 新建审批流配置、查询/导出工单分类、执行窗口、通知、权限矩阵。 |
| 修正 | 审批链 / 执行窗口 / 通知 / 权限 / 认证 / 查询·导出工单 **全部已有**；仅"工单必填字段"需加表结构。 |

**[复用]**
- `WorkflowAuditSetting (sql/models.py:487)`
- `CURRENT_AUDITOR 替换缝 (archery/settings.py:83)`
- `on_correct_time_period 执行窗口 (sql/utils/sql_review.py:44)`
- `notify + ding/feishu/wx API (sql/notify.py, common/utils/)`
- `LDAP/OIDC/CAS/钉钉 认证 (common/authenticate/)`
- `QueryPrivilegesApply 查询工单 (sql/models.py:538)`

**[自研]** 工单必填字段 `change_reason / impact_scope / rollback_plan`：给 `SqlWorkflow`（`sql/models.py`）加字段 + migration + `sql/form.py` 表单校验 + 模板渲染。审批流本身（生产 DDL: 提交→TL→DBA→执行；DML: 提交→TL→执行）靠配置 `WorkflowAuditSetting` + `auto_dml_level` 实现，不写代码。

**验收**：测试 DDL 工单走完全链路；窗口外提交被 `on_correct_time_period` 拦截；缺必填字段无法提交；状态变更触发通知。

---

## P3 · 预发免审与执行前钩子（可行·落点已修正）

- **现状**：免审机制已有（`auto_review`），但"免审后自动执行"无现成通路；执行前无可插拔钩子。
- **Token**：4万–8万（原 6–12 万，grilling 砍自研 sqlglot 后下调）

| | |
|---|---|
| 原方案 | 改 `sql/workflow.py` 的 submit；自研 sqlglot 解析全套规则。 |
| 修正 | submit 实为 `serializers.py:468`，免审复用 `auto_review` 不改 submit；钩子复用 goInception parse，不自研解析器。 |

> **Grilling 修正 · Q5 + Q9 · 前提条件**：预发**全自动无回头**（Q5=A）成立的前提是：**预发库可重建**——用备份随时恢复异常表/数据（Q9=B）。这条重建链路**必须存在**，否则全自动无回头等于赌钩子不漏判（钩子会漏）。若无重建链路，退回 Q5=B 设熔断。本前提需在动工前确认运维侧已具备。

**[复用]** 免审：`auto_review`（`sql/utils/workflow_audit.py:226–271`）按 `InstanceTag`（`sql/models.py:124`）+ db类型 + 影响行数自动通过。给预发实例打 `env=staging` 标签，配 `auto_review_tag` 即生效。goInception 已在 `execute_check` 做禁用语句 / 高危 DDL / DDL·DML 混提检查（`sql/engines/mysql.py:1311–1400`）。

**[自研]**
- **免审后自动执行**：挂 `sql_api/serializers.py:546–551` 或 `ExecuteWorkflow.post`（`sql_api/api_workflow.py:306`）。命中预发标签时置 `workflow_review_pass` 并触发 `async_task("sql.utils.execute_sql.execute", ...)`。
- **执行前钩子**（无现成插槽）：在 `sql/utils/execute_sql.py:19 execute()` 开头插入 `pre_check(workflow, sql)`，返回 `(pass, reason)`，不通过则置 `workflow_exception` 并回写原因。
- **规则实现**（Grilling Q12）：钩子定位为**"goInception 之上的补充规则层"**——复用 goInception 的 parse 结果，只补"核心表 DELETE 黑名单""无 WHERE 判定"等待 goInception 不便配置的项。**不自研 sqlglot**，不新增解析依赖。

**[修正]** 审计日志：复用 `AuditEntry`（`sql/audit_log.py`）/ `WorkflowLog`（`sql/models.py:511`），独立 `staging_audit_log` 表非必需。实时反馈：纯 WSGI 下用 HTMX 轮询 / SSE（`StreamingHttpResponse`），**不引入 channels**。

**验收**：预发工单提交后 5s 内开始执行；`TRUNCATE` 被钩子拦截并返回原因；预发库被误操作后可用备份恢复。

---

## P4 · 脱敏体系（大幅改写·5项增量）

- **现状**：Archery 已内置完整动态脱敏，在线查询已应用。缺口在导出、策略种类、白名单、失败行为。
- **Token**：5万–9万

| | |
|---|---|
| 原方案 | 自建 Django Middleware + 新规则表 + 5 种策略。 |
| 修正 | 不建中间件、不建表。复用现有脱敏，做 5 项增量。 |

> **Grilling 修正 · Q6 + Q11 · 作用域边界**：脱敏的"失败拦截"**只挂查询/导出路径**（`sqlquery_service.py` / `offlinedownload.py`，用户看数据的路径），**绝不阻断工单审批路径**——审批人需看 SQL 全文才能判断影响。白名单按**路径 × 角色**双维度：工单路径（提交人+审批人）明文，查询/导出路径全员脱敏、DBA 例外可明文排障；用现有 `Group`/`Permission`，**不新建角色**。

**[复用]**
- `DataMaskingColumns / DataMaskingRules (sql/models.py:681, 712)`
- `data_masking.py 算法 (sql/utils/data_masking.py)`
- `query_masking() 引擎钩子 (sql/engines/__init__.py:229)`
- `在线查询应用点 (sql/services/sqlquery_service.py:107–140)`
- `Admin 管理界面 + QueryLog 审计 (sql/admin.py:345, sql/models.py:638)`

**[自研·5项增量]**
- **导出脱敏**（最大缺口）：`sql/offlinedownload.py:110` 写文件前补一次 `check_engine.query_masking(db_name, sql, results)`，约 10 行。
- **策略扩展**：在 `data_masking.py:155 regex()` 分发，新增 hash / truncate / null；扩展 `DataMaskingRules` 策略枚举。
- **白名单**：在 `sqlquery_service.py:107` 前按路径×角色豁免（见上方作用域边界）。
- **失败默认严格**：改 `sqlquery_service.py:118–125, 133–140`，宽松放行 → 默认拦截；但**仅作用于查询/导出路径**，不碰工单审批。
- **工单/日志脱敏**：工单详情、`WorkflowLog`、`execute_result` 显示前脱敏（复用同一规则集，但审批人/提交人路径豁免）。

**验收**：查询 `users` 表 `phone` 掩码；DBA 白名单看明文；导出 CSV 敏感列已脱敏；脱敏异常时拦截而非明文放行；工单审批不受脱敏失败阻断。

---

## P5 · 工单归档（概念需区分·自建）

- **现状**：`ArchiveConfig` / `sql/archiver.py` 是"表数据归档"（WorkflowType=3），**≠**方案的"工单留档"。工单留档需自建。
- **Token**：5万–8万（原 7–12 万，grilling 砍倒排/OSS 后下调）

| | |
|---|---|
| 原方案 | Celery 定时任务；自建存储适配；REST API；倒排搜索。 |
| 修正 | Celery → **django-q2**；存储本地 + **LIKE** 搜索（砍倒排/OSS）；合规保留 **2 年**。 |

**[复用]**
- `async_task + django-q Beat (非 Celery)`
- `DRF + drf-spectacular (sql_api/)`
- `WorkflowLog / AuditEntry 工单数据来源`

**[自研]**
- **归档模型**：`workflow_archive` + migration（工单元数据 + SQL + 执行结果 + 审批链）。
- **定时归档任务**：django-q 扫 `sql_workflow` 中"已关闭 > 24h"工单，序列化写入归档表 + 存储后端，标记原工单已归档。
- **存储**（Grilling Q13）：本地文件系统（`/data/archives/YYYY/MM/`），**不深配 django_storages/OSS**——多团队非海量规模，一年内工单 < 10 万条，本地 + LIKE 够用。
- **REST API**：`/api/v1/archives/` 列表/详情/下载（DRF ViewSet）。
- **CLI**：`archery-archive`（click/typer），子命令 export/import/list/search/cleanup。
- **保留策略**（Grilling Q13）：合规保留 **2 年**；>2 年可选删（需二次确认）；冷数据 >1 年压缩为 `.tar.gz`。

**验收**：关闭工单 24h 后自动归档；CLI `search "ALTER TABLE users"` 可检索；2 年内工单不清理。

---

## P6 · 前端 BS3→BS5.3 升级（换肤路线升级·大工程）

- **现状**：BS3.4.1+SB2+jQuery，44 模板/13,485 行内联 JS，视觉老旧。换肤预览（`P6换肤预览.html`）后决定走 BS5 升级而非换肤——换肤只换皮不换骨，BS5 连组件骨架都现代化。
- **Token**：50万–79万（ST0–ST8，ST9 测试归 P8）

| | |
|---|---|
| 原修正 | P6 换肤：tokens.css + override.css 覆盖 BS3 选择器 + dark.css 逐组件暗色。 |
| 变更 | 换肤路线废弃，改为 **BS3→BS5.3 全迁移 + Tabler 替 SB2**。子任务见 `前端迁移子任务清单.md`（ST0–ST9），评估见 `ARCHERY_BOOTSTRAP5_ASSESSMENT.html`。 |

> **PoC 已过 · 2026-08-29**：bootstrap-table 1.23 × BS5.3 兼容（144 次/27 文件，调用写法不变）；bootstrap-select 1.14 × BS5 兼容（205 次/19 文件）。`.tab('show')`/动态 modal/`data-bs-*` 需改 API；`.button('loading')` 需自研替代。详见 `PoC_bootstrap5_验证.html`。

**[子任务（ST0–ST9，配合 /clear 流程）]**
- **ST0** Tabler×bsTable 共存 PoC · **ST1** base.html 重构 + BS5 基础设施 + 兼容层骨架（`archery-compat.css/js`、`ArcheryUI` 封装）
- **ST2** Tabler 替 SB Admin 2（省手搓 SB2 6–10 人日→3–5，**原生暗色**替代 dark.css）· **ST3** 全局旧类名 + data-bs 兼容
- **ST4** 组件升级（bsTable/selectpicker/fileinput/daterangepicker）· **ST5** 高风险组件替换（editable 移除/datetimepicker→flatpickr/switch→原生）
- **ST6** BS3 jQuery API 迁 BS5（.modal 52/.button 19/.tab 5）· **ST7** 高风险页面迁移（sqlquery 等 7 页，config.html 248 处旧类名手改）· **ST8** 剩余页面迁移

**[关键约束]** config.html 248 处旧类名是**手写 HTML**（非 Django form 渲染），直接改模板不动 form 定义——已经代码核实：config.html 无 `{{ form }}`，纯手写 + `{{ config.x }}` 值渲染，评估报告 §2-E/§7 所称"Django 表单整体渲染、需动 form 定义"以本结论为准推翻；ace-init.js（382 行）在 vendor 目录但是自研，不可漏；逐页跑 JS 验证（无构建系统、内联 JS 易脚本中断）。

**验收**：BS3 残留扫描为 0（data-toggle 非 table/glyphicon/panel/form-group/btn-default）；SQL 查询/审核/工单全流程业务行为不变；Chrome/Edge/Firefox/Android 回归通过。

---

## P7 · HTMX 交互增强（可选·依赖 P6）

- **现状**：P6 BS5 升级让视觉现代化，但交互仍是服务端渲染 + jQuery 多页模式。HTMX 让关键写操作不整页刷新，是 BS5 之上的交互增量。
- **Token**：5万–10万

**[依赖 P6]** 必须在 P6（BS5 升级）完成后推进——HTMX 挂在 P0/ST1 加的 `extra_js` block 与 BS5 环境上。

| | |
|---|---|
| 原方案 | 列表筛选改 HTMX；每处改造保留无 JS 双路径降级。 |
| 修正 | 列表已 AJAX；**降级只保留关键写操作**（审批/执行），其余 HTMX 单路径。 |

**[自研]**
- **引入依赖**：新增 `django-htmx` + `htmx.min.js`（挂 P0 加的 `extra_js` block）；CSRF 用 `hx-headers`（现有 `$.ajaxSetup` 对 HTMX 无效）。
- **详情审批改 HTMX**（核心）：`detail.html:177/196/223` 的 `<form>`（`/passed/` `/execute/` `/cancel/`）改 `hx-post`；视图 `sql_workflow.py:238/441/289` 加 `request.htmx` 分支返回 HTML 片段。现有接口是 JSON 契约，必须加片段分支。
- **状态轮询改 hx**：`detail.html:927–967` 的 `setTimeout` 同步 AJAX + reload 改为 `hx-get` + `hx-trigger="every 2s"`。
- **归档搜索**：`hx-get` + `keyup changed delay:300ms`。通知角标：`hx-get` 轮询（`base.html:51–63` 的 `{{ todo }}`）。
- **降级**（Grilling Q14=C）：**仅审批/执行等关键写操作保留原生 `<form>` 降级**（HTMX 失败也能 POST，不卡死流程）；列表/搜索/轮询/角标 HTMX 单路径，坏了刷新即可。省一半降级代码。

**[修正]** 不要引入 channels / WebSocket——纯 WSGI 部署，首期轮询/SSE 即可满足"3s 内更新"。

**验收**：审批操作无整页刷新，按钮状态即时更新；执行状态实时反映；审批/执行在 HTMX 失败时仍可原生提交。

---

## P8 · 集成测试与上线（可行·标准工程）

- **Token**：8万–13万（+前端回归 ST9）

**[自研]** pytest 套件（覆盖 15 个核心用例：生产 DDL/DML 全流程、预发免审直通、钩子拦截、脱敏/白名单/导出脱敏、归档/CLI、HTMX、越权 403、并发 50 工单）；playwright E2E（复用 P0 基线快照）；CI/CD（lint + pytest + e2e + build + deploy + smoke + 手动门 + 灰度）；安全扫描（bandit + CSRF 校验含 HTMX 请求）；用户手册。

> **Grilling 修正 · Q16 · 覆盖率分母与性能专项**：覆盖率 ≥ 90% 的分母 = **新增/改动代码**，不是全量（Archery 是大型遗留系统，全量覆盖率是无意义指标）。**性能专项（并发 50 工单、P99 < 2s）降为"上线后按需压测"**——内部工单工具 ROI 低，多团队预发未必有 50 并发工单，不占 P8 预算。

**验收**：新增代码用例覆盖率 ≥ 90%；无高危漏洞；灰度 3 天无 P0/P1。

---

## 优先级重排

按"前端升级改造原则"（前端为主·后端配合 / 不做业务重构 / 渐进迁移 / 兼容层 / 前后端提交分离 / 业务不变为验收标准 / 先稳定 UI 再做后端重构）重排为 **Release 1 / Release 2** 两阶段发布，而非原方案的严格顺序。

### Release 1 · 前端主线（先稳定 UI）

| 阶段 | 归类 | 原则依据 | Token |
|---|---|---|---|
| P0 修正与零行为变更重构 | 前端地基（必需配合） | 1·3·7 | 11–20万 |
| P6 前端 BS3→BS5.3 升级 | 纯前端主线 | 1·3·4·5·6·7·8 | 50–79万 |
| P7 HTMX 交互增强（可选） | 前端为主 + 后端视图加 `request.htmx` 片段分支 | 1 | 5–10万 |

- Release 1 期间后端**只做前端升级所必需的接口兼容、字段补充和 Bug 修复**（原则 1）；P2–P5 的后端业务改动一律不启动。
- P8 的前端回归（ST9）随 P6 收尾先行，不阻塞 Release 1 上线。
- Release 1 合计 **66–109 万 token**，交付一个 UI 现代化、业务行为不变的可上线版本。

### Release 2 · 后端优化（以前端稳定为基线）

| 阶段 | 归类 | 原则依据 | Token |
|---|---|---|---|
| P1 部署轻改 | DevOps | — | 1.5–3万 |
| P2 工单流程与审批链 | 后端·轻微（仅加字段+配置） | ⚠原则2 边界内 | 4–7万 |
| P3 预发免审与执行前钩子 | 后端·业务重构 | ⚠原则2 边界内 | 4–8万 |
| P4 脱敏体系 5 项增量 | 后端·业务重构 | ⚠原则2 边界内 | 5–9万 |
| P5 工单归档新模块 | 后端·业务重构（独立可选） | ⚠原则2 边界内 | 5–8万 |
| P8 集成测试与上线（整体） | 跨端 | 7 | 8–13万 |

**P2–P5 严守原则 2 边界**（不做业务重构 = 不重写引擎、不调整核心 SQL 审核/执行/Workflow/权限/模型，只做增量补强）：
- P2 仅给 `SqlWorkflow` 加必填字段 + migration，审批链/执行窗口/通知/认证全部复用现有配置；
- P3 复用 `auto_review` 实现预发免审，只在 `execute()` 插执行前钩子、复用 goInception parse，不自研 sqlglot；
- P4 不建中间件不建表，在内置脱敏上做 5 项增量（导出脱敏、策略扩展、白名单、失败默认严格、工单/日志脱敏）；
- P5 作为独立可选模块（`workflow_archive` + django-q2 定时归档 + 本地存储/LIKE + REST API + CLI），不侵入核心工单流。

Release 2 合计 **27.5–48 万 token**，全案合计 **95–157 万**不变。

### 档位参考（原六档位，归入 Release 视角）

| 档位 | 阶段 | Release | 理由 |
|---|---|---|---|
| 前置 | P0 | R1 | 所有前端改造的地基；方案修正本身。 |
| 高价值补短板 | P3 · P4 | R2 | 预发免审+钩子、导出脱敏+白名单——真正补齐现有能力空白。 |
| 中·轻量 | P1 · P2 | R2 | 部署轻改；审批流多靠配置，写代码少。 |
| 前端主线·大工程 | P6（→ST0–ST9） | R1 | BS3→BS5 升级是独立大工程，按子任务清单推进。 |
| 可选增量 | P7 | R1 | HTMX 交互增强，依赖 P6 完成。 |
| 锦上添花 | P5 · P8 | R2 | 归档 CLI、全量测试——非阻塞，可后置或与灰度并行。 |

> 注：用户已确认**全 8 阶段都做**（Q1=A）、投入已批（Q4=A），Release 划分仅决定推进先后与分批节奏，不改变范围。

---

## Token 消耗汇总

基于修正后的代码增量估算。grilling 后 48–87 万；**前端路线从换肤（6–12 万）升级为 BS3→BS5 全迁移（50–79 万）后，最新合计 95–157 万**。当前模型 `glm-5.2[1m]`（1M 上下文），单次会话无法承载全部，须分阶段、分会话推进（P6 按 ST0–ST9 子任务 + /clear）。

| 阶段 | 原修正 | 最新 | 变化原因 |
|---|---|---|---|
| P0 修正与重构 | 10–18万 | 11–20万 | +Playwright 基线 |
| P1 部署 | 1.5–3万 | 1.5–3万 | — |
| P2 审批流 | 4–7万 | 4–7万 | — |
| P3 预发免审+钩子 | 6–12万 | 4–8万 | 砍 sqlglot，复用 goInception |
| P4 脱敏增量 | 5–9万 | 5–9万 | 作用域明确，持平 |
| P5 工单归档 | 7–12万 | 5–8万 | 砍倒排/OSS，本地+LIKE |
| **P6 前端 BS5 升级** | 6–12万 | **50–79万** | 换肤→BS3→BS5.3 全迁移 + Tabler（ST0–ST8） |
| P7 HTMX | 5–10万 | 5–10万 | 可选·依赖 P6，持平 |
| P8 测试与上线 | 6–12万 | 8–13万 | +前端回归（ST9） |
| **合计** | **58–111万** | **95–157万** | 中位 **~120万** |

现实区间：顺利下限约 **95 万**；中位约 **120 万**；若联调返工多、需求变更，上限可至 **170–200 万**。P6 是大头（50–79 万），按 ST0–ST9 分会话推进可控制单次上下文。

---

## 风险与回滚

| 风险 | 缓解 | 回滚 |
|---|---|---|
| 脱敏规则误配致数据不可读 | 白名单兜底 + 规则变更走审批 | 关闭脱敏开关 `data_masking` |
| 预发免审被滥用 / 钩子漏判炸库 | 执行前钩子 + 审计日志 + **备份恢复链路兜底** | 摘除预发标签恢复审批；用备份重灌预发库 |
| **BS5 迁移致前端回归** | 逐页跑 JS 验证 + Playwright 基线 + ST9 残留扫描归零 | git 回退该 ST；ST1 保留旧 vendor 可切回 BS3 |
| bootstrap-table × BS5 兼容意外 | PoC 已过（144 次/27 文件）；ST0 共存 PoC 前置 | 该组件页暂缓，用兼容层兜底 |
| HTMX 与原生 JS 冲突 | 关键写操作保留原生 form 降级；依赖 P6 完成 | 移除 `hx-*` 属性，回原生提交 |
| base.html 重构引入回归 | P0 零行为变更 + **Playwright 基线快照对比** | git 回退该次重构 |
| 脱敏失败拦截误伤工单审批 | 失败拦截只挂查询/导出路径，不碰审批 | 临时关闭失败严格模式 |
| fork 不升级致安全补丁缺失 | 近期不升级但可装卸 app + 模板覆盖保留缓冲 | 必要时 rebase 到新版 |

---

## Grilling 决策附录

本方案已经过 grilling 压力测试。16 项决策落定、10 处修正回写正文。下表为决策树，供评审与动工溯源。

### 根层 · 范围与姿态

| 决策 | 选择 | 关键含义 |
|---|---|---|
| Q1 必要性 | 全 8 阶段都做 | 范围不收缩，仅决定推进先后 |
| Q2 侵入 | 最小侵入 | 优先替换缝/配置/覆盖，挂接点可写核心（Q10 折中） |
| Q3 预发 | 独立实例·多团队高频 | P3 自动化值得做 |
| Q4 投入 | 已批·一次性推进 | 不必分批立项 |

### 第二层 · 安全与地基

| 决策 | 选择 | 关键含义 |
|---|---|---|
| Q5 预发自动执行 | 全自动无回头 | 前提：预发可重建（Q9 兜底） |
| Q6 脱敏 vs 审批 | C+A | 失败拦截只作用查询/导出；审批人白名单 |
| Q7 P0 保障 | Playwright 基线快照 | 重构前后对比，P8 可复用 |
| Q8 fork 维护 | →Q10 折中 | 可装卸 app + 模板覆盖，但近期不升级 |

### 第三层 · 实现边界

| 决策 | 选择 | 关键含义 |
|---|---|---|
| Q9 预发恢复 | 备份恢复/重灌 | Q5=A 成立的前提，已写进 P3 |
| Q10 不升级取舍 | 折中 | base.html 直接改、挂接点写核心；模板仍用覆盖 |
| Q11 白名单 | 路径×角色 | 提交人+审批人明文，DBA 排障明文，不建角色 |
| Q12 钩子规则 | 复用 goInception | 砍自研 sqlglot，P3 降 token |

### 第四层 · 收口

| 决策 | 选择 | 关键含义 |
|---|---|---|
| Q13 归档保留 | 合规 2 年·本地·LIKE | 砍倒排/OSS，P5 降 token |
| Q14 HTMX 降级 | 仅关键写操作 | 省一半降级代码 |
| Q15 换肤 | 含暗色 | P6 重估 6–12 万 **→ 后升级 BS5 全迁移 50–79 万（见后记）** |
| Q16 测试 | 新增代码≥90% | 性能专项按需，P8 微降 |

### 10 处回写正文的修正

- **Q5**：全自动无回头前提（预发可重建）写入 P3。
- **Q6**：脱敏作用域 vs 审批作用域显式切开（P4）。
- **Q7**：P0 增 Playwright 基线快照，token +1–2 万。
- **Q10**：近期不升级，放松最小侵入纪律，模板换肤仍用覆盖。
- **Q11**：白名单边界 = 路径×角色，不建角色（P4）。
- **Q12**：砍自研 sqlglot，钩子复用 goInception（P3）。
- **Q13**：保留 2 年 + 本地 + LIKE，砍倒排/OSS（P5）。
- **Q14**：降级只保留审批/执行等关键写操作（P7）。
- **Q15**：暗色保留，P6 重估 6–12 万。
- **Q16**：覆盖率分母=新增代码，性能专项按需（P8）。

> **后记 · 前端路线变更（2026-08-29）**：grilling 后，经换肤预览评估（`P6换肤预览.html`）与 BS5 兼容 PoC（`PoC_bootstrap5_验证.html`），P6 从"BS3 换肤"升级为 **BS3→BS5.3 全迁移 + Tabler 替 SB2**。**Q15 的"暗色 dark.css 逐组件覆盖"被 Tabler 原生暗色取代**；P6 token 从 6–12 万升至 50–79 万（ST0–ST8）；P7 HTMX 改为依赖 P6 的可选增量。详见 P6 卡片与 `前端迁移子任务清单.md` / `ARCHERY_BOOTSTRAP5_ASSESSMENT.html`。

---

*Archery 二开修正方案 · 基于 1.14.0 真实架构 · 已通过 grilling 压力测试 · 落点行号引自 2026-08-28/29 代码核实，动工前请再校验*
