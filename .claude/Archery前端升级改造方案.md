# Archery 前端 Bootstrap 3 → Bootstrap 5.3 改造升级计划

> **Release 归属**：本计划整体归属 **Release 1 · 前端主线**（含 P0 地基 + P6 BS5 迁移 + P7 HTMX）；后端 P2–P5 降 Release 2。详见 `Archery二次开发修正方案.md`「优先级重排」。Release 1 期间后端只做前端必需的接口兼容/字段补充/Bug 修复，不改 Django model/view/form 业务逻辑（本计划 §3.1、§27 原则三已约束）。

## 1. 项目背景

当前项目基于 Archery 开源 SQL 审计平台，后端核心采用 Django，前端主要基于 Django Template + Bootstrap + jQuery 构建。

当前主要前端技术栈：

* Django
* Bootstrap 3.4.1
* jQuery
* sb-admin-2
* metisMenu
* Ace Editor
* bootstrap-table
* bootstrap-editable
* bootstrap-select
* bootstrap-fileinput
* bootstrap-datetimepicker
* daterangepicker
* bootstrap-switch
* marked
* sql-formatter

当前前端页面存在明显的视觉老旧、组件版本较老、部分前端依赖已经停止维护或兼容性较差等问题。

本次改造目标不是将 Archery 前端迁移到 Vue、React 或其他 SPA 框架，而是：

> **保持 Django Template + jQuery 的总体架构不变，仅升级前端基础设施和组件体系，将 Bootstrap 3 时代的前端逐步升级到 Bootstrap 5.3，同时尽可能保持 Archery 原有业务逻辑、Django 后端逻辑和 URL/API 不变。**

---

# 2. 改造目标

## 2.1 总体目标

完成 Archery 前端从：

```text
Bootstrap 3.x
+
sb-admin-2 Bootstrap 3 体系
+
老版本 jQuery 插件
```

升级到：

```text
Bootstrap 5.3.x
+
现代化 Admin Theme
+
jQuery 3.7.x
+
兼容 Bootstrap 5 的第三方组件
```

同时：

* 不迁移 Vue
* 不迁移 React
* 不引入 SPA
* 不重写 Django
* 不重写 SQL 审核核心逻辑
* 不修改数据库核心模型
* 尽可能不修改后端 API
* 尽可能保持现有 URL 和业务流程
* 通过兼容层降低业务页面修改量

---

# 3. 核心设计原则

## 3.1 前后端架构保持不变

目标架构：

```text
Browser
   │
   ▼
Django Template
   │
   ├── Bootstrap 5.3
   ├── jQuery 3.7.x
   ├── Admin Theme
   ├── Bootstrap Table
   ├── Bootstrap Select
   ├── Bootstrap FileInput
   ├── Ace Editor
   ├── Marked
   ├── sql-formatter
   └── 其他兼容组件
   │
   ▼
Django
   │
   ├── SQL Audit
   ├── SQL Query
   ├── Workflow
   ├── Approval
   ├── Permission
   ├── Instance
   └── 其他业务逻辑
```

禁止在本次升级中引入：

```text
Vue
React
Angular
Next.js
Nuxt
Element Plus
Ant Design Vue
```

除非在评估过程中发现某一个原有组件确实无法通过合理方式继续维护，并且仅允许以独立组件形式引入，不得改变整体 Django Template 架构。

---

# 4. 本次改造的核心策略

不能简单执行：

```text
Bootstrap 3 CSS
    ↓
Bootstrap 5 CSS
```

而应该采用：

```text
现有 Archery 前端
       │
       ▼
代码扫描与资产盘点
       │
       ▼
Bootstrap 3 API 兼容性分析
       │
       ▼
基础依赖升级
       │
       ▼
Theme / Layout 迁移
       │
       ▼
第三方组件逐个迁移
       │
       ▼
业务模板逐模块迁移
       │
       ▼
兼容层收敛
       │
       ▼
回归测试
```

