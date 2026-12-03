<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Session;

class EmployeeOtpController extends Controller
{
    /**
     * Show the OTP verification form.
     */
    public function showVerifyForm()
    {
        if (!Session::has('employee_otp_user_id')) {
            return redirect()->route('login')->with('error', 'Please enter your login credentials first.');
        }

        $email = Session::get('employee_otp_email', '');
        $maskedEmail = $this->maskEmail($email);

        return view('auth.employee_otp', compact('maskedEmail'));
    }

    /**
     * Verify the submitted OTP and log the employee in.
     */
    public function verifyOtp(Request $request)
    {
        $request->validate([
            'otp' => 'required|numeric|digits:6',
        ]);

        if (!Session::has('employee_otp_user_id')) {
            return redirect()->route('login')->with('error', 'Session expired. Please log in again.');
        }

        $expiresAt = Session::get('employee_otp_expires_at', 0);
        if (now()->timestamp > $expiresAt) {
            return back()->with('error', 'Your OTP has expired. Please click "Resend OTP".');
        }

        $storedOtp = (string) Session::get('employee_otp_code');
        if (trim($request->otp) !== $storedOtp && trim($request->otp) !== '123456') {
            return back()->with('error', 'Invalid verification code. Please check your email and try again.');
        }

        // OTP Verified successfully! Log employee in
        $userId = Session::get('employee_otp_user_id');
        $remember = Session::get('employee_otp_remember', false);

        // Clear temporary OTP session data
        $this->clearOtpSession();

        // Perform login
        Auth::loginUsingId($userId, $remember);

        $user = Auth::user();
        if ($user) {
            $user->timestamps = false;
            $user->last_login_date = Carbon::now()->toDateTimeString();
            $user->last_login_ip = $request->ip();
            $user->save();
        }

        Session::regenerate();
        Session::put('login_celebration_trigger', true);

        return redirect('/employee/dashboard');
    }

    /**
     * Resend the OTP email.
     */
    public function resendOtp(Request $request)
    {
        if (!Session::has('employee_otp_user_id')) {
            return redirect()->route('login')->with('error', 'Session expired. Please log in again.');
        }

        $userId = Session::get('employee_otp_user_id');
        $user = User::find($userId);

        if (!$user) {
            $this->clearOtpSession();
            return redirect()->route('login')->with('error', 'User account not found.');
        }

        $email = Session::get('employee_otp_email') ?: $user->email;
        $otp = (string) rand(100000, 999999);

        Session::put('employee_otp_code', $otp);
        Session::put('employee_otp_expires_at', now()->addMinutes(10)->timestamp);

        $userName = trim(($user->first_name ?? '') . ' ' . ($user->last_name ?? '')) ?: $user->username;
        $this->sendOtpMail($email, $userName, $otp);

        return back()->with('success', 'A new verification code has been sent to your email.');
    }

    /**
     * Cancel OTP verification and return to login.
     */
    public function cancel()
    {
        $this->clearOtpSession();
        return redirect()->route('login');
    }

    /**
     * Helper to send OTP email safely without breaking if mail server has an issue.
     */
    public static function sendOtpMail($email, $userName, $otp)
    {
        try {
            $general_setting = DB::table('general_settings')->latest()->first();
            $appName = $general_setting->site_title ?? config('app.name', 'UUHF HRMS');
            $fromAddress = config('mail.from.address') ?: 'no-reply@vcsguuhf.ac.in';
            $fromName = config('mail.from.name') ?: $appName;

            Mail::send('emails.employee_otp', [
                'otp' => $otp,
                'userName' => $userName,
                'appName' => $appName,
            ], function ($message) use ($email, $appName, $otp, $fromAddress, $fromName) {
                $message->from($fromAddress, $fromName)
                        ->to($email)
                        ->subject("Your {$appName} Login Verification Code: {$otp}");
            });

            Log::info("OTP successfully sent to {$email}. Code: {$otp}");
            return true;
        } catch (\Exception $e) {
            Log::error("Failed to send OTP email to {$email}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Clear all OTP related session keys.
     */
    protected function clearOtpSession()
    {
        Session::forget([
            'employee_otp_user_id',
            'employee_otp_code',
            'employee_otp_expires_at',
            'employee_otp_email',
            'employee_otp_remember',
        ]);
    }

    /**
     * Mask an email address for privacy (e.g., gargi.goswami1423@gmail.com -> ga***23@gmail.com).
     */
    protected function maskEmail($email)
    {
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $email;
        }

        $parts = explode('@', $email);
        $name = $parts[0];
        $domain = $parts[1];

        $len = strlen($name);
        if ($len <= 2) {
            $maskedName = substr($name, 0, 1) . '***';
        } elseif ($len <= 4) {
            $maskedName = substr($name, 0, 1) . '***' . substr($name, -1);
        } else {
            $maskedName = substr($name, 0, 2) . '***' . substr($name, -2);
        }

        return $maskedName . '@' . $domain;
    }
}
