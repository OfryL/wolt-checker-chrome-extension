// Content script to detect restaurant status more accurately
console.log('Wolt checker content script loaded at:', new Date().toISOString());
console.log('Current URL:', window.location.href);

// Function to check restaurant status
function checkRestaurantStatus() {
  console.log('Checking restaurant status...');
  
  // FIRST CHECK: Look for the "not accepting orders" popup
  let hasNotAcceptingOrdersPopup = false;
  
  // Check for the specific popup that appears when restaurant is closed
  const popupTexts = [
    "this restaurant is not accepting orders right now",
    "check back later",
    "restaurant is closed",
    "not accepting orders",
    "currently unavailable"
  ];
  
  // Look for popups/dialogs
  const dialogs = document.querySelectorAll('[role="dialog"], [aria-modal="true"], .modal, [class*="popup"]');
  for (const dialog of dialogs) {
    const dialogText = dialog.textContent ? dialog.textContent.toLowerCase() : '';
    for (const popupText of popupTexts) {
      if (dialogText.includes(popupText)) {
        hasNotAcceptingOrdersPopup = true;
        console.log('Found "not accepting orders" popup:', dialogText);
        break;
      }
    }
    if (hasNotAcceptingOrdersPopup) break;
  }
  
  // Also check for any element with this specific text
  if (!hasNotAcceptingOrdersPopup) {
    const allElements = document.querySelectorAll('*');
    for (const element of allElements) {
      const text = element.textContent ? element.textContent.toLowerCase() : '';
      if (text === "this restaurant is not accepting orders right now." ||
          text === "check back later." ||
          (text.includes("not accepting orders") && text.includes("check back"))) {
        hasNotAcceptingOrdersPopup = true;
        console.log('Found "not accepting orders" text:', text);
        break;
      }
    }
  }
  
  // The KEY indicator: Check for immediate delivery time estimation
  let hasImmediateDeliveryTime = false;
  let deliveryTimeText = '';
  
  // Look for delivery time indicators (e.g., "15-25 min", "Delivered by 12:30")
  const allElements2 = document.querySelectorAll('*');
  for (const element of allElements2) {
    const text = element.textContent || '';
    // Match patterns like "15-25 min", "20-30 minutes", "Delivered by", etc.
    if (text.match(/\d+[-–]\d+\s*(min|minutes)/i) || 
        text.match(/delivered\s+by\s+\d{1,2}:\d{2}/i) ||
        text.match(/delivery:\s*\d+[-–]\d+\s*(min|minutes)/i)) {
      // Make sure this is not in a modal or schedule context
      const parent = element.closest('[role="dialog"], .modal, [class*="schedule"], [class*="closed"]');
      if (!parent) {
        hasImmediateDeliveryTime = true;
        deliveryTimeText = text;
        console.log('Found delivery time estimation:', deliveryTimeText);
        break;
      }
    }
  }
  
  // Check for delivery/pickup toggle or selector (indicates immediate ordering is available)
  const hasDeliveryOptions = document.querySelector('[data-testid*="delivery"]') !== null ||
                            document.querySelector('[aria-label*="delivery"]') !== null ||
                            document.querySelector('button:has-text("Delivery")') !== null ||
                            Array.from(document.querySelectorAll('button')).some(btn => 
                              btn.textContent && btn.textContent.match(/^(Delivery|Pickup)$/i)
                            );
  
  // Check for schedule/closed indicators
  let hasScheduleIndicators = false;
  let isExplicitlyClosed = false;
  
  // Look for explicit closed status or schedule requirements
  const buttons = document.querySelectorAll('button');
  for (const button of buttons) {
    const buttonText = button.textContent ? button.textContent.toLowerCase() : '';
    if ((buttonText.includes('schedule order') || 
         buttonText.includes('schedule delivery') ||
         buttonText.includes('pre-order') ||
         buttonText.includes('select delivery time')) &&
        button.offsetParent !== null) {
      hasScheduleIndicators = true;
      console.log('Found schedule button:', buttonText);
    }
  }
  
  // Check for "Closed" text in prominent locations
  const prominentElements = document.querySelectorAll('h1, h2, h3, [role="heading"], [class*="status"], [class*="badge"]');
  for (const element of prominentElements) {
    const text = element.textContent ? element.textContent.toLowerCase() : '';
    if (text === 'closed' || text.includes('currently closed') || text.includes('opens at')) {
      isExplicitlyClosed = true;
      console.log('Found explicit closed indicator:', text);
      break;
    }
  }
  
  // Also check for "Offline" status which Wolt uses
  const pageText = document.body.textContent || '';
  if (pageText.includes('Offline') || pageText.includes('offline')) {
    // Verify it's actually a status indicator
    const allElements = document.querySelectorAll('*');
    for (const element of allElements) {
      const text = element.textContent || '';
      if (text.includes('Offline') && element.childNodes.length <= 3) {
        isExplicitlyClosed = true;
        console.log('Found "Offline" status indicator:', text);
        break;
      }
    }
  }
  
  // Check if we're in a time selection modal/view
  const inTimeSelectionView = document.querySelector('[data-testid*="time-picker"]') !== null ||
                              document.querySelector('[data-testid*="schedule"]') !== null ||
                              document.querySelector('[role="dialog"][aria-label*="time"]') !== null ||
                              document.querySelector('input[type="time"]') !== null ||
                              // Check for date/time selection elements
                              Array.from(document.querySelectorAll('*')).some(el => 
                                el.textContent && el.textContent.match(/select.*time|choose.*delivery.*time/i)
                              );
  
  // DECISION LOGIC:
  // Restaurant is OPEN if we have immediate delivery time estimation
  // Restaurant is CLOSED if we have explicit closed indicators or are forced to schedule
  let isScheduleOrder = true; // Default to closed
  
  // Priority 1: If we see the "not accepting orders" popup, restaurant is definitely CLOSED
  if (hasNotAcceptingOrdersPopup) {
    isScheduleOrder = true;
    console.log('Restaurant detected as CLOSED - "not accepting orders" popup found');
  } else if (hasImmediateDeliveryTime && !inTimeSelectionView) {
    // If we see delivery time estimation and not in scheduling view, restaurant is OPEN
    isScheduleOrder = false;
    console.log('Restaurant detected as OPEN - immediate delivery time available:', deliveryTimeText);
  } else if (isExplicitlyClosed || (hasScheduleIndicators && !hasImmediateDeliveryTime)) {
    // Explicitly closed or requires scheduling
    isScheduleOrder = true;
    console.log('Restaurant detected as CLOSED - explicit closed status or schedule required');
  } else if (hasDeliveryOptions && !hasScheduleIndicators && !inTimeSelectionView) {
    // Has delivery options without scheduling requirements
    isScheduleOrder = false;
    console.log('Restaurant detected as OPEN - delivery options available without scheduling');
  } else if (inTimeSelectionView) {
    // If we're in time selection view, restaurant is closed
    isScheduleOrder = true;
    console.log('Restaurant detected as CLOSED - in time selection view');
  }
  
  console.log(`Final status: ${isScheduleOrder ? 'CLOSED (Schedule Order)' : 'OPEN (Immediate Delivery)'}`);
  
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
  // Initial check after a longer delay to catch popups
  setTimeout(checkRestaurantStatus, 3000); // Wait for dynamic content and popups to load
  
  // Additional check after 5 seconds in case popup appears later
  setTimeout(checkRestaurantStatus, 5000);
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