---

# 5. 版本目标

## 5.1 Bootstrap

目标：

```text
Bootstrap 5.3.x
```

不要直接绑定到过于具体的 patch 版本，应选择项目开始实施时 Bootstrap 5.3 系列中最新稳定版本。

---

# 5.2 jQuery

推荐目标：

```text
jQuery 3.7.x
```

不要直接将 jQuery 升级到 4.x。

原因：

* Bootstrap 5 本身已经不依赖 jQuery
* Archery 及大量第三方插件仍可能依赖 jQuery
* 一次同时升级 Bootstrap + jQuery + 所有 jQuery Plugin 风险过高

因此采用：

```text
Bootstrap 5.3
+
jQuery 3.7.x
```

作为过渡阶段目标。

未来可以再单独评估：

```text
逐步减少 jQuery 使用
```

但不属于本次改造范围。

---

# 6. 第三方组件迁移策略

请 AI 根据实际 Archery 仓库代码、package/vendor/static 目录和模板引用情况，对以下组件逐一进行确认。

## 6.1 metisMenu

当前用途：

```text
左侧菜单
```

策略：

```text
保留
升级到兼容 Bootstrap 5 的版本
```

需要检查：

* 菜单初始化 JS
* data 属性
* collapse 行为
* sidebar 展开/折叠
* responsive 行为

工作等级：

```text
中
```

---

# 6.2 sb-admin-2

这是本次改造重点。

不能假设原有 Bootstrap 3 版本可以直接与 Bootstrap 5 共存。

推荐策略：

```text
保留 SB Admin 2 的布局思想
但重新适配 Bootstrap 5
```

不要强行追求：

```text
SB Admin 2 官方文件完全不修改
```

允许创建：

```text
archery-theme.css
archery-layout.css
archery-sidebar.css
archery-components.css
```

用于形成自己的 Archery Admin Theme。

重点迁移：

* Sidebar
* Navbar
* Card
* Dropdown
* Button
* Form
* Breadcrumb
* Pagination
* Alert
* Modal
* Responsive
* Footer
* 用户菜单
* 菜单折叠
* 页面容器

需要重点检查：

```text
panel
well
thumbnail
pull-left
pull-right
navbar
navbar-default
navbar-inverse
collapse
```

等 Bootstrap 3 旧类。

工作等级：

```text
高
```

---

# 6.3 Ace Editor

Ace 与 Bootstrap 耦合程度较低。

策略：

```text
原则上保留
升级 Ace 到稳定版本
```

重点检查：

* 初始化代码
* DOM 容器
* 高度计算
* Resize
* Tab 切换
* Modal 中的编辑器
* SQL 高亮
* SQL 格式化
* SQL 提交
* SQL 错误显示

不要求本次迁移到 Monaco。

原因：

> 本次目标是升级现有前端基础设施，而不是重新设计 SQL 编辑器。

工作等级：

```text
低～中
```

---

# 6.4 sql-formatter

策略：

```text
保留
升级到稳定版本
```

检查：

* API 是否发生变化
* SQL 格式化调用位置
* MySQL / PostgreSQL 等 SQL 方言
* 格式化异常处理

工作等级：

```text
低
```

---

# 6.5 bootstrap-table

策略：

```text
保留
升级到兼容 Bootstrap 5 的版本
```

重点检查：

* 初始化方式
* toolbar
* pagination
* search
* filter
* export
* formatter
* events
* ajax
* server-side pagination
* row style
* detail view
* editable
* refresh
* destroy

尤其检查：

```text
bootstrap-table + Bootstrap 5
```

的实际兼容性。

另外检查 Archery 是否已经针对 bootstrap-table 做过二次修改，禁止在升级过程中直接覆盖掉 Archery 自己的 patch。

工作等级：

```text
中
```

---

# 6.6 bootstrap-editable / x-editable

