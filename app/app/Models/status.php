<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class status extends Model

{
	protected $fillable = [
		'status_title','employee_id','employee_type_id','retirement_year','year'
	];

    public function employee_type(){
        return $this->hasOne('App\Models\EmployeeType','id','employee_type_id');
    }
}
