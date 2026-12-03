<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SpecialDeductionSalary extends Model
{
    use HasFactory;
    protected $table = 'special_salary_deduction';
    protected $fillable = ['employee_id','month_from','month_to','special_salary_deduction_title','special_salary_deduction_type','special_salary_deduction_amount'];
}
