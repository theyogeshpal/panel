<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RoomAllotment extends Model
{
    
    use HasFactory;

    protected $table = 'room_allotments';

    protected $fillable = [
        'college_id',
        'department_id',
        'employee_id',
        'designation_id',
        'file',
        'reason',
        'status',
        'approved_date',
        'rejected_date',
    ];
}


