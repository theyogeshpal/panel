<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Notice extends Model
{
    use HasFactory;

    protected $fillable = [
        'college',
        'department',
        'identification',
        'file_name',
        'external',
        'description',
        'document',
        'name',
        'employee_id',
        'tag',

    ];

    public function department()
{
    return $this->belongsTo(\App\Models\Department::class, 'department', 'id');
}

public function college()
{
    return $this->belongsTo(\App\Models\College::class, 'college', 'id');
}
   
public function employee()
{
    return $this->belongsTo(\App\Models\Employee::class, 'employee', 'id');
}
   
public function tags()
{
    return $this->belongsToMany(Notice::class);
}




}