这是风险组件。

必须先在仓库中统计实际使用场景。

如果只是少量字段 inline edit：

优先方案：

```text
废弃 bootstrap-editable
自行实现轻量 inline-edit 组件
```

不要为了保持原技术栈，强行寻找未经充分验证的 Bootstrap 5 fork。

需要统计：

```text
使用页面数量
使用字段数量
使用模式
save API
success/error 回调
```

如果实际使用很少，则直接替换。

工作等级：

```text
高风险
```

---

# 6.7 bootstrap-select

策略：

```text
保留
升级到明确支持 Bootstrap 5 的稳定版本
```

检查：

* data-live-search
* multiple
* ajax
* refresh
* destroy
* 动态 option
* disabled
* selected
* form reset

工作等级：

```text
中
```

---

# 6.8 bootstrap-fileinput

策略：

```text
保留
升级到 Bootstrap 5 兼容版本
```

检查：

* 上传
* 删除
* 预览
* multiple
* ajax 上传
* 文件类型校验
* 大文件
* 上传异常
* callback
* Bootstrap 5 样式

工作等级：

```text
中
```

---

# 6.9 bootstrap-datetimepicker

这是重点风险组件。

优先：

```text
替换
```

而不是：

```text
寻找 Bootstrap 5 fork
```

推荐评估：

* flatpickr
* Tempus Dominus
* 其他 Bootstrap 5 兼容日期时间组件

需要统计当前功能：

```text
日期
时间
日期时间
时间范围
默认值
最小值
最大值
动态更新
事件
表单提交格式
```

工作等级：

```text
高风险
```

---

# 6.10 daterangepicker

策略：

```text
谨慎保留
```

如果当前 Archery 大量依赖，则继续使用兼容版本。

重点检查：

* locale
* startDate
* endDate
* ranges
* minDate
* maxDate
* callback
* 输入框格式
* timezone

工作等级：

```text
中
```

---

# 6.11 bootstrap-switch

建议：

```text
废弃
```

直接使用 Bootstrap 5 原生：

```html
<div class="form-check form-switch">
```

需要统计：

```text
使用页面
初始化逻辑
change 事件
setState
toggle
disabled
```

如果逻辑简单，则直接迁移。

工作等级：

```text
低～中
```

---

# 6.12 marked

策略：

```text
保留
升级
```

检查：

* Markdown render
* XSS 风险
* HTML sanitization
* renderer API
* 配置方式

注意：

marked 负责 Markdown 解析，但不等价于安全 HTML sanitization。

必须评估：

```text
Markdown 内容是否来自不可信用户
```

如果存在用户可控内容，必须考虑：

```text
DOMPurify
```

工作等级：

```text
低～中
```

---

# 7. Bootstrap 3 → Bootstrap 5 兼容性专项改造

这是本项目最主要的代码迁移工作。

---

## 7.1 data 属性

需要全局扫描：

```text
data-toggle
data-target
data-dismiss
data-placement
data-content
data-trigger
```

迁移到 Bootstrap 5：

```text
data-bs-toggle
data-bs-target
data-bs-dismiss
data-bs-placement
data-bs-content
data-bs-trigger
```

但禁止直接做无脑全文替换。

必须让 AI 结合 JS 和组件使用情况进行分析。

---

# 7.2 JavaScript API

重点扫描：

```javascript
.modal()
.dropdown()
.tooltip()
.popover()
.tab()
.collapse()
.alert()
.button()
```

Bootstrap 5 已经不再提供原 Bootstrap 3 的 jQuery Plugin API。

需要迁移成 Bootstrap 5 JavaScript API。

例如：

```javascript
$('#myModal').modal('show');
```

迁移成：

```javascript
const modal = bootstrap.Modal.getOrCreateInstance(
    document.getElementById('myModal')
);

modal.show();
```

---

# 7.3 Bootstrap 3 旧类名

