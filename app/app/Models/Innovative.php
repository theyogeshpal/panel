<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Innovative extends Model
{
    use HasFactory;

    protected $table = 'innovative';

    protected $fillable = [
        'course_paper',
        'reading_instructional',
        'participatory_and_innovative',
        'actual_score',
        'proof_document',
        'other',
        'document',
        'employee_id'
    ];
}
