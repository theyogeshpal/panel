<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AdditionalChargeType extends Model
{
    use HasFactory;

    protected $table = 'additional_charge_types';

    protected $fillable = [
        'charge_type_name',
        'status',
    ];
}