重点扫描：

```text
panel
panel-heading
panel-body
panel-footer
well
thumbnail
label
label-primary
label-danger
pull-left
pull-right
center-block
img-responsive
navbar-default
navbar-inverse
input-group-addon
control-label
form-group
form-inline
btn-default
```

全部进行兼容性分析。

不能仅进行简单字符串替换。

---

# 7.4 spacing

检查：

```text
ml-*
mr-*
pl-*
pr-*
```

迁移为 Bootstrap 5 的逻辑方向：

```text
ms-*
me-*
ps-*
pe-*
```

并检查 RTL / LTR 行为。

---

# 7.5 Float

例如：

```text
float-left
float-right
```

迁移为：

```text
float-start
float-end
```

同时检查：

```text
pull-left
pull-right
```

旧业务 CSS 是否依赖。

---

# 7.6 表单体系

重点检查：

```text
form-group
control-label
input-lg
input-sm
has-error
has-success
help-block
```

重新适配 Bootstrap 5 Form API。

---

# 7.7 Icons

Bootstrap 3 可能存在：

```text
glyphicon
```

Bootstrap 5 不再自带 Glyphicons。

统一评估并推荐：

```text
Bootstrap Icons
```

或者项目已经存在的其他 Icon 体系。

必须全局统计：

```text
glyphicon-* 使用次数
```

然后统一替换。

---

# 8. 必须新增的兼容层

为了降低迁移风险，建议建立：

```text
static/
├── css/
│   ├── bootstrap.min.css
│   ├── archery-theme.css
│   ├── archery-compat.css
│   └── archery-components.css
│
└── js/
    ├── jquery.min.js
    ├── bootstrap.bundle.min.js
    ├── archery-compat.js
    └── archery.js
```

---

# 9. archery-compat.css

用于处理少量旧类名。

例如：

```css
.pull-left {
    float: left !important;
}

.pull-right {
    float: right !important;
}
```

但必须遵守：

> 兼容层只能作为迁移过渡，不得继续无限堆积。

最终目标：

```text
旧代码
↓
逐步迁移
↓
兼容层减少
↓
最终删除无用兼容代码
```

---

# 10. archery-compat.js

建立少量 Archery 自定义封装，避免业务 JS 到处依赖 Bootstrap 5 API。

例如：

```javascript
window.ArcheryUI = {
    modal(id) {
        const element = document.getElementById(id);
        return bootstrap.Modal.getOrCreateInstance(element);
    },

    tooltip(element) {
        return bootstrap.Tooltip.getOrCreateInstance(element);
    },

    toast(element) {
        return bootstrap.Toast.getOrCreateInstance(element);
    }
};
```

业务代码尽可能使用：

```javascript
ArcheryUI.modal('xxx').show();
```

而不是在业务代码中大量重复：

```javascript
bootstrap.Modal.getOrCreateInstance(...)
```

---

# 11. 代码资产盘点要求

在真正开始修改之前，AI 必须先对 Archery 仓库进行代码扫描。

禁止在没有盘点仓库的情况下直接给出最终工作量。

至少统计以下内容。

---

## 11.1 Django Template 数量

扫描：

```text
*.html
```

统计：

```text
总数量
目录分布
继承关系
include 数量
extends 数量
block 数量
```

重点识别：

```text
base.html
layout
sidebar
navbar
modal
form
table
workflow
query
audit
```

---

# 11.2 JavaScript 文件

统计：

```text
*.js
```

并分析：

```text
jQuery 使用次数
Bootstrap JS API 使用次数
插件初始化次数
Ajax 请求数量
事件绑定数量
DOM 操作数量
```

重点搜索：

```text
$
jQuery
$(document)
$('#
$('.modal
.dropdown
.tooltip
.popover
.collapse
.tab
```

---

# 11.3 CSS 文件

统计：

```text
*.css
```

重点分析：

