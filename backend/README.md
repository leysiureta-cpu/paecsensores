<p align="center"><a href="https://laravel.com" target="_blank"><img src="https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg" width="400" alt="Laravel Logo"></a></p>

<p align="center">
<a href="https://github.com/laravel/framework/actions"><img src="https://github.com/laravel/framework/workflows/tests/badge.svg" alt="Build Status"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/dt/laravel/framework" alt="Total Downloads"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/v/laravel/framework" alt="Latest Stable Version"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/l/laravel/framework" alt="License"></a>
</p>

# API Backend PAEC

La API utiliza la base de datos MySQL existente `senhidrogen`. Configura la conexión en `.env` y no publiques credenciales. Ajusta `CORS_ALLOWED_ORIGINS` al origen de React (Vite local usa `http://localhost:5173`).

## Rutas

| Método | Ruta | Función |
| --- | --- | --- |
| `GET` | `/api/estado` | Estado de Laravel y conexión a MySQL. `/api/status` se conserva como alias. |
| `POST` | `/api/mediciones` | Guarda las cuatro variables en una transacción. |
| `GET` | `/api/mediciones/ultima` | Última lectura por sensor activo; si no hay lecturas, responde con mensaje y `data: []`. |
| `GET` | `/api/mediciones` | Historial paginado. |
| `GET` | `/api/mediciones/estadisticas` | Mínimo, máximo, promedio y cantidad por sensor. |
| `GET` | `/api/mediciones/graficas` | Puntos cronológicos; `tipo` selecciona una variable y admite periodos ISO con hora. |
| `GET` | `/api/alertas` | Catálogo de sensores activos, última lectura, rango configurado y estado evaluado. |
| `PUT` | `/api/sensores/{sensor}/rango-alerta` | Crea o actualiza el rango del sensor; valida mínimo, máximo, margen y estado activo. |
| `GET` | `/api/sensores/{sensor}/ultima` | Última lectura por ID de sensor. |
| `GET` | `/api/sensores/{sensor}/historial` | Historial por ID de sensor (ruta anterior conservada). |

El POST requiere valores numéricos `temperatura`, `nivel`, `flujo` y `voltaje`. Se registra la hora del servidor para las cuatro lecturas. La precisión permitida corresponde a `DECIMAL(12,4)`; no se han definido límites físicos. `es_prueba` no se acepta en el JSON: Laravel asigna `false` al token del dispositivo y `true` a un token de pruebas distinto.

Toda solicitud POST debe incluir `Authorization: Bearer <token>`. Configura `PAEC_DEVICE_API_TOKEN` en el `.env` local con un secreto de al menos 32 caracteres; el archivo `.env.example` no contiene secretos. `PAEC_TEST_API_TOKEN` es opcional y habilita las pruebas manuales; si se configura, debe ser distinto y tener al menos 32 caracteres. Si falta el token del dispositivo o la configuración es inválida, el POST responde `503`; sin token o con uno incorrecto responde `401`. Si se incluye `es_prueba` en el cuerpo, responde `422`.

Historial, estadísticas y gráficas aceptan `fecha_inicio` y `fecha_fin`. En gráficas se admiten fechas con hora ISO para periodos móviles exactos, además de fechas simples; si `fecha_fin` contiene solo una fecha, se incluye el día completo. El historial además acepta `tipo`, `page`, `per_page` e `incluir_pruebas`; las gráficas aceptan `tipo`, `per_page` e `incluir_pruebas`; estadísticas aceptan `tipo` e `incluir_pruebas`. Las mediciones de prueba se excluyen por defecto en estos endpoints; usa `incluir_pruebas=true` para incluirlas. Historial y gráficas permiten `per_page` de 1 a 500; gráficas usa 200 por defecto. Un tipo permitido es `temperatura`, `nivel`, `flujo` o `voltaje`.

`GET /api/alertas` informa los estados `normal`, `cercana_al_limite`, `fuera_de_rango`, `rangos_pendientes`, `sin_lectura` o `medicion_de_prueba`. El margen amarillo se activa solo cuando existe un margen positivo configurado. No se asignan límites automáticamente.

Para configurar un límite, la interfaz Alertas envía `PUT /api/sensores/{sensor}/rango-alerta` con `valor_minimo`, `valor_maximo`, `margen_advertencia` (puede ser `null`) y `activo`. Laravel valida precisión de hasta cuatro decimales y exige que el máximo no sea menor al mínimo. El endpoint inserta o actualiza la fila del sensor en `rangos_alerta`; no requiere migraciones. Esta ruta aún no está autenticada, por lo que debe limitarse a una red confiable.

## Ejemplos para Thunder Client

Para Thunder Client local usa `http://127.0.0.1:8000` como URL base. Esa dirección solo funciona en la misma computadora; un ESP32 debe usar la IPv4 privada de la computadora.

**Estado de conexión**

```http
GET http://127.0.0.1:8000/api/estado
Accept: application/json
```

**Última lectura**

```http
GET http://127.0.0.1:8000/api/mediciones/ultima
Accept: application/json
```

Si la base no tiene mediciones, la respuesta real es:

