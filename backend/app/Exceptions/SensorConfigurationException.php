<?php

namespace App\Exceptions;

use RuntimeException;

class SensorConfigurationException extends RuntimeException
{
    /**
     * @param  list<string>  $tipos
     */
    public function __construct(public readonly array $tipos)
    {
        parent::__construct('Cada tipo de medición debe tener exactamente un sensor activo.');
    }
}
