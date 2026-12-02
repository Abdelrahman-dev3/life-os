<?php

namespace App\Services;

use App\Models\User;
use App\Support\LifeOptions;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

/**
 * Interprets one command into a plan; nothing runs until the user confirms it.
 */
class AssistantService
{
    private const SYSTEM_PROMPT = 'أنت محلل أوامر LIFE OS. حوّل أمر المستخدم وحده إلى إجراء واحد فقط من المخطط. لا تنفذ شيئًا، ولا تختر أو تخمّن معرفات عناصر أو محتوى من النظام. لا تطلب أو تكشف بيانات خاصة. عند أمر غير واضح استخدم none واشرح باختصار بالعربية. لا تستخدم أي معلومة غير موجودة في الأمر. حقول العنوان والوصف يجب أن تكون نصوصًا آمنة؛ استخدم سلسلة فارغة عند عدم وجودها. لتغيير الحالة لا تقبل إلا taskId رقمي صريح مذكور في الأمر، وإلا اختر none.';

    public function __construct(private LifeRecorder $recorder) {}

    /** @return array<string, array<int, mixed>> */
    public static function planRules(): array
    {
        return [
            'action' => ['required', Rule::in(LifeOptions::ASSISTANT_ACTIONS)],
            'reply' => ['present', 'nullable', 'string', 'max:1000'],
            'title' => ['present', 'nullable', 'string', 'max:255'],
            'description' => ['present', 'nullable', 'string', 'max:5000'],
            'category' => ['required', Rule::in(LifeOptions::TASK_AREAS)],
            'status' => ['required', Rule::in(LifeOptions::TASK_STATUSES)],
            'taskId' => ['required', 'integer', 'min:0'],
            'module' => ['required', Rule::in([...LifeOptions::MODULES, 'none'])],
            'horizon' => ['required', Rule::in([...LifeOptions::HORIZONS, 'none'])],
            'cadence' => ['required', Rule::in(LifeOptions::CADENCES)],
        ];
    }

    /** @return array<string, mixed> */
    public function interpret(string $command): array
    {
        $config = config('services.assistant');
        abort_unless(filled($config['key']), 503, 'مساعد LIFE غير مفعّل بعد. أضف AI_API_KEY في ملف ‎.env لتشغيله.');

        try {
            $content = Http::withToken($config['key'])->connectTimeout(5)->timeout(40)
                ->post(rtrim($config['url'], '/').'/chat/completions', [
                    'model' => $config['model'],
                    'messages' => [
                        ['role' => 'system', 'content' => self::SYSTEM_PROMPT],
                        ['role' => 'user', 'content' => $command],
                    ],
                    'response_format' => ['type' => 'json_schema', 'json_schema' => ['name' => 'life_os_command', 'strict' => true, 'schema' => $this->schema()]],
                ])->throw()->json('choices.0.message.content');
        } catch (RequestException $exception) {
            $status = $exception->response->status();
            $providerError = $exception->response->json('error');
            Log::warning('LIFE Assistant provider rejected the request.', [
                'http_status' => $status,
                'provider_error_code' => is_array($providerError) ? ($providerError['code'] ?? null) : null,
                'provider_error_type' => is_array($providerError) ? ($providerError['type'] ?? null) : null,
                'model' => $config['model'],
                'endpoint' => parse_url($config['url'], PHP_URL_HOST),
            ]);

            $message = match ($status) {
                400 => 'رفض مزود المساعد صيغة الطلب. راجع النموذج وإعدادات API.',
                401, 403 => 'تعذر تصريح المساعد. تحقق من AI_API_KEY وصلاحياته.',
                404 => 'لم يُعثر على النموذج أو مسار API. راجع AI_MODEL وAI_API_URL.',
                429 => 'تجاوز مزود المساعد حد الاستخدام. تحقق من الرصيد والحدود.',
                default => 'مزود المساعد لا يستجيب الآن. حاول مرة أخرى.',
            };

            abort(502, $message);
        } catch (ConnectionException $exception) {
            Log::warning('LIFE Assistant provider could not be reached.', [
                'error' => $exception::class,
                'model' => $config['model'],
                'endpoint' => parse_url($config['url'], PHP_URL_HOST),
            ]);
            abort(502, 'تعذر الاتصال بمزود المساعد. تحقق من الشبكة وحاول مرة أخرى.');
        }

        $plan = is_string($content) ? json_decode($content, true) : null;
        $validator = Validator::make(is_array($plan) ? $plan : [], self::planRules());
        abort_if($validator->fails(), 502, 'تعذر التحقق من خطة الأمر بأمان.');

        return $validator->validated();
    }

