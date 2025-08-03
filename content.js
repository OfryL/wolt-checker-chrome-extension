// Content script to detect restaurant status more accurately
console.log('Wolt checker content script loaded');

// Function to check restaurant status
function checkRestaurantStatus() {
  // Look for schedule order button
  const scheduleButtons = document.querySelectorAll('button');
  let isScheduleOrder = false;
  
  for (const button of scheduleButtons) {
    const buttonText = button.textContent.toLowerCase();
    if (buttonText.includes('schedule') || buttonText.includes('closed')) {
      isScheduleOrder = true;
      break;
    }
  }
  
  // Also check for closed indicators in text
  const pageText = document.body.textContent.toLowerCase();
  if (pageText.includes('closed now') || 
      pageText.includes('schedule your order') ||
      pageText.includes('pre-order') ||
      pageText.includes('opens at') ||
      pageText.includes('currently closed')) {
    isScheduleOrder = true;
  }
  
  // Check for time picker elements
  const hasTimePicker = document.querySelector('[data-testid*="time"]') !== null ||
                       document.querySelector('[aria-label*="schedule"]') !== null ||
                       document.querySelector('[class*="schedule"]') !== null ||
                       document.querySelector('[class*="time-picker"]') !== null;
  
  if (hasTimePicker) {
    isScheduleOrder = true;
  }
  
  // Check if "Add to cart" buttons are visible (indicates open)
  const addButtons = document.querySelectorAll('button');
  let hasActiveAddButtons = false;
  for (const button of addButtons) {
    if (button.textContent.includes('Add') && !button.disabled) {
      hasActiveAddButtons = true;
      break;
    }
  }
  
  // If we found active add buttons and no schedule indicators, it's open
  if (hasActiveAddButtons && !isScheduleOrder) {
    isScheduleOrder = false;
  }
  
  // Send status to background script
  chrome.runtime.sendMessage({
    action: 'statusUpdate',
    isScheduleOrder: isScheduleOrder,
    timestamp: new Date().toISOString()
  });
  
  return isScheduleOrder;
}

// Check status when page loads
window.addEventListener('load', () => {
  setTimeout(checkRestaurantStatus, 2000); // Wait for dynamic content to load
});

// Also check periodically in case of dynamic updates
setInterval(checkRestaurantStatus, 30000); // Every 30 seconds

// Listen for manual check requests
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'checkStatus') {
    const status = checkRestaurantStatus();
    sendResponse({ isScheduleOrder: status });
  }
  return true;
});