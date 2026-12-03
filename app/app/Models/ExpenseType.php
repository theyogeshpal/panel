<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ExpenseType extends Model
{
	protected $fillable = [
		'type','college_id','employee_type_id'
	];

	public function college(){
		return $this->hasOne('App\Models\College','id','college_id');
	}

    public function employee_type(){
        return $this->hasOne('App\Models\EmployeeType','id','employee_type_id');
    }
}
