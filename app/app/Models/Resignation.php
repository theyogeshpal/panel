<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class Resignation extends Model
{
	protected $fillable = [
		'description',
		 'college_id',
		 'department_id',
		 'employee_id',
		 'resignation_date',
		 'notice_date',
		 'file',
		 'status',

		 'hod_status',
		 'hod_approved_date',
		 'hod_rejected_date',

		 'dean_status',
		 'dean_approved_date',
		 'dean_rejected_date',

		 'cpo_status',
		 'cpo_approved_date',
		 'cpo_rejected_date',

		 'registrar_status',
		 'registrar_approved_date',
		 'registrar_rejected_date',

		 'vc_status',
		 'vc_approved_date',
		 'vc_rejected_date',
	];
	

	public function college(){
		return $this->hasOne('App\Models\College','id','college_id');
	}

	public function department(){
		return $this->hasOne('App\Models\department','id','department_id');
	}

	public function employee(){
		return $this->hasOne('App\Models\Employee','id','employee_id');
	}

	public function setResignationDateAttribute($value)
	{
		$this->attributes['resignation_date'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
	}

	public function getResignationDateAttribute($value)
	{
		return Carbon::parse($value)->format(env('Date_Format'));
	}

	public function setNoticeDateAttribute($value)
	{
		$this->attributes['notice_date'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
	}

	public function getNoticeDateAttribute($value)
	{
		return Carbon::parse($value)->format(env('Date_Format'));
	}
}
