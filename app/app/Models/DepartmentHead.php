<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DepartmentHead extends Model
{
    use HasFactory;

    protected $table = 'department_heads';
    protected $fillable = [
        'college_id',
        'department_id',
        'department_head',
        'status',
    ];

    
}