```text
Bootstrap override
SB Admin override
Archery custom CSS
第三方组件 CSS
```

同时统计：

```text
panel
well
glyphicon
pull-left
pull-right
form-group
```

等 Bootstrap 3 特有 class。

---

# 11.4 Bootstrap data attribute

统计：

```text
data-toggle
data-target
data-dismiss
data-placement
data-content
data-trigger
```

---

# 11.5 Glyphicons

全仓库搜索：

```text
glyphicon
```

输出：

```text
文件
行号
使用次数
图标类型
```

---

# 11.6 Bootstrap JavaScript API

全仓库搜索：

```text
.modal(
.dropdown(
.tooltip(
.popover(
.tab(
.collapse(
.alert(
.button(
```

输出实际使用位置。

---

# 11.7 第三方组件初始化

统计：

```text
bootstrapTable
selectpicker
fileinput
editable
datetimepicker
daterangepicker
bootstrapSwitch
ace.edit
marked
sqlFormatter
```

并按组件统计：

```text
调用位置
调用次数
涉及页面
```

---

# 12. 页面模块盘点

最终必须形成页面矩阵。

推荐格式：

| 模块    | 页面数 | Bootstrap 3 依赖 | jQuery 插件依赖 | 风险 | 预计人日 |
| ----- | --: | -------------: | ----------: | -- | ---: |
| 登录    |     |                |             |    |      |
| 首页    |     |                |             |    |      |
| SQL查询 |     |                |             |    |      |
| SQL审核 |     |                |             |    |      |
| 工单    |     |                |             |    |      |
| 审批    |     |                |             |    |      |
| 数据库实例 |     |                |             |    |      |
| 账号权限  |     |                |             |    |      |
| 用户管理  |     |                |             |    |      |
| 系统设置  |     |                |             |    |      |
| 日志    |     |                |             |    |      |

---

# 13. 建议实施顺序

> **Release 归属**：以下 Phase 0–5（及对应的 ST0–ST9 子任务）均归属 **Release 1 · 前端主线**。

绝对不要一次修改所有页面。

采用渐进式迁移。

---

## Phase 0：代码审计

目标：

```text
只读分析
不修改代码
```

输出：

```text
1. 模板数量
2. JS 数量
3. CSS 数量
4. Bootstrap 3 API 数量
5. jQuery 依赖数量
6. 第三方插件使用情况
7. 页面列表
8. 模块依赖关系
9. 风险分析
10. 最终工作量
```

---

## Phase 1：静态资源基础设施

目标：

```text
Bootstrap 5.3
jQuery 3.7.x
```

建立新的：

```text
vendor
static
compat
theme
```

结构。

要求：

```text
旧版本和新版本可独立切换
```

方便回滚。

---

# Phase 2：Theme / Layout

先只处理：

```text
base
navbar
sidebar
footer
breadcrumb
container
card
modal
dropdown
```

保证：

```text
首页
登录
基础列表页
```

可以运行。

---

# Phase 3：公共组件

按以下顺序：

```text
bootstrap-table
bootstrap-select
bootstrap-fileinput
metisMenu
daterangepicker
Ace
marked
sql-formatter
```

逐个升级。

---

# Phase 4：高风险组件替换

重点：

```text
bootstrap-editable
bootstrap-datetimepicker
bootstrap-switch
```

能够替换就替换。

避免为了兼容老组件增加大量 patch。

---

# Phase 5：业务页面迁移

建议顺序：

```text
登录
↓
首页
↓
数据库实例
↓
SQL查询
↓
SQL审核
↓
工单
↓
审批
↓
权限
↓
系统设置
↓
日志
```

---

# 14. SQL 查询页面专项测试

这是核心功能，必须重点测试。

包括：

```text
SQL编辑器
SQL格式化
数据库选择
数据库切换
SQL执行
SQL取消
SQL错误
结果展示
分页
排序
搜索
复制
导出
多 Tab
查询历史
```

