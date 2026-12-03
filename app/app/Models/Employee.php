<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Notifications\Notifiable;


class Employee extends Model
{
    use Notifiable;
    protected $fillable = [
        'id',
        'prefix_id',
        'first_name',
        'last_name',
        'full_name_hi',
        'father_name',
        'mother_name',
        'staff_id',
        'email',
        'contact_no',
        'date_of_birth',
        'place_of_birth',
        'gender',
        'status_id',
        'office_shift_id',
        'salary_id',
        'location_id',
        'designation_id',
        'college_id',
        'pf_number',
        'department_id',
        'is_active',
        'role_users_id',
        'permission_role_id',
        'joining_date',
        'exit_date',
        'relieving_letter',
        'relieving_date',
        'term_end_date',
        'relieving_remarks',
        'marital_status',
        'address',
        'city',
        'state',
        'country',
        'zip_code',
        'cv',
        'skype_id',
        'fb_id',
        'twitter_id',
        'linkedIn_id',
        'whatsapp_id',
        'research_gate_link',
        'orchid_id',
        'google_schoolar',
        'scopus_id',
        'academia',
        'blogger_id',
        'basic_salary',
        'payslip_type',
        'leave_id',
        'attendance_id',
        'performance_id',
        'award_id',
        'transfer_id',
        'resignation_id',
        'travel_id',
        'promotion_id',
        'complain_id',
        'warning_id',
        'termination_id',
        'employee_type_id',
        'total_leave',
        'remaining_leave',
        'pension_type',
        'pension_amount',
        'house_type_id',
        'adhar_number',
        'pan_number',
        'epic_no',
        'nationality',
        'discipline',
        'religion_id',
        'group_name',
        'blood_group',
        'height',
        'identification1',
        'identification2',
        'goverment_varical_allowted',
        'marriege_registration_no',
        'marriege_registration_date',
    ];


    public function getFullNameAttribute()
    {
        $prefix = $this->namePrefix->prefix_name ?? ($this->prefix->prefix_name ?? '');
        $firstName = ucfirst($this->first_name ?? '');
        $lastName = ucfirst($this->last_name ?? '');
        $name = trim($firstName . ' ' . $lastName);
        return trim($prefix . ' ' . $name);
    }


    public function getBirthDateAttribute()
    {
        return $this->date_of_birth;
    }

    public function department()
    {
        return $this->hasOne('App\Models\department', 'id', 'department_id');
    }
    public function namePrefix()
    {
        return $this->belongsTo(NamePrefix::class, 'prefix_id');
    }

    public function employeeType()
    {
        return $this->belongsTo(EmployeeType::class, 'employee_type_id');
    }



    public function idCard()
    {
        return $this->hasOne(EmployeeIdCard::class, 'employee_id');
    }

    public function idCardSettings()
    {
        return $this->hasOne(EmployeeIdCardSetting::class, 'employee_id');
    }

    public function idCardSignatory()
    {
        return $this->hasOne(\App\Models\EmployeeIdCardSignatory::class, 'employee_id');
    }


    // public function officeShift()
    // {
    //     return $this->hasOne(office_shift::class, 'office_shift_id', 'id');
    // }

    public function officeShift()
    {
        return $this->belongsTo(office_shift::class, 'office_shift_id', 'id');
    }

    public function college()
    {
        return $this->hasOne('App\Models\College', 'id', 'college_id');
    }

    public function discipline()
    {
        return $this->belongsTo(Discipline::class, 'discipline', 'id');
    }

    public function designation()
    {
        return $this->hasOne('App\Models\designation', 'id', 'designation_id');
    }

    public function status()
    {
        return $this->hasOne('App\Models\status', 'id', 'status_id');
    }

    public function user()
    {
        return $this->hasOne('App\Models\User', 'id', 'id');
    }

    public function role()
    {
        return $this->hasOne('Spatie\Permission\Models\Role', 'id', 'role_users_id');
    }

    public function salaryBasic()
    {
        return $this->hasMany(SalaryBasic::class);
    }

    public function allowances()
    {
        return $this->hasMany(SalaryAllowance::class);
    }
    public function deductions()
    {
        return $this->hasMany(SalaryDeduction::class);
    }
    public function commissions()
    {
        return $this->hasMany(SalaryCommission::class);
    }
    public function loans()
    {
        return $this->hasMany(SalaryLoan::class);
    }
    public function otherPayments()
    {
        return $this->hasMany(SalaryOtherPayment::class);
    }
    public function overtimes()
    {
        return $this->hasMany(SalaryOvertime::class);
    }
    public function payslips()
    {
        return $this->hasMany(Payslip::class);
    }

    public function payslipNew()
    {
        return $this->hasOne(Payslip::class);
    }

    public function employeeAttendance()
    {
        return $this->hasMany(Attendance::class);
    }

    public function employeeLeave()
    {
        return $this->hasMany(leave::class)
            ->where('status', '=', 'Approved');
    }
    public function employeeLeaveTypeDetail()
    {
        return $this->hasOne(EmployeeLeaveTypeDetail::class);
    }



