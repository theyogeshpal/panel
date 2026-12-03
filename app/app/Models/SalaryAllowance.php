<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalaryAllowance extends Model
{
    protected $guarded=[];

	public function employee(){
		return $this->hasOne('App\Models\Employee','id','employee_id');
	}

	public function allowence()
    {
        return $this->belongsTo(Allowence::class,'allowance_title','id');
    }

}
