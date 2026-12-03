<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SalaryDonation extends Model
{

    protected $table = 'salary_donation';

    protected $guarded=[];
    use HasFactory;

    public function employee(){
		return $this->hasOne('App\Models\Employee','id','employee_id');
	}
}

