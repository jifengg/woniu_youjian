function convertOldToNew(oldData) {
  const newConfig = {
    text_contexts: [],
    page_contexts: [],
    link_contexts: [],
    image_contexts: []
  };

  let allItems = [];
  if (oldData.all) {
    try {
      if (typeof oldData.all === 'string') {
        allItems = JSON.parse(oldData.all);
      } else if (Array.isArray(oldData.all)) {
        allItems = oldData.all;
      }
    } catch (e) {
      console.error("无法解析 all 字段，可能格式有误", e);
    }
  }

  const allDict = {};
  allItems.forEach(item => {
    if (item.c && item.u && item.n) {
      allDict[item.c] = {
        title: item.n,
        url: item.u
      };
    }
  });

  let txtCustom = [];
  if (oldData.txtCustom) {
    try {
      if (typeof oldData.txtCustom === 'string') {
        txtCustom = JSON.parse(oldData.txtCustom);
      } else if (Array.isArray(oldData.txtCustom)) {
        txtCustom = oldData.txtCustom;
      }
    } catch (e) {
      console.error("无法解析 txtCustom 字段，可能格式有误", e);
    }
  }

  const txtCustomDict = {};
  txtCustom.forEach(item => {
    if (item.length >= 2) {
      txtCustomDict[item[0]] = item[1];
    }
  });

  if (oldData.txtSelect) {
    try {
      let txtSelect = oldData.txtSelect;
      if (typeof txtSelect === 'string') {
        txtSelect = JSON.parse(txtSelect);
      }
      
      if (Array.isArray(txtSelect)) {
        txtSelect.forEach((item, idx) => {
          if (typeof item === 'string') {
            if (item.includes("（组合）") || item.includes("(组合)")) {
              return;
            }

            let url = null;
            let title = item;

            if (txtCustomDict[item]) {
              url = txtCustomDict[item];
            } else {
              for (const [key, info] of Object.entries(allDict)) {
                if (key === item || info.title === item) {
                  url = info.url;
                  title = info.title;
                  break;
                }
              }
            }

            if (url) {
              url = fixUrlPlaceholders(url);
              newConfig.text_contexts.push({
                id: `text-${idx + 1}`,
                title: title,
                url: url,
                enable: true
              });
            }
          } else if (typeof item === 'object' && item.title && item.url) {
            newConfig.text_contexts.push({
              id: `text-${idx + 1}`,
              title: item.title,
              url: fixUrlPlaceholders(item.url),
              enable: item.enable !== false
            });
          }
        });
      }
    } catch (e) {
      console.error("处理 txtSelect 时出错:", e);
    }
  }

  if (oldData.menSelect && oldData.menCustom) {
    try {
      let menSelect = oldData.menSelect;
      let menCustom = oldData.menCustom;
      
      if (typeof menSelect === 'string') {
        menSelect = JSON.parse(menSelect);
      }
      if (typeof menCustom === 'string') {
        menCustom = JSON.parse(menCustom);
      }

      const menCustomDict = {};
      if (Array.isArray(menCustom)) {
        menCustom.forEach(item => {
          if (item.length >= 2) {
            menCustomDict[item[0]] = item[1];
          }
        });
      } else if (typeof menCustom === 'object') {
        for (const [key, value] of Object.entries(menCustom)) {
          menCustomDict[key] = value;
        }
      }

      if (Array.isArray(menSelect)) {
        menSelect.forEach((item, idx) => {
          if (typeof item === 'string' && menCustomDict[item]) {
            newConfig.page_contexts.push({
              id: `page-${idx + 1}`,
              title: item,
              url: fixUrlPlaceholders(menCustomDict[item]),
              enable: true
            });
          } else if (typeof item === 'object' && item.title && item.url) {
            newConfig.page_contexts.push({
              id: `page-${idx + 1}`,
              title: item.title,
              url: fixUrlPlaceholders(item.url),
              enable: item.enable !== false
            });
          }
        });
      }
    } catch (e) {
      console.error("处理 menSelect 时出错:", e);
    }
  }

  if (oldData.linSelect && oldData.linCustom) {
    try {
      let linSelect = oldData.linSelect;
      let linCustom = oldData.linCustom;
      
      if (typeof linSelect === 'string') {
        linSelect = JSON.parse(linSelect);
      }
      if (typeof linCustom === 'string') {
        linCustom = JSON.parse(linCustom);
      }

      const linCustomDict = {};
      if (Array.isArray(linCustom)) {
        linCustom.forEach(item => {
          if (item.length >= 2) {
            linCustomDict[item[0]] = item[1];
          }
        });
      } else if (typeof linCustom === 'object') {
        for (const [key, value] of Object.entries(linCustom)) {
          linCustomDict[key] = value;
        }
      }

      if (Array.isArray(linSelect)) {
        linSelect.forEach((item, idx) => {
          if (typeof item === 'string' && linCustomDict[item]) {
            newConfig.link_contexts.push({
              id: `link-${idx + 1}`,
              title: item,
              url: fixUrlPlaceholders(linCustomDict[item]),
              enable: true
            });
          } else if (typeof item === 'object' && item.title && item.url) {
            newConfig.link_contexts.push({
              id: `link-${idx + 1}`,
              title: item.title,
              url: fixUrlPlaceholders(item.url),
              enable: item.enable !== false
            });
          }
        });
      }
    } catch (e) {
      console.error("处理 linSelect 时出错:", e);
    }
  }

  if (oldData.picSelect && oldData.picCustom) {
    try {
      let picSelect = oldData.picSelect;
      let picCustom = oldData.picCustom;
      
      if (typeof picSelect === 'string') {
        picSelect = JSON.parse(picSelect);
      }
      if (typeof picCustom === 'string') {
        picCustom = JSON.parse(picCustom);
      }

      const picCustomDict = {};
      if (Array.isArray(picCustom)) {
        picCustom.forEach(item => {
          if (item.length >= 2) {
            picCustomDict[item[0]] = item[1];
          }
        });
      } else if (typeof picCustom === 'object') {
        for (const [key, value] of Object.entries(picCustom)) {
          picCustomDict[key] = value;
        }
      }

      if (Array.isArray(picSelect)) {
        picSelect.forEach((item, idx) => {
          if (typeof item === 'string') {
            let url = null;
            let title = item;

            if (picCustomDict[item]) {
              url = picCustomDict[item];
            } else {
              for (const [key, info] of Object.entries(allDict)) {
                if (key === item || info.title === item) {
                  url = info.url;
                  title = info.title;
                  break;
                }
              }
            }

            if (url) {
              newConfig.image_contexts.push({
                id: `image-${idx + 1}`,
                title: title,
                url: fixUrlPlaceholders(url),
                enable: true
              });
            }
          } else if (typeof item === 'object' && item.title && item.url) {
            newConfig.image_contexts.push({
              id: `image-${idx + 1}`,
              title: item.title,
              url: fixUrlPlaceholders(item.url),
              enable: item.enable !== false
            });
          }
        });
      }
    } catch (e) {
      console.error("处理 picSelect 时出错:", e);
    }
  }

  return newConfig;
}

