
// 蜗牛右键 - Content Script
// 实现选中文本快捷复制、悬浮翻译弹窗等功能

// 全局变量
let selectedText = '';
let selectionRange = null;
let floatingToolbar = null;
let translatePopup = null;
let settings = {
  enableFloatingToolbar: true,
  enableQuickCopy: true,
  enableQuickTranslate: true,
  autoCopyOnSelect: false,
  darkMode: false
};

// 暴露给背景脚本的全局函数
window.woniuQuickTranslate = function(text) {
  if (text) {
    showTranslatePopup(text);
  } else {
    const selection = window.getSelection();
    const currentText = selection ? selection.toString().trim() : '';
    if (currentText) {
      showTranslatePopup(currentText);
    }
  }
};

window.woniuGetSelectedText = function() {
  return selectedText;
};

// 初始化
async function init() {
  await loadSettings();
  applyDarkModeStyle();
  setupEventListeners();
  createFloatingToolbar();
  createTranslatePopup();
}

// 加载设置
async function loadSettings() {
  try {
    const result = await chrome.storage.sync.get('settings');
    if (result.settings) {
      settings = { ...settings, ...result.settings };
    }
  } catch (error) {
    console.error('加载设置失败:', error);
  }
}

// 应用深色模式样式
function applyDarkModeStyle() {
  if (settings.darkMode) {
    document.documentElement.style.setProperty('--woniu-bg', '#1e293b');
    document.documentElement.style.setProperty('--woniu-bg-secondary', '#334155');
    document.documentElement.style.setProperty('--woniu-bg-tertiary', '#475569');
    document.documentElement.style.setProperty('--woniu-text', '#f1f5f9');
    document.documentElement.style.setProperty('--woniu-text-secondary', '#94a3b8');
    document.documentElement.style.setProperty('--woniu-border', '#475569');
  }
}

// 设置事件监听器
function setupEventListeners() {
  // 监听文本选择
  document.addEventListener('mouseup', handleSelection);
  document.addEventListener('keyup', handleSelection);

  // 点击其他地方隐藏工具栏
  document.addEventListener('mousedown', (e) => {
    if (floatingToolbar && !floatingToolbar.contains(e.target)) {
      hideFloatingToolbar();
    }
    if (translatePopup && !translatePopup.contains(e.target)) {
      hideTranslatePopup();
    }
  });

  // 监听来自 background 的消息
  chrome.runtime.onMessage.addListener(handleMessage);
}

// 处理文本选择
function handleSelection(e) {
  if (!settings.enableFloatingToolbar) return;

  const selection = window.getSelection();
  const text = selection.toString().trim();

  if (text && text.length > 0) {
    selectedText = text;
    selectionRange = selection.getRangeAt(0).cloneRange();

    // 自动复制（如果启用）
    if (settings.autoCopyOnSelect) {
      copyToClipboard(text);
    }

    // 显示悬浮工具栏
    showFloatingToolbar(e);
  } else {
    hideFloatingToolbar();
  }
}

// 创建悬浮工具栏
function createFloatingToolbar() {
  floatingToolbar = document.createElement('div');
  floatingToolbar.id = 'woniu-floating-toolbar';
  floatingToolbar.className = 'woniu-floating-toolbar';
  floatingToolbar.innerHTML = `
    <div class="woniu-toolbar-inner">
      <button class="woniu-btn woniu-btn-copy" title="复制">
        <span class="woniu-icon">📋</span>
      </button>
      <button class="woniu-btn woniu-btn-search" title="搜索">
        <span class="woniu-icon">🔍</span>
      </button>
      <button class="woniu-btn woniu-btn-translate" title="翻译">
        <span class="woniu-icon">🌐</span>
      </button>
      <button class="woniu-btn woniu-btn-more" title="更多">
        <span class="woniu-icon">⋮</span>
      </button>
    </div>
  `;

  // 添加按钮事件
  floatingToolbar.querySelector('.woniu-btn-copy').addEventListener('click', handleCopy);
  floatingToolbar.querySelector('.woniu-btn-search').addEventListener('click', handleSearch);
  floatingToolbar.querySelector('.woniu-btn-translate').addEventListener('click', handleQuickTranslate);
  floatingToolbar.querySelector('.woniu-btn-more').addEventListener('click', showMoreMenu);

  floatingToolbar.style.display = 'none';
  document.body.appendChild(floatingToolbar);
}

