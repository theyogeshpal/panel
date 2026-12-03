<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LeaveType extends Model
{
	protected $fillable = [
		'leave_type',
        'short_name',
        'employee_type_id',
        'gender',
        'allocated_day',
        'leaves',
        'paid',
        'holiday_deduction',
        'weekoff_deduction',
        'applicable_for_pwd',
        'applicable_for_non_pwd',
        'rejoin_required',
        'joining_document',
	];

    public function employee_type(){
        return $this->hasOne('App\Models\EmployeeType','id','employee_type_id');
    }
}