function fixUrlPlaceholders(url) {
  if (!url) return url;
  
  let fixedUrl = url;
  
  fixedUrl = fixedUrl.replace(/\{searchTerms\}/gi, '%s');
  fixedUrl = fixedUrl.replace(/\{search\}/gi, '%s');
  fixedUrl = fixedUrl.replace(/\{query\}/gi, '%s');
  fixedUrl = fixedUrl.replace(/\{q\}/gi, '%s');
  fixedUrl = fixedUrl.replace(/\{keywords\}/gi, '%s');
  fixedUrl = fixedUrl.replace(/\{keyword\}/gi, '%s');
  fixedUrl = fixedUrl.replace(/\{word\}/gi, '%s');
  fixedUrl = fixedUrl.replace(/\{text\}/gi, '%s');
  fixedUrl = fixedUrl.replace(/\{title\}/gi, '%s');
  
  fixedUrl = fixedUrl.replace(/\$SEARCHTERMS\$/gi, '%s');
  fixedUrl = fixedUrl.replace(/\$SEARCH\$/gi, '%s');
  fixedUrl = fixedUrl.replace(/\$QUERY\$/gi, '%s');
  fixedUrl = fixedUrl.replace(/\$Q\$/gi, '%s');
  fixedUrl = fixedUrl.replace(/\$KEYWORDS\$/gi, '%s');
  fixedUrl = fixedUrl.replace(/\$KEYWORD\$/gi, '%s');
  
  fixedUrl = fixedUrl.replace(/\[searchTerms\]/gi, '%s');
  fixedUrl = fixedUrl.replace(/\[search\]/gi, '%s');
  fixedUrl = fixedUrl.replace(/\[query\]/gi, '%s');
  fixedUrl = fixedUrl.replace(/\[keyword\]/gi, '%s');
  
  fixedUrl = fixedUrl.replace(/<searchTerms>/gi, '%s');
  fixedUrl = fixedUrl.replace(/<search>/gi, '%s');
  fixedUrl = fixedUrl.replace(/<query>/gi, '%s');
  fixedUrl = fixedUrl.replace(/<keyword>/gi, '%s');
  
  fixedUrl = fixedUrl.replace(/\{url\}/gi, '%s');
  fixedUrl = fixedUrl.replace(/\{URL\}/gi, '%s');
  fixedUrl = fixedUrl.replace(/\$URL\$/gi, '%s');
  fixedUrl = fixedUrl.replace(/\[url\]/gi, '%s');
  
  fixedUrl = fixedUrl.replace(/\{originalUrl\}/gi, '%os');
  fixedUrl = fixedUrl.replace(/\{original_url\}/gi, '%os');
  
  return fixedUrl;
}

