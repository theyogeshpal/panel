<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CollegeDonation extends Model
{
    protected $table = 'college_donation';

    use HasFactory;

    protected $fillable = ['college_tittle','college_type'];

    public function college()
    {
        return $this->belongsTo(College::class, 'college_type');
    }
    
    

}