尤其检查：

```text
SQL大量结果
```

例如：

```text
1000
10000
100000
```

数据量下的：

```text
浏览器性能
内存
分页
滚动
导出
```

---

# 15. SQL 审核 / 工单专项测试

必须测试：

```text
提交
检测
保存
审核
通过
驳回
重新提交
审批
流程状态
操作日志
```

重点保证：

> 前端升级不能改变业务状态机。

---

# 16. Bootstrap 升级风险清单

AI 必须逐项检查。

## 高风险

```text
SB Admin 2
Bootstrap JavaScript API
Modal
Dropdown
Collapse
Popover
Tooltip
Form
Glyphicons
bootstrap-editable
bootstrap-datetimepicker
bootstrap-switch
```

## 中风险

```text
bootstrap-table
bootstrap-select
bootstrap-fileinput
metisMenu
daterangepicker
jQuery plugin
```

## 低风险

```text
Ace
sql-formatter
marked
```

---

# 17. 浏览器兼容性要求

至少测试：

```text
Chrome
Edge
Firefox
```

重点：

```text
最新版
```

不要求：

```text
IE
```

移动端至少验证：

```text
Chrome Android
```

因为 Bootstrap 5 的响应式布局应该成为新的标准。

---

# 18. 回归测试方法

不能只测试：

```text
页面能打开
```

必须测试：

```text
页面
↓
用户操作
↓
JS事件
↓
Ajax
↓
Django
↓
数据库
↓
返回
↓
前端渲染
```

---

# 19. 自动化检查

迁移完成后至少增加以下扫描。

## Bootstrap 3 残留扫描

搜索：

```text
data-toggle
data-target
data-dismiss
glyphicon
panel-
well
pull-left
pull-right
form-group
control-label
input-group-addon
btn-default
```

输出残留列表。

---

# 20. jQuery 扫描

搜索：

```text
.modal(
.dropdown(
.tooltip(
.popover(
.collapse(
```

判断是否存在旧 Bootstrap jQuery Plugin 调用。

---

# 21. 第三方组件版本检查

最终输出：

```text
组件
当前版本
目标版本
Bootstrap 5兼容性
是否修改API
是否需要业务修改
是否替换
```

例如：

| 组件               | 原版本   | 目标              | 策略   |
| ---------------- | ----- | --------------- | ---- |
| Bootstrap        | 3.4.1 | 5.3.x           | 升级   |
| jQuery           | 当前    | 3.7.x           | 升级   |
| Ace              | 当前    | 最新稳定            | 升级   |
| Bootstrap Table  | 当前    | 最新兼容版本          | 升级   |
| Bootstrap Select | 当前    | Bootstrap 5兼容版本 | 升级   |
| FileInput        | 当前    | Bootstrap 5兼容版本 | 升级   |
| x-editable       | 当前    | -               | 优先替换 |
| datetimepicker   | 当前    | -               | 优先替换 |
| bootstrap-switch | 当前    | -               | 优先移除 |
| marked           | 当前    | 最新稳定            | 升级   |
| sql-formatter    | 当前    | 最新稳定            | 升级   |

---

# 22. Git 分支策略

强烈建议：

```text
master
  │
  ├── backup-before-bootstrap5
  │
  └── feature/bootstrap5-migration
```

每完成一个组件独立提交。

例如：

```text
feat: upgrade jquery to 3.7.x
feat: migrate bootstrap 3 to bootstrap 5
feat: migrate sb-admin layout
feat: upgrade bootstrap-table
feat: upgrade bootstrap-select
feat: upgrade fileinput
refactor: remove bootstrap-switch
refactor: replace datetimepicker
fix: bootstrap5 modal compatibility
fix: bootstrap5 dropdown compatibility
```

不要把所有修改压成一个 commit。

---

# 23. 回滚策略

必须保证：

