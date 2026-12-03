<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeePreviousServiceBook extends Model
{
    use HasFactory;

    protected $table = 'employee_previous_service_books';

    protected $fillable = [
        'employee_id',
        'book_date',
        'book_file',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id', 'id');
    }
}
