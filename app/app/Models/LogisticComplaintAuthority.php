<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LogisticComplaintAuthority extends Model
{
    use HasFactory;

    protected $table = 'logistic_complaint_authority';
    protected $fillable = [
        'college_id',
        'I_authority',
        'II_authority',
        'complaint',
    ];

    
}
