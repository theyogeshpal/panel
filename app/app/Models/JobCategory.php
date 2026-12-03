<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobCategory extends Model
{
    //
	protected $guarded=[];

	public $timestamps = false;

    public function employee_type(){
        return $this->hasOne('App\Models\EmployeeType','id','employee_type_id');
    }
}
