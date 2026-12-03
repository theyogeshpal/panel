<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Lectures extends Model
{
    use HasFactory;
    protected $table = 'lectures';

    protected $fillable = [
        'course_paper',
        'levels',
        'hours_per_week',
        'classes_taken',
        'actual_score',
        'proof_document',
        'other',
        'document',
        'employee_id'
    ];
}
