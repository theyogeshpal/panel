<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Form16Limit extends Model
{
    protected $table = 'form16_limits';
	protected $fillable = [
		'type',
		'max',
		'status',
	];
}
