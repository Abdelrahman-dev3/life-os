<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('tasks', 'recurring_parent_id')) {
            Schema::table('tasks', function (Blueprint $table): void {
                $table->foreignId('recurring_parent_id')->nullable()->constrained('tasks')->nullOnDelete();
                $table->unique('recurring_parent_id');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('tasks', 'recurring_parent_id')) {
            Schema::table('tasks', function (Blueprint $table): void {
                $table->dropUnique(['recurring_parent_id']);
                $table->dropConstrainedForeignId('recurring_parent_id');
            });
        }
    }
};
