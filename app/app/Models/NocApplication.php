<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

class NocApplication extends Model
{
    protected $table = 'noc_applications';

    protected $fillable = [
        'application_number',
        'employee_id',
        'user_id',
        'title',
        'description',
        'application_date',
        'submitted_document',
        'status',
        'registrar_forward_remarks',
        'registrar_forwarded_at',
        'registrar_reject_remarks',
        'registrar_rejected_at',
        'vc_remarks',
        'vc_approved_at',
        'vc_reject_remarks',
        'vc_rejected_at',
        'registrar_to_admin_remarks',
        'forwarded_to_admin_at',
        'hard_copy_confirmed',
        'signed_noc_document',
        'noc_issue_date',
        'admin_remarks',
        'issued_by_user_id',
        'issued_at',
    ];

    protected $casts = [
        'application_date' => 'date',
        'noc_issue_date' => 'date',
        'registrar_forwarded_at' => 'datetime',
        'registrar_rejected_at' => 'datetime',
        'vc_approved_at' => 'datetime',
        'vc_rejected_at' => 'datetime',
        'forwarded_to_admin_at' => 'datetime',
        'issued_at' => 'datetime',
        'hard_copy_confirmed' => 'boolean',
    ];

    public const STATUS_PENDING_REGISTRAR = 'Pending at Registrar';
    public const STATUS_FORWARDED_VC = 'Forwarded to VC';
    public const STATUS_APPROVED_VC = 'Approved by VC';
    public const STATUS_FORWARDED_ADMIN = 'Forwarded to Admin';
    public const STATUS_ISSUED = 'Issued';
    public const STATUS_REJECTED_REGISTRAR = 'Rejected by Registrar';
    public const STATUS_REJECTED_VC = 'Rejected by VC';

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function issuedBy()
    {
        return $this->belongsTo(User::class, 'issued_by_user_id');
    }

    public function logs()
    {
        return $this->hasMany(NocApplicationLog::class, 'noc_application_id')->orderBy('created_at', 'desc');
    }

    public function logAction(string $action, string $toStatus, ?string $remarks = null, $user = null): NocApplicationLog
    {
        $user = $user ?? Auth::user();
        return NocApplicationLog::create([
            'noc_application_id' => $this->id,
            'user_id' => $user ? $user->id : null,
            'action' => $action,
            'from_status' => $this->status,
            'to_status' => $toStatus,
            'remarks' => $remarks,
        ]);
    }

    public static function generateApplicationNumber(): string
    {
        $yearMonth = date('Ym');
        $count = self::whereYear('created_at', date('Y'))
                     ->whereMonth('created_at', date('m'))
                     ->count() + 1;
        $padded = str_pad($count, 4, '0', STR_PAD_LEFT);
        $number = "NOC-{$yearMonth}-{$padded}";

        while (self::where('application_number', $number)->exists()) {
            $count++;
            $padded = str_pad($count, 4, '0', STR_PAD_LEFT);
            $number = "NOC-{$yearMonth}-{$padded}";
        }

        return $number;
    }

    public static function canAccessRegistrar($user = null): bool
    {
        $user = $user ?? Auth::user();
        if (!$user) return false;
        $designation = strtolower($user->employee->designation->designation_name ?? '');
        return str_contains($designation, 'registrar');
    }

    public static function canAccessVc($user = null): bool
    {
        $user = $user ?? Auth::user();
        if (!$user) return false;
        $designation = strtolower($user->employee->designation->designation_name ?? '');
        return str_contains($designation, 'chancellor') || str_contains($designation, 'vice-chancellor') || str_contains($designation, 'vice chancellor');
    }

    public static function canAccessAdmin($user = null): bool
    {
        $user = $user ?? Auth::user();
        if (!$user) return false;
        return in_array((int)$user->role_users_id, [1, 3]);
    }

    public function getStatusBadgeHtml(): string
    {
        return match ($this->status) {
            self::STATUS_PENDING_REGISTRAR => '<span class="noc-badge badge-warning"><i class="fa fa-clock-o"></i> Pending at Registrar</span>',
            self::STATUS_FORWARDED_VC      => '<span class="noc-badge badge-purple"><i class="fa fa-paper-plane"></i> Forwarded to VC</span>',
            self::STATUS_APPROVED_VC       => '<span class="noc-badge badge-info"><i class="fa fa-check-circle"></i> Approved by VC</span>',
            self::STATUS_FORWARDED_ADMIN   => '<span class="noc-badge badge-cyan"><i class="fa fa-share"></i> Forwarded to Admin</span>',
            self::STATUS_ISSUED            => '<span class="noc-badge badge-success"><i class="fa fa-certificate"></i> Issued</span>',
            self::STATUS_REJECTED_REGISTRAR=> '<span class="noc-badge badge-danger"><i class="fa fa-times-circle"></i> Rejected by Registrar</span>',
            self::STATUS_REJECTED_VC       => '<span class="noc-badge badge-danger"><i class="fa fa-times-circle"></i> Rejected by VC</span>',
            default                        => '<span class="noc-badge badge-secondary">' . e($this->status) . '</span>',
        };
    }
}
