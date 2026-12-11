<?php

namespace App\Http\Requests;

use App\Models\Sensor;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class ConsultaMedicionesRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        foreach (['incluir_pruebas', 'es_prueba'] as $field) {
            $value = $this->input($field);

            if (is_string($value) && in_array(strtolower($value), ['true', 'false'], true)) {
                $this->merge([$field => strtolower($value) === 'true']);
            }
        }
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'fecha_inicio' => ['sometimes', 'date'],
            'fecha_fin' => ['sometimes', 'date'],
            'tipo' => ['sometimes', 'string', Rule::in(Sensor::TIPOS)],
            'page' => ['sometimes', 'integer', 'min:1'],
            'incluir_pruebas' => ['sometimes', 'boolean'],
            // Legacy query names remain supported by the existing endpoints.
            'desde' => ['sometimes', 'date'],
            'hasta' => ['sometimes', 'date'],
            'es_prueba' => ['sometimes', 'boolean'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:500'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $filters = $this->all();
            $inicioKey = array_key_exists('fecha_inicio', $filters) ? 'fecha_inicio' : 'desde';
            $finKey = array_key_exists('fecha_fin', $filters) ? 'fecha_fin' : 'hasta';
            $inicio = $filters[$inicioKey] ?? null;
            $fin = $filters[$finKey] ?? null;

            if (
                $inicio === null
                || $fin === null
                || $validator->errors()->has($inicioKey)
                || $validator->errors()->has($finKey)
            ) {
                return;
            }

            if (Carbon::parse($fin)->lt(Carbon::parse($inicio))) {
                $validator->errors()->add($finKey, 'La fecha final debe ser igual o posterior a la inicial.');
            }
        });
    }

    public function aplicarFiltros(Builder $query, bool $excluirPruebasPorDefecto = true): Builder
    {
        $filters = $this->validated();
        $fechaInicio = $filters['fecha_inicio'] ?? $filters['desde'] ?? null;
        $fechaFin = $filters['fecha_fin'] ?? $filters['hasta'] ?? null;

        if ($fechaInicio !== null) {
            $query->where(
                'fecha_medicion',
                '>=',
                Carbon::parse($fechaInicio)->setTimezone(config('app.timezone')),
            );
        }

        if ($fechaFin !== null) {
            $hasta = Carbon::parse($fechaFin)->setTimezone(config('app.timezone'));

            if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaFin) === 1) {
                $hasta->endOfDay();
            }

            $query->where('fecha_medicion', '<=', $hasta);
        }

        if (isset($filters['tipo'])) {
            $query->whereHas('sensor', fn (Builder $sensorQuery): Builder => $sensorQuery
                ->where('tipo', $filters['tipo']));
        }

        if (array_key_exists('es_prueba', $filters)) {
            $query->where('es_prueba', $filters['es_prueba']);
        } elseif (
            $excluirPruebasPorDefecto
            && ! ($filters['incluir_pruebas'] ?? false)
        ) {
            $query->where('es_prueba', false);
        }

        return $query;
    }
}
