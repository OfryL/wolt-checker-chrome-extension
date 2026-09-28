// Live test script for Wolt Restaurant Status Detection
// Copy and paste this into the browser console on a Wolt restaurant page

(function testWoltDetection() {
    console.log('🔍 Running Wolt Restaurant Detection Test...\n');
    console.log('URL:', window.location.href);
    console.log('Time:', new Date().toISOString());
    console.log('=' + '='.repeat(60) + '\n');
    
    let results = {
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
        offlineStatus: false,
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
    
    // 2. Check for "Offline" status
    console.log('\n2️⃣ Checking for "Offline" status...');
    const pageText = document.body.textContent || '';
    if (pageText.includes('Offline')) {
        results.offlineStatus = true;
        // Find the specific element containing "Offline"
        const allElements = document.querySelectorAll('*');
        for (const element of allElements) {
            if (element.childNodes.length === 1 && 
                element.textContent && 
                element.textContent.includes('Offline')) {
                results.closedIndicatorText = element.textContent;
                console.log(`   ❌ Found "Offline" status: "${results.closedIndicatorText}"`);
                break;
            }
        }
    } else {
        console.log('   ✅ No "Offline" status found');
    }
    
    // 3. Check for immediate delivery time
    console.log('\n3️⃣ Checking for immediate delivery time...');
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
    
    // 4. Check for schedule indicators
    console.log('\n4️⃣ Checking for schedule indicators...');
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
    
    // 5. Check for closed status in headers
    console.log('\n5️⃣ Checking for explicit closed status...');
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
    if (!results.isExplicitlyClosed && !results.offlineStatus) {
        console.log('   ✅ No explicit closed status found');
    }
    
    // 6. Check for Add buttons
    console.log('\n6️⃣ Checking for Add buttons...');
    for (const button of buttons) {
        const buttonText = button.textContent || '';
        if ((buttonText.includes('Add') || buttonText.match(/[€$£₪]\s*\d+/)) && 
            !button.disabled && 
            button.offsetParent !== null) {
            results.hasAddButtons = true;
            results.addButtonCount++;
        }
    }
    console.log(`   📊 Found ${results.addButtonCount} active Add/price buttons`);
    
    // Final Decision Logic
    console.log('\n📊 Final Decision Logic:');
    console.log('==========================');
    
    if (results.hasNotAcceptingOrdersPopup) {
        results.finalStatus = 'CLOSED';
        console.log('🔴 CLOSED - "Not accepting orders" popup detected');
    } else if (results.offlineStatus) {
        results.finalStatus = 'CLOSED';
        console.log('🔴 CLOSED - Restaurant is marked as "Offline"');
    } else if (results.hasImmediateDeliveryTime && !results.hasScheduleIndicators) {
        results.finalStatus = 'OPEN';
        console.log('🟢 OPEN - Immediate delivery time available');
    } else if (results.isExplicitlyClosed || results.hasScheduleIndicators) {
        results.finalStatus = 'CLOSED';
        console.log('🔴 CLOSED - Explicit closed status or schedule required');
    } else if (results.hasAddButtons && results.addButtonCount > 2 && !results.hasScheduleIndicators) {
        results.finalStatus = 'OPEN';
        console.log('🟢 OPEN - Multiple active Add buttons found');
    } else {
        results.finalStatus = 'UNKNOWN';
        console.log('🟡 UNKNOWN - Could not determine status definitively');
    }
    
    // Summary
    console.log('\n📋 Test Summary:');
    console.log('================');
    console.log(`Final Status: ${results.finalStatus}`);
    console.log('\nDetection Details:');
    console.log(`- Popup found: ${results.hasNotAcceptingOrdersPopup}`);
    console.log(`- Offline status: ${results.offlineStatus}`);
    console.log(`- Delivery time found: ${results.hasImmediateDeliveryTime}`);
    console.log(`- Schedule required: ${results.hasScheduleIndicators}`);
    console.log(`- Explicitly closed: ${results.isExplicitlyClosed}`);
    console.log(`- Add buttons: ${results.addButtonCount}`);
    
    // Return results for further processing
    return results;
})();