<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PreferenceController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return $this->json($request->user()->preferences());
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'analyticsConsent' => ['sometimes', 'boolean'],
            'productEmailConsent' => ['sometimes', 'boolean'],
            'onboardingCompleted' => ['sometimes', 'boolean'],
            'weeklyReviewDismissed' => ['sometimes', 'boolean'],
        ]);
        $preferences = $request->user()->preferences();
        $preferences->fill(array_filter([
            'analytics_consent' => $data['analyticsConsent'] ?? null,
            'product_email_consent' => $data['productEmailConsent'] ?? null,
            'onboarding_completed_at' => ($data['onboardingCompleted'] ?? false) ? now() : null,
            'weekly_review_dismissed_at' => ($data['weeklyReviewDismissed'] ?? false) ? now() : null,
        ], fn (mixed $value): bool => $value !== null))->save();

        return $this->json($preferences);
    }
}
