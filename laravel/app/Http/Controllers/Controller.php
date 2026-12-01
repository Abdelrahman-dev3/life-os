<?php

namespace App\Http\Controllers;

use App\Http\Resources\CamelCaseResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

abstract class Controller
{
    /**
     * Turn validated camelCase input into column values.
     *
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    protected function columns(array $validated): array
    {
        $columns = [];

        foreach ($validated as $key => $value) {
            $column = Str::snake($key);

            if (is_string($value) && preg_match('/(_at|_date)$/', $column)) {
                $value = Carbon::parse($value)->utc();
            }

            if (is_string($value) && in_array($column, ['title', 'name'], true)) {
                $value = Str::squish($value);
            }

            $columns[$column] = $value;
        }

        return $columns;
    }

    protected function created(int $id): JsonResponse
    {
        return response()->json(['id' => $id], 201);
    }

    protected function json(mixed $data): JsonResponse
    {
        return (new CamelCaseResource($data))->response();
    }
}
