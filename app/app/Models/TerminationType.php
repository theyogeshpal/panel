<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TerminationType extends Model
{
	protected $fillable = [
		'termination_title','employee_id','employee_type_id'
	];

    public function employee_type(){
        return $this->hasOne('App\Models\EmployeeType','id','employee_type_id');
    }
}
