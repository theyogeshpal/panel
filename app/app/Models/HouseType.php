<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HouseType extends Model
{
    protected $fillable = [
        'house_type',
        'house_cost',
        'water_charge',
        'accomodation_charge',
        // 'employee_type_id'
    ];

    public function employee_type(){
        return $this->hasOne('App\Models\EmployeeType','id','employee_type_id');
    }
    
}
