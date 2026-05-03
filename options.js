let config = {
  text_contexts: [],
  page_contexts: [],
  link_contexts: [],
  image_contexts: []
};

let settings = {
  darkMode: false,
  enableFloatingToolbar: true,
  autoCopyOnSelect: false,
  defaultSearchEngine: null,
  defaultTranslateEngine: null,
  openInIncognito: false
};

let pendingPasteConfig = null;
let draggedItem = null;
let draggedFromType = null;
let draggedFromIndex = null;

const configTypes = {
  'text': 'text_contexts',
  'page': 'page_contexts',
  'link': 'link_contexts',
  'image': 'image_contexts'
};

document.addEventListener('DOMContentLoaded', async () => {
  await initApp();
});

async function initApp() {
  await loadSettings();
  applyDarkMode(settings.darkMode);
  await loadConfig();
  setupEventListeners();
  renderAllTabs();
  displayExtensionInfo();
  updateConfigPreview();
}

async function loadConfig() {
  try {
    config = await loadMenuConfig();
    console.log('配置加载成功:', config);
  } catch (error) {
    console.error('加载配置失败:', error);
    showToast('加载配置失败: ' + error.message, 'error');
  }
}

async function loadSettings() {
  try {
    const loadedSettings = await loadSettingsFromStorage();
    settings = { ...settings, ...loadedSettings };
    console.log('设置加载成功:', settings);
  } catch (error) {
    console.error('加载设置失败:', error);
  }
}

async function loadSettingsFromStorage() {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    const result = await new Promise((resolve) => {
      chrome.storage.sync.get('settings', (data) => {
        resolve(data.settings || {});
      });
    });
    return result;
  }
  return {};
}

function setupEventListeners() {
  setupNavigation();
  setupAddButtons();
  setupSettings();
  setupConfigManagement();
  setupPasteModal();
  setupConfirmModal();
}

function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const tabContents = document.querySelectorAll('.tab-content');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetTab = item.dataset.tab;
      
      navItems.forEach(nav => nav.classList.remove('active'));
      item.classList.add('active');
      
      tabContents.forEach(tab => tab.classList.remove('active'));
      const targetElement = document.getElementById(targetTab);
      if (targetElement) {
        targetElement.classList.add('active');
      }

      if (targetTab === 'config') {
        updateConfigPreview();
      }
      if (targetTab === 'preferences') {
        updateEngineSelects();
      }
    });
  });
}

function setupAddButtons() {
  const types = ['text', 'page', 'link', 'image'];
  
  types.forEach(type => {
    const addButton = document.getElementById(`${type}-add-button`);
    const titleInput = document.getElementById(`${type}-new-title`);
    const urlInput = document.getElementById(`${type}-new-url`);

    if (addButton) {
      addButton.addEventListener('click', () => {
        const title = titleInput.value.trim();
        const url = urlInput.value.trim();

        if (!title || !url) {
          showToast('名称和URL不能为空', 'warning');
          return;
        }

        const newItem = {
          id: generateUniqueId(type),
          title: title,
          url: url,
          enable: true
        };

        const configKey = configTypes[type];
        config[configKey].push(newItem);

        titleInput.value = '';
        urlInput.value = '';

        renderMenuList(type);
        saveConfig().then(() => {
          showToast('菜单项添加成功', 'success');
        });
      });
    }

    if (urlInput) {
      urlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          addButton?.click();
        }
      });
    }
  });
}

