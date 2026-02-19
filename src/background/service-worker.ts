// src/background/service-worker.ts

import { io, Socket } from 'socket.io-client';

const API_URL = 'http://localhost:3000';
let socket: Socket | null = null;
let backendAvailable = false;

// Initialize WebSocket connection
function connectToBackend() {
  if (socket?.connected) return;

  console.log('[Background] Attempting to connect to backend...');

  socket = io(API_URL, {
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 3,
    timeout: 5000
  });

  socket.on('connect', () => {
    backendAvailable = true;
    console.log('[Background] ✅ Connected to backend');
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Job Hunter',
      message: 'Connected to backend server'
    });
  });

  socket.on('disconnect', () => {
    backendAvailable = false;
    console.log('[Background] ⚠️ Disconnected from backend');
  });

  socket.on('connect_error', (error) => {
    backendAvailable = false;
    console.log('[Background] ℹ️ Backend not available (this is OK for demo mode)');
    console.log('[Background] Extension will work for job detection without backend');
  });

  socket.on('fill_form', (data) => {
    console.log('[Background] Received fill_form command');
    sendToContentScript({ type: 'fill_form', fields: data.fields });
  });

  socket.on('need_otp', (data) => {
    console.log('[Background] OTP required');
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Job Hunter',
      message: 'Please enter OTP to continue application'
    });
  });

  socket.on('need_captcha', (data) => {
    console.log('[Background] CAPTCHA required');
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Job Hunter',
      message: 'Please solve CAPTCHA to continue'
    });
  });

  socket.on('application_complete', (data) => {
    console.log('[Background] Application submitted successfully');
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Job Hunter',
      message: `Application submitted to ${data.company}!`
    });
  });
}

// Message handling from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Background] Received message:', message.type);

  if (message.type === 'to_backend') {
    // Forward to backend via WebSocket
    if (socket?.connected) {
      socket.emit('content_event', {
        ...message.data,
        tabId: sender.tab?.id,
        url: sender.tab?.url
      });
    } else {
      console.error('[Background] Not connected to backend');
    }
    sendResponse({ success: true });
  }

  if (message.type === 'update_badge') {
    if (sender.tab?.id) {
      chrome.action.setBadgeText({
        text: message.count > 0 ? message.count.toString() : '',
        tabId: sender.tab.id
      });
      chrome.action.setBadgeBackgroundColor({
        color: '#FFB020',
        tabId: sender.tab.id
      });
    }
    sendResponse({ success: true });
  }

  return true;
});

// Send message to content script
function sendToContentScript(message: any) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.id) {
      chrome.tabs.sendMessage(tabs[0].id, message);
    }
  });
}

// Extension installed/updated
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[Background] Extension installed');
    chrome.tabs.create({ url: 'https://localhost:3000/onboarding' });
  }
  
  connectToBackend();
});

// Extension startup
chrome.runtime.onStartup.addListener(() => {
  console.log('[Background] Extension started');
  connectToBackend();
});

// Keep service worker alive
setInterval(() => {
  console.log('[Background] Heartbeat');
}, 25000);

// Initialize on load
connectToBackend();

export {};