    /**
     * @param  array<string, mixed>  $plan
     * @return array{action: string, route: ?string, message: string}
     */
    public function execute(User $user, array $plan): array
    {
        $title = trim((string) $plan['title']);
        $description = $plan['description'] ?: null;
        $needsTitle = in_array($plan['action'], ['create_task', 'create_goal', 'create_life_entry', 'create_plan', 'create_project'], true);
        abort_if($needsTitle && $title === '', 422, 'يحتاج هذا الإجراء إلى عنوان واضح.');

        switch ($plan['action']) {
            case 'create_task':
                $this->recorder->createTask($user, ['title' => $title, 'description' => $description, 'category' => $plan['category'], 'priority' => 'medium', 'status' => $plan['status'], 'cadence' => $plan['cadence']]);

                return $this->result($plan, '/tasks', 'تمت إضافة المهمة إلى لوحة المهام.');
            case 'change_task_status':
                abort_unless($plan['taskId'], 422, 'اذكر رقم المهمة بوضوح لتغيير حالتها، مثل: غيّر حالة المهمة رقم 12 إلى مكتملة.');
                $this->recorder->updateTask($user, $user->tasks()->findOrFail($plan['taskId']), ['status' => $plan['status']]);

                return $this->result($plan, '/tasks', 'تم تحديث حالة المهمة.');
            case 'create_goal':
                $this->recorder->createGoal($user, ['title' => $title, 'area' => in_array($plan['category'], LifeOptions::LIFE_AREAS, true) ? $plan['category'] : 'personal']);
                $this->recorder->notify($user, 'assistant', 'هدف جديد', "أُضيف الهدف «{$title}».", '/plan');

                return $this->result($plan, '/plan', 'تمت إضافة الهدف.');
            case 'create_life_entry':
                abort_if($plan['module'] === 'none', 422, 'يحتاج السجل إلى قسم وعنوان واضحين.');
                $isCompleted = $plan['status'] === 'completed';
                $this->recorder->createEntry($user, ['module' => $plan['module'], 'title' => $title, 'description' => $description, 'category' => $plan['category'], 'cadence' => $plan['cadence'], 'status' => $isCompleted ? 'completed' : 'active', 'progress' => $isCompleted ? 100 : 0]);

                return $this->result($plan, LifeOptions::modulePath($plan['module']), 'تم حفظ السجل في قسمك الشخصي.');
            case 'create_plan':
                abort_if($plan['horizon'] === 'none', 422, 'اذكر عنوان الخطة ومدتها، مثل: أنشئ خطة شهرية للقراءة.');
                $this->recorder->createPlan($user, ['title' => $title, 'description' => $description, 'horizon' => $plan['horizon']]);

                return $this->result($plan, '/plan', 'تمت إضافة الخطة الجديدة.');
            case 'create_project':
                $this->recorder->createProject($user, ['name' => $title, 'description' => $description]);

                return $this->result($plan, '/projects', 'تم إنشاء المشروع.');
            case 'open_analytics_export':
                return $this->result($plan, '/analytics', 'سأفتح لك التحليلات لتصدير التقرير بعد مراجعة الفلاتر.');
            default:
                return $this->result($plan, null, $plan['reply'] ?: 'أعد صياغة الأمر بصورة أوضح.');
        }
    }

    /**
     * @param  array<string, mixed>  $plan
     * @return array{action: string, route: ?string, message: string}
     */
    private function result(array $plan, ?string $route, string $message): array
    {
        return ['action' => $plan['action'], 'route' => $route, 'message' => $message];
    }

    /** @return array<string, mixed> */
    private function schema(): array
    {
        $enum = fn (array $values): array => ['type' => 'string', 'enum' => $values];
        $properties = [
            'action' => $enum(LifeOptions::ASSISTANT_ACTIONS),
            'reply' => ['type' => 'string'],
            'title' => ['type' => 'string'],
            'description' => ['type' => 'string'],
            'category' => $enum(LifeOptions::TASK_AREAS),
            'status' => $enum(LifeOptions::TASK_STATUSES),
            'taskId' => ['type' => 'integer'],
            'module' => $enum([...LifeOptions::MODULES, 'none']),
            'horizon' => $enum([...LifeOptions::HORIZONS, 'none']),
            'cadence' => $enum(LifeOptions::CADENCES),
        ];

        return ['type' => 'object', 'properties' => $properties, 'required' => array_keys($properties), 'additionalProperties' => false];
    }
}
