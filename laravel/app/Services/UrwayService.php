<?php

namespace App\Services;

use App\Models\BillingTransaction;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class UrwayService
{
    /** @return array{targetUrl: string, paymentId: string} */
    public function createPayment(BillingTransaction $transaction): array
    {
        $amount = number_format($transaction->amount_minor / 100, 2, '.', '');
        $terminal = (string) config('services.billing.urway.terminal_id');
        $password = (string) config('services.billing.urway.password');
        $key = (string) config('services.billing.urway.merchant_key');
        $hash = hash('sha256', implode('|', [$transaction->track_id, $terminal, $password, $key, $amount, $transaction->currency]));

        $response = Http::asJson()->timeout(15)->post(config('services.billing.urway.endpoint'), [
            'trackid' => $transaction->track_id,
            'terminalId' => $terminal,
            'customerEmail' => $transaction->user->email,
            'action' => '1',
            'merchantIp' => config('services.billing.urway.merchant_ip') ?: request()->ip(),
            'country' => config('services.billing.urway.country'),
            'currency' => $transaction->currency,
            'amount' => $amount,
            'password' => $password,
            'requestHash' => $hash,
            'udf1' => (string) $transaction->workspace_id,
            'udf2' => route('api.subscription.urway-return'),
            'udf3' => app()->getLocale() === 'ar' ? 'ar' : null,
            'udf4' => null,
            'udf5' => null,
        ])->throw();

        $data = $response->json();
        $targetUrl = $data['targetUrl'] ?? null;
        $paymentId = $data['payid'] ?? null;
        if (! is_string($targetUrl) || ! is_string($paymentId) || ! str_starts_with($targetUrl, 'https://')) {
            throw new RuntimeException('URWAY did not return a valid hosted payment URL.');
        }
        $host = parse_url($targetUrl, PHP_URL_HOST);
        if (! is_string($host) || ! (str_ends_with($host, '.urway-tech.com') || str_ends_with($host, '.urway.sa'))) {
            throw new RuntimeException('URWAY returned a payment URL outside its trusted domains.');
        }

        $transaction->update(['gateway_target_url' => $targetUrl, 'gateway_payment_id' => $paymentId]);

        return ['targetUrl' => $targetUrl, 'paymentId' => $paymentId];
    }

    public function verifyReturn(BillingTransaction $transaction, array $callback): bool
    {
        $tranId = (string) ($callback['TranId'] ?? '');
        $responseCode = (string) ($callback['ResponseCode'] ?? '');
        $amount = (string) ($callback['amount'] ?? '');
        $responseHash = (string) ($callback['responseHash'] ?? '');
        $merchantKey = (string) config('services.billing.urway.merchant_key');
        $expectedHash = hash('sha256', implode('|', [$tranId, $merchantKey, $responseCode, $amount]));

        if ($tranId === '' || ! hash_equals($expectedHash, $responseHash) || ($callback['TrackId'] ?? null) !== $transaction->track_id || ($callback['Result'] ?? null) !== 'Successful') {
            return false;
        }

        $expectedAmount = number_format($transaction->amount_minor / 100, 2, '.', '');
        if (number_format((float) $amount, 2, '.', '') !== $expectedAmount || $responseCode !== '000') {
            return false;
        }

        $terminal = (string) config('services.billing.urway.terminal_id');
        $password = (string) config('services.billing.urway.password');
        $inquiryHash = hash('sha256', implode('|', [$transaction->track_id, $terminal, $password, $merchantKey, $expectedAmount, $transaction->currency]));
        $inquiryResponse = Http::asJson()->timeout(15)->post(config('services.billing.urway.inquiry_endpoint'), [
            'trackid' => $transaction->track_id,
            'terminalId' => $terminal,
            'action' => '10',
            'merchantIp' => config('services.billing.urway.merchant_ip') ?: request()->ip(),
            'password' => $password,
            'currency' => $transaction->currency,
            'transid' => $tranId,
            'amount' => $expectedAmount,
            'requestHash' => $inquiryHash,
        ])->throw();
        $inquiry = $inquiryResponse->json();

        return ($inquiry['responseCode'] ?? null) === '000' && ($inquiry['result'] ?? null) === 'Successful';
    }
}
