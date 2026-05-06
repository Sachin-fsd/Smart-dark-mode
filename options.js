document.addEventListener('DOMContentLoaded', () => {
  const autoApplyToggle = document.getElementById('auto-apply');
  const exclusionList = document.getElementById('exclusion-list');
  const newExclusionInput = document.getElementById('new-exclusion');
  const addExclusionBtn = document.getElementById('add-exclusion-btn');
  const statusMessage = document.getElementById('status-message');
  const resetBtn = document.getElementById('reset-btn');
  
  // Load settings
  loadSettings();
  
  // Auto-apply toggle
  autoApplyToggle.addEventListener('change', () => {
    chrome.storage.sync.set({ autoApply: autoApplyToggle.checked });
    showStatus('Settings saved successfully!', 'success');
  });
  
  // Add exclusion
  addExclusionBtn.addEventListener('click', addExclusion);
  newExclusionInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addExclusion();
  });
  
  // Reset settings
  resetBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset all settings to default? This will clear all site preferences and custom exclusions.')) {
      resetSettings();
    }
  });
  
  // Load settings from storage
  function loadSettings() {
    chrome.storage.sync.get(['autoApply', 'excludedDomains'], (data) => {
      autoApplyToggle.checked = data.autoApply !== undefined ? data.autoApply : true;
      renderExclusionList(data.excludedDomains || []);
    });
  }
  
  // Render exclusion list
  function renderExclusionList(domains) {
    exclusionList.innerHTML = '';
    
    domains.forEach(domain => {
      const li = document.createElement('li');
      li.className = 'exclusion-item';
      li.innerHTML = `
        <span>${domain}</span>
        <button class="remove-btn" data-domain="${domain}">×</button>
      `;
      exclusionList.appendChild(li);
    });
    
    // Add event listeners to remove buttons
    document.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const domainToRemove = e.target.getAttribute('data-domain');
        removeExclusion(domainToRemove);
      });
    });
  }
  
  // Add new exclusion
  function addExclusion() {
    const domain = newExclusionInput.value.trim().toLowerCase();
    
    if (!domain) {
      showStatus('Please enter a domain', 'error');
      return;
    }
    
    // Basic validation
    if (!isValidDomain(domain)) {
      showStatus('Please enter a valid domain (e.g., example.com)', 'error');
      return;
    }
    
    chrome.storage.sync.get('excludedDomains', (data) => {
      const excludedDomains = data.excludedDomains || [];
      
      // Check for duplicates
      if (excludedDomains.includes(domain)) {
        showStatus('This domain is already excluded', 'error');
        return;
      }
      
      // Add new domain
      excludedDomains.push(domain);
      chrome.storage.sync.set({ excludedDomains }, () => {
        renderExclusionList(excludedDomains);
        newExclusionInput.value = '';
        showStatus(`Added ${domain} to exclusions`, 'success');
      });
    });
  }
  
  // Remove exclusion
  function removeExclusion(domain) {
    chrome.storage.sync.get('excludedDomains', (data) => {
      const excludedDomains = data.excludedDomains || [];
      const newExclusions = excludedDomains.filter(d => d !== domain);
      
      chrome.storage.sync.set({ excludedDomains: newExclusions }, () => {
        renderExclusionList(newExclusions);
        showStatus(`Removed ${domain} from exclusions`, 'success');
      });
    });
  }
  
  // Reset all settings
  function resetSettings() {
    chrome.storage.sync.clear(() => {
      // Re-initialize with defaults
      chrome.runtime.sendMessage({ action: 'resetSettings' });
      
      // Reload options page
      loadSettings();
      showStatus('All settings have been reset to default!', 'success');
    });
  }
  
  // Show status message
  function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message status-${type}`;
    statusMessage.style.display = 'block';
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
      statusMessage.style.display = 'none';
    }, 3000);
  }
  
  // Basic domain validation
  function isValidDomain(domain) {
    // Remove http/https if present
    domain = domain.replace(/^(https?:\/\/)?(www\.)?/, '');
    
    // Simple domain validation regex
    const regex = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
    return regex.test(domain);
  }
  
  // Handle reset from background script
  chrome.runtime.onMessage.addListener((request) => {
    if (request.action === 'settingsReset') {
      loadSettings();
    }
  });
});