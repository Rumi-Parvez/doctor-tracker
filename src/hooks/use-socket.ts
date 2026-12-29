"use client";

import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import { api } from "@/lib/api";
import { SOCKET_URL } from "@/lib/config";
import { useAuth } from "@/components/auth-provider";

type Handler = (payload: Record<string, unknown>) => void;

/**
 * Connects to the Socket.IO server with a short-lived socket token and dispatches
 * the given events to the latest handlers. Reconnects are handled by socket.io.
 */
export function useSocketEvents(handlers: Record<string, Handler>, deps: unknown[] = []) {
  const { user } = useAuth();
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    if (!user) return;
    let socket: Socket | null = null;
    let cancelled = false;

    (async () => {
      try {
        const { token } = await api<{ token: string }>("/auth/socket-token");
        if (cancelled) return;
        socket = io(SOCKET_URL, { auth: { token }, transports: ["websocket", "polling"], reconnectionAttempts: 5 });
        for (const event of Object.keys(handlersRef.current)) {
          socket.on(event, (payload: Record<string, unknown>) => handlersRef.current[event]?.(payload || {}));
        }
      } catch {
        // Realtime is an enhancement; REST polling/refresh still works without it.
      }
    })();

    return () => {
      cancelled = true;
      socket?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, ...deps]);
}
