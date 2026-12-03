<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class GovermentVaricalAllowted extends Model
{
    use HasFactory;
    protected $table = 'goverment_varical_allowted';
    protected $fillable = ['employee_id','Goverment_Varical_Allowted','status'];
}
