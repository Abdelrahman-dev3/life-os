<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('personal_projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('code', 48)->nullable();
            $table->text('description')->nullable();
            $table->string('status', 24)->default('new');
            $table->unsignedTinyInteger('progress')->default(0);
            $table->timestamp('planned_start_at')->nullable();
            $table->timestamp('planned_end_at')->nullable();
            $table->unsignedBigInteger('budget_cents')->nullable();
            $table->string('example_source_id', 220)->nullable();
            $table->timestamps();
            $table->index(['user_id', 'status', 'updated_at']);
        });

        Schema::create('project_milestones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained('personal_projects')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('status', 24)->default('planned');
            $table->timestamp('due_at')->nullable();
            $table->timestamps();
            $table->index(['project_id', 'status', 'due_at']);
        });

        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('category', 32)->default('focus');
            $table->string('priority', 16)->default('medium');
            $table->string('status', 24)->default('pending');
            $table->string('cadence', 16)->default('daily');
            $table->unsignedInteger('board_position')->default(0);
            $table->foreignId('project_id')->nullable()->constrained('personal_projects')->nullOnDelete();
            $table->foreignId('recurring_parent_id')->nullable()->constrained('tasks')->nullOnDelete();
            $table->string('example_source_id', 220)->nullable();
            $table->timestamp('due_at')->nullable();
            $table->boolean('completed')->default(false);
            $table->timestamps();
            $table->index(['user_id', 'completed']);
            $table->index(['user_id', 'status', 'board_position']);
            $table->unique('recurring_parent_id');
        });

        Schema::create('goals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('area', 32)->default('personal');
            $table->unsignedTinyInteger('progress')->default(0);
            $table->timestamp('target_date')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'updated_at']);
        });

        Schema::create('life_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('horizon', 24);
            $table->string('status', 24)->default('active');
            $table->unsignedTinyInteger('progress')->default(0);
            $table->timestamp('start_at')->nullable();
            $table->timestamp('target_at')->nullable();
            $table->string('example_source_id', 220)->nullable();
            $table->timestamps();
            $table->index(['user_id', 'horizon', 'status']);
        });

        Schema::create('plan_goals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('plan_id')->constrained('life_plans')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('area', 64)->default('personal');
            $table->unsignedTinyInteger('progress')->default(0);
            $table->timestamp('target_at')->nullable();
            $table->timestamps();
        });

        Schema::create('life_metrics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('area', 32);
            $table->unsignedTinyInteger('progress')->default(0);
            $table->string('summary')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'area']);
        });

        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('area', 32);
            $table->string('title', 320);
            $table->timestamp('created_at')->useCurrent();
            $table->index(['user_id', 'created_at']);
        });

        Schema::create('life_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('module', 32);
            $table->string('kind', 64)->default('entry');
            $table->string('category', 64)->default('general');
            $table->string('cadence', 16)->default('custom');
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('status', 24)->default('active');
            $table->string('priority', 16)->default('medium');
            $table->unsignedTinyInteger('progress')->default(0);
            $table->integer('value')->nullable();
            $table->integer('target_value')->nullable();
            $table->bigInteger('amount_cents')->nullable();
            $table->json('tags')->nullable();
            $table->boolean('is_private')->default(false);
            $table->string('example_source_id', 220)->nullable();
            $table->timestamp('occurred_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'module', 'status']);
            $table->index(['user_id', 'occurred_at']);
        });

        Schema::create('user_example_states', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('module', 32);
            $table->timestamp('created_at')->useCurrent();
            $table->unique(['user_id', 'module']);
        });

        Schema::create('workspaces', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 280);
            $table->string('plan', 16)->default('free');
            $table->string('stripe_customer_id')->nullable();
            $table->string('stripe_subscription_id')->nullable();
            $table->timestamps();
        });

        Schema::create('workspace_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('role', 16)->default('viewer');
            $table->timestamps();
            $table->unique(['workspace_id', 'user_id']);
        });

        Schema::create('workspace_invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->string('email')->index();
            $table->string('role', 16)->default('viewer');
            $table->string('token', 96)->unique();
            $table->string('status', 16)->default('pending');
            $table->foreignId('invited_by')->constrained('users')->cascadeOnDelete();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
            $table->index(['workspace_id', 'status']);
        });

        Schema::create('workspace_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('type', 16)->default('task');
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('status', 24)->default('planned');
            $table->string('priority', 16)->default('medium');
            $table->timestamp('due_at')->nullable();
            $table->timestamps();
            $table->index(['workspace_id', 'status', 'updated_at']);
        });

        Schema::create('workspace_record_activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('record_id')->constrained('workspace_records')->cascadeOnDelete();
            $table->foreignId('actor_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('action', 24);
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['workspace_id', 'created_at']);
        });

        Schema::create('user_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->boolean('analytics_consent')->default(false);
            $table->boolean('product_email_consent')->default(false);
            $table->timestamp('onboarding_completed_at')->nullable();
            $table->timestamp('weekly_review_dismissed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('privacy_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 16);
            $table->string('status', 16)->default('pending');
            $table->timestamp('requested_at')->useCurrent();
            $table->timestamp('processed_at')->nullable();
            $table->index(['user_id', 'status']);
        });

        Schema::create('support_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('subject', 180);
            $table->text('message');
            $table->string('status', 16)->default('open');
            $table->timestamps();
            $table->index(['status', 'updated_at']);
        });

        Schema::create('user_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 16)->default('system');
            $table->string('title', 180);
            $table->string('message', 600);
            $table->string('route')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('read_at')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['user_id', 'read_at', 'created_at']);
        });

        Schema::create('product_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('event_type', 96);
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['event_type', 'created_at']);
        });

        Schema::create('audit_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('target_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('event_type', 48);
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['workspace_id', 'created_at']);
        });
    }

    public function down(): void
    {
        foreach ([
            'audit_events', 'product_events', 'user_notifications', 'support_requests', 'privacy_requests',
            'user_preferences', 'workspace_record_activities', 'workspace_records', 'workspace_invitations',
            'workspace_members', 'workspaces', 'user_example_states', 'life_entries', 'activity_logs',
            'life_metrics', 'plan_goals', 'life_plans', 'goals', 'tasks', 'project_milestones', 'personal_projects',
        ] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
