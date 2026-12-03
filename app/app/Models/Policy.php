<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class Policy extends Model
{
	protected $fillable = [
		'title','description','college_id','added_by','status'
	];

	public function college(){
		return $this->hasOne('App\Models\College','id','college_id');
	}

	public function getCreatedAtAttribute($value)
	{
		return Carbon::parse($value)->format(env('Date_Format'));
	}
}
