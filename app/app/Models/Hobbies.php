<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Hobbies extends Model
{
    protected $table = 'hobbies';
	protected $fillable = [
		'name',
		'employee_id',
	];
}
