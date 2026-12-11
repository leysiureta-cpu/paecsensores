<?php

use App\Http\Controllers\Api\AlertaController;
use App\Http\Controllers\Api\EstadisticaController;
use App\Http\Controllers\Api\EstadoApiController;
use App\Http\Controllers\Api\GraficaController;
use App\Http\Controllers\Api\MedicionController;
use App\Http\Controllers\Api\RangoAlertaController;
use App\Http\Middleware\AuthenticatePaecMeasurementWriter;
use App\Models\Sensor;
use Illuminate\Support\Facades\Route;

Route::get('/status', EstadoApiController::class);
Route::get('/estado', EstadoApiController::class);

Route::post('/mediciones', [MedicionController::class, 'store'])
    ->middleware(AuthenticatePaecMeasurementWriter::class);
Route::get('/mediciones', [MedicionController::class, 'historialGlobal']);
Route::get('/mediciones/ultima', [MedicionController::class, 'ultimaPorSensor']);
Route::get('/mediciones/estadisticas', EstadisticaController::class);
Route::get('/mediciones/graficas', [GraficaController::class, 'index']);
Route::get('/alertas', AlertaController::class);
Route::put('/sensores/{sensor}/rango-alerta', [RangoAlertaController::class, 'update']);
Route::get('/sensores/{sensor}/ultima', [MedicionController::class, 'ultimaDeSensor']);
Route::get('/sensores/{sensor}/historial', [MedicionController::class, 'historial']);

Route::get('/estadisticas', EstadisticaController::class);
Route::get('/graficas/{tipo}', [GraficaController::class, 'porTipo'])
    ->whereIn('tipo', Sensor::TIPOS);
