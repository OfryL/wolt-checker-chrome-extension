// Get elements
const monitoringStatus = document.getElementById('monitoring-status');
const restaurantStatus = document.getElementById('restaurant-status');
const lastChecked = document.getElementById('last-checked');
const startBtn = document.getElementById('start-monitoring');
const stopBtn = document.getElementById('stop-monitoring');
const checkNowBtn = document.getElementById('check-now');
const intervalInput = document.getElementById('interval-input');
const urlInput = document.getElementById('url-input');
const restaurantLink = document.getElementById('restaurant-link');

// Load and display current status
function updateUI() {
  chrome.runtime.sendMessage({ action: 'getStatus' }, (response) => {
    if (response) {
      // Update monitoring status
      if (response.isMonitoring) {
        monitoringStatus.textContent = 'Active';
        monitoringStatus.className = 'status-value monitoring';
        startBtn.disabled = true;
        stopBtn.disabled = false;
      } else {
        monitoringStatus.textContent = 'Inactive';
        monitoringStatus.className = 'status-value';
        startBtn.disabled = false;
        stopBtn.disabled = true;
      }
      
      // Update restaurant status
      if (response.lastStatus === 'schedule_order') {
        restaurantStatus.textContent = 'Closed (Schedule Order)';
        restaurantStatus.className = 'status-value closed';
      } else if (response.lastStatus === 'open') {
        restaurantStatus.textContent = 'Open';
        restaurantStatus.className = 'status-value open';
      } else {
        restaurantStatus.textContent = 'Unknown';
        restaurantStatus.className = 'status-value';
        console.log('Unknown status - lastStatus:', response.lastStatus);
      }
      
      // Update last checked time
      if (response.lastChecked) {
        const date = new Date(response.lastChecked);
        const timeString = date.toLocaleTimeString();
        lastChecked.textContent = timeString;
      }
    }
  });
}

// Start monitoring
startBtn.addEventListener('click', () => {
  const interval = parseInt(intervalInput.value);
  const url = urlInput.value;
  
  chrome.storage.local.set({ 
    checkInterval: interval,
    restaurantUrl: url 
  });
  
  // Update alarm with new interval
  chrome.alarms.create('checkRestaurant', { periodInMinutes: interval / 60 });
  
  chrome.runtime.sendMessage({ action: 'startMonitoring' }, (response) => {
    updateUI();
  });
});

// Stop monitoring
stopBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'stopMonitoring' }, (response) => {
    updateUI();
  });
});

// Check now
checkNowBtn.addEventListener('click', async () => {
  checkNowBtn.disabled = true;
  checkNowBtn.textContent = 'Checking...';
  
  // First try to get the active tab and send message to content script
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (activeTab && activeTab.url && activeTab.url.includes('wolt.com')) {
      // Send message directly to content script
      chrome.tabs.sendMessage(activeTab.id, { action: 'checkStatus' }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('Content script not responding:', chrome.runtime.lastError);
          // Fall back to background check
          chrome.runtime.sendMessage({ action: 'checkNow' });
        }
      });
    } else {
      // Not on a Wolt page, use background check
      chrome.runtime.sendMessage({ action: 'checkNow' });
    }
  } catch (error) {
    console.error('Error checking status:', error);
    chrome.runtime.sendMessage({ action: 'checkNow' });
  }
  
  setTimeout(() => {
    checkNowBtn.disabled = false;
    checkNowBtn.textContent = 'Check Now';
    updateUI();
  }, 2000);
});

// Load saved settings
chrome.storage.local.get(['checkInterval', 'restaurantUrl'], (result) => {
  if (result.checkInterval) {
    intervalInput.value = result.checkInterval;
  }
  if (result.restaurantUrl) {
    urlInput.value = result.restaurantUrl;
    restaurantLink.href = result.restaurantUrl;
  } else {
    // Set default URL for the link
    restaurantLink.href = urlInput.value;
  }
});

// Update interval when changed
intervalInput.addEventListener('change', () => {
  const interval = parseInt(intervalInput.value);
  chrome.storage.local.set({ checkInterval: interval });
  
  // Update alarm if monitoring is active
  chrome.storage.local.get(['isMonitoring'], (result) => {
    if (result.isMonitoring) {
      chrome.alarms.create('checkRestaurant', { periodInMinutes: interval / 60 });
    }
  });
});

// Update URL when changed
urlInput.addEventListener('change', () => {
  const url = urlInput.value;
  chrome.storage.local.set({ restaurantUrl: url });
  restaurantLink.href = url;
});

// Initial UI update
updateUI();

// Update UI every 5 seconds
setInterval(updateUI, 5000);