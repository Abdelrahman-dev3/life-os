<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectMilestoneController extends Controller
{
    public function store(Request $request, int $project): JsonResponse
    {
        $data = $request->validate(['title' => ['required', 'string', 'max:255'], 'dueAt' => ['nullable', 'date']]);
        $milestone = $request->user()->projects()->findOrFail($project)->milestones()->create([...$this->columns($data), 'user_id' => $request->user()->id]);

        return $this->created($milestone->id);
    }
}
