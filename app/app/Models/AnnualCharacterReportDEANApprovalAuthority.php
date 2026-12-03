<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AnnualCharacterReportDEANApprovalAuthority extends Model
{
    use HasFactory;

    protected $table = 'annual_character_report_dean_approval_authority';
    protected $fillable = [
        'dean_college_id',
        'dean_employee_id',
    ];
}