function convertJsonFile(oldJsonPath, newJsonPath) {
  try {
    const fs = require('fs');
    const oldData = JSON.parse(fs.readFileSync(oldJsonPath, 'utf8'));
    const newConfig = convertOldToNew(oldData);
    fs.writeFileSync(
      newJsonPath,
      JSON.stringify(newConfig, null, 2),
      'utf8'
    );
    return { success: true, message: "转换成功!" };
  } catch (e) {
    return { success: false, message: `转换失败: ${e.message}` };
  }
}

function convertJsonString(oldJsonString) {
  try {
    const oldData = JSON.parse(oldJsonString);
    return {
      success: true,
      config: convertOldToNew(oldData),
      message: "转换成功!"
    };
  } catch (e) {
    return {
      success: false,
      config: null,
      message: `转换失败: ${e.message}`
    };
  }
}

function tryConvertAnyFormat(jsonData) {
  const result = {
    success: false,
    config: null,
    format: 'unknown',
    message: ''
  };

  if (!jsonData || typeof jsonData !== 'object') {
    result.message = '无效的JSON数据';
    return result;
  }

  if (jsonData.txtSelect || jsonData.menSelect || jsonData.linSelect || jsonData.picSelect) {
    result.format = 'rightclick_search';
    const converted = convertOldToNew(jsonData);
    if (hasAnyMenuItems(converted)) {
      result.success = true;
      result.config = converted;
      result.message = '已检测并转换"右键搜"格式配置';
      return result;
    }
  }

  if (jsonData.text_contexts || jsonData.page_contexts || jsonData.link_contexts || jsonData.image_contexts) {
    result.format = 'woniu_youjian';
    result.success = true;
    result.config = normalizeImportedConfig(jsonData);
    result.message = '检测到"蜗牛右键"格式配置';
    return result;
  }

  if (jsonData.menus && Array.isArray(jsonData.menus)) {
    result.format = 'generic_menus';
    const converted = convertGenericMenus(jsonData.menus);
    if (hasAnyMenuItems(converted)) {
      result.success = true;
      result.config = converted;
      result.message = '已检测并转换通用菜单配置';
      return result;
    }
  }

  const autoConverted = autoDetectAndConvert(jsonData);
  if (autoConverted && hasAnyMenuItems(autoConverted)) {
    result.format = 'auto_detected';
    result.success = true;
    result.config = autoConverted;
    result.message = '已自动识别并转换配置格式';
    return result;
  }

  result.message = '无法识别的配置格式，请检查您的JSON数据';
  return result;
}

