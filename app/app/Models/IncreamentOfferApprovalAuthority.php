<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class IncreamentOfferApprovalAuthority extends Model
{
    use HasFactory;

    protected $table = 'increament_offer_approval_authority';
    protected $fillable = [
        'I_authority',
        'II_authority',
        'III_authority',
        'IV_authority',
        'V_authority',
    ];


}
