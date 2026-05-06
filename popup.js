document.addEventListener('DOMContentLoaded', () => {
  const siteToggle = document.getElementById('site-toggle');
  const openOptionsBtn = document.getElementById('open-options');
  const supportBtn = document.getElementById('support-btn');
  
  // Get current tab data
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.id) {
      chrome.runtime.sendMessage(
        { action: 'getPopupData', tabId: tabs[0].id },
        (response) => {
          updateUI(response, tabs[0].id);
        }
      );
    }
  });
  
  // Toggle site preference
  siteToggle.addEventListener('change', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id && tabs[0].url) {
        const hostname = new URL(tabs[0].url).hostname;
        chrome.runtime.sendMessage(
          { 
            action: 'toggleSitePreference', 
            hostname: hostname,
            tabId: tabs[0].id
          },
          (response) => {
            if (response.success) {
              updateStatus(response.enabled, false);
            }
          }
        );
      }
    });
  });
  
  // Open options page
  openOptionsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
  
  // Open support page
  supportBtn.addEventListener('click', () => {
    chrome.tabs.create({ 
      url: 'https://github.com/yourusername/smart-dark-mode-extension/issues' 
    });
  });
  
  // Update UI with tab data
  function updateUI(data, tabId) {
    document.getElementById('site-domain').textContent = data.hostname || 'Unknown site';
    
    // Update toggle state
    siteToggle.checked = data.isDarkModeEnabled;
    siteToggle.disabled = data.isExcluded;
    
    // Update status display
    if (data.isExcluded) {
      updateStatus(false, false, 'Excluded (native dark mode)');
    } else if (data.hasPreference) {
      updateStatus(data.isDarkModeEnabled, false, data.isDarkModeEnabled ? 'User enabled' : 'User disabled');
    } else if (data.autoApplyEnabled) {
      updateStatus(true, true, 'Auto-applied');
    } else {
      updateStatus(false, false, 'Auto-detection off');
    }
  }
  
  // Update status display
  function updateStatus(enabled, isAuto, typeText = '') {
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');
    const controlType = document.getElementById('control-type');
    
    if (enabled) {
      statusDot.className = 'dot enabled';
      statusText.textContent = 'Enabled';
      statusText.className = 'status-enabled';
    } else {
      statusDot.className = 'dot disabled';
      statusText.textContent = 'Disabled';
      statusText.className = 'status-disabled';
    }
    
    if (isAuto) {
      statusDot.className += ' auto';
      controlType.textContent = 'Automatic';
    } else if (typeText) {
      controlType.textContent = typeText;
    } else {
      controlType.textContent = enabled ? 'User enabled' : 'User disabled';
    }
  }
});