function normalizeImportedConfig(config) {
  return {
    text_contexts: Array.isArray(config.text_contexts) ? config.text_contexts : [],
    page_contexts: Array.isArray(config.page_contexts) ? config.page_contexts : [],
    link_contexts: Array.isArray(config.link_contexts) ? config.link_contexts : [],
    image_contexts: Array.isArray(config.image_contexts) ? config.image_contexts : []
  };
}

function hasAnyMenuItems(config) {
  if (!config) return false;
  return (config.text_contexts?.length > 0) ||
         (config.page_contexts?.length > 0) ||
         (config.link_contexts?.length > 0) ||
         (config.image_contexts?.length > 0);
}

function convertGenericMenus(menus) {
  const result = {
    text_contexts: [],
    page_contexts: [],
    link_contexts: [],
    image_contexts: []
  };

  menus.forEach((item, index) => {
    if (!item.url && !item.link && !item.action) return;
    
    const url = fixUrlPlaceholders(item.url || item.link || '');
    const title = item.title || item.name || item.label || `菜单项 ${index + 1}`;
    
    let type = detectMenuType(item, url);
    const targetArray = result[type + '_contexts'];
    
    targetArray.push({
      id: `menu-${type}-${index + 1}`,
      title: title,
      url: url,
      enable: item.enable !== false && item.enabled !== false
    });
  });

  return result;
}

function autoDetectAndConvert(jsonData) {
  const result = {
    text_contexts: [],
    page_contexts: [],
    link_contexts: [],
    image_contexts: []
  };

  let itemIndex = 0;

  for (const [key, value] of Object.entries(jsonData)) {
    if (!Array.isArray(value)) continue;
    
    const detectedType = detectArrayType(key, value);
    
    value.forEach((item, idx) => {
      if (!item) return;
      
      let url = '';
      let title = '';
      let enable = true;
      
      if (typeof item === 'string') {
        continue;
      }
      
      if (typeof item === 'object') {
        url = fixUrlPlaceholders(item.url || item.link || item.action || '');
        title = item.title || item.name || item.label || item.text || '';
        enable = item.enable !== false && item.enabled !== false;
      }
      
      if (!url || !title) return;
      
      let finalType = detectedType;
      if (finalType === 'unknown') {
        finalType = detectMenuType(item, url);
      }
      
      const targetArray = result[finalType + '_contexts'];
      itemIndex++;
      
      targetArray.push({
        id: `auto-${finalType}-${itemIndex}`,
        title: title,
        url: url,
        enable: enable
      });
    });
  }

  return result;
}

function detectArrayType(key, items) {
  const keyLower = key.toLowerCase();
  
  if (keyLower.includes('text') || keyLower.includes('select') || 
      keyLower.includes('search') || keyLower.includes('translate')) {
    return 'text';
  }
  if (keyLower.includes('page') || keyLower.includes('tab')) {
    return 'page';
  }
  if (keyLower.includes('link') || keyLower.includes('url')) {
    return 'link';
  }
  if (keyLower.includes('image') || keyLower.includes('pic') || keyLower.includes('img')) {
    return 'image';
  }
  
  if (items.length > 0) {
    const firstItem = items[0];
    if (firstItem) {
      if (firstItem.type) {
        const typeMap = {
          'text': 'text',
          'selection': 'text',
          'page': 'page',
          'link': 'link',
          'image': 'image'
        };
        if (typeMap[firstItem.type.toLowerCase()]) {
          return typeMap[firstItem.type.toLowerCase()];
        }
      }
    }
  }
  
  return 'unknown';
}

