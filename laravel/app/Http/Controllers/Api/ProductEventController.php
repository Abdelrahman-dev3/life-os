<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LifeRecorder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductEventController extends Controller
{
    public function store(Request $request, LifeRecorder $recorder): JsonResponse
    {
        $data = $request->validate(['eventType' => ['required', 'string', 'between:3,96', 'regex:/^[a-z0-9_]+$/']]);

        return response()->json(['tracked' => $recorder->track($request->user(), $data['eventType'])]);
    }
}
