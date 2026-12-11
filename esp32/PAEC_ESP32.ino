#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClient.h>
#include <math.h>
#include <string.h>

#include "secrets.h"

struct Lecturas {
  float temperatura;
  float nivel;
  float flujo;
  float voltaje;
};

float leerTemperaturaAgua() {
  return NAN;
}

float leerNivelAgua() {
  return NAN;
}

float leerFlujoAgua() {
  return NAN;
}

float leerVoltajeGenerado() {
  return NAN;
}

bool configuracionLista() {
  if (
    strlen(PAEC_WIFI_SSID) == 0 ||
    strlen(PAEC_WIFI_PASSWORD) == 0 ||
    strlen(PAEC_API_BASE_URL) == 0 ||
    strlen(PAEC_DEVICE_TOKEN) < 32
  ) {
    Serial.println("Falta configurar Wi-Fi, URL privada o token del dispositivo.");
    return false;
  }

  String baseUrl = PAEC_API_BASE_URL;
  if (
    baseUrl.indexOf("localhost") >= 0 ||
    baseUrl.indexOf("127.0.0.1") >= 0
  ) {
    Serial.println("La URL del servidor debe usar la IPv4 privada de la computadora.");
    return false;
  }

  return true;
}

bool conectarWiFi() {
  if (WiFi.status() == WL_CONNECTED) {
    return true;
  }

  Serial.print("Conectando a Wi-Fi");
  WiFi.mode(WIFI_STA);
  WiFi.begin(PAEC_WIFI_SSID, PAEC_WIFI_PASSWORD);

  const unsigned long inicio = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - inicio < PAEC_WIFI_TIMEOUT_MS) {
    delay(250);
    Serial.print(".");
  }

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("\nNo se pudo conectar a Wi-Fi.");
    return false;
  }

  Serial.println("\nWi-Fi conectado.");
  Serial.print("IP del ESP32: ");
  Serial.println(WiFi.localIP());
  return true;
}

bool leerSensores(Lecturas& lecturas) {
  lecturas.temperatura = leerTemperaturaAgua();
  lecturas.nivel = leerNivelAgua();
  lecturas.flujo = leerFlujoAgua();
  lecturas.voltaje = leerVoltajeGenerado();

  if (
    !isfinite(lecturas.temperatura) ||
    !isfinite(lecturas.nivel) ||
    !isfinite(lecturas.flujo) ||
    !isfinite(lecturas.voltaje)
  ) {
    Serial.println("Lecturas de hardware pendientes; no se envió ninguna medición.");
    return false;
  }

  return true;
}

bool enviarMediciones(const Lecturas& lecturas) {
  WiFiClient client;
  HTTPClient http;

  String baseUrl = PAEC_API_BASE_URL;
  while (baseUrl.endsWith("/")) {
    baseUrl.remove(baseUrl.length() - 1);
  }
  const String endpoint = baseUrl + "/api/mediciones";

  if (!http.begin(client, endpoint)) {
    Serial.println("No se pudo iniciar la solicitud HTTP.");
    return false;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("Accept", "application/json");
  http.addHeader("Authorization", String("Bearer ") + PAEC_DEVICE_TOKEN);

  String json = "{";
  json += "\"temperatura\":" + String(lecturas.temperatura, 4) + ",";
  json += "\"nivel\":" + String(lecturas.nivel, 4) + ",";
  json += "\"flujo\":" + String(lecturas.flujo, 4) + ",";
  json += "\"voltaje\":" + String(lecturas.voltaje, 4);
  json += "}";

  Serial.println("Enviando las cuatro lecturas...");
  const int status = http.POST(json);

  if (status > 0) {
    Serial.printf("Respuesta HTTP: %d\n", status);
    Serial.println(http.getString());
  } else {
    Serial.printf("Falló el envío HTTP: %s\n", http.errorToString(status).c_str());
  }

  http.end();
  return status == HTTP_CODE_CREATED;
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("PAEC ESP32: envío de mediciones reales.");
}

void loop() {
  static unsigned long ultimoIntento = 0;
  const unsigned long ahora = millis();

  if (ahora - ultimoIntento < PAEC_SEND_INTERVAL_MS) {
    return;
  }
  ultimoIntento = ahora;

  if (!configuracionLista() || !conectarWiFi()) {
    return;
  }

  Lecturas lecturas;
  if (!leerSensores(lecturas)) {
    return;
  }

  if (enviarMediciones(lecturas)) {
    Serial.println("Envío aceptado por Laravel.");
  } else {
    Serial.println("Envío no confirmado; revise la respuesta anterior.");
  }
}
