let darkModeEnabled = false;
let styleElement = null;
let isAutoApplied = false;

// Listen for messages from background
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'enableDarkMode':
      enableDarkMode();
      isAutoApplied = request.isAutoApplied || false;
      break;
    case 'disableDarkMode':
      disableDarkMode();
      isAutoApplied = false;
      break;
    case 'autoDetectAndApply':
      autoDetectAndApply();
      isAutoApplied = true;
      break;
    case 'getDarkModeStatus':
      sendResponse({
        enabled: darkModeEnabled,
        autoApplied: isAutoApplied
      });
      break;
  }
});

// Enable dark mode
function enableDarkMode() {
  if (darkModeEnabled) return;

  // Create style element if doesn't exist
  if (!styleElement) {
    styleElement = document.createElement('style');
    styleElement.id = 'smart-dark-mode-style';
    styleElement.textContent = getDarkModeCSS();
    document.documentElement.appendChild(styleElement);
  }

  // Add dark mode class to html element
  document.documentElement.classList.add('smart-dark-mode');
  darkModeEnabled = true;

  // Fix common rendering issues
  // fixPageRendering();
}

// Disable dark mode
function disableDarkMode() {
  if (!darkModeEnabled) return;

  // Remove style element
  if (styleElement) {
    styleElement.remove();
    styleElement = null;
  }

  // Remove dark mode class
  document.documentElement.classList.remove('smart-dark-mode');
  darkModeEnabled = false;
}

// Auto-detect light sites and apply dark mode
function autoDetectAndApply() {
  // Skip if already has preference or is excluded
  if (darkModeEnabled) return;

  // Wait for critical content to load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAndApply);
  } else {
    checkAndApply();
  }
}

function checkAndApply() {
  // Skip if user has interacted with page (indicates preference)
  if (document.hasFocus() && performance.now() > 3000) return;

  // Simple but effective detection heuristics
  const bgColor = getComputedStyle(document.body).backgroundColor;
  const luminance = calculateLuminance(bgColor);

  // Apply if background is light enough
  if (luminance > 180) {
    enableDarkMode();
  }
}

// Calculate perceived luminance of background color
function calculateLuminance(color) {
  // Handle rgba/rgb formats
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return 255; // Default to light

  const r = parseInt(match[1]);
  const g = parseInt(match[2]);
  const b = parseInt(match[3]);

  // Perceived luminance formula
  return (0.299 * r + 0.587 * g + 0.114 * b);
}

// Get optimized dark mode CSS
function getDarkModeCSS() {
  return `
    :root.smart-dark-mode {
      --sdm-bg-primary: #121212;
      --sdm-bg-secondary: #1e1e1e;
      --sdm-bg-tertiary: #252525;
      --sdm-text-primary: #e0e0e0;
      --sdm-text-secondary: #b0b0b0;
      --sdm-border-color: #333;
      --sdm-accent-color: #8ab4f8;
    }
    
    .smart-dark-mode {
    filter: invert(1) hue-rotate(180deg) !important;
    background-color: #222 !important;
    }

    .smart-dark-mode img,
    .smart-dark-mode video,
    .smart-dark-mode iframe,
    .smart-dark-mode [style*="background-image"] {
        filter: invert(1) hue-rotate(180deg) !important;
    }
  `;
}
// function getDarkModeCSS() {
//   return `
//     :root.smart-dark-mode {
//       --sdm-bg-primary: #121212;
//       --sdm-bg-secondary: #1e1e1e;
//       --sdm-bg-tertiary: #252525;
//       --sdm-text-primary: #e0e0e0;
//       --sdm-text-secondary: #b0b0b0;
//       --sdm-border-color: #333;
//       --sdm-accent-color: #8ab4f8;
//     }

//     .smart-dark-mode {
//       background-color: var(--sdm-bg-primary) !important;
//       color: var(--sdm-text-primary) !important;
//     }

//     .smart-dark-mode body {
//       background-color: var(--sdm-bg-primary) !important;
//       color: var(--sdm-text-primary) !important;
//     }

//     /* Text elements */
//     .smart-dark-mode p, .smart-dark-mode span, .smart-dark-mode div:not([class*="image"]),
//     .smart-dark-mode li, .smart-dark-mode td, .smart-dark-mode th, .smart-dark-mode label,
//     .smart-dark-mode h1, .smart-dark-mode h2, .smart-dark-mode h3, .smart-dark-mode h4,
//     .smart-dark-mode h5, .smart-dark-mode h6, .smart-dark-mode a, .smart-dark-mode button,
//     .smart-dark-mode input, .smart-dark-mode textarea, .smart-dark-mode select {
//       color: var(--sdm-text-primary) !important;
//     }

