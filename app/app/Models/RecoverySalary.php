<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RecoverySalary extends Model
{
    use HasFactory;
    protected $table = 'recovery_salary';
    protected $fillable = ['employee_id','month_from','month_to','recovery_title','recovery_type','recovery_amount'];
}
