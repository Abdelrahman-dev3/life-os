<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('workspaces', function (Blueprint $table): void {
            $table->timestamp('plan_expires_at')->nullable();
        });

        Schema::create('billing_transactions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('track_id', 64)->unique();
            $table->string('gateway_payment_id', 128)->nullable();
            $table->text('gateway_target_url')->nullable();
            $table->string('gateway_transaction_id', 128)->nullable()->index();
            $table->string('plan', 16);
            $table->unsignedBigInteger('amount_minor');
            $table->string('currency', 3);
            $table->string('status', 24)->default('pending')->index();
            $table->json('gateway_response')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
            $table->index(['workspace_id', 'status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('billing_transactions');
        Schema::table('workspaces', function (Blueprint $table): void {
            $table->dropColumn('plan_expires_at');
        });
    }
};