//     /* Backgrounds */
//     .smart-dark-mode header, .smart-dark-mode footer, .smart-dark-mode nav,
//     .smart-dark-mode section, .smart-dark-mode article, .smart-dark-mode aside,
//     .smart-dark-mode main, .smart-dark-mode form, .smart-dark-mode fieldset {
//       background-color: var(--sdm-bg-secondary) !important;
//     }

//     .smart-dark-mode input, .smart-dark-mode textarea, .smart-dark-mode select,
//     .smart-dark-mode button, .smart-dark-mode .button {
//       background-color: var(--sdm-bg-tertiary) !important;
//       border-color: var(--sdm-border-color) !important;
//     }

//     /* Links and accents */
//     .smart-dark-mode a, .smart-dark-mode a:visited {
//       color: var(--sdm-accent-color) !important;
//     }

//     .smart-dark-mode a:hover, .smart-dark-mode a:focus {
//       color: #a0c8ff !important;
//     }

//     /* Tables */
//     .smart-dark-mode table {
//       background-color: var(--sdm-bg-secondary) !important;
//     }

//     .smart-dark-mode tr:nth-child(even) {
//       background-color: var(--sdm-bg-tertiary) !important;
//     }

//     /* Fix common issues */
//     .smart-dark-mode img, .smart-dark-mode video, .smart-dark-mode iframe,
//     .smart-dark-mode canvas, .smart-dark-mode svg, .smart-dark-mode picture {
//       opacity: 0.98; /* Prevents weird filter interactions */
//     }

//     /* Preserve image colors */
//     .smart-dark-mode img:not([src*=".svg"]), 
//     .smart-dark-mode video {
//       filter: brightness(0.95) contrast(1.1) !important;
//     }

//     /* Code blocks */
//     .smart-dark-mode code, .smart-dark-mode pre, .smart-dark-mode kbd,
//     .smart-dark-mode samp, .smart-dark-mode tt {
//       background-color: #2d2d2d !important;
//       color: #f8f8f2 !important;
//     }

//     /* Scrollbars */
//     .smart-dark-mode::-webkit-scrollbar {
//       width: 10px;
//     }

//     .smart-dark-mode::-webkit-scrollbar-track {
//       background: var(--sdm-bg-secondary);
//     }

//     .smart-dark-mode::-webkit-scrollbar-thumb {
//       background: #555;
//       border-radius: 5px;
//     }

//     .smart-dark-mode::-webkit-scrollbar-thumb:hover {
//       background: #777;
//     }

//     /* Remove forced colors on specific elements */
//     .smart-dark-mode [contenteditable="true"],
//     .smart-dark-mode .CodeMirror,
//     .smart-dark-mode .monaco-editor,
//     .smart-dark-mode .ace_editor {
//       filter: none !important;
//       background-color: #1e1e1e !important;
//     }

//     /* Preserve canvas content */
//     .smart-dark-mode canvas {
//       filter: none !important;
//     }

//     /* Fix transparent backgrounds */
//     .smart-dark-mode * {
//       background-color: transparent !important;
//     }

//     .smart-dark-mode body, .smart-dark-mode html {
//       background-color: var(--sdm-bg-primary) !important;
//     }
//   `;
// }

// Fix common rendering issues after applying dark mode
// function fixPageRendering() {
//   // Fix sticky headers with transparent backgrounds
//   const headers = document.querySelectorAll('header, nav, [class*="header"], [class*="navbar"]');
//   headers.forEach(header => {
//     if (window.getComputedStyle(header).backgroundColor.includes('rgba(0, 0, 0, 0)')) {
//       header.style.backgroundColor = 'var(--sdm-bg-secondary) !important';
//     }
//   });

//   // Fix input fields with background images
//   const inputs = document.querySelectorAll('input, textarea');
//   inputs.forEach(input => {
//     if (window.getComputedStyle(input).backgroundImage !== 'none') {
//       input.style.backgroundColor = 'var(--sdm-bg-tertiary) !important';
//     }
//   });

//   // Preserve video player UIs
//   const videoPlayers = document.querySelectorAll('video, .youtube-player, .vjs-player');
//   videoPlayers.forEach(player => {
//     player.style.filter = 'brightness(0.95) contrast(1.1)';
//   });
// }

// Initial check when content script loads
if (document.documentElement.classList.contains('smart-dark-mode')) {
  darkModeEnabled = true;
}