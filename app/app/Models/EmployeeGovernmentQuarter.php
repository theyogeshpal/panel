<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeeGovernmentQuarter extends Model
{
    use HasFactory;


    protected $table = 'government_quarter';

    protected $guarded=[];


    public function house_type()
    {
        return $this->belongsTo(HouseType::class,'house_types','id');
    }

    public function employee(){
		return $this->hasOne('App\Models\Employee','id','employee_id');
	}



    public function getStatusAttribute($value)
    {
        return $value == 1 ? 'Active' : 'Inactive';
    }

//     public function getEditButtonAttribute()
// {
//     if ($this->status == 1) {
//         return '<button type="button" name="edit" id="' . $this->id . '" class="bank_account_edit government_quarter_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
//     }
//     return ''; // No button if inactive
// }

}
