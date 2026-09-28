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
  console.log('Background: Checking restaurant status from HTML...');
  
  // The KEY indicator: Check for immediate delivery time estimation
  let hasImmediateDeliveryTime = false;
  let deliveryTimeText = '';
  
  // Look for delivery time indicators in the HTML
  const allText = doc.body.textContent || '';
  const deliveryTimeMatches = allText.match(/\d+[-–]\d+\s*(min|minutes)/gi) || 
                              allText.match(/delivered\s+by\s+\d{1,2}:\d{2}/gi) ||
                              allText.match(/delivery:\s*\d+[-–]\d+\s*(min|minutes)/gi);
  
  if (deliveryTimeMatches && deliveryTimeMatches.length > 0) {
    // Found potential delivery time - but need to verify it's not in a schedule context
    const elements = doc.querySelectorAll('*');
    for (const element of elements) {
      const text = element.textContent || '';
      if (text.match(/\d+[-–]\d+\s*(min|minutes)/i) && 
          !element.className.includes('schedule') && 
          !element.className.includes('closed')) {
        hasImmediateDeliveryTime = true;
        deliveryTimeText = text;
        console.log('Background: Found delivery time estimation:', deliveryTimeText);
        break;
      }
    }
  }
  
  // Check for explicit closed indicators
  let isExplicitlyClosed = false;
  let hasScheduleIndicators = false;
  
  // Look for schedule buttons
  const buttons = doc.querySelectorAll('button');
  for (const button of buttons) {
    const buttonText = button.textContent ? button.textContent.toLowerCase() : '';
    if (buttonText.includes('schedule order') || 
        buttonText.includes('schedule delivery') ||
        buttonText.includes('pre-order') ||
        buttonText.includes('select delivery time')) {
      hasScheduleIndicators = true;
      console.log('Background: Found schedule button');
    }
  }
  
  // Check for closed status in prominent locations
  const headers = doc.querySelectorAll('h1, h2, h3, [class*="status"], [class*="badge"]');
  for (const header of headers) {
    const text = header.textContent ? header.textContent.toLowerCase() : '';
    if (text === 'closed' || text.includes('currently closed') || text.includes('opens at')) {
      isExplicitlyClosed = true;
      console.log('Background: Found explicit closed indicator');
      break;
    }
  }
  
  // DECISION LOGIC
  let isScheduleOrder = true; // Default to closed
  
  if (hasImmediateDeliveryTime && !hasScheduleIndicators) {
    // Has delivery time and no scheduling = OPEN
    isScheduleOrder = false;
    console.log('Background: Restaurant detected as OPEN - immediate delivery available');
  } else if (isExplicitlyClosed || hasScheduleIndicators) {
    // Explicitly closed or requires scheduling = CLOSED
    isScheduleOrder = true;
    console.log('Background: Restaurant detected as CLOSED');
  } else if (hasImmediateDeliveryTime) {
    // Has delivery time as primary indicator = likely OPEN
    isScheduleOrder = false;
    console.log('Background: Restaurant detected as OPEN - based on delivery time');
  }
  
  console.log(`Background: Final status: ${isScheduleOrder ? 'CLOSED' : 'OPEN'}`);
  return isScheduleOrder;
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