/*!
 * archery-compat.js — BS3→BS5 迁移兼容层（Release 1 · ST1 骨架）
 *
 * 两部分：
 *   1) window.ArcheryUI —— BS5 原生封装（modal/tooltip/toast/tab），供 ST6 调用点迁移使用。
 *   2) BS3 jQuery 插件 shim —— 把 $.fn.modal / $.fn.tooltip / $.fn.tab / $.fn.dropdown
 *      转发到 BS5 原生实例，让 base.html 现有 8 次 .modal() 等 BS3 写法在 BS5 下不崩
 *      （BS5 移除了 jQuery 插件）。ST6 逐步清理调用点后收缩本 shim。
 * 依赖：jQuery 3.7 + bootstrap.bundle.min.js（BS5，含 Popper）已先于本文件加载。
 * 归属：ST1 骨架；ST6 完善（清理调用点）；ST8 收缩。
 */
(function (global) {
  'use strict';
  var bootstrap = global.bootstrap;
  if (!bootstrap) {
    console.error('[archery-compat] bootstrap 未加载，兼容层未生效');
    return;
  }

  // ---------- 1. ArcheryUI：BS5 原生封装 ----------
  function toEl(ref) {
    return typeof ref === 'string' ? document.getElementById(ref) : ref;
  }
  function toNode(ref) {
    return typeof ref === 'string' ? document.querySelector(ref) : ref;
  }

  global.ArcheryUI = {
    // ArcheryUI.modal('2fa') / ArcheryUI.modal(element) -> bootstrap.Modal 实例
    modal: function (id) {
      return bootstrap.Modal.getOrCreateInstance(toEl(id));
    },
    // ArcheryUI.tooltip('#x') / ArcheryUI.tooltip(element) -> bootstrap.Tooltip 实例
    tooltip: function (el) {
      return bootstrap.Tooltip.getOrCreateInstance(toNode(el));
    },
    // ArcheryUI.toast('x') -> bootstrap.Toast 实例
    toast: function (id) {
      return bootstrap.Toast.getOrCreateInstance(toEl(id));
    },
    // ArcheryUI.tab('#nav-tabs a:last-child') -> bootstrap.Tab 实例
    tab: function (el) {
      return bootstrap.Tab.getOrCreateInstance(toNode(el));
    }
  };

  // ---------- 2. BS3 jQuery 插件 shim ----------
  // BS5 移除了 jQuery 插件（$.fn.modal 等为 undefined），导致 $('#x').modal('show') 报错。
  // 把命令式 API 转发到 BS5 原生实例，过渡期兜底；事件名（show.bs.modal 等）BS5 与 BS3 一致，直接透传。
  var $ = global.jQuery || global.$;
  if ($) {
    // $('#id').modal('show' | 'hide' | 'toggle')
    if (!$.fn.modal) {
      $.fn.modal = function (action) {
        return this.each(function () {
          var inst = bootstrap.Modal.getOrCreateInstance(this);
          if (action === undefined) { inst.toggle(); return; }
          if (typeof inst[action] === 'function') { inst[action](); }
        });
      };
    }
    // $('#id').tooltip('show' | 'hide' | 'toggle' | 'dispose')
    if (!$.fn.tooltip) {
      $.fn.tooltip = function (action) {
        return this.each(function () {
          var inst = bootstrap.Tooltip.getOrCreateInstance(this);
          if (action === undefined) { return; }
          if (typeof inst[action] === 'function') { inst[action](); }
        });
      };
    }
    // $('#tabs a:last').tab('show')
    if (!$.fn.tab) {
      $.fn.tab = function (action) {
        return this.each(function () {
          var inst = bootstrap.Tab.getOrCreateInstance(this);
          if (action === 'show') { inst.show(); }
        });
      };
    }
    // $('#id').dropdown('toggle')
    if (!$.fn.dropdown) {
      $.fn.dropdown = function (action) {
        return this.each(function () {
          var inst = bootstrap.Dropdown.getOrCreateInstance(this);
          if (action === undefined) { inst.toggle(); return; }
          if (typeof inst[action] === 'function') { inst[action](); }
        });
      };
    }
  }
})(window);
