const brokerUrl = "wss://broker.hivemq.com:8884/mqtt";
const topic = "rafal/robot/status";

const options = {
  clientId: "robot_dashboard_" + Math.random().toString(16).slice(2, 10),
  clean: true,
  connectTimeout: 10000,
  reconnectPeriod: 5000,
};

// Elementy interfejsu
const statusElement = document.getElementById("connection-status");
const indicatorElement = document.getElementById("connection-indicator");
const updateElement = document.getElementById("last-update");

// Aktualizacja statusu połączenia
function setConnectionStatus(status, color) {
  statusElement.textContent = status;
  indicatorElement.style.backgroundColor = color;
  indicatorElement.style.boxShadow = `0 0 8px ${color}`;
}

// Aktualizacja pojedynczej wartości
function updateValue(id, value) {
  const element = document.getElementById(id);

  if (element && value !== undefined && value !== null) {
    element.textContent = value;
  }
}

// Aktualizacja całego dashboardu
function updateDashboard(data) {
  // NAPĘD
  updateValue("speed_kmh", data.drive.speed_kmh);
  updateValue("motor_rpm", data.drive.motor_rpm);
  updateValue("torque_nm", data.drive.torque_nm);
  updateValue("power_kw", data.drive.power_kw);

  // BATERIA
  updateValue("soc_percent", data.battery.soc_percent + "%");
  updateValue("voltage_v", data.battery.voltage_v);
  updateValue("current_a", data.battery.current_a);

  // Pasek SOC
  if (data.battery.soc_percent !== undefined) {
    const soc = Number(data.battery.soc_percent);
    const safeSoc = Math.max(0, Math.min(100, soc));

    document.getElementById("soc-bar").style.width = safeSoc + "%";
  }

  // STEROWANIE I POJAZD
  updateValue("throttle_percent", data.controls.throttle_percent);
  updateValue("brake_percent", data.controls.brake_percent);
  updateValue("distance_km", data.controls.distance_km);

  updateValue(
    "drive_enabled",
    Number(data.controls.drive_enabled) === 1 ? "WŁĄCZONY" : "WYŁĄCZONY",
  );

  // ENERGIA
  updateValue(
    "energy_available",
    Number(data.energy.available) === 1 ? "TAK" : "NIE",
  );

  updateValue(
    "consumption_kwh_per_100km",
    data.energy.consumption_kwh_per_100km,
  );

  // TEMPERATURY
  updateValue("motor_c", data.temperatures.motor_c);
  updateValue("inverter_c", data.temperatures.inverter_c);
  updateValue("external_c", data.temperatures.external_c);
  updateValue("internal_c", data.temperatures.internal_c);

  // Czas ostatniej aktualizacji
  updateElement.textContent = new Date().toLocaleTimeString("pl-PL");
}

// Połączenie z HiveMQ
const client = mqtt.connect(brokerUrl, options);

// Połączono
client.on("connect", function () {
  setConnectionStatus("Połączono z HiveMQ", "#20d49a");

  console.log("Connected to HiveMQ");

  client.subscribe(topic, function (err) {
    if (err) {
      console.error("Subscription error:", err);
    } else {
      console.log("Subscribed to:", topic);
    }
  });
});

// Odebrano wiadomość MQTT
client.on("message", function (receivedTopic, message) {
  if (receivedTopic !== topic) {
    return;
  }

  try {
    const data = JSON.parse(message.toString());

    updateDashboard(data);

    console.log("MQTT telemetry received:", data);
  } catch (error) {
    console.error("JSON processing error:", error);
  }
});

// Rozłączono
client.on("close", function () {
  setConnectionStatus("Rozłączono z HiveMQ", "#e05252");
});

// Utrata połączenia
client.on("offline", function () {
  setConnectionStatus("Brak połączenia", "#e05252");
});

// Ponawianie połączenia
client.on("reconnect", function () {
  setConnectionStatus("Ponawianie połączenia...", "#e5a83b");
});

// Błąd
client.on("error", function (error) {
  console.error("MQTT error:", error);
});
