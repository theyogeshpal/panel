<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class AuthServiceProvider extends ServiceProvider
{
    /**
     * The policy mappings for the application.
     *
     * @var array
     */
    protected $policies = [
        // 'App\Model' => 'App\Policies\ModelPolicy',
    ];

    /**
     * Register any authentication / authorization services.
     *
     * @return void
     */
    public function boot()
    {
        $this->registerPolicies();

        Gate::before(function ($user, $ability) {
            return $user->hasRole('admin') ? true : null;
        });

        // Custom attractive Password Reset Email matching the OTP email design
        ResetPassword::toMailUsing(function ($notifiable, $token) {
            $resetUrl = url(route('password.reset', [
                'token' => $token,
                'email' => $notifiable->getEmailForPasswordReset(),
            ], false));

            $general_setting = DB::table('general_settings')->latest()->first();
            $appName = $general_setting->site_title ?? config('app.name', 'UUHF HRMS');
            $userName = trim(($notifiable->first_name ?? '') . ' ' . ($notifiable->last_name ?? '')) ?: ($notifiable->username ?? 'Employee');
            $expireMinutes = config('auth.passwords.' . config('auth.defaults.passwords') . '.expire', 60);

            $fromAddress = config('mail.from.address') ?: 'no-reply@vcsguuhf.ac.in';
            $fromName = config('mail.from.name') ?: $appName;

            return (new MailMessage)
                ->from($fromAddress, $fromName)
                ->subject("Reset Password Notification - {$appName}")
                ->view('emails.password_reset', [
                    'resetUrl' => $resetUrl,
                    'userName' => $userName,
                    'appName' => $appName,
                    'count' => $expireMinutes,
                ]);
        });
    }
}