function setupSettings() {
  const darkModeToggle = document.getElementById('dark-mode-toggle');
  const floatingToolbarToggle = document.getElementById('floating-toolbar-toggle');
  const autoCopyToggle = document.getElementById('auto-copy-toggle');
  const incognitoToggle = document.getElementById('incognito-toggle');
  const defaultSearchSelect = document.getElementById('default-search-engine');
  const defaultTranslateSelect = document.getElementById('default-translate-engine');

  if (darkModeToggle) {
    darkModeToggle.checked = settings.darkMode;
    darkModeToggle.addEventListener('change', async () => {
      settings.darkMode = darkModeToggle.checked;
      applyDarkMode(settings.darkMode);
      await saveSettings();
    });
  }

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      settings.darkMode = !settings.darkMode;
      if (darkModeToggle) {
        darkModeToggle.checked = settings.darkMode;
      }
      applyDarkMode(settings.darkMode);
      saveSettings();
    });
  }

  if (floatingToolbarToggle) {
    floatingToolbarToggle.checked = settings.enableFloatingToolbar;
    floatingToolbarToggle.addEventListener('change', async () => {
      settings.enableFloatingToolbar = floatingToolbarToggle.checked;
      await saveSettings();
    });
  }

  if (autoCopyToggle) {
    autoCopyToggle.checked = settings.autoCopyOnSelect;
    autoCopyToggle.addEventListener('change', async () => {
      settings.autoCopyOnSelect = autoCopyToggle.checked;
      await saveSettings();
    });
  }

  if (incognitoToggle) {
    incognitoToggle.checked = settings.openInIncognito;
    incognitoToggle.addEventListener('change', async () => {
      settings.openInIncognito = incognitoToggle.checked;
      await saveSettings();
    });
  }

  if (defaultSearchSelect) {
    defaultSearchSelect.addEventListener('change', async () => {
      settings.defaultSearchEngine = defaultSearchSelect.value || null;
      await saveSettings();
    });
  }

  if (defaultTranslateSelect) {
    defaultTranslateSelect.addEventListener('change', async () => {
      settings.defaultTranslateEngine = defaultTranslateSelect.value || null;
      await saveSettings();
    });
  }
}

function updateEngineSelects() {
  const searchSelect = document.getElementById('default-search-engine');
  const translateSelect = document.getElementById('default-translate-engine');

  if (searchSelect) {
    const currentValue = searchSelect.value;
    searchSelect.innerHTML = '<option value="">第一个启用的搜索引擎</option>';
    
    const searchEngines = config.text_contexts?.filter(item => {
      if (item.enable === false) return false;
      const category = getEngineCategory(item);
      return category === 'search';
    }) || [];

    searchEngines.forEach(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.title;
      if (item.id === currentValue || item.id === settings.defaultSearchEngine) {
        option.selected = true;
      }
      searchSelect.appendChild(option);
    });
  }

  if (translateSelect) {
    const currentValue = translateSelect.value;
    translateSelect.innerHTML = '<option value="">第一个启用的翻译引擎</option>';
    
    const translateEngines = config.text_contexts?.filter(item => {
      if (item.enable === false) return false;
      const category = getEngineCategory(item);
      return category === 'translate';
    }) || [];

    translateEngines.forEach(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.title;
      if (item.id === currentValue || item.id === settings.defaultTranslateEngine) {
        option.selected = true;
      }
      translateSelect.appendChild(option);
    });
  }
}

function setupConfigManagement() {
  const exportButton = document.getElementById('export-config');
  const importButton = document.getElementById('import-config');
  const pasteButton = document.getElementById('paste-config');
  const fileInput = document.getElementById('config-file-input');
  const clearButton = document.getElementById('clear-config');

  if (exportButton) {
    exportButton.addEventListener('click', exportConfig);
  }

  if (importButton && fileInput) {
    importButton.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileImport);
  }

  if (pasteButton) {
    pasteButton.addEventListener('click', () => {
      pendingPasteConfig = null;
      resetPasteModal();
      showModal('paste-modal');
    });
  }

  if (clearButton) {
    clearButton.addEventListener('click', () => {
      showConfirmModal(
        '确定要清空所有配置吗？此操作不可恢复！',
        () => {
          config = {
            text_contexts: [],
            page_contexts: [],
            link_contexts: [],
            image_contexts: []
          };
          renderAllTabs();
          saveConfig().then(() => {
            showToast('所有配置已清空', 'success');
          });
        }
      );
    });
  }
}

function setupPasteModal() {
  const modal = document.getElementById('paste-modal');
  const closeButton = document.getElementById('modal-close');
  const cancelButton = document.getElementById('cancel-paste');
  const confirmButton = document.getElementById('confirm-paste');
  const pasteArea = document.getElementById('config-paste-area');
  const pasteFromClipboard = document.getElementById('paste-from-clipboard');

  if (closeButton) {
    closeButton.addEventListener('click', () => hideModal('paste-modal'));
  }

  if (cancelButton) {
    cancelButton.addEventListener('click', () => hideModal('paste-modal'));
  }

  if (confirmButton) {
    confirmButton.addEventListener('click', handleConfirmPaste);
  }

  if (pasteArea) {
    pasteArea.addEventListener('input', debounce(validatePasteContent, 300));
  }

  if (pasteFromClipboard) {
    pasteFromClipboard.addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (pasteArea) {
          pasteArea.value = text;
          validatePasteContent();
        }
      } catch (error) {
        showToast('无法读取剪贴板，请手动粘贴', 'warning');
        pasteArea?.focus();
      }
    });
  }

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) {
      hideModal('paste-modal');
    }
  });
}

