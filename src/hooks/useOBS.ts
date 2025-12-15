import { useState, useCallback, useRef, useEffect } from 'react';
import OBSWebSocket from 'obs-websocket-js';

export const useOBS = (isMock: boolean = false) => {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const obsRef = useRef<OBSWebSocket | null>(null);

  useEffect(() => {
    if (!isMock) {
        obsRef.current = new OBSWebSocket();
    }
    return () => {
        if (obsRef.current) {
            obsRef.current.disconnect();
        }
    };
  }, [isMock]);

  const connect = useCallback(async (url: string = 'ws://localhost:4455', password?: string) => {
    if (isMock) {
        setIsConnected(true);
        setError(null);
        return;
    }

    try {
      // Always create a new instance to ensure clean state
      if (obsRef.current) {
          try {
              await obsRef.current.disconnect();
          } catch (e) {
              // Ignore disconnect errors
          }
      }
      obsRef.current = new OBSWebSocket();
      
      // Ensure we don't send an empty string if no password is required
      const pwd = password && password.trim() !== "" ? password : undefined;
      
      console.log(`[OBS] Connecting to ${url}...`);
      
      // Connect returns a promise that resolves when identified
      const { obsWebSocketVersion, negotiatedRpcVersion } = await obsRef.current.connect(url, pwd);
      console.log(`[OBS] Connected! OBS WS Version: ${obsWebSocketVersion}, RPC Version: ${negotiatedRpcVersion}`);
      
      setIsConnected(true);
      setError(null);

      // Add listener for disconnect
      obsRef.current.on('ConnectionClosed', (err) => {
          console.log("OBS Connection Closed", err);
          setIsConnected(false);
          if (err && err.message) {
              setError(`Connection Closed: ${err.message}`);
          }
      });

    } catch (e: any) {
      console.error('[OBS] Connection Failed', e);
      // Extract meaningful error message
      let msg = e.message || 'Connection Failed';
      if (e.code === 4009) msg = "Authentication Failed";
      if (e.error) msg = e.error; // Sometimes the error object has an 'error' property
      
      setError(msg);
      setIsConnected(false);
    }
  }, [isMock]);

  const disconnect = useCallback(async () => {
    if (isMock) {
        setIsConnected(false);
        return;
    }

    if (obsRef.current) {
      await obsRef.current.disconnect();
      setIsConnected(false);
    }
  }, [isMock]);

  const updateSource = useCallback(async (sourceName: string, text: string) => {
    if (isMock) {
        console.log(`[Mock OBS] Update ${sourceName}: ${text}`);
        return;
    }

    if (!obsRef.current || !isConnected) return;

    try {
      // Try setting input settings (works for Text sources)
      await obsRef.current.call('SetInputSettings', {
        inputName: sourceName,
        inputSettings: {
          text: text
        }
      });
      // console.log(`[OBS] Updated ${sourceName} successfully`);
    } catch (e) {
      console.error(`[OBS] Failed to update source "${sourceName}"`, e);
    }
  }, [isConnected, isMock]);

  return { isConnected, connect, disconnect, updateSource, error };
};
