import { useState, useCallback, useRef, useEffect } from 'react';

export interface SerialConfig {
  baudRate: number;
}

export const useWebSerial = (isMock: boolean = false) => {
  const [isConnected, setIsConnected] = useState(false);
  const [port, setPort] = useState<SerialPort | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<string> | null>(null);
  const writerRef = useRef<WritableStreamDefaultWriter<string> | null>(null);
  const [receivedData, setReceivedData] = useState<string[]>([]);

  // Mock state
  const mockIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(async (config: SerialConfig = { baudRate: 115200 }) => {
    if (isMock) {
        setIsConnected(true);
        setReceivedData(prev => [...prev, "Mock Serial Connected"]);
        return;
    }

    if (!('serial' in navigator)) {
      console.error('Web Serial API not supported');
      return;
    }

    try {
      const selectedPort = await navigator.serial.requestPort();
      await selectedPort.open({ baudRate: config.baudRate });
      setPort(selectedPort);
      setIsConnected(true);

      const textDecoder = new TextDecoderStream();
      // Pipe the port's readable stream to the decoder
      // We don't await this promise immediately as it resolves when the stream closes
      selectedPort.readable!.pipeTo(textDecoder.writable as unknown as WritableStream<Uint8Array>).catch(console.error);
      
      const reader = textDecoder.readable.getReader();
      readerRef.current = reader;

      const textEncoder = new TextEncoderStream();
      textEncoder.readable.pipeTo(selectedPort.writable! as unknown as WritableStream<Uint8Array>).catch(console.error);
      
      const writer = textEncoder.writable.getWriter();
      writerRef.current = writer;

      // Listen for disconnection
      navigator.serial.addEventListener('disconnect', (event) => {
        if (event.target === selectedPort) {
          setIsConnected(false);
          setPort(null);
          setReceivedData(prev => [...prev, "Serial port disconnected"]);
        }
      });

      readLoop(reader);
    } catch (error) {
      console.error('Failed to connect:', error);
    }
  }, [isMock]);

  const readLoop = async (reader: ReadableStreamDefaultReader<string>) => {
    let buffer = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }
        if (value) {
          buffer += value;
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; 
          
          if (lines.length > 0) {
             setReceivedData(prev => {
                const newData = [...prev, ...lines.map(l => l.trim()).filter(l => l)];
                return newData.slice(-50); // Keep last 50 lines
             });
          }
        }
      }
    } catch (error) {
      console.error('Read error:', error);
    } finally {
      reader.releaseLock();
    }
  };

  const send = useCallback(async (data: string) => {
    if (isMock) {
        setReceivedData(prev => [...prev, `> ${data}`]);
        // Simulate response
        setTimeout(() => {
            if (data.includes("setConfig")) {
                setReceivedData(prev => [...prev, '{"status":"ok","msg":"Config Saved"}']);
            } else if (data.includes("getConfig")) {
                setReceivedData(prev => [...prev, JSON.stringify({
                    wifiSsid: "MockWiFi",
                    wifiPass: "secret",
                    sampleRate: 50,
                    smartSampling: true,
                    deepSleepThreshold: 120
                })]);
            }
        }, 500);
        return;
    }

    if (writerRef.current) {
      await writerRef.current.write(data + '\n');
    }
  }, [isMock]);

  const disconnect = useCallback(async () => {
    if (isMock) {
        setIsConnected(false);
        setReceivedData(prev => [...prev, "Mock Serial Disconnected"]);
        return;
    }

    if (readerRef.current) {
      await readerRef.current.cancel();
      readerRef.current = null;
    }
    if (writerRef.current) {
      await writerRef.current.close();
      writerRef.current = null;
    }
    if (port) {
      await port.close();
      setPort(null);
      setIsConnected(false);
    }
  }, [port, isMock]);

  return { isConnected, connect, disconnect, send, receivedData };
};
