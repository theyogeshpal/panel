<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class department extends Model
{
    use HasFactory;

	protected $fillable = [
		'department_name', 'college_id','department_head','is_active','status',
	];

	public function college(){
		return $this->hasOne('App\Models\College','id','college_id');
	}

	public function DepartmentHead(){
		return $this->hasOne('App\Models\Employee','id','department_head');
	}


    public function employees(){
		return $this->hasMany(Employee::class,'college_id')->orderBy("id", "ASC");
	}


}
