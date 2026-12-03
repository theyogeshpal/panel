<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class EmployeeWorkExperience extends Model
{
	protected $guarded=[];

	protected $table ='employee_work_experience';

	public function employee(){
		return $this->hasOne('App\Models\Employee','id','employee_id');
	}

	/*
	 * NOTE: "To Date" is an OPTIONAL field on the form (`to_date => nullable`), but the
	 * controller always assigns it, so on a blank submit the mutator received null and
	 * Carbon::createFromFormat('d-m-Y', null) threw
	 *   Carbon\Exceptions\InvalidFormatException: Not enough data available to satisfy format
	 * which surfaced as HTTP 500 and the record was silently NOT saved.
	 * A current job (no end date) must therefore stay a real NULL in the DB.
	 */
	public function setFromYearAttribute($value)
	{
		if (empty($value)) {
			$this->attributes['from_year'] = null;
			return;
		}

		try {
			$this->attributes['from_year'] = Carbon::parse($value)->format('Y-m-d');
		} catch (\Exception $e) {
			$this->attributes['from_year'] = $value;
		}
	}

	public function getFromYearAttribute($value)
	{
		if (empty($value)) {
			return null;
		}

		try {
			return Carbon::parse($value)->format('d-m-Y');
		} catch (\Exception $e) {
			return $value;
		}
	}

	public function setToYearAttribute($value)
	{
		if (empty($value)) {
			$this->attributes['to_year'] = null;
			return;
		}

		try {
			$this->attributes['to_year'] = Carbon::parse($value)->format('Y-m-d');
		} catch (\Exception $e) {
			$this->attributes['to_year'] = $value;
		}
	}

	public function getToYearAttribute($value)
	{
		if (empty($value)) {
			return null;
		}

		try {
			return Carbon::parse($value)->format('d-m-Y');
		} catch (\Exception $e) {
			return $value;
		}
	}
}
