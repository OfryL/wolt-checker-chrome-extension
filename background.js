// Constants
const DEFAULT_CHECK_INTERVAL = 60; // Default check every 60 seconds
const DEFAULT_RESTAURANT_URL = 'https://wolt.com/en/isr/tel-aviv/restaurant/vitrina';

// Initialize state
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ 
    isMonitoring: false,
    lastStatus: null,
    checkInterval: DEFAULT_CHECK_INTERVAL,
    restaurantUrl: DEFAULT_RESTAURANT_URL
  });
  
  // Create alarm for periodic checking
  chrome.alarms.create('checkRestaurant', { periodInMinutes: DEFAULT_CHECK_INTERVAL / 60 });
});

// Listen for alarm
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'checkRestaurant') {
    chrome.storage.local.get(['isMonitoring'], (result) => {
      if (result.isMonitoring) {
        checkRestaurantStatus();
      }
    });
  }
});

// Function to check restaurant status
async function checkRestaurantStatus() {
  try {
    // Get the configured URL
    const { restaurantUrl } = await chrome.storage.local.get(['restaurantUrl']);
    const url = restaurantUrl || DEFAULT_RESTAURANT_URL;
    
    const response = await fetch(url);
    const text = await response.text();
    
    // Parse the HTML to find status indicators
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/html');
    
    // Look for common indicators of closed/schedule order status
    const isScheduleOrder = checkIfScheduleOrder(doc);
    
    chrome.storage.local.get(['lastStatus'], (result) => {
      const previousStatus = result.lastStatus;
      
      // Status changed from schedule order to open
      if (previousStatus === 'schedule_order' && !isScheduleOrder) {
        // Get restaurant name from URL
        chrome.storage.local.get(['restaurantUrl'], (data) => {
          const url = data.restaurantUrl || DEFAULT_RESTAURANT_URL;
          const restaurantName = extractRestaurantName(url);
          showNotification('Restaurant is now OPEN!', `${restaurantName} is now accepting orders!`);
        });
        // Optionally stop monitoring after notification
        chrome.storage.local.set({ isMonitoring: false });
      }
      
      // Update last status
      chrome.storage.local.set({ 
        lastStatus: isScheduleOrder ? 'schedule_order' : 'open',
        lastChecked: new Date().toISOString()
      });
    });
  } catch (error) {
    console.error('Error checking restaurant status:', error);
  }
}

// Function to check if restaurant is in "Schedule order" mode
function checkIfScheduleOrder(doc) {
  // Check for various indicators of closed/schedule order status
  const textContent = doc.body.textContent.toLowerCase();
  
  // Look for schedule order text
  if (textContent.includes('schedule order') || 
      textContent.includes('schedule delivery') ||
      textContent.includes('closed')) {
    return true;
  }
  
  // Look for specific UI elements that indicate scheduling
  const buttons = doc.querySelectorAll('button');
  for (const button of buttons) {
    if (button.textContent.toLowerCase().includes('schedule')) {
      return true;
    }
  }
  
  // Look for time picker elements which indicate scheduling
  const hasTimePicker = doc.querySelector('[data-testid*="time-picker"]') !== null ||
                       doc.querySelector('[class*="schedule"]') !== null;
  
  return hasTimePicker;
}

// Show notification
function showNotification(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icon.png',
    title: title,
    message: message,
    priority: 2
  });
}

// Extract restaurant name from URL
function extractRestaurantName(url) {
  try {
    const match = url.match(/\/restaurant\/([^/?]+)/);
    if (match && match[1]) {
      // Convert kebab-case to Title Case
      return match[1].split('-').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ');
    }
  } catch (e) {
    console.error('Error extracting restaurant name:', e);
  }
  return 'Restaurant';
}

// Listen for messages from popup and content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'startMonitoring') {
    chrome.storage.local.set({ isMonitoring: true });
    checkRestaurantStatus(); // Check immediately
    sendResponse({ status: 'started' });
  } else if (request.action === 'stopMonitoring') {
    chrome.storage.local.set({ isMonitoring: false });
    sendResponse({ status: 'stopped' });
  } else if (request.action === 'checkNow') {
    checkRestaurantStatus();
    sendResponse({ status: 'checking' });
  } else if (request.action === 'getStatus') {
    chrome.storage.local.get(['isMonitoring', 'lastStatus', 'lastChecked'], (result) => {
      sendResponse(result);
    });
  } else if (request.action === 'statusUpdate') {
    // Handle status update from content script
    chrome.storage.local.get(['lastStatus'], (result) => {
      const previousStatus = result.lastStatus;
      const currentStatus = request.isScheduleOrder ? 'schedule_order' : 'open';
      
      // Status changed from schedule order to open
      if (previousStatus === 'schedule_order' && currentStatus === 'open') {
        // Get restaurant name from URL
        chrome.storage.local.get(['restaurantUrl'], (data) => {
          const url = data.restaurantUrl || DEFAULT_RESTAURANT_URL;
          const restaurantName = extractRestaurantName(url);
          showNotification('Restaurant is now OPEN!', `${restaurantName} is now accepting orders!`);
        });
        // Optionally stop monitoring after notification
        chrome.storage.local.set({ isMonitoring: false });
      }
      
      // Update last status
      chrome.storage.local.set({ 
        lastStatus: currentStatus,
        lastChecked: request.timestamp
      });
    });
    sendResponse({ status: 'received' });
  }
  return true; // Keep message channel open for async response
});