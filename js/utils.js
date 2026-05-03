let menuConfig = null;
let currentSettings = {
  darkMode: false,
  enableFloatingToolbar: true,
  autoCopyOnSelect: false,
  defaultSearchEngine: null,
  defaultTranslateEngine: null,
  openInIncognito: false
};

function processUrl(urlTemplate, text) {
  if (!urlTemplate || !text) {
    return '';
  }

  let processedUrl = urlTemplate.replace(/%s|%S|%g|%G|%t|%T/g, encodeURIComponent(text));
  processedUrl = processedUrl.replace(/%os/g, text);

  return processedUrl;
}

async function loadMenuConfig() {
  if (menuConfig !== null) {
    return menuConfig;
  }

  try {
    let config;

    if (typeof chrome !== 'undefined' && chrome.storage) {
      const storageData = await new Promise((resolve) => {
        chrome.storage.sync.get('config', (data) => {
          resolve(data);
        });
      });

      if (storageData && storageData.config) {
        console.log('从存储中加载配置成功');
        config = storageData.config;
      }
    }

    if (!config && typeof chrome !== 'undefined') {
      console.log('从存储中未找到配置，从文件加载配置');
      const response = await fetch(chrome.runtime.getURL('config.json'));
      config = await response.json();
    }

    if (config) {
      config = normalizeConfig(config);
      enrichConfigWithTypes(config);
    } else {
      config = getEmptyConfig();
    }

    menuConfig = config;
    return menuConfig;
  } catch (error) {
    console.error('加载配置失败:', error);
    menuConfig = getEmptyConfig();
    return menuConfig;
  }
}

function getEmptyConfig() {
  return {
    text_contexts: [],
    page_contexts: [],
    link_contexts: [],
    image_contexts: [],
    all_items: []
  };
}

function normalizeConfig(config) {
  const normalized = { ...config };
  
  normalized.text_contexts = normalizeMenuItems(config.text_contexts);
  normalized.page_contexts = normalizeMenuItems(config.page_contexts);
  normalized.link_contexts = normalizeMenuItems(config.link_contexts);
  normalized.image_contexts = normalizeMenuItems(config.image_contexts);
  
  return normalized;
}

function normalizeMenuItems(items) {
  if (!items || !Array.isArray(items)) {
    return [];
  }
  
  return items.map((item, index) => {
    const normalized = { ...item };
    
    if (!normalized.id) {
      normalized.id = `item-${Date.now()}-${index}`;
    }
    
    if (normalized.enable === undefined) {
      normalized.enable = true;
    }
    
    if (!normalized.title) {
      normalized.title = '未命名';
    }
    
    if (!normalized.url) {
      normalized.url = '';
    }
    
    return normalized;
  });
}

function enrichConfigWithTypes(config) {
  if (config.text_contexts && config.text_contexts.length > 0) {
    config.text_contexts.forEach(item => {
      item.type = 'text';
    });
  }

  if (config.page_contexts && config.page_contexts.length > 0) {
    config.page_contexts.forEach(item => {
      item.type = 'page';
    });
  }

  if (config.link_contexts && config.link_contexts.length > 0) {
    config.link_contexts.forEach(item => {
      item.type = 'link';
    });
  }

  if (config.image_contexts && config.image_contexts.length > 0) {
    config.image_contexts.forEach(item => {
      item.type = 'image';
    });
  }

  config.all_items = [
    ...(config.text_contexts || []),
    ...(config.page_contexts || []),
    ...(config.link_contexts || []),
    ...(config.image_contexts || [])
  ];
}

function clearMenuConfigCache() {
  menuConfig = null;
}