```json
{
  "message": "Todavía no hay mediciones registradas.",
  "data": []
}
```

**Historial**, **historial por fechas** y **estadísticas**

```http
GET http://127.0.0.1:8000/api/mediciones?tipo=temperatura&page=1&per_page=20
GET http://127.0.0.1:8000/api/mediciones?fecha_inicio=2026-12-01&fecha_fin=2026-12-09&incluir_pruebas=false
GET http://127.0.0.1:8000/api/mediciones/estadisticas?fecha_inicio=2026-12-01&fecha_fin=2026-12-09
Accept: application/json
```

**Gráficas** (omite `tipo` para consultar todas las variables; los periodos pueden incluir hora):

```http
GET http://127.0.0.1:8000/api/mediciones/graficas?tipo=voltaje&fecha_inicio=2026-12-01&fecha_fin=2026-12-09
Accept: application/json
```

**Alertas y límites**

```http
GET http://127.0.0.1:8000/api/alertas
PUT http://127.0.0.1:8000/api/sensores/{sensor}/rango-alerta
Content-Type: application/json
Accept: application/json
```

El cuerpo de `PUT` requiere los valores confirmados por el equipo para `valor_minimo` y `valor_maximo`, junto con `margen_advertencia` y `activo`. No se incluyen valores de ejemplo porque los límites físicos del proyecto siguen pendientes.

Con una base vacía, la respuesta observada para una variable es:

```json
{
  "tipo": "temperatura",
  "sensor": {
    "nombre": "Temperatura del agua",
    "unidad": "°C"
  },
  "data": []
}
```

**Envío de mediciones** (valores ilustrativos únicamente; no son mediciones reales ni rangos de referencia):

```http
POST http://127.0.0.1:8000/api/mediciones
Authorization: Bearer {{PAEC_TEST_API_TOKEN}}
Content-Type: application/json
Accept: application/json

{
  "temperatura": 25.5,
  "nivel": 70,
  "flujo": 2.5,
  "voltaje": 5.2
}
```

El ejemplo requiere autorización explícita antes de enviarlo porque crea cuatro filas en MySQL. Usa el token de pruebas únicamente para datos simulados: Laravel los marca como `es_prueba=true` en el servidor. El token del dispositivo marca siempre `es_prueba=false`. La validación devuelve `422`; sensores activos mal configurados devuelven `503`. CORS no reemplaza autenticación.

Para el ESP32, copia `../esp32/secrets.example.h` a `../esp32/secrets.h` y completa allí las credenciales locales, la IPv4 privada del servidor y el token del dispositivo; `secrets.h` está excluido por el `.gitignore` de esa carpeta. No uses `localhost` ni `127.0.0.1` en la placa. Identifica la IPv4 con `ipconfig` y ejecuta Laravel ligado a esa interfaz privada, por ejemplo `php artisan serve --host <IPv4-privada> --port 8000`. Si Windows Firewall bloquea la conexión, permite TCP 8000 solo en el perfil Privado y alcance de red local. No desactives Firewall ni configures reenvío de puertos. El endpoint de rangos `PUT /api/sensores/{sensor}/rango-alerta` sigue sin autenticación; mantenlo limitado a la computadora/red confiable hasta definir su control de acceso.

Ejecuta las pruebas con `php artisan test`.

## About Laravel

Laravel is a web application framework with expressive, elegant syntax. We believe development must be an enjoyable and creative experience to be truly fulfilling. Laravel takes the pain out of development by easing common tasks used in many web projects, such as:

- [Simple, fast routing engine](https://laravel.com/docs/routing).
- [Powerful dependency injection container](https://laravel.com/docs/container).
- Multiple back-ends for [session](https://laravel.com/docs/session) and [cache](https://laravel.com/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/docs/eloquent).
- Database agnostic [schema migrations](https://laravel.com/docs/migrations).
- [Robust background job processing](https://laravel.com/docs/queues).
- [Real-time event broadcasting](https://laravel.com/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel has the most extensive and thorough [documentation](https://laravel.com/docs) and video tutorial library of all modern web application frameworks, making it a breeze to get started with the framework.

In addition, [Laracasts](https://laracasts.com) contains thousands of video tutorials on a range of topics including Laravel, modern PHP, unit testing, and JavaScript. Boost your skills by digging into our comprehensive video library.

You can also watch bite-sized lessons with real-world projects on [Laravel Learn](https://laravel.com/learn), where you will be guided through building a Laravel application from scratch while learning PHP fundamentals.

## Agentic Development

Laravel's predictable structure and conventions make it ideal for AI coding agents like Claude Code, Cursor, and GitHub Copilot. Install [Laravel Boost](https://laravel.com/docs/ai) to supercharge your AI workflow:

```bash
composer require laravel/boost --dev

php artisan boost:install
```

Boost provides your agent 15+ tools and skills that help agents build Laravel applications while following best practices.

## Contributing

Thank you for considering contributing to the Laravel framework! The contribution guide can be found in the [Laravel documentation](https://laravel.com/docs/contributions).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

The Laravel framework is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
