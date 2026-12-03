<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeeDependent extends Model
{
    use HasFactory;

    protected $table = 'employee_dependent';

    protected $fillable = [
        'employee_id',
        'dependent_name',
        'gender',
        'relation',
        'dob',
        'is_dependent',
        'working_pensioner',
        'income_per_annum',
        'address',
        'city',
        'district',
        'state',
        'zip_code',
        'mobile_no',
        'telephone_no',
    ];

    public $timestamps = false;

    protected $casts = [
        'is_dependent' => 'boolean',
        'working_pensioner' => 'boolean',
        'dob' => 'date',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
}
