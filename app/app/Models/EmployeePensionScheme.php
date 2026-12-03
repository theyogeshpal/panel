<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeePensionScheme extends Model
{
    use HasFactory;

    protected $table = 'employee_nps';

    protected $fillable = [
        'employee_id',
        'acc_no',
        'Employee_contribution',
        'Employer_contribution',
    ];
    

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id');
    }
}
