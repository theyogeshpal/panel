<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ResignationApprovalAuthority extends Model
{
    use HasFactory;

     protected $table = 'resignation_approval_authority';
    protected $fillable = [
        'I_authority',
        'II_authority',
        'III_authority',
    ];
}
