<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeLeaveHistory extends Model
{
    protected $fillable = [
        'employee_id',
        'year',
        'leave_type_detail',
    ];
}
