// Default preferences - sites with good native dark mode
const DEFAULT_EXCLUSIONS = [
  "chat.openai.com",
  "gemini.google.com",
  "leetcode.com",
  "qwen.ai",
  "github.com", // Has excellent native dark mode
  "youtube.com"  // Has good native dark mode
];

// Initialize storage on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['sitePreferences', 'autoApply', 'excludedDomains'], (data) => {
    const prefs = data.sitePreferences || {};
    const autoApply = data.autoApply !== undefined ? data.autoApply : true;
    const excluded = data.excludedDomains || DEFAULT_EXCLUSIONS;
    
    // Set defaults if not exists
    chrome.storage.sync.set({
      sitePreferences: prefs,
      autoApply: autoApply,
      excludedDomains: excluded
    });
  });
});

// Handle tab updates
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url?.startsWith('http')) {
    processTab(tabId, tab.url);
  }
});

// Process each tab
async function processTab(tabId, url) {
  try {
    const hostname = new URL(url).hostname;
    const { sitePreferences = {}, autoApply = true, excludedDomains = DEFAULT_EXCLUSIONS } = 
      await chrome.storage.sync.get(['sitePreferences', 'autoApply', 'excludedDomains']);
    
    // Check exclusions first (highest priority)
    if (isExcluded(hostname, excludedDomains)) {
      chrome.tabs.sendMessage(tabId, { action: 'disableDarkMode' });
      return;
    }
    
    // Check user preferences
    const preference = findSitePreference(hostname, sitePreferences);
    
    if (preference !== null) {
      // User has explicit preference
      chrome.tabs.sendMessage(tabId, { 
        action: preference ? 'enableDarkMode' : 'disableDarkMode',
        isAutoApplied: false
      });
    } else if (autoApply) {
      // Auto-detect for new sites
      chrome.tabs.sendMessage(tabId, { 
        action: 'autoDetectAndApply',
        isAutoApplied: true
      });
    }
  } catch (error) {
    console.error('Error processing tab:', error);
  }
}

// Check if domain is excluded
function isExcluded(hostname, excludedDomains) {
  return excludedDomains.some(domain => {
    const cleanDomain = domain.replace(/^www\./, '').toLowerCase();
    const cleanHost = hostname.replace(/^www\./, '').toLowerCase();
    
    return cleanHost === cleanDomain || 
           cleanHost.endsWith(`.${cleanDomain}`);
  });
}

// Find matching site preference
function findSitePreference(hostname, preferences) {
  for (const [domain, enabled] of Object.entries(preferences)) {
    const cleanDomain = domain.replace(/^www\./, '').toLowerCase();
    const cleanHost = hostname.replace(/^www\./, '').toLowerCase();
    
    if (cleanHost === cleanDomain || cleanHost.endsWith(`.${cleanDomain}`)) {
      return enabled;
    }
  }
  return null; // No preference found
}

// Handle popup messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleSitePreference') {
    toggleSitePreference(request.hostname, request.tabId).then(sendResponse);
    return true; // Indicates async response
  } else if (request.action === 'getPopupData') {
    getPopupData(request.tabId).then(sendResponse);
    return true;
  }
});

// Toggle site preference
async function toggleSitePreference(hostname, tabId) {
  const { sitePreferences = {} } = await chrome.storage.sync.get('sitePreferences');
  const cleanHost = hostname.replace(/^www\./, '');
  
  // Toggle preference (create if doesn't exist)
  const newPreference = !(findSitePreference(hostname, sitePreferences) ?? true);
  sitePreferences[cleanHost] = newPreference;
  
  await chrome.storage.sync.set({ sitePreferences });
  
  // Apply change immediately
  chrome.tabs.sendMessage(tabId, { 
    action: newPreference ? 'enableDarkMode' : 'disableDarkMode',
    isAutoApplied: false
  });
  
  return { 
    success: true, 
    enabled: newPreference,
    domain: cleanHost 
  };
}

// Get data for popup
async function getPopupData(tabId) {
  const tab = await chrome.tabs.get(tabId);
  const hostname = tab.url ? new URL(tab.url).hostname : '';
  
  const { sitePreferences = {}, autoApply = true, excludedDomains = [] } = 
    await chrome.storage.sync.get(['sitePreferences', 'autoApply', 'excludedDomains']);
  
  const isExcluded = excludedDomains.some(domain => 
    hostname.includes(domain.replace(/^www\./, ''))
  );
  
  const preference = findSitePreference(hostname, sitePreferences);
  
  return {
    hostname: hostname.replace(/^www\./, ''),
    isExcluded,
    hasPreference: preference !== null,
    isDarkModeEnabled: preference ?? false,
    autoApplyEnabled: autoApply && !isExcluded && preference === null
  };
}