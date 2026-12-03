<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeeAdditionalCharge extends Model
{
    use HasFactory;

    protected $table = 'employee_additional_charges';

    protected $fillable = [
        'employee_id',
        'college_id',
        'department_id',
        'charge_type_id',
        'charge_type',
        'start_date',
        'end_date',
        'status',
        'remarks',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id', 'id');
    }

    public function college()
    {
        return $this->belongsTo(College::class, 'college_id', 'id');
    }

    public function department()
    {
        return $this->belongsTo(department::class, 'department_id', 'id');
    }

    public function chargeType()
    {
        return $this->belongsTo(AdditionalChargeType::class, 'charge_type_id', 'id');
    }

    public function getChargeTypeNameAttribute()
    {
        $relation = $this->getRelationValue('chargeType');
        return optional($relation)->charge_type_name ?: ($this->attributes['charge_type'] ?? 'N/A');
    }

    public function getChargeTypeAttribute($value)
    {
        if (!empty($value)) {
            return $value;
        }
        $relation = $this->getRelationValue('chargeType');
        return optional($relation)->charge_type_name;
    }
}
