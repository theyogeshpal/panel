<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\IpSetting;
use App\Providers\RouteServiceProvider;
use App\Models\User;
use Illuminate\Foundation\Auth\AuthenticatesUsers;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Session;

class LoginController extends Controller
{

    use AuthenticatesUsers;

    //redirect to the login page

    protected $redirectTo = RouteServiceProvider::HOME;

    /**
     * Create a new controller instance.
     *
     * @return void
     */
    public function __construct()
    {
        $this->middleware('guest')->except('logout');
    }


    /**
     * Validate the user login request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return void
     */
    protected function validateLogin(Request $request)
    {
        $request->validate([
            $this->username() => 'required|string',
            'password' => 'required|string',
            'captcha' => [
                'required',
                function ($attribute, $value, $fail) {
                    if ($value != session('login_captcha')) {
                        $fail('Enter Valid Captcha');
                    }
                },
            ],
        ]);
    }

    // over riding the method for custom redirecting after login
    protected function authenticated(Request $request, $user)
    {

        // dd($request->all());
        // dd(session('login_captcha'));

        // if ($request->captcha != session('login_captcha')) {
        //     return redirect()->back()->with('error', 'Enter Valid Captcha');
        // }

        if ($user->is_active != 1) { // assuming 'is_active' column: 1 = active, 0 = inactive
            Auth::logout();
            return redirect()->back()->with('error', 'Your account is inactive. Please contact Administrator.');
        }

        Auth::logoutOtherDevices($request->password);
        // Session::flush();
        Session::regenerate();
        Session::put('login_celebration_trigger', true);
        //saving login timestamps and ip after login
        $user->timestamps = false;
        $user->last_login_date = Carbon::now()->toDateTimeString();
        $user->last_login_ip = $request->ip();
        $user->save();

        if ($user->role_users_id == 1) {
            return redirect('/admin/dashboard');
        }
        // if college admin
        elseif ($user->role_users_id == 3) {
            return redirect('/college_admin/dashboard');
        }
        // If employee - require Email OTP verification before granting login!
        else {
            $email = $user->email ?: (optional($user->employee)->email ?: '');
            
            if (empty($email)) {
                // If no email on file, allow direct login or notify
                return redirect('/employee/dashboard');
            }

            // Generate 6-digit OTP
            $otp = (string) rand(100000, 999999);

            // Store in session
            Session::put('employee_otp_user_id', $user->id);
            Session::put('employee_otp_code', $otp);
            Session::put('employee_otp_expires_at', now()->addMinutes(10)->timestamp);
            Session::put('employee_otp_email', $email);
            Session::put('employee_otp_remember', $request->filled('remember'));

            // Logout active session until OTP is confirmed
            Auth::logout();

            // Send OTP email
            $userName = trim(($user->first_name ?? '') . ' ' . ($user->last_name ?? '')) ?: $user->username;
            EmployeeOtpController::sendOtpMail($email, $userName, $otp);

            return redirect()->route('employee.otp.verify.form');
        }
    }


    protected function credentials(Request $request)
    {
        $login = $request->get($this->username());
        $field = filter_var($login, FILTER_VALIDATE_EMAIL) ? 'email' : 'username';
        return [
            $field => $login,
            'password' => $request->get('password'),
        ];
    }

    public function username()
    {
        return 'username';
    }
}
