importScripts('js/utils.js');

let menuConfig = null;
let extensionSettings = {
  darkMode: false,
  enableFloatingToolbar: true,
  autoCopyOnSelect: false,
  defaultSearchEngine: null,
  defaultTranslateEngine: null,
  openInIncognito: false
};

chrome.runtime.onInstalled.addListener(async () => {
  await loadExtensionSettings();
  await chrome.contextMenus.removeAll();
  const config = await loadMenuConfig();
  buildContextMenus(config);
});

chrome.runtime.onStartup.addListener(async () => {
  await loadExtensionSettings();
  const config = await loadMenuConfig();
  buildContextMenus(config);
});

async function loadExtensionSettings() {
  try {
    const result = await chrome.storage.sync.get('settings');
    if (result.settings) {
      extensionSettings = { ...extensionSettings, ...result.settings };
    }
  } catch (error) {
    console.error('加载设置失败:', error);
  }
}

function getEngineIcon(type, url, title) {
  if (type === 'text') {
    const searchEngines = {
      '百度': '🔍',
      'Google': '🔎',
      '必应': '🔍',
      '搜狗': '🔍',
      '知乎': '💬',
      'Bilibili': '📺',
      '哔哩': '📺'
    };
    
    const translateEngines = {
      '百度翻译': '🌐',
      'Google翻译': '🌐',
      '有道词典': '📖',
      'DeepL': '🌐'
    };

    for (const [key, icon] of Object.entries(translateEngines)) {
      if (title.includes(key)) return icon;
    }
    for (const [key, icon] of Object.entries(searchEngines)) {
      if (title.includes(key)) return icon;
    }
    
    if (url.includes('baidu')) return '🔍';
    if (url.includes('google')) return '🔎';
    if (url.includes('bing')) return '🔍';
    if (url.includes('zhihu')) return '💬';
    if (url.includes('bilibili')) return '📺';
    if (url.includes('fanyi') || url.includes('translate') || url.includes('deepl')) return '🌐';
  }
  
  if (type === 'page') {
    if (title.includes('二维码')) return '📱';
    if (title.includes('历史') || title.includes('archive')) return '📜';
    if (title.includes('翻译')) return '🌐';
    if (title.includes('chrome://')) return '⚙️';
    return '📄';
  }
  
  if (type === 'link') {
    if (title.includes('二维码')) return '📱';
    if (title.includes('历史')) return '📜';
    if (title.includes('翻译')) return '🌐';
    if (title.includes('隐私') || title.includes('incognito')) return '🕶️';
    return '🔗';
  }
  
  if (type === 'image') {
    if (title.includes('二维码')) return '📱';
    if (title.includes('以图') || title.includes('searchbyimage')) return '🖼️';
    if (title.includes('解析')) return '🔍';
    if (title.includes('隐私') || title.includes('incognito')) return '🕶️';
    return '🖼️';
  }
  
  return '🔗';
}

