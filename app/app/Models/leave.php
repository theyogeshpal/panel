<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class leave extends Model
{
    protected $fillable = [
        'college_id',
        'department_id',
        'employee_id',
        'designation_id',
        'employee_category_id',
        'nature_of_employment_id',

        'leave_type',
        'leave_type_id',
        
        'pl_ml_child1_date_of_birth',
        'pl_ml_child2_date_of_birth',


        'higher_education_medical_reason_deputation',
        'child_date_of_birth',
        'child_age',
        'handicapped_child_care_health_issue',
        'upload_child_document',

        'start_date',
        'outgoing_time',
        'total_days',
        'remaining_days',
        'leave_return_date',
        'replacement_during_leave',
        'description',


        'purpose',
        'leave_reason',
        'reporting_designation_employee_id',



        'university_destination_address',
        'upload_invitation',
        'teaching_assignment',
        'teaching_assignment_mode',
        'financial_obligation',
        'finance_assistance',
        'amount',
        'address_during_leave',

        'upload_supporting_document',

        'status',

        'I_Approval_status',
        'I_Approved_by',
        'I_Approval_approved_date',
        'I_Approval_rejected_date',
        'I_Approval_forward_date',
        'I_Approval_comment',

        'II_Approval_status',
        'II_Approved_by',
        'II_Approval_approved_date',
        'II_Approval_rejected_date',
        'II_Approval_forward_date',
        'II_Approval_comment',

        'III_Approval_status',
        'III_Approved_by',
        'III_Approval_approved_date',
        'III_Approval_rejected_date',
        'III_Approval_forward_date',
        'III_Approval_comment',

        'approved_by',
        'action_date',
        'end_date',
        'cancellation_status',
        'cancellation_document',
        'cancellation_reason',
        'action_history_log',
        'supporting_document',

        'hod_Approval_status',
        'hod_Approval_approved_date',
        'hod_Approval_rejected_date',
        'hod_Approval_approved_comment',
        'hod_Approval_rejected_comment',
        'hod_Approval_approved_by',

        'dean_Approval_status',
        'dean_Approval_approved_date',
        'dean_Approval_rejected_date',
        'dean_Approval_approved_comment',
        'dean_Approval_rejected_comment',
        'dean_Approval_approved_by',


        'registrar_Approval_status',
        'registrar_Approval_approved_date',
        'registrar_Approval_rejected_date',
        'registrar_Approval_approved_comment',
        'registrar_Approval_rejected_comment',
        'registrar_Approval_approved_by',

        'cpo_Approval_status',
        'cpo_Approval_approved_date',
        'cpo_Approval_rejected_date',
        'cpo_Approval_approved_comment',
        'cpo_Approval_rejected_comment',
        'cpo_Approval_approved_by',

        'vc_Approval_status',
        'vc_Approval_approved_date',
        'vc_Approval_rejected_date',
        'vc_Approval_approved_comment',
        'vc_Approval_rejected_comment',
        'vc_Approval_approved_by',

        // for cancellation

        'hod_cancellation_status',
        'hod_cancellation_approved_date',
        'hod_cancellation_rejected_date',
        'hod_cancellation_approved_comment',
        'hod_cancellation_rejected_comment',
        'hod_cancellation_approved_by',

        'dean_cancellation_status',
        'dean_cancellation_approved_date',
        'dean_cancellation_rejected_date',
        'dean_cancellation_approved_comment',
        'dean_cancellation_rejected_comment',
        'dean_cancellation_approved_by',


        'registrar_cancellation_status',
        'registrar_cancellation_approved_date',
        'registrar_cancellation_rejected_date',
        'registrar_cancellation_approved_comment',
        'registrar_cancellation_rejected_comment',
        'registrar_cancellation_approved_by',

        'cpo_cancellation_status',
        'cpo_cancellation_approved_date',
        'cpo_cancellation_rejected_date',
        'cpo_cancellation_approved_comment',
        'cpo_cancellation_rejected_comment',
        'cpo_cancellation_approved_by',

        'vc_cancellation_status',
        'vc_cancellation_approved_date',
        'vc_cancellation_rejected_date',
        'vc_cancellation_approved_comment',
        'vc_cancellation_rejected_comment',
        'vc_cancellation_approved_by',


        'leave_cancellation_status',
        'is_conversion',
        'is_cancellation',


    ];

    public function college()
    {
        return $this->hasOne('App\Models\College', 'id', 'college_id');
    }

    public function department()
    {
        return $this->hasOne('App\Models\department', 'id', 'department_id');
    }

    public function LeaveType()
    {
        return $this->hasOne('App\Models\LeaveType', 'id', 'leave_type_id');
    }

    public function employee()
    {
        return $this->hasOne('App\Models\Employee', 'id', 'employee_id');
    }

    // public function employeeLeaveTypeDetail(){
    // 	return $this->hasOne('App\Models\EmployeeLeaveTypeDetail','employee_id','employee_id');
    // }

    // public function setStartDateAttribute($value)
    // {
    // 	$this->attributes['start_date'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
    // }

    // public function getStartDateAttribute($value)
    // {
    // 	return Carbon::parse($value)->format(env('Date_Format'));
    // }


public function setStartDateAttribute($value)
{
    // If multiple dates come comma-separated
    if (is_string($value) && str_contains($value, ',')) {
        $dates = explode(',', $value);

        // Trim spaces and format each date safely
        $formattedDates = array_map(function($date) {
            $date = trim($date);
            try {
                return Carbon::parse($date)->format('Y-m-d');
            } catch (\Exception $e) {
                return null; // skip invalid dates
            }
        }, $dates);

        // Remove nulls and store as comma-separated string
        $this->attributes['start_date'] = implode(',', array_filter($formattedDates));
    } else {
        // Single date only
        $this->attributes['start_date'] = Carbon::parse(trim($value))->format('Y-m-d');
    }
}

public function getStartDateAttribute($value)
{
    if (!$value) return null;

    $dates = explode(',', $value);

    // Format each date according to env format
    $formatted = array_map(function($date) {
        try {
            return Carbon::parse(trim($date))->format(env('DATE_FORMAT', 'd-m-Y'));
        } catch (\Exception $e) {
            return $date;
        }
    }, $dates);

    return implode(', ', $formatted);
}



    // public function setEndDateAttribute($value)
    // {
    //     $this->attributes['end_date'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
    // }

    // public function getEndDateAttribute($value)
    // {
    //     return Carbon::parse($value)->format(env('Date_Format'));
    // }

    // public function getCreatedAtAttribute($value)
    // {
    //     return Carbon::parse($value)->format(env('Date_Format') . '-- H:i');
    // }
}