function validateConfig(config) {
  const errors = [];
  const warnings = [];
  
  if (!config) {
    errors.push('配置不能为空');
    return { valid: false, errors, warnings };
  }
  
  const expectedKeys = ['text_contexts', 'page_contexts', 'link_contexts', 'image_contexts'];
  const foundKeys = expectedKeys.filter(key => config[key] !== undefined);
  
  if (foundKeys.length === 0) {
    errors.push('配置格式无效，缺少必要的菜单类型字段');
    return { valid: false, errors, warnings };
  }
  
  for (const key of expectedKeys) {
    if (config[key] !== undefined && !Array.isArray(config[key])) {
      errors.push(`${key} 必须是数组类型`);
    }
  }
  
  const menuTypes = [
    { key: 'text_contexts', label: '划词菜单' },
    { key: 'page_contexts', label: '页面菜单' },
    { key: 'link_contexts', label: '链接菜单' },
    { key: 'image_contexts', label: '图片菜单' }
  ];
  
  let itemCount = 0;
  
  for (const { key, label } of menuTypes) {
    const items = config[key];
    if (!items || !Array.isArray(items)) continue;
    
    items.forEach((item, index) => {
      itemCount++;
      
      if (!item.title) {
        warnings.push(`${label} 第 ${index + 1} 项缺少名称，将使用默认名称`);
      }
      
      if (!item.url) {
        warnings.push(`${label} 第 ${index + 1} 项 "${item.title || '未命名'}" 缺少URL`);
      }
      
      if (item.url && !isValidUrl(item.url, true)) {
        const hasPlaceholder = item.url.includes('%s') || item.url.includes('%os') || 
                              item.url.startsWith('chrome://');
        if (!hasPlaceholder) {
          warnings.push(`${label} 第 ${index + 1} 项 "${item.title || '未命名'}" 的URL格式可能不正确`);
        }
      }
    });
  }
  
  if (itemCount === 0) {
    warnings.push('配置中没有任何菜单项');
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

function isValidUrl(url, allowChromeInternal = false) {
  if (!url) return false;
  
  if (allowChromeInternal && url.startsWith('chrome://')) {
    return true;
  }
  
  if (url.includes('%s') || url.includes('%os')) {
    const baseUrl = url.replace(/%[sSgGtT]/g, '').replace(/%os/g, '');
    try {
      new URL(baseUrl);
      return true;
    } catch {
      return url.startsWith('http://') || url.startsWith('https://');
    }
  }
  
  try {
    new URL(url);
    return true;
  } catch {
    return url.startsWith('http://') || url.startsWith('https://');
  }
}

function sanitizeConfig(config) {
  const sanitized = {
    text_contexts: [],
    page_contexts: [],
    link_contexts: [],
    image_contexts: []
  };
  
  const menuTypes = ['text_contexts', 'page_contexts', 'link_contexts', 'image_contexts'];
  
  for (const type of menuTypes) {
    if (config[type] && Array.isArray(config[type])) {
      sanitized[type] = config[type].map((item, index) => ({
        id: item.id || `${type}-${Date.now()}-${index}`,
        title: (item.title || '未命名').toString().trim(),
        url: (item.url || '').toString().trim(),
        enable: item.enable !== false
      })).filter(item => item.title);
    }
  }
  
  return sanitized;
}

function detectConfigFormat(jsonData) {
  if (!jsonData) return 'unknown';
  
  if (jsonData.txtSelect || jsonData.menSelect || jsonData.linSelect || jsonData.picSelect) {
    return 'rightclick_search';
  }
  
  if (jsonData.text_contexts || jsonData.page_contexts || jsonData.link_contexts || jsonData.image_contexts) {
    return 'woniu_youjian';
  }
  
  if (jsonData.menus && Array.isArray(jsonData.menus)) {
    return 'generic_menus';
  }
  
  if (typeof jsonData === 'object') {
    const keys = Object.keys(jsonData);
    for (const key of keys) {
      if (Array.isArray(jsonData[key]) && jsonData[key].length > 0) {
        const firstItem = jsonData[key][0];
        if (firstItem.title && (firstItem.url || firstItem.link)) {
          return 'generic_array';
        }
      }
    }
  }
  
  return 'unknown';
}

function migrateGenericConfig(jsonData) {
  const result = {
    text_contexts: [],
    page_contexts: [],
    link_contexts: [],
    image_contexts: []
  };
  
  if (jsonData.menus && Array.isArray(jsonData.menus)) {
    jsonData.menus.forEach((item, index) => {
      const type = detectItemType(item);
      const targetArray = result[type + '_contexts'];
      
      targetArray.push({
        id: `migrated-${type}-${index}`,
        title: item.title || item.name || `菜单项 ${index + 1}`,
        url: item.url || item.link || '',
        enable: item.enabled !== false && item.enable !== false
      });
    });
  }
  
  return result;
}

function detectItemType(item) {
  if (item.type) {
    const typeMap = {
      'text': 'text',
      'selection': 'text',
      'select': 'text',
      'page': 'page',
      'link': 'link',
      'image': 'image',
      'img': 'image'
    };
    if (typeMap[item.type.toLowerCase()]) {
      return typeMap[item.type.toLowerCase()];
    }
  }
  
  const title = (item.title || item.name || '').toLowerCase();
  const url = (item.url || item.link || '').toLowerCase();
  
  if (url.includes('fanyi') || url.includes('translate') || url.includes('deepl') || 
      title.includes('翻译') || title.includes('词典')) {
    return 'text';
  }
  
  if (title.includes('图片') || title.includes('image') || url.includes('searchbyimage')) {
    return 'image';
  }
  
  if (title.includes('链接') || title.includes('link')) {
    return 'link';
  }
  
  if (title.includes('页面') || title.includes('page') || url.startsWith('chrome://')) {
    return 'page';
  }
  
  return 'text';
}

async function loadSettings() {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      const result = await chrome.storage.sync.get('settings');
      if (result.settings) {
        currentSettings = { ...currentSettings, ...result.settings };
      }
    }
    return currentSettings;
  } catch (error) {
    console.error('加载设置失败:', error);
    return currentSettings;
  }
}