// 显示悬浮工具栏
function showFloatingToolbar(e) {
  if (!floatingToolbar) return;

  const rect = getSelectionPosition(e);
  if (!rect) return;

  floatingToolbar.style.left = `${rect.left}px`;
  floatingToolbar.style.top = `${rect.top - 45}px`;
  floatingToolbar.style.display = 'flex';

  // 应用深色模式
  if (settings.darkMode) {
    floatingToolbar.classList.add('woniu-dark');
  } else {
    floatingToolbar.classList.remove('woniu-dark');
  }
}

// 隐藏悬浮工具栏
function hideFloatingToolbar() {
  if (floatingToolbar) {
    floatingToolbar.style.display = 'none';
  }
}

// 获取选中文本的位置
function getSelectionPosition(e) {
  const selection = window.getSelection();
  if (!selection.rangeCount) return null;

  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  return {
    left: rect.left + window.scrollX + rect.width / 2 - 80,
    top: rect.top + window.scrollY
  };
}

// 创建翻译弹窗
function createTranslatePopup() {
  translatePopup = document.createElement('div');
  translatePopup.id = 'woniu-translate-popup';
  translatePopup.className = 'woniu-translate-popup';
  translatePopup.innerHTML = `
    <div class="woniu-popup-header">
      <span class="woniu-popup-title">翻译结果</span>
      <button class="woniu-popup-close" title="关闭">×</button>
    </div>
    <div class="woniu-popup-original">
      <span class="woniu-popup-label">原文:</span>
      <span class="woniu-popup-text" id="woniu-original-text"></span>
    </div>
    <div class="woniu-popup-translation">
      <span class="woniu-popup-label">译文:</span>
      <span class="woniu-popup-text" id="woniu-translation-text"></span>
    </div>
    <div class="woniu-popup-actions">
      <button class="woniu-popup-btn" id="woniu-copy-translation">复制译文</button>
      <button class="woniu-popup-btn" id="woniu-swap-translation">互换语言</button>
      <button class="woniu-popup-btn" id="woniu-open-translate">打开翻译页面</button>
    </div>
    <div class="woniu-popup-loading" id="woniu-popup-loading">
      <div class="woniu-spinner"></div>
      <span>翻译中...</span>
    </div>
  `;

  // 添加事件
  translatePopup.querySelector('.woniu-popup-close').addEventListener('click', hideTranslatePopup);
  translatePopup.querySelector('#woniu-copy-translation').addEventListener('click', copyTranslation);
  translatePopup.querySelector('#woniu-swap-translation').addEventListener('click', swapTranslation);
  translatePopup.querySelector('#woniu-open-translate').addEventListener('click', openTranslatePage);

  translatePopup.style.display = 'none';
  document.body.appendChild(translatePopup);
}

// 处理复制
function handleCopy(e) {
  e.stopPropagation();
  if (selectedText) {
    copyToClipboard(selectedText);
    showNotification('已复制到剪贴板');
    hideFloatingToolbar();
  }
}

// 处理搜索
function handleSearch(e) {
  e.stopPropagation();
  if (selectedText) {
    chrome.runtime.sendMessage({
      action: 'quickSearch',
      text: selectedText
    });
    hideFloatingToolbar();
  }
}

// 处理快速翻译
function handleQuickTranslate(e) {
  e.stopPropagation();
  if (selectedText) {
    showTranslatePopup(selectedText);
    hideFloatingToolbar();
  }
}

