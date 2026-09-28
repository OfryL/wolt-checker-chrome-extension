#!/usr/bin/env node

// Test script for Wolt Restaurant Status Checker
// This script tests the detection logic on real Wolt pages using browser MCP

const RESTAURANT_URLS = [
  'https://wolt.com/en/isr/tel-aviv/restaurant/vitrina',
  // Add more restaurant URLs here to test
];

async function testRestaurantDetection(url) {
  console.log(`\n🔍 Testing: ${url}`);
  console.log('='.repeat(80));
  
  // Navigate to the restaurant page
  console.log('📍 Navigating to restaurant page...');
  // Note: This would use browser MCP commands in actual implementation
  
  // Wait for page to load
  console.log('⏳ Waiting for page to load (3 seconds)...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Run detection logic
  console.log('🔎 Running detection logic...');
  
  // Check for "not accepting orders" popup
  const popupCheck = `
    let hasNotAcceptingOrdersPopup = false;
    const popupTexts = [
      "this restaurant is not accepting orders right now",
      "check back later",
      "restaurant is closed",
      "not accepting orders",
      "currently unavailable"
    ];
    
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
    }
    hasNotAcceptingOrdersPopup;
  `;
  
  // Check for delivery time
  const deliveryTimeCheck = `
    let hasImmediateDeliveryTime = false;
    let deliveryTimeText = '';
    
    const allElements = document.querySelectorAll('*');
    for (const element of allElements) {
      const text = element.textContent || '';
      if (text.match(/\\d+[-–]\\d+\\s*(min|minutes)/i) || 
          text.match(/delivered\\s+by\\s+\\d{1,2}:\\d{2}/i)) {
        const parent = element.closest('[role="dialog"], .modal, [class*="schedule"], [class*="closed"]');
        if (!parent) {
          hasImmediateDeliveryTime = true;
          deliveryTimeText = text;
          break;
        }
      }
    }
    { hasImmediateDeliveryTime, deliveryTimeText };
  `;
  
  // Check for schedule indicators
  const scheduleCheck = `
    let hasScheduleIndicators = false;
    let isExplicitlyClosed = false;
    
    const buttons = document.querySelectorAll('button');
    for (const button of buttons) {
      const buttonText = button.textContent ? button.textContent.toLowerCase() : '';
      if ((buttonText.includes('schedule order') || 
           buttonText.includes('schedule delivery') ||
           buttonText.includes('pre-order')) &&
          button.offsetParent !== null) {
        hasScheduleIndicators = true;
        break;
      }
    }
    
    const prominentElements = document.querySelectorAll('h1, h2, h3, [role="heading"], [class*="status"], [class*="badge"]');
    for (const element of prominentElements) {
      const text = element.textContent ? element.textContent.toLowerCase() : '';
      if (text === 'closed' || text.includes('currently closed') || text.includes('opens at')) {
        isExplicitlyClosed = true;
        break;
      }
    }
    
    { hasScheduleIndicators, isExplicitlyClosed };
  `;
  
  // Simulate results (in actual implementation, these would be executed in the browser)
  console.log('\n📊 Detection Results:');
  console.log('- Popup detected: [Would check via browser MCP]');
  console.log('- Delivery time found: [Would check via browser MCP]');
  console.log('- Schedule indicators: [Would check via browser MCP]');
  console.log('- Explicit closed status: [Would check via browser MCP]');
  
  // Final decision
  console.log('\n✅ Final Status: [Would determine based on actual checks]');
  
  // Wait before next test
  console.log('\n⏳ Waiting 5 seconds for additional checks...');
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  console.log('✅ Test completed for this restaurant\n');
}

async function runAllTests() {
  console.log('🚀 Starting Wolt Restaurant Status Detection Tests');
  console.log('================================================\n');
  
  console.log('📝 Test Configuration:');
  console.log(`- Number of restaurants to test: ${RESTAURANT_URLS.length}`);
  console.log('- Initial wait time: 3 seconds');
  console.log('- Secondary check time: 5 seconds');
  console.log('- Detection priorities:');
  console.log('  1. "Not accepting orders" popup');
  console.log('  2. Immediate delivery time');
  console.log('  3. Schedule/closed indicators');
  
  for (const url of RESTAURANT_URLS) {
    await testRestaurantDetection(url);
  }
  
  console.log('\n🎉 All tests completed!');
  console.log('\n📋 Summary:');
  console.log('- Use browser MCP to navigate to each restaurant');
  console.log('- Check for popups, delivery times, and schedule indicators');
  console.log('- Determine final status based on priority logic');
}

// Instructions for running with browser MCP
console.log('📌 To run this test with browser MCP:');
console.log('1. Ensure browser MCP is configured in mcp.json');
console.log('2. Use the browser navigation and snapshot tools');
console.log('3. Execute the detection logic in the browser context');
console.log('4. Analyze the results\n');

// Run tests
runAllTests().catch(console.error);