async function saveSettings(settings) {
  try {
    currentSettings = { ...currentSettings, ...settings };
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.sync.set({ settings: currentSettings });
      
      if (chrome.runtime) {
        try {
          chrome.runtime.sendMessage({
            action: 'saveSettings',
            settings: currentSettings
          });
        } catch (e) {}
      }
    }
    return { success: true };
  } catch (error) {
    console.error('保存设置失败:', error);
    return { success: false, error: error.message };
  }
}

function getEngineCategory(item) {
  if (!item) return 'other';
  
  const title = (item.title || '').toLowerCase();
  const url = (item.url || '').toLowerCase();
  
  const translateKeywords = ['翻译', 'fanyi', 'translate', 'deepl', 'dict', '词典'];
  for (const kw of translateKeywords) {
    if (title.includes(kw) || url.includes(kw)) {
      return 'translate';
    }
  }
  
  return 'search';
}

function generateUniqueId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function isValidJson(str) {
  try {
    JSON.parse(str);
    return true;
  } catch (e) {
    return false;
  }
}

function tryParseJson(str) {
  try {
    const trimmed = str.trim();
    if (!trimmed) return { success: false, error: '内容为空' };
    
    let parsed = JSON.parse(trimmed);
    
    if (typeof parsed === 'string' && isValidJson(parsed)) {
      parsed = JSON.parse(parsed);
    }
    
    return { success: true, data: parsed };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function formatJsonError(jsonStr, errorMessage) {
  const lines = jsonStr.split('\n');
  let lineNum = 0;
  let charPos = 0;
  
  const match = errorMessage.match(/position (\d+)/);
  if (match) {
    charPos = parseInt(match[1]);
    let currentPos = 0;
    for (let i = 0; i < lines.length; i++) {
      const lineLength = lines[i].length + 1;
      if (currentPos + lineLength > charPos) {
        lineNum = i + 1;
        charPos = charPos - currentPos;
        break;
      }
      currentPos += lineLength;
    }
  }
  
  let errorContext = '';
  if (lineNum > 0 && lineNum <= lines.length) {
    const startLine = Math.max(0, lineNum - 2);
    const endLine = Math.min(lines.length, lineNum + 1);
    
    for (let i = startLine; i < endLine; i++) {
      const prefix = (i + 1 === lineNum) ? '> ' : '  ';
      errorContext += `${prefix}${i + 1}: ${lines[i]}\n`;
    }
  }
  
  return {
    line: lineNum,
    column: charPos,
    context: errorContext,
    message: errorMessage
  };
}

function arrayMove(arr, fromIndex, toIndex) {
  const result = [...arr];
  const [removed] = result.splice(fromIndex, 1);
  result.splice(toIndex, 0, removed);
  return result;
}

function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime());
  if (obj instanceof Array) return obj.map(item => deepClone(item));
  if (typeof obj === 'object') {
    const clonedObj = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key]);
      }
    }
    return clonedObj;
  }
}

function applyDarkMode(isDark) {
  if (isDark) {
    document.documentElement.classList.add('dark-mode');
    document.body.classList.add('woniu-dark');
  } else {
    document.documentElement.classList.remove('dark-mode');
    document.body.classList.remove('woniu-dark');
  }
}

async function initDarkMode() {
  const settings = await loadSettings();
  applyDarkMode(settings.darkMode);
}
