<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpsertRangoAlertaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'valor_minimo' => [
                'required',
                'numeric',
                'decimal:0,4',
                'between:-99999999.9999,99999999.9999',
            ],
            'valor_maximo' => [
                'required',
                'numeric',
                'decimal:0,4',
                'gte:valor_minimo',
                'between:-99999999.9999,99999999.9999',
            ],
            'margen_advertencia' => [
                'nullable',
                'numeric',
                'decimal:0,4',
                'min:0',
                'max:99999999.9999',
            ],
            'activo' => ['required', 'boolean'],
        ];
    }
}
