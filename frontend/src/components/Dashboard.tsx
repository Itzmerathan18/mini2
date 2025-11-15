import React, { useEffect, useState } from "react";
import { SensorReading, AIRecommendation } from "../types/sensors";
import { firebaseService } from "../services/firebaseService";
import { authService } from "../services/authService";

import StatusBar from "./StatusBar";
import SensorMetricsGrid from "./SensorMetricsGrid";
import AITreatmentPanel from "./AITreatmentPanel";
import AnalyticsSection from "./AnalyticsSection";
import SystemStatusPanel from "./SystemStatusPanel";
import CriticalAlertBanner from "./CriticalAlertBanner";

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [selectedDevice, setSelectedDevice] = useState("");
  const [latestReading, setLatestReading] = useState<SensorReading | null>(null);
  const [historicalData, setHistoricalData] = useState<SensorReading[]>([]);
  const [aiRecommendations, setAIRecommendations] = useState<AIRecommendation[]>([]);
  const [loading, setLoading] = useState(true);

  // Prevent auto-injection of corrupt text
  // (VS Code bug / OneDrive sync bug fix)
  const SAFE = () => {};

  useEffect(() => {
    const unsub = authService.onAuthStateChanged((u) => {
      if (!u) {
        window.location.href = "/login";
        return;
      }

      setUser(u);
      loadUserData(u.uid);
    });

    return () => unsub();
  }, []);

  const loadUserData = async (uid: string) => {
    const profile: any = await firebaseService.getUserProfile(uid);

    if (!profile?.devices?.length) return;

    const deviceId = profile.devices[0];
    setSelectedDevice(deviceId);

    // Live sensor reading
    firebaseService.subscribeToSensorData(deviceId, (data) => {
      if (data) setLatestReading(data);
    });

    // Live AI recommendations
    firebaseService.subscribeToAIRecommendations(deviceId, (data) => {
      if (Array.isArray(data) && data.length > 0) {
        setAIRecommendations(data[data.length - 1].recommendations || []);
      }
    });

    // Load history (24 hr)
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    const hist = await firebaseService.getHistoricalData(deviceId, start, end);
    setHistoricalData(hist || []);

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        Loading Dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <StatusBar
        user={user}
        selectedDevice={selectedDevice}
        onLogout={() => authService.logout()}
        systemStatus={null}
      />

      <CriticalAlertBanner
        recommendations={aiRecommendations.filter((x) => x.priority === "critical")}
      />

      <main className="p-6">
        <SensorMetricsGrid
          metrics={
            latestReading
              ? [
                  {
                    name: "TEMPERATURE",
                    value: latestReading.sensors.temperature.toFixed(1),
                    unit: "°C",
                    icon: "🌡️",
                    status: "optimal",
                  },
                  {
                    name: "HUMIDITY",
                    value: latestReading.sensors.humidity.toFixed(0),
                    unit: "%",
                    icon: "💧",
                    status: "optimal",
                  },
                  {
                    name: "MOISTURE",
                    value: latestReading.sensors.moisture.toFixed(0),
                    unit: "%",
                    icon: "🌱",
                    status: "optimal",
                  },
                  {
                    name: "NITROGEN",
                    value: latestReading.sensors.nitrogen.toFixed(0),
                    unit: "mg/kg",
                    icon: "🧪",
                    status: "optimal",
                  },
                  {
                    name: "PHOSPHORUS",
                    value: latestReading.sensors.phosphorus.toFixed(0),
                    unit: "mg/kg",
                    icon: "⚗️",
                    status: "optimal",
                  },
                  {
                    name: "POTASSIUM",
                    value: latestReading.sensors.potassium.toFixed(0),
                    unit: "mg/kg",
                    icon: "🔬",
                    status: "optimal",
                  },
                ]
              : []
          }
        />

        <AITreatmentPanel recommendations={aiRecommendations} />

        <AnalyticsSection
          latestReading={latestReading}
          historicalData={historicalData}
        />

        <SystemStatusPanel selectedDevice={selectedDevice} systemStatus={null} />
      </main>
    </div>
  );
}
