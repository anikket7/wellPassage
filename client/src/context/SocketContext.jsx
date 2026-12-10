import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { getAccessToken } from '@/api/client';
import { useToast } from './ToastContext';

const SocketContext = createContext({ socket: null });

export function SocketProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const token = getAccessToken();
    if (!isAuthenticated || !token) {
      setSocket(null);
      return undefined;
    }

    const url = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const client = io(url, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    client.on('notification:new', (notif) => {
      if (notif?.title) {
        toast.info(notif.title, notif.body);
      }
    });

    setSocket(client);
    return () => {
      client.disconnect();
      setSocket(null);
    };
  }, [isAuthenticated, toast]);

  return <SocketContext.Provider value={{ socket }}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return useContext(SocketContext);
}
