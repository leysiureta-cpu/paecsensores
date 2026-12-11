# Informe de pruebas finales — PAEC

**Fecha de ejecución:** 9 de diciembre de 2026  
**Entorno:** Laravel 13, PHP 8.5, React/Vite, MariaDB 10.11.19  
**Base utilizada:** `senhidrogen` (no se creó ni se eliminó ninguna base)

## Arquitectura verificada

El ESP32 enviará un objeto JSON a Laravel mediante `POST /api/mediciones`. Laravel valida los cuatro valores y los guarda en una transacción, relacionados con su sensor en MySQL. La API ofrece lecturas actuales, historial, estadísticas, series para gráficas y estados de alerta. React consulta esos endpoints mediante Axios; las lecturas actuales se actualizan periódicamente y las gráficas se consultan al aplicar su periodo.

La integración desde el ESP32 físico no se pudo comprobar porque no había un dispositivo conectado. La ruta Laravel → MySQL → API → React sí se verificó con un lote identificado como prueba.

## Base de datos

Las cuatro migraciones del proyecto aparecen ejecutadas. `SHOW FULL TABLES` y `information_schema` confirmaron cinco tablas en total: `unidades`, `sensores`, `mediciones`, `rangos_alerta` y `migrations`.

| Tabla | Filas al finalizar |
| --- | ---: |
| `unidades` | 4 |
| `sensores` | 4 |
| `mediciones` | 4 |
| `rangos_alerta` | 0 |
| `migrations` | 4 |

Las cuatro mediciones se insertaron en una sola petición autorizada, una por tipo de sensor, con el mismo timestamp y `es_prueba=true`. Sus valores son exclusivamente de prueba; no son lecturas del ESP32 ni límites físicos. Se conservaron en la base según lo acordado. Las cuatro filas enlazan con sensores y unidades; no se encontraron sensores huérfanos ni duplicados por sensor, fecha y estado de prueba.

## API y rutas

| Método y ruta | Propósito |
| --- | --- |
| `GET /api/estado` | Estado de Laravel y conexión a MySQL. |
| `GET /api/mediciones/ultima` | Última lectura por sensor activo. |
| `GET /api/mediciones` | Historial paginado; acepta fechas, tipo e inclusión de pruebas. |
| `GET /api/mediciones/estadisticas` | Mínimo, máximo, promedio y cantidad por sensor. |
| `GET /api/mediciones/graficas` | Datos cronológicos, filtrables por tipo y periodo. |
| `POST /api/mediciones` | Inserta las cuatro variables en una transacción. |
| `GET /api/alertas` | Lecturas actuales, rangos configurados y estado evaluado. |
| `PUT /api/sensores/{sensor}/rango-alerta` | Crea o actualiza el rango del sensor. |

Las pruebas confirmaron que los endpoints de historial, estadísticas y gráficas excluyen mediciones de prueba por defecto y las incluyen cuando se solicita. Una fecha inválida responde `422`; un cuerpo vacío también respondió `422` y el número de filas siguió en cuatro. La suite automatizada verifica además el rechazo de valores no numéricos sin escrituras parciales y el `201` del flujo de creación.

## Frontend, gráficas y alertas

- Se cargaron las rutas Monitoreo, Historial, Estadísticas y Alertas.
- El dashboard mostró las cuatro lecturas, marcadas claramente como **Prueba**, y el estado de API/MySQL conectado.
- El historial vacío se mostró sin datos antes de la inserción. Tras activarse «Incluir pruebas», mostró una fila con los cuatro valores y el indicador de prueba.
- Las gráficas no mostraron mediciones mientras la opción de pruebas estaba desactivada. Al activarla y consultar el periodo, aparecieron las cuatro series con leyenda diferenciada para pruebas.
- No existen rangos configurados. Alertas mostró «Rangos pendientes de configuración»; no se guardaron límites inventados. Las pruebas automatizadas cubren estados normal, cercano, fuera de rango y medición de prueba usando su base aislada.
- A 390 px de ancho, el documento ocupó 375 px de contenido sin desbordamiento horizontal (`scrollWidth=clientWidth=375`).
- Se detuvo temporalmente el servidor Laravel para probar la caída de API: la interfaz mostró «No se pudo conectar con la API. Comprueba que Laravel esté en ejecución». Después se reinició el servidor y se confirmó de nuevo la conexión a MySQL.

