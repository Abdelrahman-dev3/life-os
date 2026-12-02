<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\AssistantController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ExampleController;
use App\Http\Controllers\Api\GoalController;
use App\Http\Controllers\Api\InvitationController;
use App\Http\Controllers\Api\LifeEntryController;
use App\Http\Controllers\Api\LifeMetricController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PasswordResetController;
use App\Http\Controllers\Api\PlanController;
use App\Http\Controllers\Api\PlanGoalController;
use App\Http\Controllers\Api\PreferenceController;
use App\Http\Controllers\Api\PrivacyController;
use App\Http\Controllers\Api\ProductEventController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\ProjectMilestoneController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\SupportRequestController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\TeamController;
use App\Http\Controllers\Api\WorkspaceRecordController;
use Illuminate\Support\Facades\Route;

Route::pattern('task', '[0-9]+');

Route::get('auth/me', [AuthController::class, 'me'])->name('auth.me');
Route::post('auth/register', [AuthController::class, 'register'])->middleware('throttle:account')->name('auth.register');
Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:login')->name('auth.login');
Route::post('auth/forgot-password', [PasswordResetController::class, 'store'])->middleware('throttle:account')->name('password.email');
Route::post('auth/reset-password', [PasswordResetController::class, 'update'])->middleware('throttle:account')->name('password.update');
Route::match(['get', 'post'], 'subscription/urway/return', [SubscriptionController::class, 'urwayReturn'])->name('subscription.urway-return');

Route::middleware('auth')->group(function (): void {
    Route::post('auth/logout', [AuthController::class, 'logout'])->name('auth.logout');

    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('analytics', AnalyticsController::class)->name('analytics');

    Route::apiResource('goals', GoalController::class)->only(['store', 'update'])->whereNumber('goal');
    Route::put('metrics/{area}', [LifeMetricController::class, 'update'])->name('metrics.update');
    Route::apiResource('tasks', TaskController::class)->except('show');

    Route::get('life/summary', [LifeEntryController::class, 'summary'])->name('life.summary');
    Route::apiResource('life', LifeEntryController::class)->except('show')->parameters(['life' => 'entry'])->whereNumber('entry');

    Route::apiResource('plans', PlanController::class)->except('show')->whereNumber('plan');
    Route::post('plans/{plan}/goals', [PlanGoalController::class, 'store'])->whereNumber('plan')->name('plans.goals.store');
    Route::patch('plan-goals/{goal}', [PlanGoalController::class, 'update'])->whereNumber('goal')->name('plan-goals.update');

    Route::apiResource('projects', ProjectController::class)->except('show')->whereNumber('project');
    Route::post('projects/{project}/milestones', [ProjectMilestoneController::class, 'store'])->whereNumber('project')->name('projects.milestones.store');

    Route::get('workspace/entitlements', [WorkspaceRecordController::class, 'entitlements'])->name('workspace.entitlements');
    Route::get('workspace/records', [WorkspaceRecordController::class, 'index'])->name('workspace.records.index');
    Route::post('workspace/records', [WorkspaceRecordController::class, 'store'])->name('workspace.records.store');
    Route::patch('workspace/records/{record}', [WorkspaceRecordController::class, 'update'])->whereNumber('record')->name('workspace.records.update');

    Route::get('team', [TeamController::class, 'show'])->name('team.show');
    Route::patch('team/members/{member}', [TeamController::class, 'updateMember'])->whereNumber('member')->name('team.members.update');
    Route::post('team/invitations', [InvitationController::class, 'store'])->name('team.invitations.store');
    Route::post('team/invitations/accept', [InvitationController::class, 'accept'])->name('team.invitations.accept');
    Route::delete('team/invitations/{invitation}', [InvitationController::class, 'destroy'])->whereNumber('invitation')->name('team.invitations.destroy');

    Route::get('subscription', [SubscriptionController::class, 'show'])->name('subscription.show');
    Route::put('subscription/demo', [SubscriptionController::class, 'updateDemo'])->name('subscription.demo');
    Route::post('subscription/checkout', [SubscriptionController::class, 'checkout'])->name('subscription.checkout');

    Route::get('preferences', [PreferenceController::class, 'show'])->name('preferences.show');
    Route::patch('preferences', [PreferenceController::class, 'update'])->name('preferences.update');
    Route::get('privacy/export', [PrivacyController::class, 'export'])->name('privacy.export');
    Route::post('privacy/requests', [PrivacyController::class, 'store'])->name('privacy.requests.store');
    Route::post('product-events', [ProductEventController::class, 'store'])->name('product-events.store');

    Route::post('assistant/plan', [AssistantController::class, 'plan'])->middleware('throttle:assistant')->name('assistant.plan');
    Route::post('assistant/execute', [AssistantController::class, 'execute'])->middleware('throttle:assistant')->name('assistant.execute');

    Route::get('notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');
    Route::post('notifications/{notification}/read', [NotificationController::class, 'markRead'])->whereNumber('notification')->name('notifications.read');

    Route::get('examples', [ExampleController::class, 'show'])->name('examples.show');
    Route::post('examples', [ExampleController::class, 'storeAll'])->name('examples.store-all');
    Route::post('examples/{section}', [ExampleController::class, 'store'])->name('examples.store');
    Route::delete('examples/{section}', [ExampleController::class, 'destroy'])->name('examples.destroy');

    Route::apiResource('support', SupportRequestController::class)->only(['index', 'store']);

    Route::middleware('admin')->prefix('admin')->name('admin.')->group(function (): void {
        Route::get('plans', [AdminController::class, 'plans'])->name('plans.index');
        Route::post('plans', [AdminController::class, 'storePlan'])->name('plans.store');
        Route::patch('plans/{subscriptionPlan}', [AdminController::class, 'updatePlan'])->whereNumber('subscriptionPlan')->name('plans.update');
        Route::get('overview', [AdminController::class, 'overview'])->name('overview');
        Route::get('operations', [AdminController::class, 'operations'])->name('operations');
        Route::get('support', [AdminController::class, 'support'])->name('support');
        Route::patch('support/{supportRequest}', [AdminController::class, 'updateSupport'])->whereNumber('supportRequest')->name('support.update');
        Route::get('audit', [AdminController::class, 'audit'])->name('audit');
    });
});
