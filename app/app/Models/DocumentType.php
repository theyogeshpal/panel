<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DocumentType extends Model
{
    protected $fillable = [
        'document_type',
        'document_type_id'
    ];

    public function employee_type(){
        return $this->hasOne('App\Models\EmployeeType','id','document_type_id');
    }

    public function documentType()
    {
        return $this->belongsTo(DocumentType::class, 'document_type_id', 'id');
    }
}
