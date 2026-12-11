<?php

namespace Tests\Feature;

use App\Models\Medicion;
use App\Models\RangoAlerta;
use App\Models\Sensor;
use Database\Seeders\CatalogoInicialSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiMedicionesTest extends TestCase
{
    use RefreshDatabase;

    private const DEVICE_TOKEN = 'paec-device-token-for-feature-tests-32chars';

    private const TEST_TOKEN = 'paec-test-token-for-feature-tests-32chars';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.paec.device_token' => self::DEVICE_TOKEN,
            'services.paec.test_token' => self::TEST_TOKEN,
        ]);

        $this->seed(CatalogoInicialSeeder::class);
    }

    public function test_api_status_checks_the_database_connection(): void
    {
        $this->getJson('/api/estado')
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('database', 'connected');

        $this->getJson('/api/status')->assertOk();
    }

    public function test_latest_readings_returns_a_controlled_empty_response(): void
    {
        $this->getJson('/api/mediciones/ultima')
            ->assertOk()
            ->assertJsonPath('message', 'Todavía no hay mediciones registradas.')
            ->assertExactJson([
                'message' => 'Todavía no hay mediciones registradas.',
                'data' => [],
            ]);
    }

    public function test_alerts_endpoint_returns_database_sensors_without_inventing_readings_or_ranges(): void
    {
        $this->getJson('/api/alertas')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.sensor.tipo', 'temperatura')
            ->assertJsonPath('data.0.medicion', null)
            ->assertJsonPath('data.0.rango_alerta', null)
            ->assertJsonPath('data.0.estado', 'rangos_pendientes');

        RangoAlerta::create([
            'sensor_id' => Sensor::where('tipo', 'temperatura')->value('id'),
            'valor_minimo' => 10,
            'valor_maximo' => 30,
            'activo' => false,
        ]);

        $this->getJson('/api/alertas')
            ->assertOk()
            ->assertJsonPath('data.0.estado', 'rango_inactivo');
    }

    public function test_alerts_endpoint_returns_the_latest_measurement_and_configured_range(): void
    {
        $sensor = Sensor::where('tipo', 'temperatura')->firstOrFail();
        $fechaMedicion = now();

        Medicion::create([
            'sensor_id' => $sensor->id,
            'valor' => 25.5,
            'fecha_medicion' => $fechaMedicion,
        ]);

        RangoAlerta::create([
            'sensor_id' => $sensor->id,
            'valor_minimo' => 10,
            'valor_maximo' => 30,
            'margen_advertencia' => 2,
            'activo' => true,
        ]);

        $response = $this->getJson('/api/alertas')
            ->assertOk()
            ->assertJsonPath('data.0.sensor.tipo', 'temperatura')
            ->assertJsonPath('data.0.medicion.valor', '25.5000')
            ->assertJsonPath('data.0.medicion.es_prueba', false)
            ->assertJsonPath('data.0.rango_alerta.valor_minimo', '10.0000')
            ->assertJsonPath('data.0.rango_alerta.valor_maximo', '30.0000')
            ->assertJsonPath('data.0.rango_alerta.activo', true)
            ->assertJsonPath('data.0.estado', 'normal');

        $this->assertSame(
            $fechaMedicion->toIso8601String(),
            $response->json('data.0.medicion.fecha_medicion'),
        );
    }

    public function test_alerts_distinguish_normal_near_limit_out_of_range_and_test_readings(): void
    {
        $fixtures = [
            'temperatura' => [20, 10, 30, 2, false],
            'nivel' => [11, 10, 30, 2, false],
            'flujo' => [31, 10, 30, 2, false],
            'voltaje' => [99, 0, 5, 0.5, true],
        ];

        foreach ($fixtures as $tipo => [$valor, $minimo, $maximo, $margen, $esPrueba]) {
            $sensor = Sensor::where('tipo', $tipo)->firstOrFail();

            Medicion::create([
                'sensor_id' => $sensor->id,
                'valor' => $valor,
                'fecha_medicion' => now(),
                'es_prueba' => $esPrueba,
            ]);

            RangoAlerta::create([
                'sensor_id' => $sensor->id,
                'valor_minimo' => $minimo,
                'valor_maximo' => $maximo,
                'margen_advertencia' => $margen,
                'activo' => true,
            ]);
        }

        $this->getJson('/api/alertas')
            ->assertOk()
            ->assertJsonPath('data.0.estado', 'normal')
            ->assertJsonPath('data.1.estado', 'cercana_al_limite')
            ->assertJsonPath('data.2.estado', 'fuera_de_rango')
            ->assertJsonPath('data.3.estado', 'medicion_de_prueba');
    }

    public function test_alert_range_can_be_created_and_updated_without_accepting_reversed_limits(): void
    {
        $sensor = Sensor::where('tipo', 'temperatura')->firstOrFail();
        $url = "/api/sensores/{$sensor->id}/rango-alerta";
        $payload = [
            'valor_minimo' => 10,
            'valor_maximo' => 30,
            'margen_advertencia' => 2,
            'activo' => true,
        ];

        $this->putJson($url, $payload)
            ->assertCreated()
            ->assertJsonPath('data.rango_alerta.valor_minimo', '10.0000');

        $this->putJson($url, array_merge($payload, [
            'valor_maximo' => 35,
            'margen_advertencia' => null,
        ]))
            ->assertOk()
            ->assertJsonPath('data.rango_alerta.valor_maximo', '35.0000')
            ->assertJsonPath('data.rango_alerta.margen_advertencia', null);

        $this->assertDatabaseCount('rangos_alerta', 1);
        $this->assertDatabaseHas('rangos_alerta', [
            'sensor_id' => $sensor->id,
            'valor_maximo' => 35,
        ]);

        $this->putJson($url, array_merge($payload, ['valor_maximo' => 9]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['valor_maximo']);

        $this->assertDatabaseCount('rangos_alerta', 1);
    }

    public function test_history_accepts_an_individual_date_bound_and_rejects_reversed_periods(): void
    {
        $today = now()->toDateString();
        $tomorrow = now()->addDay()->toDateString();

        $this->getJson('/api/mediciones?incluir_pruebas=false')
            ->assertOk()
            ->assertJsonPath('meta.total', 0);

        $this->getJson("/api/mediciones?fecha_fin={$today}")
            ->assertOk()
            ->assertJsonPath('meta.total', 0);

        $this->getJson("/api/mediciones?fecha_inicio={$tomorrow}&fecha_fin={$today}")
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['fecha_fin']);
    }

    public function test_it_stores_four_measurements_in_one_request(): void
    {
        $this->postWithToken(self::TEST_TOKEN, $this->payload())
            ->assertCreated()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.sensor.tipo', 'temperatura')
            ->assertJsonPath('data.0.es_prueba', true);

        $this->assertDatabaseCount('mediciones', 4);

        foreach (Sensor::TIPOS as $tipo) {
            $this->assertDatabaseHas('mediciones', [
                'sensor_id' => Sensor::where('tipo', $tipo)->value('id'),
                'es_prueba' => true,
            ]);
        }

        $this->getJson('/api/mediciones')
            ->assertOk()
            ->assertJsonPath('meta.total', 0);

        $this->getJson('/api/mediciones?incluir_pruebas=1&tipo=temperatura&per_page=10&page=1')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.es_prueba', true);

        $this->getJson('/api/mediciones/graficas?tipo=temperatura')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson('/api/mediciones/graficas?tipo=temperatura&incluir_pruebas=1')
            ->assertOk()
            ->assertJsonPath('data.0.tipo', 'temperatura')
            ->assertJsonStructure(['data' => [['fecha', 'hora', 'valor']]]);
    }

    public function test_measurement_writes_require_a_configured_device_or_test_token(): void
    {
        $this->postJson('/api/mediciones', $this->payload())
            ->assertUnauthorized();

        $this->postWithToken('invalid-token', $this->payload())
            ->assertUnauthorized();

        $this->assertDatabaseCount('mediciones', 0);

        config([
            'services.paec.device_token' => null,
            'services.paec.test_token' => null,
        ]);

        $this->postWithToken(self::DEVICE_TOKEN, $this->payload())
            ->assertStatus(503);

        $this->assertDatabaseCount('mediciones', 0);
    }

    public function test_device_token_can_write_real_measurements_without_a_test_token_configured(): void
    {
        config(['services.paec.test_token' => null]);

        $this->postWithToken(self::DEVICE_TOKEN, $this->payload())
            ->assertCreated()
            ->assertJsonPath('data.0.es_prueba', false);

        $this->assertDatabaseCount('mediciones', 4);
    }

    public function test_device_cannot_choose_the_test_classification(): void
    {
        $this->postWithToken(
            self::DEVICE_TOKEN,
            $this->payload(['es_prueba' => true]),
        )
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['es_prueba']);

        $this->assertDatabaseCount('mediciones', 0);
    }

    public function test_invalid_measurements_are_rejected_without_partial_writes(): void
    {
        $invalidPayload = $this->payload();
        $invalidPayload['flujo'] = 'no-numérico';

        $this->postWithToken(self::DEVICE_TOKEN, $invalidPayload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['flujo']);

        $this->assertDatabaseCount('mediciones', 0);
    }

    public function test_missing_sensor_configuration_does_not_store_partial_measurements(): void
    {
        Sensor::where('tipo', 'flujo')->firstOrFail()->delete();

        $this->postWithToken(self::DEVICE_TOKEN, $this->payload())
            ->assertStatus(503)
            ->assertJsonPath('errors.sensores.0', 'flujo');

        $this->assertDatabaseCount('mediciones', 0);
    }

    public function test_latest_history_statistics_and_chart_endpoints_return_measurements(): void
    {
        $this->postWithToken(self::DEVICE_TOKEN, $this->payload())
            ->assertCreated()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.es_prueba', false);

        $this->getJson('/api/mediciones/ultima')
            ->assertOk()
            ->assertJsonCount(4, 'data');

        $sensor = Sensor::where('tipo', 'temperatura')->firstOrFail();

        $this->getJson("/api/sensores/{$sensor->id}/ultima")
            ->assertOk()
            ->assertJsonPath('data.sensor.tipo', 'temperatura');

        $this->getJson("/api/sensores/{$sensor->id}/historial?per_page=10")
            ->assertOk()
            ->assertJsonPath('meta.total', 1);

        $today = now()->toDateString();

        $this->getJson("/api/mediciones?tipo=temperatura&fecha_inicio={$today}&fecha_fin={$today}&per_page=10&page=1")
            ->assertOk()
            ->assertJsonPath('meta.total', 1);

        $this->getJson('/api/mediciones/estadisticas')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.total', 1);

        $this->getJson('/api/mediciones/estadisticas?tipo=temperatura')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.sensor.tipo', 'temperatura');

        $this->getJson('/api/mediciones/graficas?tipo=temperatura')
            ->assertOk()
            ->assertJsonPath('tipo', 'temperatura')
            ->assertJsonPath('sensor.unidad', '°C')
            ->assertJsonCount(1, 'data');

        $this->getJson('/api/mediciones?per_page=501')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page']);
    }

    public function test_chart_endpoint_filters_an_exact_datetime_period(): void
    {
        $sensor = Sensor::where('tipo', 'temperatura')->firstOrFail();

        Medicion::create([
            'sensor_id' => $sensor->id,
            'valor' => 18.5,
            'fecha_medicion' => now()->subHours(25),
        ]);
        Medicion::create([
            'sensor_id' => $sensor->id,
            'valor' => 19.5,
            'fecha_medicion' => now()->subHours(2),
        ]);

        $query = http_build_query([
            'tipo' => 'temperatura',
            'fecha_inicio' => now()->subHours(6)->toIso8601String(),
            'fecha_fin' => now()->toIso8601String(),
        ]);

        $this->getJson("/api/mediciones/graficas?{$query}")
            ->assertOk()
            ->assertJsonPath('sensor.nombre', $sensor->nombre)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.valor', '19.5000');
    }

    public function test_cors_preflight_allows_the_configured_react_origin(): void
    {
        $this->call('OPTIONS', '/api/mediciones', [], [], [], [
            'HTTP_ORIGIN' => 'http://localhost:5173',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');

        $sensor = Sensor::where('tipo', 'temperatura')->firstOrFail();

        $this->call('OPTIONS', "/api/sensores/{$sensor->id}/rango-alerta", [], [], [], [
            'HTTP_ORIGIN' => 'http://localhost:5173',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'PUT',
        ])
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    }

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'temperatura' => 25.5,
            'nivel' => 70,
            'flujo' => 2.5,
            'voltaje' => 5.2,
        ], $overrides);
    }

    private function postWithToken(string $token, array $payload)
    {
        return $this->withToken($token)->postJson('/api/mediciones', $payload);
    }
}
