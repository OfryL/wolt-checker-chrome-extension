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
checkNowBtn.addEventListener('click', () => {
  checkNowBtn.disabled = true;
  checkNowBtn.textContent = 'Checking...';
  
  chrome.runtime.sendMessage({ action: 'checkNow' }, (response) => {
    setTimeout(() => {
      checkNowBtn.disabled = false;
      checkNowBtn.textContent = 'Check Now';
      updateUI();
    }, 2000);
  });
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