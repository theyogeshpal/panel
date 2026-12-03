<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GradePay extends Model
{
	protected $table = 'gradepays';
	protected $fillable = [
		'grade_pay_name', 'grade_pay_band', 'grade_pay_level','status',
	];

}

