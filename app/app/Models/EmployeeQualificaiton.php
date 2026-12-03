<?php

namespace App\Models;

use Carbon\Carbon;
use Exception;
use Illuminate\Database\Eloquent\Model;

class EmployeeQualificaiton extends Model
{
    protected $guarded = [];

    public function employee()
    {
        return $this->hasOne('App\Models\Employee', 'id', 'employee_id');
    }

    public function EducationLevel()
    {
        return $this->hasOne('App\Models\QualificationEducationLevel', 'id', 'education_level_id');
    }
    public function LanguageSkill()
    {
        return $this->hasOne('App\Models\QualificationLanguage', 'id', 'language_skill_id');
    }
    public function GeneralSkill()
    {
        return $this->hasOne('App\Models\QualificationSkill', 'id', 'general_skill_id');
    }

    public function setFromYearAttribute($value)
    {
        $this->attributes['from_year'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
    }

    public function getFromYearAttribute($value)
    {
        return Carbon::parse($value)->format(env('Date_Format'));
    }

    public function setToYearAttribute($value)
    {
        $this->attributes['to_year'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
    }

    public function getToYearAttribute($value)
    {
        return Carbon::parse($value)->format(env('Date_Format'));
    }


    public function setDateOfRegistrationAttribute($value)
    {
        if (!empty($value)) {
            try {
                if (env('Date_Format')) {
                    $this->attributes['date_of_registration'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
                } else {
                    $this->attributes['date_of_registration'] = Carbon::parse($value)->format('Y-m-d');
                }
            } catch (Exception $e) {
                try {
                    $this->attributes['date_of_registration'] = Carbon::parse($value)->format('Y-m-d');
                } catch (Exception $e2) {
                    $this->attributes['date_of_registration'] = null;
                }
            }
        } else {
            $this->attributes['date_of_registration'] = null;
        }
    }

    public function getDateOfRegistrationAttribute($value)
    {
        if (!empty($value)) {
            try {
                $format = env('Date_Format') ?: 'Y-m-d';
                return Carbon::parse($value)->format($format);
            } catch (Exception $e) {
                return $value ?? '';
            }
        }
        return '';
    }

    public function setDateOfSubmissionAttribute($value)
    {
        if (!empty($value)) {
            try {
                if (env('Date_Format')) {
                    $this->attributes['date_of_submission'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
                } else {
                    $this->attributes['date_of_submission'] = Carbon::parse($value)->format('Y-m-d');
                }
            } catch (Exception $e) {
                try {
                    $this->attributes['date_of_submission'] = Carbon::parse($value)->format('Y-m-d');
                } catch (Exception $e2) {
                    $this->attributes['date_of_submission'] = null;
                }
            }
        } else {
            $this->attributes['date_of_submission'] = null;
        }
    }

    public function getDateOfSubmissionAttribute($value)
    {
        if (!empty($value)) {
            try {
                $format = env('Date_Format') ?: 'Y-m-d';
                return Carbon::parse($value)->format($format);
            } catch (Exception $e) {
                return $value ?? '';
            }
        }
        return '';
    }

    public function setDateOfAwardAttribute($value)
    {
        if (!empty($value)) {
            try {
                if (env('Date_Format')) {
                    $this->attributes['date_of_award'] = Carbon::createFromFormat(env('Date_Format'), $value)->format('Y-m-d');
                } else {
                    $this->attributes['date_of_award'] = Carbon::parse($value)->format('Y-m-d');
                }
            } catch (Exception $e) {
                try {
                    $this->attributes['date_of_award'] = Carbon::parse($value)->format('Y-m-d');
                } catch (Exception $e2) {
                    $this->attributes['date_of_award'] = null;
                }
            }
        } else {
            $this->attributes['date_of_award'] = null;
        }
    }

    public function getDateOfAwardAttribute($value)
    {
        if (!empty($value)) {
            try {
                $format = env('Date_Format') ?: 'Y-m-d';
                return Carbon::parse($value)->format($format);
            } catch (Exception $e) {
                return $value ?? '';
            }
        }
        return '';
    }
}
