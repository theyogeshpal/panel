<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeaveDeanApprovalAuthority extends Model
{
    use HasFactory;

    protected $table = 'leave_dean_approval_authority';
    protected $fillable = [
        'dean_college_id',
        'dean_employee_id',
    ];
}
