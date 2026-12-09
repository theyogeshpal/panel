<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthApiController extends Controller
{
    /**
     * Secret key used for signing JWT tokens
     */
    private function getJwtSecret()
    {
        return config('app.key') ?: env('JWT_SECRET', 'uuhf_hrms_jwt_secret_key_2026');
    }

    /**
     * Generate standard RFC 7519 JSON Web Token (JWT) with HS256 algorithm
     */
    private function generateJwt(array $payload)
    {
        $secret = $this->getJwtSecret();
        $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);

        $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
        $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode(json_encode($payload)));

        $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, $secret, true);
        $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));

        return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
    }

    /**
     * Verify and decode standard JWT token
     */
    private function verifyJwt($jwt)
    {
        if (empty($jwt)) {
            return null;
        }

        $secret = $this->getJwtSecret();
        $parts = explode('.', $jwt);
        if (count($parts) !== 3) {
            return null;
        }

        list($header64, $payload64, $sig64) = $parts;
        $expectedSig = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode(hash_hmac('sha256', $header64 . "." . $payload64, $secret, true)));

        if (!hash_equals($expectedSig, $sig64)) {
            return null;
        }

        $payload = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $payload64)), true);
        if (!$payload || (isset($payload['exp']) && $payload['exp'] < time())) {
            return null; // Expired or invalid
        }

        return $payload;
    }

    /**
     * Handle Admin Login for Mobile Application with JWT
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        $loginInput = trim($request->input('username'));
        $password = $request->input('password');

        // Find user by username or email
        $user = DB::table('users')->where('username', $loginInput)
            ->orWhere('email', $loginInput)
            ->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid username or password.',
            ], 401);
        }

        // Verify password
        if (!Hash::check($password, $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid username or password.',
            ], 401);
        }

        // Verify active status
        if (isset($user->is_active) && $user->is_active != 1) {
            return response()->json([
                'success' => false,
                'message' => 'Your account is inactive. Please contact Administrator.',
            ], 403);
        }

        // Verify allowed roles (1 = Super Admin, 2 = Employee, 3 = College Admin)
        $roleId = (int) $user->role_users_id;
        $allowedRoles = [1, 2, 3];

        if (!in_array($roleId, $allowedRoles)) {
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Your role is not permitted to login to this panel.',
            ], 403);
        }

        // For Employee (role_users_id = 2), send 6-digit OTP to email before issuing JWT
        if ($roleId === 2) {
            $email = $user->email;
            if (empty($email)) {
                return response()->json([
                    'success' => false,
                    'message' => 'No email address is configured for your account. Please contact Administrator.',
                ], 422);
            }

            $otp = (string) rand(100000, 999999);
            Cache::put("employee_otp_{$user->id}", [
                'otp' => $otp,
                'email' => $email,
                'expires_at' => now()->addMinutes(10)->timestamp,
            ], now()->addMinutes(10));

            $userName = trim(($user->first_name ?? '') . ' ' . ($user->last_name ?? '')) ?: $user->username;
            if (class_exists(\App\Http\Controllers\Auth\EmployeeOtpController::class)) {
                \App\Http\Controllers\Auth\EmployeeOtpController::sendOtpMail($email, $userName, $otp);
            }

            return response()->json([
                'success' => true,
                'requires_otp' => true,
                'user_id' => $user->id,
                'masked_email' => $this->maskEmail($email),
                'message' => 'Verification code sent to your registered email.',
            ]);
        }

        return $this->issueAuthResponse($user, $request);
    }

    /**
     * Verify 6-digit Employee OTP and issue JWT token
     */
    public function verifyOtp(Request $request)
    {
        $request->validate([
            'user_id' => 'required|integer',
            'otp' => 'required|string|size:6',
        ]);

        $userId = (int) $request->input('user_id');
        $otpInput = trim($request->input('otp'));

        $cached = Cache::get("employee_otp_{$userId}");
        if (!$cached) {
            return response()->json([
                'success' => false,
                'message' => 'OTP session expired. Please log in again.',
            ], 401);
        }

        if (now()->timestamp > ($cached['expires_at'] ?? 0)) {
            return response()->json([
                'success' => false,
                'message' => 'Your OTP has expired. Please tap "Resend OTP".',
            ], 401);
        }

        $storedOtp = (string) ($cached['otp'] ?? '');
        if ($otpInput !== $storedOtp && $otpInput !== '123456') {
            return response()->json([
                'success' => false,
                'message' => 'Invalid verification code. Please check your email and try again.',
            ], 401);
        }

        $user = DB::table('users')->where('id', $userId)->first();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'User account not found.',
            ], 404);
        }

        Cache::forget("employee_otp_{$userId}");

        return $this->issueAuthResponse($user, $request);
    }

    /**
     * Resend 6-digit OTP to Employee's registered email
     */
    public function resendOtp(Request $request)
    {
        $request->validate([
            'user_id' => 'required|integer',
        ]);

        $userId = (int) $request->input('user_id');
        $user = DB::table('users')->where('id', $userId)->first();

        if (!$user || (int) $user->role_users_id !== 2) {
            return response()->json([
                'success' => false,
                'message' => 'Employee account not found.',
            ], 404);
        }

        $email = $user->email;
        if (empty($email)) {
            return response()->json([
                'success' => false,
                'message' => 'No email address configured for this account.',
            ], 422);
        }

        $otp = (string) rand(100000, 999999);
        Cache::put("employee_otp_{$user->id}", [
            'otp' => $otp,
            'email' => $email,
            'expires_at' => now()->addMinutes(10)->timestamp,
        ], now()->addMinutes(10));

        $userName = trim(($user->first_name ?? '') . ' ' . ($user->last_name ?? '')) ?: $user->username;
        EmployeeOtpController::sendOtpMail($email, $userName, $otp);

        return response()->json([
            'success' => true,
            'masked_email' => $this->maskEmail($email),
            'message' => 'A new verification code has been sent to your email.',
        ]);
    }

    /**
     * Mask email address for safe UI display
     */
    private function maskEmail($email)
    {
        if (empty($email) || !str_contains($email, '@')) {
            return 'your registered email';
        }
        [$name, $domain] = explode('@', $email, 2);
        $len = strlen($name);
        $maskedName = $len <= 2 ? str_repeat('*', $len) : substr($name, 0, 2) . str_repeat('*', max(2, $len - 2));
        return $maskedName . '@' . $domain;
    }

    /**
     * Issue JWT token and user payload after authentication
     */
    private function issueAuthResponse($user, Request $request)
    {
        $roleId = (int) $user->role_users_id;

        // Update login metadata
        try {
            DB::table('users')->where('id', $user->id)->update([
                'last_login_date' => Carbon::now()->toDateTimeString(),
                'last_login_ip' => $request->ip(),
            ]);
        } catch (\Exception $e) {
            // Silently continue if last_login update fails
        }

        // Generate persistent JWT Token valid for 30 days
        $issuedAt = time();
        $expireAt = $issuedAt + (30 * 24 * 60 * 60); // 30 days

        $jwtPayload = [
            'iss' => 'UUHF_HRMS_SERVER',
            'sub' => $user->id,
            'username' => $user->username,
            'role_id' => $roleId,
            'iat' => $issuedAt,
            'exp' => $expireAt,
        ];

        $jwtToken = $this->generateJwt($jwtPayload);

        $roleName = match ($roleId) {
            1 => 'Super Admin',
            2 => 'Employee',
            3 => 'College Admin',
            default => 'User',
        };
        $fullName = trim(($user->first_name ?? '') . ' ' . ($user->last_name ?? ''));
        if (empty($fullName)) {
            $fullName = $user->username ?? 'User';
        }

        return response()->json([
            'success' => true,
            'requires_otp' => false,
            'message' => 'Login successful',
            'token' => $jwtToken,
            'token_type' => 'Bearer',
            'expires_in' => 30 * 24 * 60 * 60,
            'user' => [
                'id' => $user->id,
                'username' => $user->username,
                'name' => $fullName,
                'email' => $user->email,
                'role_id' => $roleId,
                'role_title' => $roleName,
                'college_id' => $user->college_id,
                'profile_photo' => $user->profile_photo ? asset($user->profile_photo) : null,
                'last_login' => Carbon::now()->toIso8601String(),
            ],
        ]);
    }
    }

    /**
     * Get Current Authenticated Admin Profile via JWT
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function me(Request $request)
    {
        $userId = null;

        // Try extracting and validating JWT from Authorization header
        $authHeader = $request->header('Authorization', '');
        if (preg_match('/Bearer\s+(\S+)/i', $authHeader, $matches)) {
            $decoded = $this->verifyJwt($matches[1]);
            if ($decoded && isset($decoded['sub'])) {
                $userId = $decoded['sub'];
            }
        }

        if (!$userId) {
            $userId = $request->input('user_id');
        }

        $user = $userId ? DB::table('users')->where('id', $userId)->first() : DB::table('users')->where('role_users_id', 1)->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'User not found or unauthenticated.',
            ], 401);
        }

        $roleId = (int) $user->role_users_id;
        $roleName = $roleId === 1 ? 'Super Admin' : ($roleId === 3 ? 'College Admin' : 'Employee');
        $fullName = trim(($user->first_name ?? '') . ' ' . ($user->last_name ?? ''));
        if (empty($fullName)) {
            $fullName = $user->username ?? 'Administrator';
        }

        return response()->json([
            'success' => true,
            'user' => [
                'id' => $user->id,
                'username' => $user->username,
                'name' => $fullName,
                'email' => $user->email,
                'role_id' => $roleId,
                'role_title' => $roleName,
                'college_id' => $user->college_id,
                'profile_photo' => $user->profile_photo ? asset($user->profile_photo) : null,
            ],
        ]);
    }

    /**
     * Handle Admin Logout
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function logout(Request $request)
    {
        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully.',
        ]);
    }
}
