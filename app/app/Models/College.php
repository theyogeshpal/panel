<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class College extends Model
{
    use HasFactory;

    protected $fillable = [
        'name','location','location_id','status'
    ];

    public $timestamps = false;

    public function employees()
    {
        return $this->hasMany('App\Models\Employee', 'college_id');
    }

    public function Location(){
		return $this->hasOne('App\Models\location','id','location_id');
	}
}
