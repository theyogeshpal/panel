<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeeAppointmentJoiningLetter extends Model
{
    use HasFactory;

    protected $table = 'employee_appointment_joining_letters';

    protected $fillable = [
        'employee_id',
        'letter_type',
        'order_no',
        'letter_date',
        'joining_date',
        'description',
        'letter_file',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id', 'id');
    }
}
