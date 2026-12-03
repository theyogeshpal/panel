<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeProbationReport extends Model
{
	
    protected $table = 'employee_probation_report';

	protected $guarded=[];

	public function employee(){
		return $this->hasOne('App\Models\Employee','id','employee_id');
	}
}