function validatePasteContent() {
  const pasteArea = document.getElementById('config-paste-area');
  const errorDiv = document.getElementById('paste-error');
  const warningDiv = document.getElementById('paste-warning');
  const successDiv = document.getElementById('paste-success');
  
  if (!pasteArea || !errorDiv || !warningDiv || !successDiv) return;

  errorDiv.style.display = 'none';
  warningDiv.style.display = 'none';
  successDiv.style.display = 'none';
  pendingPasteConfig = null;

  const content = pasteArea.value.trim();
  if (!content) return;

  const result = validateAndConvertConfig(content);

  if (!result.success) {
    errorDiv.style.display = 'flex';
    const errorTitle = document.getElementById('paste-error-title');
    const errorDetail = document.getElementById('paste-error-detail');
    if (errorTitle) errorTitle.textContent = '解析错误';
    if (errorDetail) errorDetail.textContent = result.errors?.join('\n') || '未知错误';
    return;
  }

  pendingPasteConfig = result.config;

  if (result.warnings && result.warnings.length > 0) {
    warningDiv.style.display = 'flex';
    const warningDetail = document.getElementById('paste-warning-detail');
    if (warningDetail) warningDetail.textContent = result.warnings.join('\n');
  }

  successDiv.style.display = 'flex';
  const successTitle = document.getElementById('paste-success-title');
  const successDetail = document.getElementById('paste-success-detail');
  
  const formatNames = {
    'woniu_youjian': '蜗牛右键原生格式',
    'rightclick_search': '右键搜 (RightClick Search)',
    'generic_menus': '通用菜单格式',
    'auto_detected': '自动识别格式'
  };

  if (successTitle) {
    successTitle.textContent = formatNames[result.format] || '配置有效';
  }
  
  const itemCounts = [];
  if (result.config.text_contexts?.length > 0) itemCounts.push(`划词菜单: ${result.config.text_contexts.length} 项`);
  if (result.config.page_contexts?.length > 0) itemCounts.push(`页面菜单: ${result.config.page_contexts.length} 项`);
  if (result.config.link_contexts?.length > 0) itemCounts.push(`链接菜单: ${result.config.link_contexts.length} 项`);
  if (result.config.image_contexts?.length > 0) itemCounts.push(`图片菜单: ${result.config.image_contexts.length} 项`);
  
  if (successDetail) {
    successDetail.textContent = itemCounts.length > 0 ? itemCounts.join(' | ') : '空配置';
  }
}

function resetPasteModal() {
  const pasteArea = document.getElementById('config-paste-area');
  const errorDiv = document.getElementById('paste-error');
  const warningDiv = document.getElementById('paste-warning');
  const successDiv = document.getElementById('paste-success');

  if (pasteArea) pasteArea.value = '';
  if (errorDiv) errorDiv.style.display = 'none';
  if (warningDiv) warningDiv.style.display = 'none';
  if (successDiv) successDiv.style.display = 'none';
}

function handleConfirmPaste() {
  if (!pendingPasteConfig) {
    showToast('请先粘贴有效的配置内容', 'warning');
    return;
  }

  showConfirmModal(
    '确定要导入此配置吗？这将覆盖您当前的所有菜单配置。',
    () => {
      config.text_contexts = pendingPasteConfig.text_contexts || [];
      config.page_contexts = pendingPasteConfig.page_contexts || [];
      config.link_contexts = pendingPasteConfig.link_contexts || [];
      config.image_contexts = pendingPasteConfig.image_contexts || [];

      renderAllTabs();
      hideModal('paste-modal');
      
      saveConfig().then(() => {
        showToast('配置导入成功', 'success');
        updateConfigPreview();
      });
    }
  );
}

