<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CollegeHead extends Model
{
    use HasFactory;

    protected $table = 'college_heads';
    protected $fillable = [
        'college_id',
        'college_head',
    ];

    
}
