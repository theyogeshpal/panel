<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeIdCardSignatory extends Model
{
    protected $table = 'employee_id_card_signatories';

    protected $fillable = [
        'employee_id',
        'authority_signature_path',
        'holder_signature_path',
        'uttarakhand_logo_path',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
}
