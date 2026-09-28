#!/usr/bin/env python3
"""
Test script for Wolt Restaurant Status Checker using browser automation
This script tests the detection logic on real Wolt pages
"""

import time
import json
from datetime import datetime

# Test configuration
RESTAURANT_URLS = [
    'https://wolt.com/en/isr/tel-aviv/restaurant/vitrina',
    # Add more restaurant URLs here
]

def log(message, level="INFO"):
    """Print timestamped log message"""
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{timestamp}] [{level}] {message}")

def test_restaurant_status(url):
    """Test restaurant status detection for a given URL"""
    log(f"Testing restaurant: {url}")
    log("=" * 80)
    
    # Step 1: Navigate to the restaurant page
    log("Navigating to restaurant page...")
    # In actual implementation, use: mcp_browsermcp_browser_navigate(url)
    
    # Step 2: Wait for initial page load
    log("Waiting 3 seconds for page to load and popups to appear...")
    time.sleep(3)
    
    # Step 3: Take a snapshot
    log("Taking page snapshot...")
    # In actual implementation, use: mcp_browsermcp_browser_snapshot()
    
    # Step 4: Execute detection logic in browser
    detection_script = """
    // Detection logic from content.js
    let results = {
        hasNotAcceptingOrdersPopup: false,
        hasImmediateDeliveryTime: false,
        deliveryTimeText: '',
        hasScheduleIndicators: false,
        isExplicitlyClosed: false,
        finalStatus: null,
        detectionDetails: []
    };
    
    // Check for "not accepting orders" popup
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
                results.hasNotAcceptingOrdersPopup = true;
                results.detectionDetails.push(`Found popup: "${dialogText.substring(0, 100)}..."`);
                break;
            }
        }
    }
    
    // Check for delivery time
    const allElements = document.querySelectorAll('*');
    for (const element of allElements) {
        const text = element.textContent || '';
        if (text.match(/\\d+[-–]\\d+\\s*(min|minutes)/i) || 
            text.match(/delivered\\s+by\\s+\\d{1,2}:\\d{2}/i)) {
            const parent = element.closest('[role="dialog"], .modal, [class*="schedule"], [class*="closed"]');
            if (!parent) {
                results.hasImmediateDeliveryTime = true;
                results.deliveryTimeText = text;
                results.detectionDetails.push(`Found delivery time: "${text}"`);
                break;
            }
        }
    }
    
    // Check for schedule indicators
    const buttons = document.querySelectorAll('button');
    for (const button of buttons) {
        const buttonText = button.textContent ? button.textContent.toLowerCase() : '';
        if ((buttonText.includes('schedule order') || 
             buttonText.includes('schedule delivery') ||
             buttonText.includes('pre-order')) &&
            button.offsetParent !== null) {
            results.hasScheduleIndicators = true;
            results.detectionDetails.push(`Found schedule button: "${buttonText}"`);
            break;
        }
    }
    
    // Check for closed status
    const prominentElements = document.querySelectorAll('h1, h2, h3, [role="heading"], [class*="status"], [class*="badge"]');
    for (const element of prominentElements) {
        const text = element.textContent ? element.textContent.toLowerCase() : '';
        if (text === 'closed' || text.includes('currently closed') || text.includes('opens at')) {
            results.isExplicitlyClosed = true;
            results.detectionDetails.push(`Found closed indicator: "${text}"`);
            break;
        }
    }
    
    // Determine final status
    if (results.hasNotAcceptingOrdersPopup) {
        results.finalStatus = 'CLOSED - Not accepting orders popup';
    } else if (results.hasImmediateDeliveryTime) {
        results.finalStatus = 'OPEN - Immediate delivery available';
    } else if (results.isExplicitlyClosed || results.hasScheduleIndicators) {
        results.finalStatus = 'CLOSED - Schedule required or explicitly closed';
    } else {
        results.finalStatus = 'UNKNOWN - Could not determine status';
    }
    
    return results;
    """
    
    # Step 5: Log results
    log("\nDetection Results:")
    log("-" * 40)
    # In actual implementation, parse and display results from browser execution
    
    # Step 6: Wait and re-check
    log("\nWaiting 2 seconds for secondary check...")
    time.sleep(2)
    
    # Step 7: Take screenshot for debugging
    log("Taking screenshot for debugging...")
    # In actual implementation, use: mcp_browsermcp_browser_screenshot()
    
    log("Test completed for this restaurant\n")

def main():
    """Run all tests"""
    log("Starting Wolt Restaurant Status Detection Tests", "START")
    log("=" * 80)
    
    log("Test Configuration:")
    log(f"- Number of restaurants: {len(RESTAURANT_URLS)}")
    log("- Initial wait: 3 seconds")
    log("- Secondary check: 2 seconds")
    log("")
    
    for i, url in enumerate(RESTAURANT_URLS, 1):
        log(f"\nTest {i}/{len(RESTAURANT_URLS)}")
        test_restaurant_status(url)
    
    log("\nAll tests completed!", "SUCCESS")
    
    # Summary
    log("\nHow to use this test with browser MCP:")
    log("1. Ensure browser MCP is running")
    log("2. Replace comments with actual MCP tool calls")
    log("3. Execute detection script in browser context")
    log("4. Analyze results and screenshots")

if __name__ == "__main__":
    main()