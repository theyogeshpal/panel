<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class Holiday extends Model
{
	protected $fillable = [
		'event_name',
		'description',
		'start_date',
		'end_date',
		'college_id',
		'status'
	];

	public function college()
	{
		return $this->hasOne('App\Models\College', 'id', 'college_id');
	}

	public function company()
	{
		return $this->hasOne('App\Models\company', 'id', 'company_id');
	}



	public function setStartDateAttribute($value)
	{
		try {
			$this->attributes['start_date'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
		} catch (\Exception $e) {
			$this->attributes['start_date'] = Carbon::parse($value)->format('Y-m-d');
		}
	}

	public function getStartDateAttribute($value)
	{
		return Carbon::parse($value)->format(env('Date_Format'));
	}

	public function setEndDateAttribute($value)
	{
		try {
			$this->attributes['end_date'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
		} catch (\Exception $e) {
			$this->attributes['end_date'] = Carbon::parse($value)->format('Y-m-d');
		}
	}

	public function getEndDateAttribute($value)
	{
		return Carbon::parse($value)->format(env('Date_Format'));
	}
}
