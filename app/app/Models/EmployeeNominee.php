<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeeNominee extends Model
{
    use HasFactory;
    protected $table = 'employee_nominee';
    // protected $fillable = [
    //     'employee_id',
    //     'nominee_name',
    //     'nominee_gender',
    //     'nominee_relation',
    //     'nominee_aadhar_no',
    //     'nominee_pan_no',
    //     'nominee_epic_no',
    //     'nominee_dob',
    //     'nominee_mobile_no',
    //     'nominee_share'
    // ];
    protected $guarded=[];


    // public function employee()
    // {
    //     return $this->belongsTo(Employee::class);
    // }
    // public function family_relation()
    // {
    //     return $this->belongsTo(FamilyRelation::class,'relation','id');
    // }



    public function relation()
    {
        return $this->belongsTo(FamilyRelation::class,'nominee_relation','name');
    }

    public function employee(){
		return $this->hasOne('App\Models\Employee','id','employee_id');
	}

	public function getDOBAttribute($value)
	{
	   // $this->attributes['nominee_dob'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
		return $value ? Carbon::parse($value)->format(env('Date_Format')) : null;
	}
}
