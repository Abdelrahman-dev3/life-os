<?php

namespace App\Http\Resources;

use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/**
 * Columns are snake_case; the JSON contract with the Vue client is camelCase.
 * Keys inside JSON columns (tags, metadata) are left untouched.
 */
class CamelCaseResource extends JsonResource
{
    public static $wrap = null;

    private const RAW_KEYS = ['metadata', 'tags'];

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return self::camelize($this->resource instanceof Arrayable ? $this->resource->toArray() : (array) $this->resource);
    }

    /**
     * @param  array<array-key, mixed>  $values
     * @return array<array-key, mixed>
     */
    public static function camelize(array $values): array
    {
        $result = [];

        foreach ($values as $key => $value) {
            $name = is_string($key) ? Str::camel($key) : $key;

            if ($value instanceof Arrayable) {
                $value = $value->toArray();
            }

            $result[$name] = is_array($value) && ! in_array($name, self::RAW_KEYS, true) ? self::camelize($value) : $value;
        }

        return $result;
    }
}