function buildContextMenus(config) {
  chrome.contextMenus.removeAll(() => {
    if (config.text_contexts && config.text_contexts.length > 0) {
      const enabledItems = config.text_contexts.filter(item => item.enable !== false);
      enabledItems.forEach((item, index) => {
        const icon = getEngineIcon('text', item.url, item.title);
        createMenuItemSafe({
          id: item.id,
          title: `${icon} ${item.title}`,
          contexts: ["selection"],
          type: "normal"
        });
      });
    }

    if (config.page_contexts && config.page_contexts.length > 0) {
      createMenuItemSafe({
        id: "page-separator",
        type: "separator",
        contexts: ["page"]
      });

      const enabledItems = config.page_contexts.filter(item => item.enable !== false);
      enabledItems.forEach((item, index) => {
        const icon = getEngineIcon('page', item.url, item.title);
        createMenuItemSafe({
          id: item.id,
          title: `${icon} ${item.title}`,
          contexts: ["page"],
          type: "normal"
        });
      });
      
      if (extensionSettings.openInIncognito) {
        createMenuItemSafe({
          id: "page-incognito",
          title: "🕶️ 在隐私窗口打开此页面",
          contexts: ["page"],
          type: "normal"
        });
      }
    }

    if (config.link_contexts && config.link_contexts.length > 0) {
      createMenuItemSafe({
        id: "link-separator",
        type: "separator",
        contexts: ["link"]
      });

      const enabledItems = config.link_contexts.filter(item => item.enable !== false);
      enabledItems.forEach((item, index) => {
        const icon = getEngineIcon('link', item.url, item.title);
        createMenuItemSafe({
          id: item.id,
          title: `${icon} ${item.title}`,
          contexts: ["link"],
          type: "normal"
        });
      });

      createMenuItemSafe({
        id: "link-incognito",
        title: "🕶️ 在隐私窗口打开链接",
        contexts: ["link"],
        type: "normal"
      });
      
      createMenuItemSafe({
        id: "link-copy",
        title: "📋 复制链接文本",
        contexts: ["link"],
        type: "normal"
      });
    }

    if (config.image_contexts && config.image_contexts.length > 0) {
      createMenuItemSafe({
        id: "image-separator",
        type: "separator",
        contexts: ["image"]
      });

      const enabledItems = config.image_contexts.filter(item => item.enable !== false);
      enabledItems.forEach((item, index) => {
        const icon = getEngineIcon('image', item.url, item.title);
        createMenuItemSafe({
          id: item.id,
          title: `${icon} ${item.title}`,
          contexts: ["image"],
          type: "normal"
        });
      });

      createMenuItemSafe({
        id: "image-open-incognito",
        title: "🕶️ 在隐私窗口打开图片",
        contexts: ["image"],
        type: "normal"
      });
      
      createMenuItemSafe({
        id: "image-copy-url",
        title: "📋 复制图片链接",
        contexts: ["image"],
        type: "normal"
      });
    }
  });
}

function createMenuItemSafe(options) {
  try {
    chrome.contextMenus.create(options, () => {
      if (chrome.runtime.lastError) {
        console.log('Context menu creation error (ignored):', chrome.runtime.lastError.message);
      }
    });
  } catch (e) {
    console.log('Error creating context menu:', e);
  }
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const menuItemId = info.menuItemId;
  
  if (menuItemId === 'link-incognito' && info.linkUrl) {
    openInIncognito(info.linkUrl);
    return;
  }
  
  if (menuItemId === 'page-incognito' && tab.url) {
    openInIncognito(tab.url);
    return;
  }
  
  if (menuItemId === 'image-open-incognito' && info.srcUrl) {
    openInIncognito(info.srcUrl);
    return;
  }
  
  if (menuItemId === 'link-copy') {
    copyToClipboardInTab(tab.id, info.linkText || info.linkUrl);
    return;
  }
  
  if (menuItemId === 'image-copy-url' && info.srcUrl) {
    copyToClipboardInTab(tab.id, info.srcUrl);
    return;
  }

  const config = await loadMenuConfig();
  const menuItem = config.all_items.find(item => item.id === menuItemId);

  if (!menuItem || !menuItem.url) {
    return;
  }

  let actionUrl = '';
  switch (menuItem.type) {
    case 'text':
      if (!info.selectionText) return;
      actionUrl = processUrl(menuItem.url, info.selectionText);
      break;
    case 'page':
      if (!tab.url) return;
      actionUrl = processUrl(menuItem.url, tab.url);
      break;
    case 'link':
      if (!info.linkUrl) return;
      actionUrl = processUrl(menuItem.url, info.linkUrl);
      break;
    case 'image':
      if (!info.srcUrl) return;
      actionUrl = processUrl(menuItem.url, info.srcUrl);
      break;
    default:
      return;
  }

  if (actionUrl) {
    chrome.tabs.create({ url: actionUrl });
  }
});

