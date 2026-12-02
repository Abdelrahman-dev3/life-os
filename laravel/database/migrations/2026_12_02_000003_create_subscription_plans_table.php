<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subscription_plans', function (Blueprint $table): void {
            $table->id();
            $table->string('key', 16)->unique();
            $table->string('name', 64);
            $table->string('description', 255)->default('');
            $table->unsignedBigInteger('price_minor')->default(0);
            $table->string('currency', 3)->default('SAR');
            $table->unsignedTinyInteger('period_months')->default(1);
            $table->json('features')->nullable();
            $table->unsignedSmallInteger('max_members')->default(1);
            $table->unsignedInteger('max_shared_records')->default(0);
            $table->boolean('active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->index(['active', 'sort_order']);
        });

        $now = now();
        DB::table('subscription_plans')->insert([
            ['key' => 'free', 'name' => 'شخصي', 'description' => 'للبداية الهادئة', 'price_minor' => 0, 'currency' => 'SAR', 'period_months' => 1, 'features' => json_encode(['مهام وأهداف شخصية', 'مجالات الحياة الأساسية', 'تصفية وفرز متقدم']), 'max_members' => 1, 'max_shared_records' => 0, 'active' => true, 'sort_order' => 0, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'pro', 'name' => 'احترافي', 'description' => 'لإيقاع أكثر تخصيصًا', 'price_minor' => (int) config('services.billing.urway.plans.pro', 4900), 'currency' => 'SAR', 'period_months' => 1, 'features' => json_encode(['كل مزايا الشخصي', 'مراجعات وتحليلات أعمق', 'أدوات مساعد LIFE المتقدمة']), 'max_members' => 1, 'max_shared_records' => 0, 'active' => true, 'sort_order' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'team', 'name' => 'فريق', 'description' => 'للمساحات المشتركة', 'price_minor' => (int) config('services.billing.urway.plans.team', 14900), 'currency' => 'SAR', 'period_months' => 1, 'features' => json_encode(['كل مزايا الاحترافي', 'دعوات وأدوار فريق', 'مساحة إدارة وتعاون أوضح']), 'max_members' => 25, 'max_shared_records' => 5000, 'active' => true, 'sort_order' => 2, 'created_at' => $now, 'updated_at' => $now],
        ]);

        Schema::table('billing_transactions', function (Blueprint $table): void {
            $table->unsignedTinyInteger('period_months')->default(1)->after('plan');
        });
    }

    public function down(): void
    {
        Schema::table('billing_transactions', function (Blueprint $table): void {
            $table->dropColumn('period_months');
        });
        Schema::dropIfExists('subscription_plans');
    }
};
