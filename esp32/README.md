# PAEC — firmware ESP32 (plantilla)

Esta plantilla prepara la comunicación HTTP con Laravel, pero **no está lista para el hardware**: los modelos de sensores, pines, conexiones y calibraciones aún no se conocen. Las funciones `leerTemperaturaAgua`, `leerNivelAgua`, `leerFlujoAgua` y `leerVoltajeGenerado` devuelven `NAN`; por tanto, el sketch no envía lecturas hasta que se implementen con el hardware real.

## Configuración local

1. Copia `secrets.example.h` como `secrets.h`. El archivo local `secrets.h` está excluido de Git.
2. Completa SSID y contraseña Wi-Fi solo en ese archivo local. No compartas ni subas esos valores.
3. En Windows ejecuta `ipconfig` y toma la IPv4 del adaptador Wi-Fi de la computadora que ejecuta Laravel.
4. Configura `PAEC_API_BASE_URL` como `http://<IPv4-privada>:8000`, sin `/api` al final. No uses `localhost` ni `127.0.0.1`.
5. Configura `PAEC_DEVICE_TOKEN` con el mismo valor local de `PAEC_DEVICE_API_TOKEN` en `backend/.env`. Si vas a habilitar pruebas manuales, configura además un token distinto en `PAEC_TEST_API_TOKEN`. Genera los tokens, por ejemplo con `php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"`; no pegues los valores en este repositorio.
6. Copia `backend/.env.example` a `.env` solo si aún no existe y configura los dos tokens en el `.env` local. Reinicia Laravel después de cambiar la configuración.
7. Inicia Laravel en la interfaz privada de la computadora: `php artisan serve --host <IPv4-privada> --port 8000`. Autoriza TCP 8000 en Firewall únicamente para el perfil Privado y la red local si es necesario. No desactives Firewall ni abras el puerto en el router.
8. Reemplaza cada función de lectura solo después de confirmar el modelo del sensor, conexión y procedimiento de calibración. Configura `PAEC_SEND_INTERVAL_MS` conforme a la frecuencia segura del hardware.

El ESP32 envía un único JSON con `temperatura`, `nivel`, `flujo` y `voltaje`, junto con `Authorization: Bearer <token>`. No envía `es_prueba`: Laravel identifica el token del dispositivo como medición real y el token separado de pruebas como medición de prueba.

## Prueba controlada

No ejecutes un POST de prueba sin autorización explícita: cada POST válido inserta cuatro registros. Una vez autorizada la prueba, usa Thunder Client con el token `PAEC_TEST_API_TOKEN` y un cuerpo JSON de prueba, sin `es_prueba`; el backend asignará `true`. Verifica después la respuesta 201, historial con pruebas incluidas y gráficas con el filtro de pruebas. No uses el token de pruebas en el firmware.

El transporte HTTP sin TLS solo debe usarse dentro de una red privada confiable. No expongas Laravel a Internet. Para una red no confiable, configura HTTPS y revisa autenticación adicional antes de desplegar.
