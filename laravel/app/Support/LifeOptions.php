<?php

namespace App\Support;

/**
 * Allowed values shared by validation, the assistant and the example library.
 */
final class LifeOptions
{
    public const MODULES = ['planning', 'religion', 'health', 'learning', 'culture', 'relationships', 'projects', 'finance', 'volunteer', 'journal', 'ideas', 'articles', 'achievements', 'legacy'];

    public const EXAMPLE_SECTIONS = [...self::MODULES, 'tasks'];

    public const TASK_AREAS = ['focus', 'spirituality', 'personal', ...self::MODULES];

    public const TASK_STATUSES = ['pending', 'in_progress', 'review', 'completed'];

    public const CADENCES = ['daily', 'weekly', 'monthly', 'custom'];

    public const PRIORITIES = ['low', 'medium', 'high'];

    public const LIFE_AREAS = ['health', 'spirituality', 'finance', 'learning'];

    public const ENTRY_STATUSES = ['planned', 'active', 'completed', 'archived'];

    public const HORIZONS = ['weekly', 'monthly', 'yearly', 'three_year', 'five_year', 'ten_year'];

    public const PLAN_STATUSES = ['active', 'paused', 'completed', 'archived'];

    public const PROJECT_STATUSES = ['new', 'in_progress', 'review', 'done', 'cancelled'];

    public const ASSISTANT_ACTIONS = ['create_task', 'change_task_status', 'create_goal', 'create_life_entry', 'create_plan', 'create_project', 'open_analytics_export', 'none'];

    public const SUPPORT_STATUSES = ['open', 'in_progress', 'resolved'];

    /** Client route of a module; two of them do not match their key. */
    public static function modulePath(string $module): string
    {
        return match ($module) {
            'planning' => '/plan',
            'legacy' => '/will',
            default => "/{$module}",
        };
    }
}
