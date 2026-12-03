<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeaveCPOApprovalAuthority extends Model
{
    use HasFactory;

    protected $table = 'leave_cpo_approval_authority';
    protected $fillable = [
        'cpo_college_id',
        'cpo_employee_id',
    ];
}
