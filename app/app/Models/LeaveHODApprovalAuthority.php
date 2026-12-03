<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeaveHODApprovalAuthority extends Model
{
    use HasFactory;

    protected $table = 'leave_hod_approval_authority';
    protected $fillable = [
        'hod_college_id',
        'hod_department_id',
        'hod_employee_id',
    ];
}
