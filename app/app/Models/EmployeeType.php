<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeType extends Model
{
	protected $fillable = [
		'name',
		'retirement_year',
		'status'
	];

    public $timestamps = false;
}
