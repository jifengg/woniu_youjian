let currentSettings = {
  darkMode: false,
  defaultSearchEngine: null,
  defaultTranslateEngine: null
};

document.addEventListener('DOMContentLoaded', async () => {
  await initPopup();
});

async function initPopup() {
  await loadSettings();
  applyDarkMode(currentSettings.darkMode);
  await loadEngines();
  setupEventListeners();
  displayVersion();
  tryAutoFillFromSelection();
}

async function loadSettings() {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      const result = await chrome.storage.sync.get('settings');
      if (result.settings) {
        currentSettings = { ...currentSettings, ...result.settings };
      }
    }
  } catch (error) {
    console.error('加载设置失败:', error);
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

async function loadEngines() {
  try {
    const config = await loadMenuConfig();
    const textContexts = config.text_contexts || [];
    const enabledEngines = textContexts.filter(engine => engine.enable !== false);

    if (enabledEngines.length === 0) {
      showEmptyState();
      return;
    }

    const searchEngines = [];
    const translateEngines = [];

    enabledEngines.forEach(engine => {
      const category = getEngineCategory(engine);
      if (category === 'translate') {
        translateEngines.push(engine);
      } else {
        searchEngines.push(engine);
      }
    });

    renderEngines('search-engines', searchEngines, 'search');
    renderEngines('translate-engines', translateEngines, 'translate');

    const searchSection = document.getElementById('search-section');
    const translateSection = document.getElementById('translate-section');
    const emptyState = document.getElementById('empty-state');

    if (searchEngines.length === 0 && translateEngines.length === 0) {
      showEmptyState();
    } else {
      if (searchSection) {
        searchSection.style.display = searchEngines.length > 0 ? 'block' : 'none';
      }
      if (translateSection) {
        translateSection.style.display = translateEngines.length > 0 ? 'block' : 'none';
      }
      if (emptyState) {
        emptyState.style.display = 'none';
      }
    }
  } catch (error) {
    console.error('加载引擎失败:', error);
    showEmptyState();
  }
}

function renderEngines(containerId, engines, type) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = '';

  engines.forEach((engine, index) => {
    const button = createEngineButton(engine, type, index);
    container.appendChild(button);
  });
}

function createEngineButton(engine, type, index) {
  const button = document.createElement('button');
  button.className = 'engine-btn';
  button.dataset.url = engine.url;
  button.dataset.id = engine.id;
  button.dataset.type = type;

  const isDefault = (type === 'search' && engine.id === currentSettings.defaultSearchEngine) ||
                    (type === 'translate' && engine.id === currentSettings.defaultTranslateEngine);

  if (isDefault) {
    button.classList.add('default-engine');
  }

  const icon = getEngineIcon(engine, type);

  button.innerHTML = `
    <span class="engine-icon">${icon}</span>
    <span class="engine-name">${escapeHtml(engine.title)}</span>
    ${isDefault ? '<span class="default-badge">默认</span>' : ''}
  `;

  button.addEventListener('click', () => {
    handleEngineClick(engine, type);
  });

  return button;
}

function getEngineIcon(engine, type) {
  const title = (engine.title || '').toLowerCase();
  const url = (engine.url || '').toLowerCase();

  if (type === 'translate' || 
      title.includes('翻译') || 
      url.includes('fanyi') || 
      url.includes('translate') || 
      url.includes('deepl') ||
      url.includes('dict')) {
    return '🌐';
  }

  if (title.includes('百度') || url.includes('baidu')) return '🔍';
  if (title.includes('google') || url.includes('google')) return '🔎';
  if (title.includes('必应') || url.includes('bing')) return '🔍';
  if (title.includes('知乎') || url.includes('zhihu')) return '💬';
  if (title.includes('bilibili') || title.includes('哔哩') || url.includes('bilibili')) return '📺';
  if (title.includes('搜狗') || url.includes('sogou')) return '🔍';

  return type === 'translate' ? '🌐' : '🔍';
}

function handleEngineClick(engine, type) {
  const searchInput = document.getElementById('search-input');
  const searchText = searchInput.value.trim();

  if (!searchText) {
    searchInput.placeholder = '请输入搜索内容...';
    searchInput.classList.add('error-shake');
    setTimeout(() => {
      searchInput.classList.remove('error-shake');
      searchInput.placeholder = '输入搜索内容...';
    }, 500);
    searchInput.focus();
    return;
  }

  const url = processUrl(engine.url, searchText);
  chrome.tabs.create({ url });
}

function showEmptyState() {
  const engineSections = document.getElementById('engine-sections');
  const emptyState = document.getElementById('empty-state');

  if (engineSections) {
    engineSections.style.display = 'none';
  }
  if (emptyState) {
    emptyState.style.display = 'flex';
  }
}

function setupEventListeners() {
  const searchInput = document.getElementById('search-input');
  const clearBtn = document.getElementById('clear-btn');
  const themeToggle = document.getElementById('theme-toggle');
  const settingsBtn = document.getElementById('settings-btn');
  const goToSettings = document.getElementById('go-to-settings');

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      if (clearBtn) {
        clearBtn.style.display = searchInput.value.length > 0 ? 'flex' : 'none';
      }
    });

    searchInput.addEventListener('keydown', async (event) => {
      if (event.key === 'Enter') {
        await handleEnterKey();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
        clearBtn.style.display = 'none';
      }
    });
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', async () => {
      currentSettings.darkMode = !currentSettings.darkMode;
      applyDarkMode(currentSettings.darkMode);
      await saveCurrentSettings();
    });
  }

  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });
  }

  if (goToSettings) {
    goToSettings.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });
  }
}

async function handleEnterKey() {
  const searchInput = document.getElementById('search-input');
  const searchText = searchInput.value.trim();

  if (!searchText) {
    searchInput.classList.add('error-shake');
    setTimeout(() => searchInput.classList.remove('error-shake'), 500);
    return;
  }

  const config = await loadMenuConfig();
  const textContexts = config.text_contexts || [];
  const enabledEngines = textContexts.filter(engine => engine.enable !== false);

  if (enabledEngines.length === 0) {
    return;
  }

  let defaultEngine = null;

  if (currentSettings.defaultSearchEngine) {
    defaultEngine = enabledEngines.find(e => e.id === currentSettings.defaultSearchEngine);
  }

  if (!defaultEngine) {
    defaultEngine = enabledEngines.find(e => getEngineCategory(e) === 'search');
  }

  if (!defaultEngine) {
    defaultEngine = enabledEngines[0];
  }

  if (defaultEngine && defaultEngine.url) {
    const url = processUrl(defaultEngine.url, searchText);
    chrome.tabs.create({ url });
  }
}

async function tryAutoFillFromSelection() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const selection = window.getSelection();
        return selection ? selection.toString().trim() : '';
      }
    });

    const selectedText = results[0]?.result || '';
    if (selectedText) {
      const searchInput = document.getElementById('search-input');
      const clearBtn = document.getElementById('clear-btn');
      if (searchInput) {
        searchInput.value = selectedText;
        searchInput.select();
        if (clearBtn) {
          clearBtn.style.display = 'flex';
        }
      }
    }
  } catch (error) {
    console.log('无法获取选中文本:', error);
  }
}

function displayVersion() {
  const manifest = chrome.runtime.getManifest();
  const versionElement = document.getElementById('footer-version');
  if (versionElement) {
    versionElement.textContent = `v${manifest.version}`;
  }
}

async function saveCurrentSettings() {
  try {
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
  } catch (error) {
    console.error('保存设置失败:', error);
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
