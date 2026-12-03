<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class GPFWithdrawApprovalAuthority extends Model
{
    use HasFactory;

    protected $table = 'gpf_withdraw_approval_authority';
    protected $fillable = [
        'I_authority',
        'II_authority',
        'III_authority',
        'IV_authority',
    ];


}
