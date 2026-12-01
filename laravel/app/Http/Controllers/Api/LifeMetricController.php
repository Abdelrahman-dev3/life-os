<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LifeRecorder;
use App\Support\LifeOptions;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class LifeMetricController extends Controller
{
    public function update(Request $request, string $area, LifeRecorder $recorder): Response
    {
        abort_unless(in_array($area, LifeOptions::LIFE_AREAS, true), 404);
        $data = $request->validate(['progress' => ['required', 'integer', 'between:0,100'], 'summary' => ['nullable', 'string', 'max:255']]);

        $request->user()->lifeMetrics()->updateOrCreate(['area' => $area], ['progress' => $data['progress'], 'summary' => $data['summary'] ?? null]);
        $recorder->log($request->user(), $area, "Updated {$area} progress to {$data['progress']}%");

        return response()->noContent();
    }
}
