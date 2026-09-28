# Wolt Restaurant Status Checker

A Chrome extension that monitors Wolt restaurants and notifies you when they change from "Schedule order" (closed) to open status.

## Changelog

### Version 1.4
- Added detection for "Offline" status indicator
- Created comprehensive test scripts for live testing
- Improved detection accuracy for various closed states

### Version 1.3
- Added detection for "This restaurant is not accepting orders right now" popup
- Improved timing of status checks to catch popups that appear on page load
- Added multiple check intervals to ensure popups are detected
- Popup detection now has highest priority in determining restaurant status

### Version 1.2
- Complete overhaul of detection logic based on delivery time estimation
- Restaurant is now considered OPEN when immediate delivery time is shown (e.g., "15-25 min")
- Restaurant is considered CLOSED when you must schedule a future delivery time
- Fixed issue where "Add" buttons for future orders were incorrectly indicating an open restaurant
- Improved detection of time picker modals and scheduling interfaces
- Better handling of edge cases

### Version 1.1
- Fixed false positive detection where open restaurants were incorrectly marked as closed
- Improved detection algorithm to better identify active "Add to cart" buttons
- Added support for detecting price buttons (e.g., "€12.90") as indicators of an open restaurant
- Enhanced logging for easier debugging
- More accurate detection of schedule order indicators

## Features

- **Configurable URL**: Monitor any Wolt restaurant by entering its URL
- **Adjustable Check Interval**: Set how often to check the restaurant status (30-3600 seconds)
- **Desktop Notifications**: Get notified when the restaurant opens
- **Real-time Status Display**: See the current restaurant status in the extension popup
- **Auto-stop After Notification**: Monitoring automatically stops after notifying you

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right corner
3. Click "Load unpacked" button
4. Select the `chrome-extensions/wolt-checker` directory
5. The extension icon (orange W) will appear in your toolbar

## How to Use

1. Click the extension icon to open the popup
2. Enter the Wolt restaurant URL you want to monitor (default: Vitrina restaurant)
3. Set your preferred check interval in seconds (default: 60 seconds)
4. Click "Start" to begin monitoring
5. The extension will check the restaurant status at your specified interval
6. When the restaurant changes from closed to open, you'll receive a desktop notification
7. Monitoring will automatically stop after the notification

## Status Indicators

- **Monitoring**: Shows whether the extension is actively checking the restaurant
- **Restaurant Status**: 
  - "Open" - Restaurant is accepting orders
  - "Closed (Schedule Order)" - Restaurant requires scheduling orders
  - "Unknown" - Status hasn't been checked yet
- **Last Checked**: Shows the time of the last status check

## Controls

- **Start**: Begin monitoring the restaurant
- **Stop**: Stop monitoring
- **Check Now**: Manually check the current status
- **Open Restaurant →**: Link to open the restaurant page in a new tab

## Configuration

- **Restaurant URL**: Enter any Wolt restaurant URL (must be from wolt.com)
- **Check Interval**: Set between 30 and 3600 seconds (0.5 to 60 minutes)

## How It Works

The extension detects closed status by looking for:
- "Schedule order" buttons
- "Closed" text
- Time picker elements
- Other scheduling indicators

It determines the restaurant is open when:
- Active "Add to cart" buttons are present
- No scheduling indicators are found

## Privacy

This extension only accesses Wolt.com pages and stores your preferences locally. No data is sent to external servers.

## Troubleshooting

- Make sure you have allowed notifications for Chrome
- The restaurant page must be a valid Wolt.com URL
- Some restaurants may have different UI elements that affect detection accuracy