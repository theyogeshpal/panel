<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WarningType extends Model
{
	protected $table = 'warnings_type';
	protected $fillable = [
		'warning_title','employee_type_id'
	];

    public function employee_type(){
        return $this->hasOne('App\Models\EmployeeType','id','employee_type_id');
    }
}
