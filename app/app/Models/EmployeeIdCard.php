<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeIdCard extends Model
{
    protected $table = 'employee_id_cards';

    protected $fillable = [
        'employee_id',
        'file_name',
        'original_file_name',
        'file_path',
        'mime_type',
        'file_size',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
}