function handleFileImport(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const content = e.target.result;
    const result = validateAndConvertConfig(content);

    if (!result.success) {
      showToast('导入失败: ' + (result.errors?.[0] || '未知错误'), 'error');
      return;
    }

    pendingPasteConfig = result.config;
    
    const itemCounts = [];
    if (result.config.text_contexts?.length > 0) itemCounts.push(`划词菜单: ${result.config.text_contexts.length}`);
    if (result.config.page_contexts?.length > 0) itemCounts.push(`页面菜单: ${result.config.page_contexts.length}`);
    if (result.config.link_contexts?.length > 0) itemCounts.push(`链接菜单: ${result.config.link_contexts.length}`);
    if (result.config.image_contexts?.length > 0) itemCounts.push(`图片菜单: ${result.config.image_contexts.length}`);

    showConfirmModal(
      `检测到有效配置 (${itemCounts.join(', ')})。确定要导入吗？这将覆盖当前所有配置。`,
      () => {
        config.text_contexts = pendingPasteConfig.text_contexts || [];
        config.page_contexts = pendingPasteConfig.page_contexts || [];
        config.link_contexts = pendingPasteConfig.link_contexts || [];
        config.image_contexts = pendingPasteConfig.image_contexts || [];

        renderAllTabs();
        saveConfig().then(() => {
          showToast('配置导入成功', 'success');
          updateConfigPreview();
        });
      }
    );
  };

  reader.onerror = () => {
    showToast('读取文件失败', 'error');
  };

  reader.readAsText(file);
  event.target.value = '';
}

function exportConfig() {
  const configToExport = {
    text_contexts: config.text_contexts?.map(cleanItem) || [],
    page_contexts: config.page_contexts?.map(cleanItem) || [],
    link_contexts: config.link_contexts?.map(cleanItem) || [],
    image_contexts: config.image_contexts?.map(cleanItem) || []
  };

  const jsonString = JSON.stringify(configToExport, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const downloadLink = document.createElement('a');
  downloadLink.href = url;
  downloadLink.download = `woniu_youjian_config_${new Date().toISOString().slice(0, 10)}.json`;
  
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  URL.revokeObjectURL(url);

  showToast('配置导出成功', 'success');
}

function setupConfirmModal() {
  const modal = document.getElementById('confirm-modal');
  const closeButton = document.getElementById('confirm-modal-close');
  const cancelButton = document.getElementById('confirm-cancel');

  if (closeButton) {
    closeButton.addEventListener('click', () => hideModal('confirm-modal'));
  }

  if (cancelButton) {
    cancelButton.addEventListener('click', () => hideModal('confirm-modal'));
  }

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) {
      hideModal('confirm-modal');
    }
  });
}

let confirmCallback = null;

function showConfirmModal(message, callback) {
  const modal = document.getElementById('confirm-modal');
  const messageElement = document.getElementById('confirm-message');
  const okButton = document.getElementById('confirm-ok');

  if (messageElement) messageElement.textContent = message;
  confirmCallback = callback;

  if (okButton) {
    const newOkButton = okButton.cloneNode(true);
    okButton.parentNode.replaceChild(newOkButton, okButton);
    
    newOkButton.addEventListener('click', () => {
      hideModal('confirm-modal');
      if (confirmCallback) {
        confirmCallback();
      }
    });
  }

  showModal('confirm-modal');
}

function showModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
  }
}

function hideModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
  }
}

function renderAllTabs() {
  renderMenuList('text');
  renderMenuList('page');
  renderMenuList('link');
  renderMenuList('image');
  updateEngineSelects();
}

function renderMenuList(type) {
  const configKey = configTypes[type];
  const items = config[configKey] || [];

  if (type === 'text') {
    const searchList = document.getElementById('text-search-list');
    const translateList = document.getElementById('text-translate-list');
    
    const searchItems = items.filter(item => {
      const category = getEngineCategory(item);
      return category === 'search';
    });
    const translateItems = items.filter(item => {
      const category = getEngineCategory(item);
      return category === 'translate';
    });

    renderCategoryList(searchList, searchItems, type, 'search');
    renderCategoryList(translateList, translateItems, type, 'translate');
  } else {
    const listContainer = document.getElementById(`${type}-menu-list`);
    renderCategoryList(listContainer, items, type, 'default');
  }
}

function renderCategoryList(container, items, type, category) {
  if (!container) return;
  
  container.innerHTML = '';
  
  items.forEach((item, index) => {
    const actualIndex = config[configTypes[type]].findIndex(i => i.id === item.id);
    const menuItem = createMenuItemElement(item, type, actualIndex);
    container.appendChild(menuItem);
  });
}

