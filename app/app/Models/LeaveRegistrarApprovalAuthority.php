<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeaveRegistrarApprovalAuthority extends Model
{
    use HasFactory;

    protected $table = 'leave_registrar_approval_authority';
    protected $fillable = [
        'registrar_college_id',
        'registrar_employee_id',
    ];
}
