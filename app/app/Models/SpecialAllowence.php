<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SpecialAllowence extends Model
{
    use HasFactory;
    protected $table = 'special_allowence';
    protected $fillable = ['name','status'];
}


