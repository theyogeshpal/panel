<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SalarySpecialAllowance extends Model
{
    use HasFactory;
    protected $table = 'special_allowence_salary';
    protected $fillable = ['employee_id','month_from','month_to','special_allowence_title','special_allowence_type','special_allowence_amount'];
}
