<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BillingTransaction;
use App\Models\SubscriptionPlan;
use App\Models\WorkspaceMember;
use App\Services\UrwayService;
use App\Services\WorkspaceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SubscriptionController extends Controller
{
    public function __construct(private WorkspaceService $workspaces) {}

    public function show(Request $request): JsonResponse
    {
        return response()->json($this->subscription($this->workspaces->membership($request->user())));
    }

    public function updateDemo(Request $request): JsonResponse
    {
        $data = $request->validate(['plan' => ['required', 'string', Rule::exists('subscription_plans', 'key')->where('active', true)]]);
        $membership = $this->workspaces->membership($request->user());
        abort_unless($membership->role === 'owner', 403);
        abort_unless(config('services.billing.demo'), 403);

        $previousPlan = $membership->workspace->plan;
        $membership->workspace->update([...$data, 'plan_expires_at' => null]);
        $this->workspaces->audit($membership->workspace, $request->user(), 'subscription_plan_changed', ['fromPlan' => $previousPlan, 'toPlan' => $data['plan'], 'mode' => 'demo']);

        return response()->json($this->subscription($membership));
    }

    public function checkout(Request $request, UrwayService $urway): JsonResponse
    {
        $data = $request->validate(['plan' => ['required', 'string', Rule::exists('subscription_plans', 'key')->where('active', true)]]);
        $membership = $this->workspaces->membership($request->user());
        abort_unless($membership->role === 'owner', 403);
        $subscriptionPlan = SubscriptionPlan::where('key', $data['plan'])->where('active', true)->firstOrFail();
        $amountMinor = $subscriptionPlan->price_minor;

        if (config('services.billing.demo') || ! config('services.billing.urway.enabled') || ! config('services.billing.urway.terminal_id') || ! config('services.billing.urway.password') || ! config('services.billing.urway.merchant_key') || $amountMinor < 1) {
            return response()->json(['ready' => false, 'message' => 'بوابة يورباي ليست مفعلة أو بيانات التاجر والأسعار ناقصة.']);
        }

        $transaction = BillingTransaction::create([
            'workspace_id' => $membership->workspace_id,
            'user_id' => $request->user()->id,
            'track_id' => (string) Str::uuid(),
            'plan' => $subscriptionPlan->key,
            'period_months' => $subscriptionPlan->period_months,
            'amount_minor' => $amountMinor,
            'currency' => $subscriptionPlan->currency,
            'status' => 'pending',
        ]);

        try {
            $payment = $urway->createPayment($transaction);
        } catch (\Throwable $exception) {
            report($exception);
            $transaction->update(['status' => 'failed']);

            return response()->json(['ready' => false, 'message' => 'تعذر إنشاء جلسة الدفع، حاول مرة أخرى.'], 502);
        }

        return response()->json(['ready' => true, 'redirectUrl' => route('billing.urway-redirect', ['trackId' => $transaction->track_id])]);
    }

    public function redirectToUrway(string $trackId)
    {
        $transaction = BillingTransaction::where('track_id', $trackId)->where('status', 'pending')->firstOrFail();
        abort_unless($transaction->gateway_target_url && $transaction->gateway_payment_id, 404);

        $paymentUrl = $transaction->gateway_target_url.'?paymentid='.urlencode($transaction->gateway_payment_id);

        return response()->view('urway-redirect', [
            'paymentUrl' => $paymentUrl,
            'cspNonce' => request()->attributes->get('csp_nonce'),
        ]);
    }

    public function urwayReturn(Request $request, UrwayService $urway): RedirectResponse
    {
        $callback = $request->all();
        $storedCallback = array_intersect_key($callback, array_flip([
            'TrackId', 'TranId', 'ResponseCode', 'Result', 'amount',
        ]));
        $trackId = $callback['TrackId'] ?? null;
        $transaction = is_string($trackId) ? BillingTransaction::where('track_id', $trackId)->first() : null;
        if (! $transaction) {
            return redirect('/billing?payment=invalid');
        }

        if ($transaction->status === 'pending' && $urway->verifyReturn($transaction, $callback)) {
            DB::transaction(function () use ($transaction, $callback, $storedCallback): void {
                $locked = BillingTransaction::whereKey($transaction->id)->lockForUpdate()->firstOrFail();
                if ($locked->status !== 'pending') {
                    return;
                }

                $locked->update([
                    'status' => 'paid',
                    'gateway_transaction_id' => (string) ($callback['TranId'] ?? ''),
                    'gateway_response' => $storedCallback,
                    'verified_at' => now(),
                ]);
                $workspace = $locked->workspace()->lockForUpdate()->firstOrFail();
                $periodStart = $workspace->plan_expires_at?->isFuture() ? $workspace->plan_expires_at : now();
                $workspace->update(['plan' => $locked->plan, 'plan_expires_at' => $periodStart->copy()->addMonths($locked->period_months)]);
            });
        } elseif ($transaction->status === 'pending') {
            $transaction->update(['status' => 'failed', 'gateway_response' => $storedCallback]);
        }

        return redirect('/billing?payment='.($transaction->fresh()->status === 'paid' ? 'success' : 'failed'));
    }

    /** @return array<string, mixed> */
    private function subscription(WorkspaceMember $membership): array
    {
        $workspace = $membership->workspace;
        $plan = $workspace->plan_expires_at && $workspace->plan_expires_at->isPast() ? 'free' : $workspace->plan;
        $plans = SubscriptionPlan::where('active', true)->orWhere('key', $plan)->orderBy('sort_order')->orderBy('id')->get();

        return [
            'workspaceId' => $membership->workspace_id,
            'plan' => $plan,
            'planExpiresAt' => $workspace->plan_expires_at,
            'plans' => $plans,
            'checkoutAvailable' => ! config('services.billing.demo') && config('services.billing.urway.enabled'),
            'mode' => config('services.billing.demo') ? 'demo' : (config('services.billing.urway.enabled') ? 'urway' : 'manual'),
        ];
    }
}
