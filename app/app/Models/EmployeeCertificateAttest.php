<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmployeeCertificateAttest extends Model
{
    use HasFactory;
    protected $table = 'employee_certificate_attests';

    protected $fillable = [
        'employee_id',
        'category_id',
        'sub_category_id',
        'category_file',
        'sub_category_file',
    ];


    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id');
    }

    public function category()
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    public function subCategory()
    {
        return $this->belongsTo(SubCategory::class, 'sub_category_id');
    }
}