function createMenuItemElement(item, type, index) {
  const menuItem = document.createElement('div');
  menuItem.className = 'menu-item';
  menuItem.dataset.id = item.id;
  menuItem.dataset.index = index;
  menuItem.dataset.type = type;
  menuItem.draggable = true;

  const dragHandle = document.createElement('div');
  dragHandle.className = 'drag-handle';
  dragHandle.textContent = '⋮⋮';
  menuItem.appendChild(dragHandle);

  const checkboxWrapper = document.createElement('div');
  checkboxWrapper.className = 'checkbox-wrapper';
  
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'custom-checkbox';
  checkbox.checked = item.enable !== false;
  checkbox.addEventListener('change', () => {
    const configKey = configTypes[type];
    const itemIndex = config[configKey].findIndex(i => i.id === item.id);
    if (itemIndex !== -1) {
      config[configKey][itemIndex].enable = checkbox.checked;
      saveConfig().then(() => {
        showToast(checkbox.checked ? '菜单项已启用' : '菜单项已禁用', 'success');
      });
    }
  });
  checkboxWrapper.appendChild(checkbox);
  menuItem.appendChild(checkboxWrapper);

  const itemIcon = document.createElement('div');
  itemIcon.className = 'item-icon';
  itemIcon.textContent = getItemIcon(item, type);
  menuItem.appendChild(itemIcon);

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.className = 'form-input input-title';
  titleInput.value = item.title || '';
  titleInput.placeholder = '名称';
  titleInput.addEventListener('input', () => {
    const configKey = configTypes[type];
    const itemIndex = config[configKey].findIndex(i => i.id === item.id);
    if (itemIndex !== -1) {
      config[configKey][itemIndex].title = titleInput.value;
    }
  });
  titleInput.addEventListener('blur', () => saveConfig());
  menuItem.appendChild(titleInput);

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.className = 'form-input input-url';
  urlInput.value = item.url || '';
  urlInput.placeholder = 'URL (使用 %s 作为占位符)';
  urlInput.addEventListener('input', () => {
    const configKey = configTypes[type];
    const itemIndex = config[configKey].findIndex(i => i.id === item.id);
    if (itemIndex !== -1) {
      config[configKey][itemIndex].url = urlInput.value;
    }
  });
  urlInput.addEventListener('blur', () => saveConfig());
  menuItem.appendChild(urlInput);

  const actionButtons = document.createElement('div');
  actionButtons.className = 'item-actions';

  const upButton = document.createElement('button');
  upButton.className = 'btn btn-icon-only';
  upButton.innerHTML = '↑';
  upButton.title = '上移';
  upButton.addEventListener('click', () => moveMenuItem(type, index, -1));
  actionButtons.appendChild(upButton);

  const downButton = document.createElement('button');
  downButton.className = 'btn btn-icon-only';
  downButton.innerHTML = '↓';
  downButton.title = '下移';
  downButton.addEventListener('click', () => moveMenuItem(type, index, 1));
  actionButtons.appendChild(downButton);

  const deleteButton = document.createElement('button');
  deleteButton.className = 'btn btn-icon-only btn-danger';
  deleteButton.innerHTML = '×';
  deleteButton.title = '删除';
  deleteButton.addEventListener('click', () => {
    showConfirmModal(
      `确定要删除 "${item.title}" 吗？`,
      () => {
        const configKey = configTypes[type];
        const itemIndex = config[configKey].findIndex(i => i.id === item.id);
        if (itemIndex !== -1) {
          config[configKey].splice(itemIndex, 1);
          renderMenuList(type);
          saveConfig().then(() => {
            showToast('菜单项已删除', 'success');
          });
        }
      }
    );
  });
  actionButtons.appendChild(deleteButton);

  menuItem.appendChild(actionButtons);

  setupDragEvents(menuItem, type, index);

  return menuItem;
}

function getItemIcon(item, type) {
  const title = (item.title || '').toLowerCase();
  const url = (item.url || '').toLowerCase();

  if (type === 'text') {
    if (title.includes('百度') || url.includes('baidu')) return '🔍';
    if (title.includes('google') || url.includes('google')) return '🔎';
    if (title.includes('必应') || url.includes('bing')) return '🔍';
    if (title.includes('知乎') || url.includes('zhihu')) return '💬';
    if (title.includes('bilibili') || title.includes('哔哩') || url.includes('bilibili')) return '📺';
    if (title.includes('翻译') || url.includes('fanyi') || url.includes('translate') || url.includes('deepl')) return '🌐';
    if (title.includes('词典') || url.includes('dict')) return '📖';
    return '🔍';
  }

  if (type === 'page') {
    if (title.includes('二维码')) return '📱';
    if (title.includes('历史') || url.includes('archive')) return '📜';
    if (title.includes('翻译')) return '🌐';
    if (url.includes('chrome://')) return '⚙️';
    return '📄';
  }

  if (type === 'link') {
    if (title.includes('二维码')) return '📱';
    if (title.includes('历史')) return '📜';
    if (title.includes('翻译')) return '🌐';
    return '🔗';
  }

  if (type === 'image') {
    if (title.includes('二维码')) return '📱';
    if (title.includes('以图') || url.includes('searchbyimage')) return '🖼️';
    if (title.includes('解析')) return '🔍';
    return '🖼️';
  }

  return '🔗';
}

