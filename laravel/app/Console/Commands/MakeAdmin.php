<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('life:make-admin {email : البريد الإلكتروني لحساب مسجل}')]
#[Description('Grant the platform admin role to an existing account')]
class MakeAdmin extends Command
{
    public function handle(): int
    {
        $user = User::where('email', mb_strtolower($this->argument('email')))->first();

        if (! $user) {
            $this->error('No account uses that email.');

            return self::FAILURE;
        }

        $user->forceFill(['role' => 'admin'])->save();
        $this->info("{$user->email} is now an admin.");

        return self::SUCCESS;
    }
}