## Matriz de resultados

| Prueba | Resultado | Estado | Observaciones |
| --- | --- | --- | --- |
| Conexión y esquema MySQL | Base `senhidrogen`, cuatro migraciones y cinco tablas verificadas | PASS | Consulta directa a `information_schema` y `SHOW FULL TABLES`. |
| Relaciones, unidades y timestamps | Cuatro filas relacionadas; cero huérfanas | PASS | Unidades y fecha almacenadas se comprobaron en MySQL. |
| Duplicados | Ningún grupo duplicado por sensor/fecha/estado | PASS | El lote contiene una fila por sensor. |
| Estado y CORS | `200`, `database=connected`; origen Vite permitido | PASS | `GET /api/estado` se envió desde Thunder Client. |
| Últimas lecturas | Respuesta vacía controlada antes de la inserción; cuatro lecturas después | PASS | La respuesta vacía y el estado se probaron en Thunder Client; la consulta posterior se verificó contra la API. |
| Historial y filtros | Vacío por defecto; cuatro filas con `incluir_pruebas=true`; cero sin incluir pruebas | PASS | GET vacío probado en Thunder Client; consultas por fecha verificadas con HTTP. |
| Estadísticas | Cuatro sensores y agregados al incluir las pruebas | PASS | Probado contra MySQL; las pruebas automatizadas cubren filtros y forma de respuesta. |
| Gráficas | Cuatro puntos al incluir pruebas; sin puntos por defecto | PASS | API y renderizado de Recharts verificados. |
| POST transaccional | Cuatro filas de prueba guardadas | PASS | Una única petición válida autorizada; el cuerpo no se pudo enviar mediante la herramienta Thunder Client disponible, así que se usó PowerShell. La suite automatizada comprueba el `201`. |
| Validación de solicitudes | `422` para fecha inválida y cuerpo vacío; no hubo escrituras parciales | PASS | Validación numérica y transacción también cubiertas por PHPUnit. |
| Navegación y estados frontend | Cuatro rutas; estados vacío, con datos, prueba y alerta pendiente | PASS | CORS y carga real desde Laravel/MySQL confirmadas en navegador. |
| API no disponible | Mensaje visible de conexión y recuperación tras reiniciar Laravel | PASS | Se detuvo únicamente el servidor iniciado para esta QA. |
| Base de datos desconectada | No simulada | PENDIENTE | No se detuvo MariaDB para evitar afectar otros procesos. |
| Integración ESP32 físico | No ejecutada | PENDIENTE | No había dispositivo conectado. |
| Límites físicos reales | Pendientes de configuración | PENDIENTE | El equipo debe proporcionar los límites aprobados. |
| Build, lint y dependencias | `npm run lint`, `npm run build`, `npm ls`, `composer validate` y Pint pasaron | PASS | Build Vite generado correctamente. |
| Tests Laravel | 15 pruebas y 113 aserciones pasaron | PASS | La suite usa SQLite en memoria; no sustituye las verificaciones directas de MySQL indicadas arriba. |

## Herramientas y observaciones

- Thunder Client ejecutó correctamente `GET /api/estado`, `GET /api/mediciones/ultima` sin datos y `GET /api/mediciones` sin datos. Después, la integración devolvió `No handler for SEND_REQUEST` al intentar requests con parámetros; además, la herramienta `openRequest` disponible no permite configurar un cuerpo JSON. Por eso las consultas restantes se contrastaron con HTTP y Laravel, y el único POST válido se envió con PowerShell. No se repitió el POST.
- `php artisan db:show --counts` informó `Tables: 34` y terminó con un error porque falta la extensión PHP `intl`. Ese resumen no coincide con los dos recuentos SQL directos, que dieron cinco tablas; se tomó como referencia el resultado SQL. El error afecta ese comando de diagnóstico, no las rutas ni las pruebas.
- El log conserva errores de pruebas anteriores durante el desarrollo. La suite actual pasó y las solicitudes de esta revisión no produjeron una excepción de escritura.
- Los endpoints de escritura aún no tienen autenticación. Deben mantenerse en una red confiable hasta añadir control de acceso.