function setupDragEvents(element, type, index) {
  element.addEventListener('dragstart', (e) => {
    draggedItem = element;
    draggedFromType = type;
    draggedFromIndex = index;
    element.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });

  element.addEventListener('dragend', () => {
    element.classList.remove('dragging');
    document.querySelectorAll('.menu-item').forEach(el => el.classList.remove('drag-over'));
    draggedItem = null;
    draggedFromType = null;
    draggedFromIndex = null;
  });

  element.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    element.classList.add('drag-over');
  });

  element.addEventListener('dragleave', () => {
    element.classList.remove('drag-over');
  });

  element.addEventListener('drop', (e) => {
    e.preventDefault();
    element.classList.remove('drag-over');

    if (!draggedItem || draggedItem === element) return;

    const toType = element.dataset.type;
    const toIndex = parseInt(element.dataset.index);

    if (draggedFromType === toType) {
      const configKey = configTypes[toType];
      if (draggedFromIndex !== toIndex) {
        const [removed] = config[configKey].splice(draggedFromIndex, 1);
        const newIndex = draggedFromIndex < toIndex ? toIndex - 1 : toIndex;
        config[configKey].splice(newIndex, 0, removed);
        
        renderMenuList(toType);
        saveConfig().then(() => {
          showToast('菜单项已移动', 'success');
        });
      }
    }
  });
}

function moveMenuItem(type, index, direction) {
  const configKey = configTypes[type];
  const newIndex = index + direction;

  if (newIndex < 0 || newIndex >= config[configKey].length) return;

  config[configKey] = arrayMove(config[configKey], index, newIndex);
  renderMenuList(type);
  
  saveConfig().then(() => {
    showToast('菜单项已移动', 'success');
  });
}

function cleanItem(item) {
  return {
    id: item.id,
    title: item.title,
    url: item.url,
    enable: item.enable !== false
  };
}

async function saveConfig() {
  try {
    const configToSave = {
      text_contexts: config.text_contexts?.map(cleanItem) || [],
      page_contexts: config.page_contexts?.map(cleanItem) || [],
      link_contexts: config.link_contexts?.map(cleanItem) || [],
      image_contexts: config.image_contexts?.map(cleanItem) || []
    };

    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.sync.set({ config: configToSave });
      
      chrome.runtime?.sendMessage({
        action: 'saveConfig',
        config: configToSave
      }, (response) => {
        if (response && response.success) {
          chrome.runtime?.sendMessage({ action: 'reloadConfig' });
        }
      });
    }

    updateConfigPreview();
  } catch (error) {
    console.error('保存配置失败:', error);
    showToast('保存配置失败: ' + error.message, 'error');
  }
}

async function saveSettings() {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.sync.set({ settings: settings });
      
      chrome.runtime?.sendMessage({
        action: 'saveSettings',
        settings: settings
      });
    }
  } catch (error) {
    console.error('保存设置失败:', error);
    showToast('保存设置失败: ' + error.message, 'error');
  }
}

function updateConfigPreview() {
  const previewElement = document.getElementById('config-preview');
  if (!previewElement) return;

  const configToDisplay = {
    text_contexts: config.text_contexts?.map(cleanItem) || [],
    page_contexts: config.page_contexts?.map(cleanItem) || [],
    link_contexts: config.link_contexts?.map(cleanItem) || [],
    image_contexts: config.image_contexts?.map(cleanItem) || []
  };

  previewElement.textContent = JSON.stringify(configToDisplay, null, 2);
}

function displayExtensionInfo() {
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    const manifest = chrome.runtime.getManifest();
    
    const versionElements = document.querySelectorAll('#extension-version, #about-version');
    versionElements.forEach(el => {
      if (el) el.textContent = 'v' + manifest.version;
    });

    const nameElement = document.getElementById('about-name');
    if (nameElement) nameElement.textContent = manifest.name;

    const authorElement = document.getElementById('about-author');
    if (authorElement) authorElement.textContent = manifest.author || 'jifengg';
  }
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠'
  };

  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || '✓'}</span>
    <span class="toast-message">${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}