function openInIncognito(url) {
  chrome.windows.getAll({ populate: false }, (windows) => {
    const incognitoWindow = windows.find(w => w.incognito);
    if (incognitoWindow) {
      chrome.tabs.create({ windowId: incognitoWindow.id, url: url });
    } else {
      chrome.windows.create({ url: url, incognito: true });
    }
  });
}

async function copyToClipboardInTab(tabId, text) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: (txt) => {
        navigator.clipboard.writeText(txt).then(() => {
          showNotification('已复制到剪贴板');
        }).catch(() => {
          const textarea = document.createElement('textarea');
          textarea.value = txt;
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
          showNotification('已复制到剪贴板');
        });
        
        function showNotification(message) {
          const notification = document.createElement('div');
          notification.style.cssText = `
            position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
            background: #333; color: white; padding: 10px 20px; border-radius: 4px;
            z-index: 10000; font-family: sans-serif; font-size: 14px;
            animation: woniu-fade-in 0.3s ease;
          `;
          notification.textContent = message;
          document.body.appendChild(notification);
          setTimeout(() => notification.remove(), 2000);
        }
      },
      args: [text]
    });
  } catch (error) {
    console.error('复制失败:', error);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'saveConfig') {
    menuConfig = message.config;
    chrome.storage.sync.set({ config: menuConfig }, () => {
      if (chrome.runtime.lastError) {
        sendResponse({ success: false, message: chrome.runtime.lastError.message });
      } else {
        sendResponse({ success: true });
        rebuildContextMenus();
      }
    });
    return true;
  }

  if (message.action === 'saveSettings') {
    extensionSettings = { ...extensionSettings, ...message.settings };
    chrome.storage.sync.set({ settings: extensionSettings }, () => {
      if (chrome.runtime.lastError) {
        sendResponse({ success: false, message: chrome.runtime.lastError.message });
      } else {
        sendResponse({ success: true });
        rebuildContextMenus();
        broadcastSettingsUpdate();
      }
    });
    return true;
  }

  if (message.action === 'reloadConfig') {
    rebuildContextMenus();
    sendResponse({ success: true });
    return true;
  }

  if (message.action === 'quickSearch') {
    handleQuickSearch(message.text, sendResponse);
    return true;
  }

  if (message.action === 'quickTranslate') {
    handleQuickTranslate(message.text, sendResponse);
    return true;
  }

  if (message.action === 'openTranslatePage') {
    handleOpenTranslatePage(message.text, sendResponse);
    return true;
  }

  sendResponse({ success: false, message: '未知操作' });
  return true;
});

function broadcastSettingsUpdate() {
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach(tab => {
      chrome.tabs.sendMessage(tab.id, {
        action: 'updateSettings',
        settings: extensionSettings
      }).catch(() => {});
    });
  });
}

async function handleQuickSearch(text, sendResponse) {
  if (!text) {
    sendResponse({ success: false, message: '没有搜索文本' });
    return;
  }

  const config = await loadMenuConfig();
  let searchEngine = null;

  if (extensionSettings.defaultSearchEngine) {
    searchEngine = config.text_contexts?.find(item => item.id === extensionSettings.defaultSearchEngine && item.enable !== false);
  }

  if (!searchEngine) {
    searchEngine = config.text_contexts?.find(item => item.enable !== false);
  }

  if (searchEngine && searchEngine.url) {
    const url = processUrl(searchEngine.url, text);
    chrome.tabs.create({ url });
    sendResponse({ success: true });
  } else {
    sendResponse({ success: false, message: '没有可用的搜索引擎' });
  }
}

