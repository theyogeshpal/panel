<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeaveApprovalAuthority extends Model
{
    use HasFactory;

    protected $table = 'leave_approval_authority';
    protected $fillable = [
        'leave_type',
        'I_authority',
        'II_authority',
        'III_authority',
        'IV_authority',
    ];


}
