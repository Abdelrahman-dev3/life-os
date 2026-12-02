<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('billing_transactions', 'gateway_payment_id')) {
            Schema::table('billing_transactions', function (Blueprint $table): void {
                $table->string('gateway_payment_id', 128)->nullable()->after('track_id');
                $table->text('gateway_target_url')->nullable()->after('gateway_payment_id');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('billing_transactions', 'gateway_payment_id')) {
            Schema::table('billing_transactions', function (Blueprint $table): void {
                $table->dropColumn(['gateway_payment_id', 'gateway_target_url']);
            });
        }
    }
};