async function handleQuickTranslate(text, sendResponse) {
  if (!text) {
    sendResponse({ success: false, message: '没有翻译文本' });
    return;
  }

  const config = await loadMenuConfig();
  let translateEngine = null;

  if (extensionSettings.defaultTranslateEngine) {
    translateEngine = config.text_contexts?.find(item => item.id === extensionSettings.defaultTranslateEngine && item.enable !== false);
  }

  if (!translateEngine) {
    const translateKeywords = ['翻译', 'fanyi', 'translate', 'deepl', 'dict', '词典'];
    translateEngine = config.text_contexts?.find(item => {
      if (item.enable === false) return false;
      const title = item.title.toLowerCase();
      const url = (item.url || '').toLowerCase();
      return translateKeywords.some(kw => title.includes(kw) || url.includes(kw));
    });
  }

  if (translateEngine && translateEngine.url) {
    const url = processUrl(translateEngine.url, text);
    chrome.tabs.create({ url });
    sendResponse({ success: true, translation: '正在打开翻译页面...' });
  } else {
    sendResponse({ success: false, message: '没有可用的翻译引擎', translation: '请先配置翻译引擎' });
  }
}

async function handleOpenTranslatePage(text, sendResponse) {
  await handleQuickTranslate(text, sendResponse);
}

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const selection = window.getSelection();
        return selection ? selection.toString().trim() : '';
      }
    });

    const selectedText = results[0]?.result || '';

    switch (command) {
      case 'quick-search':
        if (selectedText) {
          handleQuickSearch(selectedText, () => {});
        } else {
          showNotificationInTab(tab.id, '请先选中文本再使用快捷键搜索');
        }
        break;

      case 'quick-translate':
        if (selectedText) {
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              func: (txt) => {
                if (window.woniuQuickTranslate) {
                  window.woniuQuickTranslate(txt);
                }
              },
              args: [selectedText]
            });
          } catch (e) {
            handleQuickTranslate(selectedText, () => {});
          }
        } else {
          showNotificationInTab(tab.id, '请先选中文本再使用快捷键翻译');
        }
        break;

      case 'quick-copy':
        if (selectedText) {
          copyToClipboardInTab(tab.id, selectedText);
        } else {
          showNotificationInTab(tab.id, '没有选中的文本');
        }
        break;
    }
  } catch (error) {
    console.error('快捷键执行失败:', error);
  }
});

async function showNotificationInTab(tabId, message) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: (msg) => {
        const style = document.createElement('style');
        style.textContent = `
          @keyframes woniu-fade-in {
            from { opacity: 0; transform: translateX(-50%) translateY(-10px); }
            to { opacity: 1; transform: translateX(-50%) translateY(0); }
          }
          @keyframes woniu-fade-out {
            from { opacity: 1; }
            to { opacity: 0; }
          }
        `;
        if (!document.getElementById('woniu-notification-style')) {
          style.id = 'woniu-notification-style';
          document.head.appendChild(style);
        }

        const oldNotification = document.querySelector('.woniu-extension-notification');
        if (oldNotification) oldNotification.remove();

        const notification = document.createElement('div');
        notification.className = 'woniu-extension-notification';
        notification.style.cssText = `
          position: fixed; top: 30px; left: 50%; transform: translateX(-50%);
          background: #333; color: white; padding: 12px 24px; border-radius: 8px;
          z-index: 2147483647; font-family: -apple-system, BlinkMacSystemFont, sans-serif;
          font-size: 14px; box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          animation: woniu-fade-in 0.3s ease;
        `;
        notification.textContent = msg;
        document.body.appendChild(notification);
        setTimeout(() => {
          notification.style.animation = 'woniu-fade-out 0.3s ease';
          setTimeout(() => notification.remove(), 300);
        }, 2000);
      },
      args: [message]
    });
  } catch (error) {
    console.error('显示通知失败:', error);
  }
}

async function rebuildContextMenus() {
  clearMenuConfigCache();
  await loadExtensionSettings();
  const config = await loadMenuConfig();
  buildContextMenus(config);
  console.log('已重建所有上下文菜单');
}