    public static function formatSafeDate($value)
    {
        if (empty($value)) {
            return null;
        }

        $str = trim((string) $value);

        if (
            $str === '0000-00-00' ||
            $str === '0000-00-00 00:00:00' ||
            str_contains($str, '-0001') ||
            str_contains($str, '0000') ||
            str_starts_with($str, '-')
        ) {
            return null;
        }

        try {
            $date = null;
            if (preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $str, $matches)) {
                $year = (int) $matches[1];
                if ($year < 1900) {
                    return null;
                }
                $date = Carbon::createFromFormat('Y-m-d', substr($str, 0, 10));
            } elseif (preg_match('/^(\d{2})-(\d{2})-(\d{4})/', $str, $matches)) {
                $year = (int) $matches[3];
                if ($year < 1900) {
                    return null;
                }
                $date = Carbon::createFromFormat('d-m-Y', substr($str, 0, 10));
            } else {
                $date = Carbon::parse($str);
            }

            if (!$date || $date->year < 1900) {
                return null;
            }

            $dateFormat = env('Date_Format');
            if ($dateFormat && str_contains($dateFormat, '/')) {
                $dateFormat = str_replace('/', '-', $dateFormat);
            }
            return $dateFormat ? $date->format($dateFormat) : $date->format('Y-m-d');
        } catch (\Throwable $e) {
            return null;
        }
    }

    public static function parseSafeDatabaseDate($value)
    {
        if (empty($value)) {
            return null;
        }

        $str = trim((string) $value);

        if (
            $str === '0000-00-00' ||
            $str === '0000-00-00 00:00:00' ||
            str_contains($str, '-0001') ||
            str_contains($str, '0000') ||
            str_starts_with($str, '-')
        ) {
            return null;
        }

        try {
            $dateFormat = env('Date_Format');
            if ($dateFormat) {
                try {
                    $d = Carbon::createFromFormat($dateFormat, $str);
                    if ($d && $d->year >= 1900) {
                        return $d->format('Y-m-d');
                    }
                } catch (\Throwable $e) {}
            }

            if (preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $str, $matches)) {
                $year = (int) $matches[1];
                if ($year < 1900) {
                    return null;
                }
                return Carbon::createFromFormat('Y-m-d', substr($str, 0, 10))->format('Y-m-d');
            }

            $parsed = Carbon::parse($str);
            if ($parsed && $parsed->year >= 1900) {
                return $parsed->format('Y-m-d');
            }

            return null;
        } catch (\Throwable $e) {
            return null;
        }
    }

    public function setDateOfBirthAttribute($value)
    {
        $this->attributes['date_of_birth'] = static::parseSafeDatabaseDate($value);
    }

    public function getDateOfBirthAttribute($value)
    {
        return static::formatSafeDate($value);
    }

    public function setJoiningDateAttribute($value)
    {
        $this->attributes['joining_date'] = static::parseSafeDatabaseDate($value);
    }

    public function getJoiningDateAttribute($value)
    {
        return static::formatSafeDate($value);
    }

    public function setMarriegeRegistrationDateAttribute($value)
    {
        $this->attributes['marriege_registration_date'] = static::parseSafeDatabaseDate($value);
    }

    public function getMarriegeRegistrationDateAttribute($value)
    {
        return static::formatSafeDate($value);
    }

    public function setExitDateAttribute($value)
    {
        $this->attributes['exit_date'] = static::parseSafeDatabaseDate($value);
    }

    public function getExitDateAttribute($value)
    {
        return static::formatSafeDate($value);
    }

    public function employee_address()
    {
        return $this->hasOne(EmployeeAddress::class, 'employee_id', 'id');
    }

    public function employee_nominee()
    {
        return $this->hasMany(EmployeeNominee::class, 'employee_id', 'id');
    }

    public function government_quarter()
    {
        return $this->hasMany(EmployeeGovernmentQuarter::class, 'employee_id', 'id');
    }
    public function employee_dependent()
    {
        return $this->hasOne(EmployeeDependent::class, 'employee_id', 'id');
    }

    public function employee_certificate_attest()
    {
        return $this->hasOne(EmployeeCertificateAttest::class, 'employee_id', 'id');
    }
    // public function registerGlobalScopes($builder)eligion_id()
    // {
    //     return $this->hasOne(EmployeeCertificateAttest::class, 'employee_id', 'id');
    // }

    public function prefix()
    {
        return $this->belongsTo(NamePrefix::class, 'prefix_id');
    }


    public function employee_nps()
    {
        return $this->hasOne(EmployeePensionScheme::class); // or ->hasMany(...) depending on your DB
    }

    public function additionalCharges()
    {
        return $this->hasMany(EmployeeAdditionalCharge::class, 'employee_id', 'id')->with(['college', 'department', 'chargeType'])->orderBy('id', 'desc');
    }

    public function salarySources()
    {
        return $this->hasMany(SalarySource::class, 'employee_id', 'id')->with('college')->orderBy('id', 'desc');
    }

    public function salarySource()
    {
        return $this->hasOne(SalarySource::class, 'employee_id', 'id')->where('status', 'Active')->latest();
    }
}
