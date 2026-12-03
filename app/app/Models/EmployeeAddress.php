<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeeAddress extends Model
{
    use HasFactory;

    protected $table = 'employee_address';

    protected $fillable = [
        'employee_id',

        'correspond_address',
        'correspond_city',
        'correspond_state',
        'correspond_zip_code',
        'correspond_country',

        'pres_address',
        'pres_city',
        'pres_state',
        'pres_zip_code',
        'pres_country',

        'temp_address',
        'temp_city',
        'temp_state',
        'temp_zip_code',
        'temp_country',
        'same_as',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function presCountry()
    {
        return $this->belongsTo(Country::class, 'pres_country');
    }

    public function tempCountry()
    {
        return $this->belongsTo(Country::class, 'temp_country');
    }

    public function category()
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    public function getPermanentAddressAttribute()
    {
        return $this->temp_address;
    }

    public function getPermanentCityAttribute()
    {
        return $this->temp_city;
    }

    public function getPermanentStateAttribute()
    {
        return $this->temp_state;
    }

    public function getPermanentZipCodeAttribute()
    {
        return $this->temp_zip_code;
    }

    public function getPermanentCountryAttribute()
    {
        return $this->temp_country;
    }
}
