<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeavePolicy extends Model
{
    protected $fillable = [
        'employee_type_id',
        'leave_type_id',
        'total_days',
        'carry_forward',
        'carry_forward_limit',
        'remarks',
        'status',


    ];
    public $timestamps = false;


    // ✅ Leave Type Relation
    public function leaveType()
    {
        return $this->belongsTo(LeaveType::class, 'leave_type_id');
    }
    // ✅ Employee Type Relation
    public function employeeType()
    {
        return $this->belongsTo(EmployeeType::class, 'employee_type_id');
    }
}