function detectMenuType(item, url) {
  if (item && item.type) {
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
  
  const title = ((item && item.title) || (item && item.name) || '').toLowerCase();
  const urlLower = (url || '').toLowerCase();
  
  if (urlLower.includes('chrome://')) {
    return 'page';
  }
  
  if (urlLower.includes('searchbyimage') || title.includes('以图')) {
    return 'image';
  }
  
  if (title.includes('链接') || title.includes('link')) {
    return 'link';
  }
  
  if (title.includes('页面') || title.includes('page')) {
    return 'page';
  }
  
  if (title.includes('图片') || title.includes('image')) {
    return 'image';
  }
  
  return 'text';
}

function validateAndConvertConfig(jsonString) {
  const result = {
    success: false,
    config: null,
    errors: [],
    warnings: [],
    format: 'unknown',
    message: ''
  };

  if (!jsonString || !jsonString.trim()) {
    result.errors.push('配置内容不能为空');
    return result;
  }

  let jsonData;
  try {
    jsonData = JSON.parse(jsonString.trim());
  } catch (e) {
    result.errors.push(`JSON解析错误: ${e.message}`);
    
    const errorInfo = formatJsonErrorInfo(jsonString, e.message);
    if (errorInfo.line > 0) {
      result.errors.push(`错误位置: 第 ${errorInfo.line} 行, 第 ${errorInfo.column} 列`);
      if (errorInfo.context) {
        result.errors.push(`上下文:\n${errorInfo.context}`);
      }
    }
    
    return result;
  }

  const convertResult = tryConvertAnyFormat(jsonData);
  
  if (convertResult.success && convertResult.config) {
    result.success = true;
    result.config = convertResult.config;
    result.format = convertResult.format;
    result.message = convertResult.message;
    
    const validation = validateConvertedConfig(convertResult.config);
    result.warnings = validation.warnings;
    
    if (!hasAnyMenuItems(convertResult.config)) {
      result.warnings.push('配置中没有找到有效的菜单项');
    }
  } else {
    result.errors.push(convertResult.message || '无法转换配置格式');
  }

  return result;
}

function validateConvertedConfig(config) {
  const warnings = [];
  
  const menuTypes = [
    { key: 'text_contexts', label: '划词菜单' },
    { key: 'page_contexts', label: '页面菜单' },
    { key: 'link_contexts', label: '链接菜单' },
    { key: 'image_contexts', label: '图片菜单' }
  ];
  
  for (const { key, label } of menuTypes) {
    const items = config[key];
    if (!items || !Array.isArray(items)) continue;
    
    items.forEach((item, index) => {
      if (!item.title) {
        warnings.push(`${label} 第 ${index + 1} 项缺少名称`);
      }
      if (!item.url) {
        warnings.push(`${label} 第 ${index + 1} 项 "${item.title || '未命名'}" 缺少URL`);
      }
    });
  }
  
  return { warnings };
}

function formatJsonErrorInfo(jsonString, errorMessage) {
  const result = {
    line: 0,
    column: 0,
    context: ''
  };
  
  const lines = jsonString.split('\n');
  
  const match = errorMessage.match(/position (\d+)/);
  if (match) {
    const charPos = parseInt(match[1]);
    let currentPos = 0;
    
    for (let i = 0; i < lines.length; i++) {
      const lineLength = lines[i].length + 1;
      if (currentPos + lineLength > charPos) {
        result.line = i + 1;
        result.column = charPos - currentPos;
        
        const startLine = Math.max(0, i - 2);
        const endLine = Math.min(lines.length, i + 1);
        const contextLines = [];
        
        for (let j = startLine; j < endLine; j++) {
          const prefix = (j === i) ? '> ' : '  ';
          contextLines.push(`${prefix}${j + 1}: ${lines[j]}`);
        }
        
        result.context = contextLines.join('\n');
        break;
      }
      currentPos += lineLength;
    }
  }
  
  return result;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    convertOldToNew,
    convertJsonFile,
    convertJsonString,
    tryConvertAnyFormat,
    validateAndConvertConfig,
    fixUrlPlaceholders
  };
}
