<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreMedicionesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $valorRules = [
            'required',
            'numeric',
            'decimal:0,4',
            'between:-99999999.9999,99999999.9999',
        ];

        return [
            'temperatura' => $valorRules,
            'nivel' => $valorRules,
            'flujo' => $valorRules,
            'voltaje' => $valorRules,
            'es_prueba' => ['missing'],
        ];
    }
}
