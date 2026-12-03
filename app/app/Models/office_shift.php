<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class office_shift extends Model
{
	protected $table = 'office_shifts';

    protected $fillable=[
		'shift_name',
		'shift_in', 
		'shift_out',
		'relaxation_period',
		
    	];

}
