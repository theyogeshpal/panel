<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Gradepayvalue extends Model
{
    use HasFactory;
    
    protected $table = 'gradepayvalues';

	protected $fillable = [
		'gradepayvalue_name', 
		'gradepay_id',
		'year',
		'gis',
		'status',
	];

}

