<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeePensionGPF extends Model
{
    use HasFactory;

    protected $table = 'employee_gpf';

    protected $fillable = [
        'employee_id',
        'acc_no_gpf',
        'select_date_gpf',
        'Employee_contribution',
        'opening_balance',
        'status'
    ];


    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id');
    }
}