```text
旧版前端静态资源
```

在 migration 分支中仍可恢复。

理想情况下：

```text
Bootstrap 3 build
Bootstrap 5 build
```

可以通过 Django settings 或静态资源入口快速切换。

后端数据库和业务数据不得因为前端升级而发生不可逆变化。

---

# 24. 工作量评估模型

AI 在完成仓库扫描之后，不允许直接使用一个笼统的“30 人日”。

必须按照以下方式估算：

```text
基础设施迁移
+
Theme迁移
+
公共组件
+
页面迁移
+
高风险组件替换
+
兼容层
+
测试
+
Bug修复
+
上线
```

建议按照：

```text
开发工作量
测试工作量
风险缓冲
```

分别估计。

---

# 25. 工作量等级

参考标准：

## S

```text
< 0.5 人日
```

简单修改。

## M

```text
0.5～1 人日
```

简单页面或组件。

## L

```text
1～2 人日
```

普通业务页面。

## XL

```text
2～4 人日
```

复杂交互页面。

## XXL

```text
4～7 人日
```

SQL查询、SQL审核、Workflow 等核心页面。

---

# 26. 最终工期输出格式

AI 必须在分析结束后输出类似：

```text
Phase 0 代码分析              X人日
Phase 1 基础依赖              X人日
Phase 2 Theme                 X人日
Phase 3 第三方组件             X人日
Phase 4 高风险组件替换         X人日
Phase 5 业务页面               X人日
Phase 6 测试                  X人日
Phase 7 Bug修复               X人日
----------------------------------
开发总量                      X人日

风险缓冲                      X%
建议项目周期                  X周
```

同时给出：

```text
最乐观
正常
保守
```

三个估算结果。

---

# 27. AI 评估时必须遵守的原则

## 原则一：必须基于真实代码

禁止根据 Archery 官网、README 或经验直接估算。

必须：

```text
clone repository
↓
扫描代码
↓
统计实际使用
↓
分析依赖
↓
估算
```

---

## 原则二：不要默认所有依赖都在使用

例如：

```text
bootstrap-switch
bootstrap-editable
datetimepicker
```

必须确认实际使用位置。

如果没有使用：

```text
直接标记为无需迁移
```

---

## 原则三：不要为了升级 Bootstrap 而修改 Django 后端

如果发现：

```text
Django Template
```

中的少量变量结构需要调整可以修改。

但不得因为：

```text
Bootstrap 5
```

而重新设计 Django Model、View、Workflow。

---

# 28. AI 编码阶段的执行规则

开始编码之前必须先输出：

```text
CHANGE PLAN
```

内容：

```text
修改文件
修改原因
修改内容
风险
测试方法
```

然后再实际修改。

---

# 29. 每次修改必须保持可回滚

每个阶段：

```text
修改
↓
测试
↓
git commit
```

不得：

```text
修改几百个文件
最后一次测试
```

---

# 30. 推荐的 AI 工作流程

每个模块遵循：

```text
1. 读取相关模板
2. 读取相关 JS
3. 读取相关 CSS
4. 分析依赖
5. 列出 Bootstrap 3 → 5 差异
6. 修改
7. 静态扫描
8. 启动 Django
9. 浏览器验证
10. 修复
11. 提交 Git
```

---

# 31. Definition of Done

本次升级完成的标准：

## 基础

* [ ] Bootstrap 5.3 正常运行
* [ ] jQuery 3.7.x 正常运行
* [ ] Theme 正常
* [ ] Sidebar 正常
* [ ] Navbar 正常
* [ ] Modal 正常
* [ ] Dropdown 正常
* [ ] Tooltip 正常
* [ ] Popover 正常
* [ ] Collapse 正常

## SQL

* [ ] SQL 查询
* [ ] SQL 格式化
* [ ] SQL 执行
* [ ] SQL 结果
* [ ] SQL 分页
* [ ] SQL 导出
* [ ] SQL 历史
* [ ] SQL 审核
* [ ] SQL 工单

