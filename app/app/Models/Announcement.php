<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class Announcement extends Model
{

	protected $fillable = [
		'title','announcement_type_id','start_date','end_date','summary','description','is_notify','college_id','department_id', 'is_active','added_by','status',
	];


	public function company(){
		return $this->hasOne('App\Models\company','id','company_id');
	}


	public function announcementType(){
		return $this->belongsTo('App\Models\AnnouncementType','announcement_type_id','id');
	}


	public function college(){
		return $this->hasOne('App\Models\College','id','college_id');
	}

	public function department(){
		return $this->hasOne('App\Models\department','id','department_id');
	}


	public function setStartDateAttribute($value)
	{
		$this->attributes['start_date'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
	}

	public function getStartDateAttribute($value)
	{
		return Carbon::parse($value)->format(env('Date_Format'));
	}

	public function setEndDateAttribute($value)
	{
		$this->attributes['end_date'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
	}

	public function getEndDateAttribute($value)
	{
		return Carbon::parse($value)->format(env('Date_Format'));
	}
}