// 显示翻译弹窗
async function showTranslatePopup(text) {
  if (!translatePopup) return;

  // 显示加载状态
  const loading = translatePopup.querySelector('#woniu-popup-loading');
  const originalText = translatePopup.querySelector('#woniu-original-text');
  const translationText = translatePopup.querySelector('#woniu-translation-text');

  originalText.textContent = text;
  translationText.textContent = '';
  loading.style.display = 'flex';

  // 显示弹窗
  const selection = window.getSelection();
  if (selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    translatePopup.style.left = `${Math.max(10, rect.left + window.scrollX)}px`;
    translatePopup.style.top = `${Math.max(10, rect.bottom + window.scrollY + 10)}px`;
  }

  translatePopup.style.display = 'block';

  // 应用深色模式
  if (settings.darkMode) {
    translatePopup.classList.add('woniu-dark');
  } else {
    translatePopup.classList.remove('woniu-dark');
  }

  // 发送消息请求翻译
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'quickTranslate',
      text: text
    });

    if (response && response.success) {
      translationText.textContent = response.translation || '翻译完成';
    } else {
      translationText.textContent = response?.message || '翻译失败';
    }
  } catch (error) {
    translationText.textContent = '翻译服务暂时不可用';
    console.error('翻译错误:', error);
  } finally {
    loading.style.display = 'none';
  }
}

// 隐藏翻译弹窗
function hideTranslatePopup() {
  if (translatePopup) {
    translatePopup.style.display = 'none';
  }
}

// 复制译文
function copyTranslation() {
  const translationText = translatePopup.querySelector('#woniu-translation-text').textContent;
  if (translationText) {
    copyToClipboard(translationText);
    showNotification('译文已复制');
  }
}

// 互换语言（重新翻译）
function swapTranslation() {
  const originalText = translatePopup.querySelector('#woniu-original-text').textContent;
  if (originalText) {
    showTranslatePopup(originalText);
  }
}

// 打开翻译页面
function openTranslatePage() {
  const originalText = translatePopup.querySelector('#woniu-original-text').textContent;
  if (originalText) {
    chrome.runtime.sendMessage({
      action: 'openTranslatePage',
      text: originalText
    });
    hideTranslatePopup();
  }
}

// 复制到剪贴板
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // 降级方案
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  }
}

// 显示通知
function showNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'woniu-notification';
  notification.textContent = message;

  // 应用深色模式
  if (settings.darkMode) {
    notification.classList.add('woniu-dark');
  }

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.classList.add('woniu-fade-out');
    setTimeout(() => {
      notification.remove();
    }, 300);
  }, 1500);
}

// 显示更多菜单
function showMoreMenu(e) {
  e.stopPropagation();
  // 可以在这里实现更多功能菜单
  showNotification('更多功能开发中...');
}

// 处理来自 background 的消息
function handleMessage(message, sender, sendResponse) {
  switch (message.action) {
    case 'getSelectedText':
      sendResponse({ text: selectedText, success: !!selectedText });
      return true;

    case 'quickCopy':
      if (selectedText) {
        copyToClipboard(selectedText);
        showNotification('已复制: ' + selectedText.substring(0, 20) + (selectedText.length > 20 ? '...' : ''));
        sendResponse({ success: true });
      } else {
        sendResponse({ success: false, message: '没有选中的文本' });
      }
      return true;

    case 'quickTranslatePopup':
      if (message.text) {
        showTranslatePopup(message.text);
        sendResponse({ success: true });
      } else {
        sendResponse({ success: false, message: '没有文本需要翻译' });
      }
      return true;

    case 'updateSettings':
      if (message.settings) {
        settings = { ...settings, ...message.settings };
        applyDarkModeStyle();
        sendResponse({ success: true });
      }
      return true;

    default:
      sendResponse({ success: false, message: '未知操作' });
      return true;
  }
}

// 初始化
init();
