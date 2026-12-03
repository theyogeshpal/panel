<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeaveVCApprovalAuthority extends Model
{
    use HasFactory;

    protected $table = 'leave_vc_approval_authority';
    protected $fillable = [
        'vc_college_id',
        'vc_employee_id',
    ];
}
