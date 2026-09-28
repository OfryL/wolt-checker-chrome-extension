# Live Test Instructions for Wolt Restaurant Status Checker

This document contains the steps to test the detection logic on real Wolt pages using browser MCP.

## Test URLs

1. Vitrina (Default): `https://wolt.com/en/isr/tel-aviv/restaurant/vitrina`
2. Add more restaurants as needed

## Test Steps

### Step 1: Navigate to Restaurant Page
Navigate to the restaurant URL and wait for page load.

### Step 2: Check for Popup
Look for the "not accepting orders" popup that appears on page load.

### Step 3: Execute Detection Script
Run the following script in the browser console to test detection:

```javascript
// Test detection logic
(function testWoltDetection() {
    console.log('🔍 Running Wolt Restaurant Detection Test...\n');
    
    let results = {
        timestamp: new Date().toISOString(),
        url: window.location.href,
        hasNotAcceptingOrdersPopup: false,
        popupText: null,
        hasImmediateDeliveryTime: false,
        deliveryTimeText: null,
        hasScheduleIndicators: false,
        scheduleButtonText: null,
        isExplicitlyClosed: false,
        closedIndicatorText: null,
        hasAddButtons: false,
        addButtonCount: 0,
        finalStatus: null
    };
    
    // 1. Check for "not accepting orders" popup
    console.log('1️⃣ Checking for "not accepting orders" popup...');
    const popupTexts = [
        "this restaurant is not accepting orders right now",
        "check back later",
        "restaurant is closed",
        "not accepting orders",
        "currently unavailable"
    ];
    
    const dialogs = document.querySelectorAll('[role="dialog"], [aria-modal="true"], .modal, [class*="popup"], [class*="notification"]');
    for (const dialog of dialogs) {
        const dialogText = dialog.textContent ? dialog.textContent.toLowerCase() : '';
        for (const popupText of popupTexts) {
            if (dialogText.includes(popupText)) {
                results.hasNotAcceptingOrdersPopup = true;
                results.popupText = dialogText.substring(0, 200);
                console.log(`   ❌ Found popup: "${results.popupText}..."`);
                break;
            }
        }
    }
    if (!results.hasNotAcceptingOrdersPopup) {
        console.log('   ✅ No "not accepting orders" popup found');
    }
    
    // 2. Check for immediate delivery time
    console.log('\n2️⃣ Checking for immediate delivery time...');
    const allElements = document.querySelectorAll('*');
    for (const element of allElements) {
        const text = element.textContent || '';
        if (text.match(/\d+[-–]\d+\s*(min|minutes)/i) || 
            text.match(/delivered\s+by\s+\d{1,2}:\d{2}/i) ||
            text.match(/delivery:\s*\d+[-–]\d+\s*(min|minutes)/i)) {
            const parent = element.closest('[role="dialog"], .modal, [class*="schedule"], [class*="closed"]');
            if (!parent && element.offsetParent !== null) {
                results.hasImmediateDeliveryTime = true;
                results.deliveryTimeText = text.trim();
                console.log(`   ✅ Found delivery time: "${results.deliveryTimeText}"`);
                break;
            }
        }
    }
    if (!results.hasImmediateDeliveryTime) {
        console.log('   ❌ No immediate delivery time found');
    }
    
    // 3. Check for schedule indicators
    console.log('\n3️⃣ Checking for schedule indicators...');
    const buttons = document.querySelectorAll('button');
    for (const button of buttons) {
        const buttonText = button.textContent ? button.textContent.toLowerCase() : '';
        if ((buttonText.includes('schedule order') || 
             buttonText.includes('schedule delivery') ||
             buttonText.includes('pre-order') ||
             buttonText.includes('select delivery time')) &&
            button.offsetParent !== null) {
            results.hasScheduleIndicators = true;
            results.scheduleButtonText = button.textContent.trim();
            console.log(`   ❌ Found schedule button: "${results.scheduleButtonText}"`);
            break;
        }
    }
    if (!results.hasScheduleIndicators) {
        console.log('   ✅ No schedule indicators found');
    }
    
    // 4. Check for closed status
    console.log('\n4️⃣ Checking for explicit closed status...');
    const prominentElements = document.querySelectorAll('h1, h2, h3, [role="heading"], [class*="status"], [class*="badge"]');
    for (const element of prominentElements) {
        const text = element.textContent ? element.textContent.toLowerCase() : '';
        if (text === 'closed' || text.includes('currently closed') || text.includes('opens at')) {
            results.isExplicitlyClosed = true;
            results.closedIndicatorText = element.textContent.trim();
            console.log(`   ❌ Found closed indicator: "${results.closedIndicatorText}"`);
            break;
        }
    }
    if (!results.isExplicitlyClosed) {
        console.log('   ✅ No explicit closed status found');
    }
    
    // 5. Check for Add buttons
    console.log('\n5️⃣ Checking for Add buttons...');
    for (const button of buttons) {
        const buttonText = button.textContent || '';
        if ((buttonText.includes('Add') || buttonText.match(/[€$£]\s*\d+/)) && 
            !button.disabled && 
            button.offsetParent !== null) {
            results.hasAddButtons = true;
            results.addButtonCount++;
        }
    }
    console.log(`   📊 Found ${results.addButtonCount} active Add buttons`);
    
    // Determine final status
    console.log('\n📊 Final Decision Logic:');
    if (results.hasNotAcceptingOrdersPopup) {
        results.finalStatus = 'CLOSED';
        console.log('   🔴 CLOSED - "Not accepting orders" popup detected');
    } else if (results.hasImmediateDeliveryTime && !results.hasScheduleIndicators) {
        results.finalStatus = 'OPEN';
        console.log('   🟢 OPEN - Immediate delivery time available');
    } else if (results.isExplicitlyClosed || results.hasScheduleIndicators) {
        results.finalStatus = 'CLOSED';
        console.log('   🔴 CLOSED - Explicit closed status or schedule required');
    } else if (results.hasAddButtons && results.addButtonCount > 2) {
        results.finalStatus = 'OPEN';
        console.log('   🟢 OPEN - Multiple active Add buttons found');
    } else {
        results.finalStatus = 'UNKNOWN';
        console.log('   🟡 UNKNOWN - Could not determine status');
    }
    
    // Summary
    console.log('\n📋 Test Summary:');
    console.log('================');
    console.log(`URL: ${results.url}`);
    console.log(`Timestamp: ${results.timestamp}`);
    console.log(`Final Status: ${results.finalStatus}`);
    console.log('\nDetection Details:');
    console.log(`- Popup found: ${results.hasNotAcceptingOrdersPopup}`);
    console.log(`- Delivery time found: ${results.hasImmediateDeliveryTime}`);
    console.log(`- Schedule required: ${results.hasScheduleIndicators}`);
    console.log(`- Explicitly closed: ${results.isExplicitlyClosed}`);
    console.log(`- Add buttons: ${results.addButtonCount}`);
    
    return results;
})();
```

### Step 4: Compare with Extension
Compare the test results with what the extension shows in its popup.

### Step 5: Take Screenshot
Take a screenshot for documentation if needed.

## Expected Results

### Open Restaurant
- No "not accepting orders" popup
- Immediate delivery time visible (e.g., "15-25 min")
- Multiple Add buttons active
- No schedule requirements

### Closed Restaurant  
- "Not accepting orders" popup appears
- No immediate delivery time
- Schedule order button visible
- Explicit "Closed" status shown

## Debugging Tips

1. Check browser console for any errors
2. Look for dynamic content that loads after initial page load
3. Verify popup detection timing (may need to wait 3-5 seconds)
4. Check if restaurant hours match current time