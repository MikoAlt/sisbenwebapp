"use client";

import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useWebSerial } from "@/hooks/useWebSerial";
import { useWebBluetooth } from "@/hooks/useWebBluetooth";
import { useOBS } from "@/hooks/useOBS";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity, Bluetooth, Usb, Battery, Video, Moon, Sun, MoonStar } from "lucide-react";
import { InfoTooltip } from "@/components/ui/simple-tooltip";
import { useTheme } from "next-themes";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Home() {
  const { setTheme, theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isMock, setIsMock] = useState(false);
  const serial = useWebSerial(isMock);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("night");
    else setTheme("light");
  };

  const getChartColors = () => {
    if (!mounted) return {
        grid: '#e5e7eb',
        text: '#6b7280',
        bg: '#ffffff',
        border: '#e5e7eb'
    };

    if (theme === 'night') {
        return {
            grid: '#1e293b', // slate-800
            text: '#94a3b8', // slate-400
            bg: '#0f172a',   // slate-900
            border: '#334155' // slate-700
        };
    }
    if (theme === 'dark') {
        return {
            grid: '#374151', // gray-700
            text: '#9ca3af', // gray-400
            bg: '#1f2937',   // gray-800
            border: '#374151' // gray-700
        };
    }
    return {
        grid: '#e5e7eb', // gray-200
        text: '#6b7280', // gray-500
        bg: '#ffffff',
        border: '#e5e7eb'
    };
  };

  const chartColors = getChartColors();
  const ble = useWebBluetooth(isMock);
  // Always use real OBS client, even in demo mode, to allow testing integration with fake data
  const obs = useOBS(false);
  
  // Config State
  const [ssid, setSsid] = useState("");
  const [pass, setPass] = useState("");
  const [wifiEnabled, setWifiEnabled] = useState(true);
  const [sampleMode, setSampleMode] = useState<"frequency" | "period">("frequency");
  const [sampleValue, setSampleValue] = useState("100");
  const [smartSampling, setSmartSampling] = useState(false);
  const [deepSleepThreshold, setDeepSleepThreshold] = useState("60"); // Seconds
  const [beatThreshold, setBeatThreshold] = useState("300"); // IR change threshold
  const [avgSize, setAvgSize] = useState("4"); // Moving average window size

  // OBS State
  const [obsUrl, setObsUrl] = useState("ws://127.0.0.1:4455");
  const [obsPass, setObsPass] = useState("");
  const [obsSource, setObsSource] = useState("HR_Text");
  const [obsFormat, setObsFormat] = useState("HR: {hr} BPM");
  const [obsSync, setObsSync] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load settings from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("sisben_config");
    if (saved) {
        try {
            const config = JSON.parse(saved);
            if (config.ssid !== undefined) setSsid(config.ssid);
            if (config.pass !== undefined) setPass(config.pass);
            if (config.wifiEnabled !== undefined) setWifiEnabled(config.wifiEnabled);
            if (config.sampleMode !== undefined) setSampleMode(config.sampleMode);
            if (config.sampleValue !== undefined) setSampleValue(config.sampleValue);
            if (config.smartSampling !== undefined) setSmartSampling(config.smartSampling);
            if (config.deepSleepThreshold !== undefined) setDeepSleepThreshold(config.deepSleepThreshold);
            if (config.beatThreshold !== undefined) setBeatThreshold(config.beatThreshold);
            if (config.avgSize !== undefined) setAvgSize(config.avgSize);
            if (config.obsUrl !== undefined) setObsUrl(config.obsUrl);
            if (config.obsPass !== undefined) setObsPass(config.obsPass);
            if (config.obsSource !== undefined) setObsSource(config.obsSource);
            if (config.obsFormat !== undefined) setObsFormat(config.obsFormat);
            if (config.obsSync !== undefined) setObsSync(config.obsSync);
        } catch (e) {
            console.error("Failed to load config", e);
        }
    }
    setIsLoaded(true);
  }, []);

  // Save settings to localStorage
  useEffect(() => {
    if (!isLoaded) return;
    const config = {
        ssid,
        pass,
        wifiEnabled,
        sampleMode,
        sampleValue,
        smartSampling,
        deepSleepThreshold,
        beatThreshold,
        avgSize,
        obsUrl,
        obsPass,
        obsSource,
        obsFormat,
        obsSync
    };
    localStorage.setItem("sisben_config", JSON.stringify(config));
  }, [isLoaded, ssid, pass, wifiEnabled, sampleMode, sampleValue, smartSampling, deepSleepThreshold, beatThreshold, avgSize, obsUrl, obsPass, obsSource, obsFormat, obsSync]);

  // Fetch config from device on Serial Connect, clear on disconnect
  useEffect(() => {
    if (serial.isConnected) {
        const fetchConfig = async () => {
            // Small delay to allow connection to stabilize
            await new Promise(r => setTimeout(r, 500));
            console.log("Requesting device config...");
            await serial.send(JSON.stringify({ cmd: "getConfig" }));
        };
        fetchConfig();
    } else {
        // Reset to localStorage values when disconnected
        const saved = localStorage.getItem("sisben_config");
        if (saved) {
            try {
                const config = JSON.parse(saved);
                if (config.ssid !== undefined) setSsid(config.ssid);
                if (config.pass !== undefined) setPass(config.pass);
                if (config.wifiEnabled !== undefined) setWifiEnabled(config.wifiEnabled);
                if (config.sampleMode !== undefined) setSampleMode(config.sampleMode);
                if (config.sampleValue !== undefined) setSampleValue(config.sampleValue);
                if (config.smartSampling !== undefined) setSmartSampling(config.smartSampling);
                if (config.deepSleepThreshold !== undefined) setDeepSleepThreshold(config.deepSleepThreshold);
                if (config.beatThreshold !== undefined) setBeatThreshold(config.beatThreshold);
                if (config.avgSize !== undefined) setAvgSize(config.avgSize);
            } catch (e) {
                console.error("Failed to restore config", e);
            }
        }
    }
  }, [serial.isConnected, serial.send]);

  // Parse incoming Serial Data for Config
  useEffect(() => {
    if (serial.receivedData.length === 0) return;
    const lastLine = serial.receivedData[serial.receivedData.length - 1];
    try {
        // Attempt to parse the line as JSON
        // Some lines might be debug logs, so we ignore errors
        if (lastLine.trim().startsWith("{")) {
            const data = JSON.parse(lastLine);
            // Check if it looks like a config response (has at least one known key)
            if (data.wifiSsid !== undefined || data.sampleRate !== undefined || data.logData !== undefined) {
                console.log("Received Data from Device:", data);

                if (data.logData !== undefined) {
                    console.log("Received Log Data (Hex length):", data.logData.length);
                    const hex = data.logData;
                    if (hex && hex.length > 0) {
                        const match = hex.match(/.{1,2}/g);
                        if (match) {
                            const bytes = new Uint8Array(match.map((byte: string) => parseInt(byte, 16)));
                            
                            let csv = "Timestamp,Heart Rate,SpO2\n";
                            for (let i = 0; i < bytes.length; i += 6) {
                                if (i + 6 > bytes.length) break;
                                // Little Endian for ESP32
                                const timestamp = bytes[i] | (bytes[i+1] << 8) | (bytes[i+2] << 16) | (bytes[i+3] << 24);
                                const hr = bytes[i+4];
                                const spo2 = bytes[i+5];
                                
                                // Convert timestamp (epoch) to ISO string
                                const date = new Date(timestamp * 1000).toISOString();
                                csv += `${date},${hr},${spo2}\n`;
                            }
                            
                            // Trigger download
                            const blob = new Blob([csv], { type: 'text/csv' });
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `offline_logs_${new Date().toISOString().slice(0,10)}.csv`;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            window.URL.revokeObjectURL(url);
                        }
                    } else {
                        alert("No logs found on device.");
                    }
                }

                if (data.wifiSsid !== undefined) setSsid(data.wifiSsid);
                if (data.wifiPass !== undefined) setPass(data.wifiPass);
                if (data.wifiEnabled !== undefined) setWifiEnabled(data.wifiEnabled);
                if (data.sampleRate !== undefined) {
                    setSampleMode("frequency");
                    setSampleValue(data.sampleRate.toString());
                }
                if (data.smartSampling !== undefined) setSmartSampling(data.smartSampling);
                if (data.deepSleepThreshold !== undefined) setDeepSleepThreshold(data.deepSleepThreshold.toString());
                if (data.beatThreshold !== undefined) setBeatThreshold(data.beatThreshold.toString());
                if (data.avgSize !== undefined) setAvgSize(data.avgSize.toString());
            }
        }
    } catch (e) {
        // Ignore non-JSON lines
    }
  }, [serial.receivedData]);

  // Chart Data
  const [dataPoints, setDataPoints] = useState<{time: string, hr: number, spo2: number}[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);

  // Load chart data from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("sisben_chart_data");
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
                setDataPoints(parsed);
            }
        } catch (e) {
            console.error("Failed to load chart data", e);
        }
    }
    setIsDataLoaded(true);
  }, []);

  // Save chart data to localStorage
  useEffect(() => {
    if (isDataLoaded && dataPoints.length > 0) {
        localStorage.setItem("sisben_chart_data", JSON.stringify(dataPoints));
    }
  }, [dataPoints, isDataLoaded]);

  useEffect(() => {
    if (ble.heartRate !== null && ble.spo2 !== null) {
        // Sync to OBS
        if (obsSync && obs.isConnected) {
            const text = obsFormat
                .replace("{hr}", ble.heartRate.toString())
                .replace("{spo2}", ble.spo2.toString())
                .replace("{batt}", (ble.battery ?? "--").toString());
            obs.updateSource(obsSource, text);
        }

        setDataPoints(prev => {
            // Use device timestamp if available, otherwise fallback to current time
            let timeStr = new Date().toLocaleTimeString();
            if (ble.timestamp) {
                // Convert epoch (seconds) to local time string
                timeStr = new Date(ble.timestamp * 1000).toLocaleTimeString();
            }

            const newPt = {
                time: timeStr,
                hr: ble.heartRate!,
                spo2: ble.spo2!
            };
            
            // Sort by time if we are receiving burst data (which might be out of order relative to "now")
            // But since we just append, we rely on the chart to handle it or we should sort.
            // For simplicity, we just append. Recharts handles X-axis if it's categorical, 
            // but if we want true time-series, we might need to parse 'time' back to value.
            // Given the simple "slice(-50)" logic, appending is fine for now.
            
            return [...prev.slice(-50), newPt];
        });
    }
  }, [ble.heartRate, ble.spo2, ble.timestamp, obsSync, obs.isConnected, obsSource, obsFormat, obs.updateSource]);

  const handleSaveConfig = async () => {
    if (!serial.isConnected) return;
    
    // Convert everything to Hz for the firmware
    let rateHz = parseInt(sampleValue);
    if (sampleMode === "period") {
        // If period is in ms, Hz = 1000 / ms
        // If period is in seconds, Hz = 1 / s
        // Assuming user inputs ms for period
        rateHz = Math.round(1000 / parseInt(sampleValue));
    }

    const config = {
        cmd: "setConfig",
        wifiSsid: ssid,
        wifiPass: pass,
        wifiEnabled,
        sampleRate: rateHz,
        smartSampling,
        deepSleepThreshold: parseInt(deepSleepThreshold),
        beatThreshold: parseInt(beatThreshold),
        avgSize: parseInt(avgSize)
    };
    await serial.send(JSON.stringify(config));
  };

  const handleExportCSV = () => {
    if (dataPoints.length === 0) return;
    
    const headers = "Time,Heart Rate (BPM),SpO2 (%)\n";
    const rows = dataPoints.map(pt => `${pt.time},${pt.hr},${pt.spo2}`).join("\n");
    const csvContent = "data:text/csv;charset=utf-8," + headers + rows;
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `heart_rate_session_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadLogs = async () => {
    if (!serial.isConnected) return;
    console.log("Requesting device logs...");
    await serial.send(JSON.stringify({ cmd: "getLog" }));
  };

  const handleClearLogs = async () => {
    if (!serial.isConnected) return;
    if (confirm("Are you sure you want to delete all offline logs from the device?")) {
        await serial.send(JSON.stringify({ cmd: "clearLog" }));
    }
  };

  const handleSyncTimeSerial = async () => {
    if (!serial.isConnected) return;
    const epoch = Math.floor(Date.now() / 1000);
    await serial.send(JSON.stringify({ cmd: "setTime", epoch }));
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold flex items-center gap-2">
                <Activity className="w-8 h-8 text-primary" />
                Sisben Heart Monitor
            </h1>
            <div className="flex items-center gap-4">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleTheme}
                    title="Toggle Theme (Light -> Dark -> Night)"
                >
                    {mounted ? (
                        <>
                            <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:scale-0 night:scale-0" />
                            <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100 night:scale-0" />
                            <MoonStar className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all night:rotate-0 night:scale-100" />
                        </>
                    ) : (
                        <div className="w-[1.2rem] h-[1.2rem]" />
                    )}
                    <span className="sr-only">Toggle theme</span>
                </Button>
                <div className="flex items-center gap-2">
                    <Label htmlFor="mock-mode" className="text-sm text-muted-foreground">Demo Mode</Label>
                    <InfoTooltip content="Simulates device data for testing the app without hardware connection." />
                    <Switch id="mock-mode" checked={isMock} onCheckedChange={setIsMock} />
                </div>
                <div className="flex gap-2">
                    <div className={`w-3 h-3 rounded-full ${serial.isConnected ? 'bg-green-500' : 'bg-gray-300'}`} title="USB" />
                    <div className={`w-3 h-3 rounded-full ${ble.isConnected ? 'bg-blue-500' : 'bg-gray-300'}`} title="BLE" />
                    <div className={`w-3 h-3 rounded-full ${obs.isConnected ? 'bg-purple-500' : 'bg-gray-300'}`} title="OBS" />
                </div>
            </div>
        </div>

        <Tabs defaultValue="monitor" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="monitor">Live Monitor</TabsTrigger>
            <TabsTrigger value="config">Configuration</TabsTrigger>
            <TabsTrigger value="streaming">Streaming</TabsTrigger>
          </TabsList>
          
          <TabsContent value="monitor" className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Live Data</CardTitle>
                    <CardDescription>Real-time Heart Rate & SpO2 via Bluetooth</CardDescription>
                </CardHeader>
                <CardContent>
                    {!ble.isConnected ? (
                        <div className="flex flex-col items-center justify-center h-64 gap-4">
                            <Bluetooth className="w-16 h-16 text-muted-foreground" />
                            <Button onClick={ble.connect}>Connect Device</Button>
                        </div>
                    ) : (
                        <div className="space-y-8">
                            <div className="grid grid-cols-3 gap-4">
                                <div className="text-center p-4 bg-secondary rounded-lg">
                                    <div className="text-sm text-muted-foreground">Heart Rate</div>
                                    <div className="text-4xl font-bold">{ble.heartRate ?? "--"} <span className="text-lg font-normal">BPM</span></div>
                                </div>
                                <div className="text-center p-4 bg-secondary rounded-lg">
                                    <div className="text-sm text-muted-foreground">SpO2</div>
                                    <div className="text-4xl font-bold">{ble.spo2 ?? "--"} <span className="text-lg font-normal">%</span></div>
                                </div>
                                <div className="text-center p-4 bg-secondary rounded-lg flex flex-col items-center justify-center">
                                    <div className="text-sm text-muted-foreground mb-1">Battery</div>
                                    <div className="flex items-center gap-2">
                                        {ble.isBatteryConnected ? (
                                            <>
                                                <Battery className={`w-8 h-8 ${ble.battery && ble.battery < 20 ? 'text-red-500' : 'text-green-500'}`} />
                                                <div className="text-4xl font-bold">{ble.battery ?? "--"} <span className="text-lg font-normal">%</span></div>
                                            </>
                                        ) : (
                                            <>
                                                <Usb className="w-8 h-8 text-blue-500" />
                                                <div className="text-xl font-bold text-muted-foreground">USB Power</div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="h-[200px] w-full">
                                <h3 className="text-sm font-medium mb-2">Heart Rate (BPM)</h3>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={dataPoints}>
                                        <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                                        <XAxis dataKey="time" stroke={chartColors.text} fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis domain={[40, 160]} stroke={chartColors.text} fontSize={12} tickLine={false} axisLine={false} />
                                        <Tooltip 
                                            contentStyle={{ backgroundColor: chartColors.bg, borderColor: chartColors.border, color: chartColors.text }}
                                            itemStyle={{ color: chartColors.text }}
                                            labelStyle={{ color: chartColors.text }}
                                        />
                                        <Line type="monotone" dataKey="hr" stroke="#ef4444" strokeWidth={2} dot={false} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="h-[200px] w-full">
                                <h3 className="text-sm font-medium mb-2">SpO2 (%)</h3>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={dataPoints}>
                                        <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                                        <XAxis dataKey="time" stroke={chartColors.text} fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis domain={[80, 100]} stroke={chartColors.text} fontSize={12} tickLine={false} axisLine={false} />
                                        <Tooltip 
                                            contentStyle={{ backgroundColor: chartColors.bg, borderColor: chartColors.border, color: chartColors.text }}
                                            itemStyle={{ color: chartColors.text }}
                                            labelStyle={{ color: chartColors.text }}
                                        />
                                        <Line type="monotone" dataKey="spo2" stroke="#3b82f6" strokeWidth={2} dot={false} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="flex gap-4">
                                <Button onClick={handleExportCSV} className="flex-1" variant="outline" disabled={dataPoints.length === 0}>Export CSV</Button>
                                <Button variant="destructive" onClick={ble.disconnect} className="flex-1">Disconnect</Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="config" className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Device Settings</CardTitle>
                    <CardDescription>Configure via USB Serial</CardDescription>
                </CardHeader>
                <CardContent>
                     {!serial.isConnected ? (
                        <div className="flex flex-col items-center justify-center h-64 gap-4">
                            <Usb className="w-16 h-16 text-muted-foreground" />
                            <Button onClick={() => serial.connect()}>Connect USB</Button>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div className="grid gap-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="wifi-enabled">Enable WiFi</Label>
                                        <InfoTooltip content="Toggle WiFi connectivity on the device to save power." />
                                    </div>
                                    <Switch id="wifi-enabled" checked={wifiEnabled} onCheckedChange={setWifiEnabled} />
                                </div>
                                {wifiEnabled && (
                                    <>
                                        <div className="grid gap-2">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="ssid">WiFi SSID</Label>
                                                <InfoTooltip content="Name of the WiFi network the device should connect to." />
                                            </div>
                                            <Input id="ssid" value={ssid} onChange={e => setSsid(e.target.value)} placeholder="Network Name" />
                                        </div>
                                        <div className="grid gap-2">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="pass">WiFi Password</Label>
                                                <InfoTooltip content="Password for the WiFi network." />
                                            </div>
                                            <Input id="pass" type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Password" />
                                        </div>
                                    </>
                                )}

                                <div className="pt-4 border-t">
                                    <h3 className="text-sm font-semibold mb-4">Sensor Settings</h3>
                                </div>

                                <div className="grid gap-2">
                                    <div className="flex items-center gap-2">
                                        <Label>Sampling Mode</Label>
                                        <InfoTooltip content="Choose how to define the sampling rate: Frequency (Hz) or Period (ms)." />
                                    </div>
                                    <Select value={sampleMode} onValueChange={(v: "frequency" | "period") => setSampleMode(v)}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select mode" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="frequency">Frequency (Hz)</SelectItem>
                                            <SelectItem value="period">Period (ms)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="rate">Value ({sampleMode === "frequency" ? "Hz" : "ms"})</Label>
                                        <InfoTooltip content="The rate at which the sensor takes readings." />
                                    </div>
                                    <Input id="rate" type="number" value={sampleValue} onChange={e => setSampleValue(e.target.value)} />
                                </div>
                                <div className="grid gap-2">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="beatThres">Beat Detection Threshold</Label>
                                        <InfoTooltip content="IR change needed to detect a heartbeat. Lower = more sensitive, higher = less sensitive. Default: 300" />
                                    </div>
                                    <Input id="beatThres" type="number" value={beatThreshold} onChange={e => setBeatThreshold(e.target.value)} />
                                </div>
                                <div className="grid gap-2">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="avgSize">Heart Rate Averaging</Label>
                                        <InfoTooltip content="Number of heartbeats to average (1-10). Higher = smoother but slower. Default: 4" />
                                    </div>
                                    <Input id="avgSize" type="number" min="1" max="10" value={avgSize} onChange={e => setAvgSize(e.target.value)} />
                                </div>

                                <div className="pt-4 border-t">
                                    <h3 className="text-sm font-semibold mb-4">Power Management</h3>
                                </div>

                                <div className="grid gap-2">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="sleep">Deep Sleep Threshold (Seconds)</Label>
                                        <InfoTooltip content="If the sampling period is longer than this threshold, the device will enter deep sleep between samples to save battery." />
                                    </div>
                                    <Input id="sleep" type="number" value={deepSleepThreshold} onChange={e => setDeepSleepThreshold(e.target.value)} />
                                    <p className="text-xs text-muted-foreground">Device sleeps if sampling period exceeds this value.</p>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="smart">Smart Sampling (Low Battery)</Label>
                                        <InfoTooltip content="Automatically reduces sampling rate to 20Hz when battery is low (<20%) and not charging." />
                                    </div>
                                    <Switch id="smart" checked={smartSampling} onCheckedChange={setSmartSampling} />
                                </div>

                                <div className="pt-4 border-t">
                                    <h3 className="text-sm font-semibold mb-4">Data Management</h3>
                                    <div className="flex gap-4">
                                        <Button onClick={handleDownloadLogs} variant="outline" className="flex-1">
                                            Download Device Logs
                                        </Button>
                                        <Button onClick={handleClearLogs} variant="destructive" className="flex-1">
                                            Clear Device Logs
                                        </Button>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-2">
                                        Download data saved while the device was disconnected from Bluetooth.
                                    </p>
                                </div>
                            </div>
                            <div className="flex gap-4">
                                <Button onClick={handleSaveConfig} className="flex-1">Save Configuration</Button>
                                <Button onClick={handleSyncTimeSerial} variant="secondary" title="Synchronizes the device's internal clock with the browser's time via USB.">Sync Time</Button>
                                <Button variant="outline" onClick={() => serial.disconnect()}>Disconnect</Button>
                            </div>
                            
                            <div className="mt-4 p-4 bg-black text-green-400 font-mono text-xs rounded h-32 overflow-y-auto">
                                {serial.receivedData.map((line, i) => (
                                    <div key={i}>{line}</div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="streaming" className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>OBS Integration</CardTitle>
                    <CardDescription>Sync Heart Rate data to OBS Studio</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-6">
                        {!obs.isConnected ? (
                            <div className="space-y-4">
                                <div className="grid gap-2">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="obs-url">OBS WebSocket URL</Label>
                                        <InfoTooltip content="The address of your OBS WebSocket server. Default is ws://127.0.0.1:4455." />
                                    </div>
                                    <Input id="obs-url" value={obsUrl} onChange={e => setObsUrl(e.target.value)} placeholder="ws://localhost:4455" />
                                    <p className="text-xs text-muted-foreground">
                                        Use <code>ws://localhost:4455</code> if on same PC. <br/>
                                        Use <code>ws://YOUR_PC_IP:4455</code> (e.g. 192.168.1.x) if on mobile.
                                    </p>
                                </div>
                                <div className="grid gap-2">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="obs-pass">Password</Label>
                                        <InfoTooltip content="The password configured in OBS WebSocket settings. Leave empty if authentication is disabled." />
                                    </div>
                                    <Input id="obs-pass" type="password" value={obsPass} onChange={e => setObsPass(e.target.value)} placeholder="OBS WebSocket Password" />
                                </div>
                                {obs.error && <div className="text-red-500 text-sm">{obs.error}</div>}
                                <Button onClick={() => obs.connect(obsUrl, obsPass)} className="w-full">Connect to OBS</Button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 text-green-600 bg-green-100 p-3 rounded-md">
                                    <Video className="w-5 h-5" />
                                    <span className="font-medium">Connected to OBS</span>
                                </div>
                                
                                <div className="grid gap-2">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="obs-source">Target Text Source Name</Label>
                                        <InfoTooltip content="The exact name of the Text (GDI+) source in your OBS scene that you want to update." />
                                    </div>
                                    <Input id="obs-source" value={obsSource} onChange={e => setObsSource(e.target.value)} placeholder="e.g. HR_Text" />
                                    <p className="text-xs text-muted-foreground">Create a "Text (GDI+)" source in OBS with this name.</p>
                                </div>

                                <div className="grid gap-2">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="obs-format">Text Format</Label>
                                        <InfoTooltip content="Template for the text displayed in OBS. Use {hr}, {spo2}, and {batt} as placeholders." />
                                    </div>
                                    <Input id="obs-format" value={obsFormat} onChange={e => setObsFormat(e.target.value)} placeholder="HR: {hr} BPM" />
                                    <p className="text-xs text-muted-foreground">Available placeholders: {'{hr}'}, {'{spo2}'}, {'{batt}'}</p>
                                </div>

                                <div className="flex items-center justify-between p-4 border rounded-lg">
                                    <div className="space-y-0.5">
                                        <div className="flex items-center gap-2">
                                            <Label>Sync Data</Label>
                                            <InfoTooltip content="Enable real-time updates to the OBS text source." />
                                        </div>
                                        <div className="text-sm text-muted-foreground">Automatically update source with live HR</div>
                                    </div>
                                    <Switch checked={obsSync} onCheckedChange={setObsSync} />
                                </div>

                                <Button variant="outline" onClick={() => obs.disconnect()} className="w-full">Disconnect</Button>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
