import { useState, useCallback, useEffect, useRef } from 'react';

const SERVICE_UUID = "heart_rate"; 
const CHAR_UUID = "heart_rate_measurement";    
const TIME_SERVICE_UUID = 0x1805;
const TIME_CHAR_UUID = 0x2A2B;

export const useWebBluetooth = (isMock: boolean = false) => {
  const [isConnected, setIsConnected] = useState(false);
  const [device, setDevice] = useState<BluetoothDevice | null>(null);
  const [server, setServer] = useState<BluetoothRemoteGATTServer | null>(null);
  const [heartRate, setHeartRate] = useState<number | null>(null);
  const [spo2, setSpo2] = useState<number | null>(null);
  const [battery, setBattery] = useState<number | null>(null);
  const [isBatteryConnected, setIsBatteryConnected] = useState<boolean>(true);
  const [timestamp, setTimestamp] = useState<number | null>(null);
  
  const mockIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const handleNotifications = (event: Event) => {
    const value = (event.target as BluetoothRemoteGATTCharacteristic).value;
    if (!value) return;
    
    const decoder = new TextDecoder('utf-8');
    // Remove null characters and trim whitespace
    const str = decoder.decode(value).replace(/\0/g, '').trim();
    try {
      const data = JSON.parse(str);
      setHeartRate(data.hr);
      setSpo2(data.spo2);
      if (data.batt !== undefined) setBattery(data.batt);
      if (data.bc !== undefined) setIsBatteryConnected(!!data.bc);
      if (data.ts !== undefined) setTimestamp(data.ts);
    } catch (e) {
      console.error("Parse error", e);
    }
  };

  const connect = useCallback(async () => {
    if (isMock) {
        setIsConnected(true);
        mockIntervalRef.current = setInterval(() => {
            setHeartRate(Math.floor(60 + Math.random() * 40));
            setSpo2(Math.floor(95 + Math.random() * 4));
            setBattery(Math.floor(80 + Math.random() * 20));
        }, 1000);
        return;
    }

    if (!navigator.bluetooth) {
        console.error("Web Bluetooth not supported");
        return;
    }
    try {
      const selectedDevice = await navigator.bluetooth.requestDevice({
        filters: [{ services: [SERVICE_UUID] }],
        optionalServices: [TIME_SERVICE_UUID]
      });

      const gattServer = await selectedDevice.gatt?.connect();
      if (!gattServer) return;
      setServer(gattServer);

      // Small delay to allow connection to stabilize
      await new Promise(resolve => setTimeout(resolve, 500));

      if (!gattServer.connected) {
          throw new Error("Device disconnected immediately after connection.");
      }

      const service = await gattServer.getPrimaryService(SERVICE_UUID);
      const characteristic = await service?.getCharacteristic(CHAR_UUID);

      if (characteristic) {
        await characteristic.startNotifications();
        characteristic.addEventListener('characteristicvaluechanged', handleNotifications);
        setDevice(selectedDevice);
        setIsConnected(true);
        
        selectedDevice.addEventListener('gattserverdisconnected', () => {
            setIsConnected(false);
            setDevice(null);
            setServer(null);
        });
      }
    } catch (error) {
      console.error('Bluetooth error:', error);
      setIsConnected(false);
      setDevice(null);
      setServer(null);
      alert("Failed to connect: " + (error as Error).message);
    }
  }, [isMock]);

  const syncTime = useCallback(async () => {
    if (isMock) {
        console.log("[Mock BLE] Time Synced");
        return;
    }
    if (!server || !isConnected) return;

    try {
        const service = await server.getPrimaryService(TIME_SERVICE_UUID);
        const char = await service.getCharacteristic(TIME_CHAR_UUID);
        
        const now = new Date();
        const buffer = new ArrayBuffer(10);
        const view = new DataView(buffer);
        
        view.setUint16(0, now.getFullYear(), true); // Little Endian
        view.setUint8(2, now.getMonth() + 1);
        view.setUint8(3, now.getDate());
        view.setUint8(4, now.getHours());
        view.setUint8(5, now.getMinutes());
        view.setUint8(6, now.getSeconds());
        view.setUint8(7, now.getDay() === 0 ? 7 : now.getDay()); // 1-7 (Mon-Sun)
        view.setUint8(8, Math.floor(now.getMilliseconds() * 256 / 1000)); // Fractions
        view.setUint8(9, 0); // Adjust Reason

        await char.writeValue(buffer);
        console.log("Time synced via BLE");
    } catch (e) {
        console.error("Failed to sync time via BLE", e);
    }
  }, [server, isConnected, isMock]);

  const disconnect = useCallback(() => {
    if (isMock) {
        if (mockIntervalRef.current) clearInterval(mockIntervalRef.current);
        setIsConnected(false);
        setHeartRate(null);
        setSpo2(null);
        setBattery(null);
        return;
    }

    if (device && device.gatt?.connected) {
      device.gatt.disconnect();
    }
  }, [device, isMock]);

  return { isConnected, connect, disconnect, heartRate, spo2, battery, isBatteryConnected, timestamp, syncTime };
};
