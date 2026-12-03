<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SalaryCollegeDonation extends Model
{
    use HasFactory;
    protected $table = 'salary_college_donations';
    protected $fillable = [
        'employee_id',
        'college_donation_title',
        'college_donation_amount',
        'college_donation_type',
    ];
}
