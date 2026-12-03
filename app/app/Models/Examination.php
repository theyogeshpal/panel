<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Examination extends Model
{
    use HasFactory;

    protected $table = 'examination';

    protected $fillable = [
        'course_paper',
        'nature_of_duty',
        'duty_performed',
        'actual_score',
        'proof_document',
        'other',
        'document',
        'employee_id'
    ];
}
