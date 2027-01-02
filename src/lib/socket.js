'use client';

import { io } from 'socket.io-client';
import { API_BASE_URL, getAdminToken } from './api';

let socketInstance = null;

export function getAdminSocket() {
  if (typeof window === 'undefined') return null;
  const token = getAdminToken();
  if (!socketInstance) {
    socketInstance = io(API_BASE_URL, {
      auth: { token: token || '' },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
  } else {
    socketInstance.auth = { token: token || '' };
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
  }
  return socketInstance;
}

export function syncAdminSocketAuth(token) {
  if (!socketInstance) return;
  socketInstance.auth = { token: token || '' };
  if (socketInstance.connected) {
    socketInstance.emit('auth:sync', { token: token || '' });
  } else {
    socketInstance.connect();
  }
}

export function disconnectAdminSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
