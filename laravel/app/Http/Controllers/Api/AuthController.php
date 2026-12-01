<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $this->profile($request->user())]);
    }

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        Auth::login($user = User::create($data));

        return $this->signedIn($request, $user->refresh(), 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'string', 'email'], 'password' => ['required', 'string'], 'remember' => ['sometimes', 'boolean']]);
        $credentials = ['email' => mb_strtolower($data['email']), 'password' => $data['password']];

        if (! Auth::attempt($credentials, $data['remember'] ?? false)) {
            throw ValidationException::withMessages(['email' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة.']);
        }

        return $this->signedIn($request, $request->user());
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['success' => true]);
    }

    private function signedIn(Request $request, User $user, int $status = 200): JsonResponse
    {
        $request->session()->regenerate();
        $user->forceFill(['last_signed_in_at' => now()])->save();

        return response()->json(['user' => $this->profile($user)], $status);
    }

    /** @return array<string, mixed>|null */
    private function profile(?User $user): ?array
    {
        return $user?->only(['id', 'name', 'email', 'role']);
    }
}
