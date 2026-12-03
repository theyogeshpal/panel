<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeAttestationReport extends Model
{
	
    protected $table = 'employee_attetation_report';

	protected $guarded=[];

	public function employee(){
		return $this->hasOne('App\Models\Employee','id','employee_id');
	}
}
