import { io, Socket } from 'socket.io-client';
import { getAuthToken } from './api';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

let socketInstance: Socket | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('keyrush:auth-cleared', () => {
    if (socketInstance) {
      socketInstance.disconnect();
      socketInstance = null;
    }
  });
}

export const getRacingSocket = (): Socket => {
  if (!socketInstance) {
    socketInstance = io(`${SOCKET_URL}/racing`, {
      autoConnect: false,
      withCredentials: true,
      auth: (cb) => {
        cb({ token: getAuthToken() });
      },
      transports: ['polling', 'websocket'],
    });
  }
  return socketInstance;
};

export const disconnectRacingSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};

export const reconnectRacingSocket = () => {
  disconnectRacingSocket();
  return getRacingSocket();
};
