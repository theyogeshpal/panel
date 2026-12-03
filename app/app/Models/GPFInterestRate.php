<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class GPFInterestRate extends Model
{
    use HasFactory;
    protected $table = 'gpf_interest_rate';
    protected $fillable = ['name','status'];
}