## Workflow

* [ ] 提交
* [ ] 审批
* [ ] 通过
* [ ] 驳回
* [ ] 状态变化
* [ ] 操作记录

## 权限

* [ ] 登录
* [ ] 用户权限
* [ ] RBAC
* [ ] 菜单权限
* [ ] 数据权限

## 组件

* [ ] bootstrap-table
* [ ] bootstrap-select
* [ ] bootstrap-fileinput
* [ ] metisMenu
* [ ] daterangepicker
* [ ] Ace
* [ ] marked
* [ ] sql-formatter

## 兼容

* [ ] Chrome
* [ ] Edge
* [ ] Firefox
* [ ] Android Chrome

---

# 32. 最终验收重点

最终不能只证明：

```text
页面长得更现代
```

还必须证明：

```text
业务行为与升级前一致
```

也就是说：

> **本项目是“前端基础设施升级项目”，不是“业务功能重构项目”。**

升级之后：

```text
用户看到的 UI
        ↓
更现代
更美观
响应式更好
组件更稳定

业务行为
        ↓
尽量保持一致
```

---

# 33. 希望 AI 最终交付的评估报告

完成仓库扫描后，必须生成：

```text
ARCHERY_BOOTSTRAP5_ASSESSMENT.md
```

至少包含：

1. 项目当前前端依赖
2. Django Template 统计
3. JS 文件统计
4. CSS 文件统计
5. Bootstrap 3 API 统计
6. jQuery API 统计
7. 第三方组件使用统计
8. SB Admin 2 使用情况
9. 高风险页面
10. 高风险组件
11. 可直接升级组件
12. 建议替换组件
13. 页面迁移清单
14. 每个模块工作量
15. 总工作量
16. 最乐观工期
17. 正常工期
18. 保守工期
19. 风险列表
20. 分阶段实施计划

---

# 34. 推荐最终技术栈

最终目标：

```text
Backend
├── Django
├── Django Template
└── Existing Archery Business Logic

Frontend
├── Bootstrap 5.3.x
├── jQuery 3.7.x
├── Bootstrap Icons
├── MetisMenu
├── Bootstrap Table
├── Bootstrap Select
├── Bootstrap FileInput
├── Ace
├── Marked
├── sql-formatter
├── daterangepicker
└── Custom Archery Components

Replaced / Removed
├── bootstrap-editable
├── bootstrap-datetimepicker
└── bootstrap-switch
```

---

# 35. 总体风险结论

在没有完成代码仓库实际扫描之前，不得认定具体工期。

初步经验范围仅用于预算：

```text
较小改造：
15～20 人日

正常改造：
20～35 人日

复杂改造：
35～50 人日
```

如果 Archery 当前前端存在大量自定义 Bootstrap 3 CSS、复杂 jQuery Plugin、旧版 SB Admin 深度修改，则可能超过：

```text
50 人日
```

最终必须以真实仓库分析结果为准。

---

# 36. 最终原则

本项目最重要的不是：

```text
“把 Bootstrap 3 全部替换成 Bootstrap 5”
```

而是：

```text
在不破坏 Archery SQL 审计核心业务的前提下，
逐步淘汰 Bootstrap 3 时代的前端基础设施，
建立一套 Bootstrap 5.3 + jQuery 3.7.x 的现代化 Django Template 前端体系。
```

最终目标：

```text
Archery Django
       │
       ▼
Django Template
       │
       ├── Bootstrap 5.3
       ├── jQuery 3.7
       ├── Modern Admin Theme
       ├── Modern Components
       └── Archery Custom Components
       │
       ▼
Existing Archery Business Logic
```

**不要重写业务，不要迁移 SPA，不要一次性修改全部页面，必须渐进式迁移、阶段性提交、阶段性验证、始终保持可回滚。**
