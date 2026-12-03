<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeIdCardSetting extends Model
{
    protected $table = 'employee_id_card_settings';

    protected $fillable = [
        'employee_id',
        'institution_name',
        'institution_tagline',
        'college_name',
        'card_title',
        'signatory_title',
        'logo_path',
        'authority_signature_path',
        'holder_signature_path',
        'qr_code_path',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
}
